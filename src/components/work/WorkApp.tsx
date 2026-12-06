// Tech Faculty Work: the Slack-style messaging app at work.techfaculty.ng (and techfaculty.ng/work).
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useUser } from "@/contexts/UserContext";
import { useIsStaff } from "@/hooks/useIsStaff";
import { getSupabase } from "@/integrations/supabase/lazy";
import {
  acceptRules,
  keys,
  useSettings,
  useSlackAvatar,
  useSidebar,
  useWorkRealtime,
  type SidebarRow,
  useMyRoles,
  useWorkProfile,
} from "./api";
import { C, useClock } from "./format";
import { DesktopShell } from "./Desktop";
import { MobileShell } from "./Mobile";
import { registerWorkServiceWorker } from "./pwa";
import {
  markOnboarded,
  NameStep,
  needsOnboarding,
  Onboarding,
} from "./Onboarding";
import { ProfileCard } from "./ProfileCard";
import "./work.css";

export type View =
  | "home"
  | "dms"
  | "activity"
  | "search"
  | "later"
  | "threads"
  | "catchup"
  | "people";
export type WorkSearch = { c?: string; t?: string; v?: View; m?: string };

type Ctx = {
  userId: string;
  name: string;
  avatar: string | null;
  isStaff: boolean;
  view: View;
  conv: string | null;
  thread: string | null;
  focus: string | null;
  sidebar: SidebarRow[];
  chat: (id: string | null) => SidebarRow | undefined;
  go: (to: WorkSearch, opts?: { replace?: boolean }) => void;
  /** Back like Slack: to the screen you came from inside TF Work, else to `fallback`. */
  back: (fallback: WorkSearch) => void;
  openChat: (
    id: string,
    opts?: { thread?: string | null; focus?: string | null },
  ) => void;
  openThread: (conv: string, root: string) => void;
  closeThread: () => void;
  setView: (v: View) => void;
};

const WorkCtx = createContext<Ctx | null>(null);

// How many TF Work screens deep this tab is (pushes made by go()). Back uses the browser history while
// it is above 0, so Back from a DM opened off a profile in #general returns to #general (Bill, 5 Dec 2026),
// and falls back to a fixed screen after a reload or when the chat was opened from a link.
let navDepth = 0;
if (typeof window !== "undefined")
  window.addEventListener("popstate", () => {
    navDepth = Math.max(0, navDepth - 1);
  });
export const useWork = () => {
  const c = useContext(WorkCtx);
  if (!c) throw new Error("useWork outside WorkApp");
  return c;
};

/** Recently opened chats and threads, for the History menu. */
export type Recent = { conv: string; thread?: string | null; at: number };
const RECENT_KEY = "tfwork.recent";
export function readRecent(): Recent[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as Recent[];
  } catch {
    return [];
  }
}
function pushRecent(r: Recent) {
  try {
    const list = [
      r,
      ...readRecent().filter(
        (x) =>
          !(x.conv === r.conv && (x.thread ?? null) === (r.thread ?? null)),
      ),
    ].slice(0, 25);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* storage blocked */
  }
}

export function WorkApp() {
  useClock(); // the whole app re-renders when the 12/24-hour preference changes
  const { user, userData, isLoggedIn } = useUser();
  const [checked, setChecked] = useState(false);
  const [hasSession, setHasSession] = useState(false);

  // Coming back to the tab, phones can keep an old zoom (Bill 6 Dec). Re-applying the viewport makes the
  // browser snap back to 100% and the left edge.
  useEffect(() => {
    const reset = () => {
      if (document.visibilityState !== "visible") return;
      const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
      if (!meta) return;
      const content = meta.content;
      meta.content = `${content}, user-scalable=no`;
      requestAnimationFrame(() => {
        meta.content = content;
        if (window.scrollX) window.scrollTo(0, window.scrollY);
      });
    };
    document.addEventListener("visibilitychange", reset);
    window.addEventListener("pageshow", reset);
    window.addEventListener("orientationchange", reset);
    return () => {
      document.removeEventListener("visibilitychange", reset);
      window.removeEventListener("pageshow", reset);
      window.removeEventListener("orientationchange", reset);
    };
  }, []);

  // UserContext only loads Supabase when it may have a session; Work always needs it.
  useEffect(() => {
    let alive = true;
    getSupabase().then(async (sb) => {
      const { data } = await sb.auth.getSession();
      if (!alive) return;
      setHasSession(!!data.session);
      setChecked(true);
    });
    return () => {
      alive = false;
    };
  }, [isLoggedIn]);

  useEffect(() => {
    registerWorkServiceWorker();
  }, []);

  if (!checked || (hasSession && !user)) return <Splash />;
  if (!hasSession || !user) return <SignIn />;
  return (
    <NewAccountGate
      userId={user.id}
      createdAt={(user as { created_at?: string }).created_at ?? null}
      slackId={userData?.slack_user_id ?? null}
    >
    <Signed
      userId={user.id}
      name={userData?.name || user.email?.split("@")[0] || "You"}
      slackId={userData?.slack_user_id ?? null}
    />
    </NewAccountGate>
  );
}

// TF Work is sign-in only (Bill 6 Dec 2026). A brand-new account (for example a first Google sign-in)
// with no talent profile, no Faculty ID, no business and no Slack history makes its talent profile on
// the website first, and the profile page brings it back here.
const TALENT_JOIN = "/talent/profile?next=/work";
function NewAccountGate({
  userId,
  createdAt,
  slackId,
  children,
}: {
  userId: string;
  createdAt: string | null;
  slackId: string | null;
  children: React.ReactNode;
}) {
  const isNew = !slackId && !!createdAt && Date.now() - new Date(createdAt).getTime() < 24 * 3600_000;
  const [state, setState] = useState<"checking" | "ok" | "join">(isNew ? "checking" : "ok");
  useEffect(() => {
    if (!isNew) return;
    let alive = true;
    (async () => {
      try {
        const sb = await getSupabase();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const db = sb as any;
        const [talent, prof, biz, staff] = await Promise.all([
          db.from("talent_profiles").select("id").eq("user_id", userId).limit(1),
          db.from("profiles").select("faculty_id").eq("id", userId).maybeSingle(),
          db.from("businesses").select("id").eq("user_id", userId).limit(1),
          db.from("user_roles").select("role").eq("user_id", userId).in("role", ["admin", "recruiter"]).limit(1),
        ]);
        const known = !!talent.data?.length || !!prof.data?.faculty_id || !!biz.data?.length || !!staff.data?.length;
        if (alive) setState(known ? "ok" : "join");
      } catch {
        if (alive) setState("ok");
      }
    })();
    return () => {
      alive = false;
    };
  }, [isNew, userId]);
  if (state === "checking") return <Splash />;
  if (state === "ok") return <>{children}</>;
  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center px-6 text-center"
      style={{ background: C.side }}
    >
      <Logo size={72} />
      <h1 className="mt-6 text-2xl font-black tracking-tight text-white">
        One step before Tech Faculty Work
      </h1>
      <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-white/70">
        Set up your Tech Faculty talent profile first. When you save it, you'll come straight back here.
      </p>
      <a
        href={TALENT_JOIN}
        className="mt-8 inline-flex h-12 w-full max-w-xs items-center justify-center rounded-lg text-[15px] font-bold text-white"
        style={{ background: C.green }}
      >
        Set up my talent profile
      </a>
    </div>
  );
}

/** Phone layout under 768px, decided on the first render so phones never flash the desktop view. */
function usePhoneLayout() {
  const q = "(max-width: 767px)";
  const [phone, setPhone] = useState(
    () => typeof window !== "undefined" && window.matchMedia(q).matches,
  );
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setPhone(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return phone;
}

function Signed({
  userId,
  name,
  slackId,
}: {
  userId: string;
  name: string;
  slackId: string | null;
}) {
  const isMobile = usePhoneLayout();
  const { isStaff } = useIsStaff();
  const avatar = useSlackAvatar(slackId);
  const search = useSearch({ strict: false }) as WorkSearch;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: sidebar = [] } = useSidebar();
  const { data: settings } = useSettings();
  const [onboard, setOnboard] = useState(() => needsOnboarding());
  const { data: myRoles } = useMyRoles(userId);
  // Everyone confirms the name others see once (new people at sign-up, Slack people with their Slack name filled in).
  const { data: me, isError: meFailed } = useWorkProfile({ user_id: userId });
  const [nameDone, setNameDone] = useState(false);
  // The server knows if this account already picked its roles (on any device).
  useEffect(() => {
    if (myRoles?.onboarded) {
      setOnboard(false);
      markOnboarded();
    } else if (myRoles && !myRoles.onboarded) setOnboard(true);
  }, [myRoles]);
  useWorkRealtime(userId);

  const view: View = search.v ?? "home";
  const conv = search.c ?? null;
  const thread = search.t ?? null;

  const go = useCallback(
    (to: WorkSearch, opts?: { replace?: boolean }) => {
      if (!opts?.replace) navDepth++;
      navigate({ to: "/work", search: to as never, replace: opts?.replace });
    },
    [navigate],
  );
  const back = useCallback(
    (fallback: WorkSearch) => {
      if (navDepth > 0) history.back();
      else go(fallback, { replace: true });
    },
    [go],
  );

  const value = useMemo<Ctx>(
    () => ({
      userId,
      name,
      avatar,
      isStaff,
      view,
      conv,
      thread,
      focus: search.m ?? null,
      sidebar,
      chat: (id) => (id ? sidebar.find((s) => s.id === id) : undefined),
      go,
      back,
      openChat: (id, o) => {
        pushRecent({ conv: id, thread: o?.thread ?? null, at: Date.now() });
        go({
          v:
            view === "catchup" || view === "search" || view === "threads"
              ? "home"
              : view,
          c: id,
          t: o?.thread ?? undefined,
          m: o?.focus ?? undefined,
        });
      },
      openThread: (c, root) => {
        pushRecent({ conv: c, thread: root, at: Date.now() });
        go({ v: view, c, t: root });
      },
      closeThread: () => go({ v: view, c: conv ?? undefined }),
      setView: (v) => go({ v, c: isMobile ? undefined : (conv ?? undefined) }),
    }),
    [
      userId,
      name,
      avatar,
      isStaff,
      view,
      conv,
      thread,
      search.m,
      sidebar,
      go,
      back,
      isMobile,
    ],
  );

  return (
    <WorkCtx.Provider value={value}>
      <div
        className="tfw-root fixed inset-0 overflow-hidden bg-white text-[#1d1c1d] antialiased"
        style={{
          fontFamily: "Lato, 'Helvetica Neue', Helvetica, Arial, sans-serif",
        }}
      >
        <div className="tfw-edge" aria-hidden="true" />
        {isMobile ? <MobileShell /> : <DesktopShell />}
        {settings && !settings.rules_accepted && !isStaff && (
          <RulesGate
            onAccept={async () => {
              await acceptRules();
              qc.invalidateQueries({ queryKey: keys.settings });
            }}
          />
        )}
        {me &&
          !me.name_set &&
          !nameDone &&
          !isStaff &&
          settings?.rules_accepted && (
            <NameStep
              suggested={me.name === "Member" ? "" : me.name}
              fromSlack={!!me.slack_user_id}
              onDone={() => setNameDone(true)}
            />
          )}
        {onboard &&
          !isStaff &&
          settings?.rules_accepted &&
          (me?.name_set || nameDone || meFailed) && (
            <Onboarding
              name={me?.name ?? name}
              onDone={() => setOnboard(false)}
            />
          )}
        <ProfileCard />
      </div>
    </WorkCtx.Provider>
  );
}

export function Logo({
  size = 36,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={
        "inline-flex items-center justify-center rounded-[10px] bg-white font-black text-black " +
        (className ?? "")
      }
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      <img
        src="/logo.png"
        alt="Tech Faculty"
        className="h-full w-full rounded-[10px] object-cover"
      />
    </span>
  );
}

function Splash() {
  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center gap-4"
      style={{ background: C.side }}
    >
      <Logo size={64} className="animate-pulse" />
      <p className="text-sm font-semibold tracking-wide text-white/70">
        Tech Faculty Work
      </p>
    </div>
  );
}

function SignIn() {
  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center px-6 text-center"
      style={{ background: C.side }}
    >
      <Logo size={72} />
      <h1 className="mt-6 text-3xl font-black tracking-tight text-white">
        Tech Faculty Work
      </h1>
      <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-white/70">
        Where Tech Faculty talents, students and businesses talk. Sign in with
        the same email, Google account or Talent, Faculty or Business ID you
        already use on techfaculty.ng.
      </p>
      <a
        href="/login?next=/work"
        className="mt-8 inline-flex h-12 w-full max-w-xs items-center justify-center rounded-lg text-[15px] font-bold text-white"
        style={{ background: C.green }}
      >
        Sign in
      </a>
      <a
        href={`/login?next=${encodeURIComponent(TALENT_JOIN)}`}
        className="mt-5 inline-flex min-h-11 items-center text-sm text-white/70 underline-offset-2 hover:underline"
      >
        New to Tech Faculty? Join as a talent
      </a>
    </div>
  );
}

const RULES = [
  "Be respectful. No insults, bullying, hate or threats.",
  "No sexual content, nudity or violence.",
  "No scams, spam, or asking anyone for money or passwords.",
  "Keep personal details private: yours and other people's.",
  "Report anything that breaks these rules from the message's ⋯ menu.",
];

function RulesGate({ onAccept }: { onAccept: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 sm:items-center">
      <div className="w-full max-w-md rounded-t-2xl bg-white p-6 shadow-2xl sm:rounded-2xl">
        <h2 className="text-xl font-black">Our community rules</h2>
        <ul className="mt-4 space-y-2.5">
          {RULES.map((r) => (
            <li key={r} className="flex gap-2 text-[15px] leading-snug">
              <span style={{ color: C.green }}>●</span>
              {r}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-[#616061]">
          We have zero tolerance for abuse. Messages that break these rules are
          removed, and people who break them can be muted or removed.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onAccept();
            } finally {
              setBusy(false);
            }
          }}
          className="mt-5 h-11 w-full rounded-lg font-bold text-white disabled:opacity-60"
          style={{ background: C.green }}
        >
          I agree
        </button>
        <button
          type="button"
          onClick={() => setHidden(true)}
          className="mt-2 h-10 w-full rounded-lg text-sm font-semibold text-[#616061]"
        >
          Not now
        </button>
      </div>
    </div>
  );
}

export function Empty({
  icon,
  title,
  body,
  children,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-8 py-16 text-center">
      {icon && <div className="mb-3 text-[#616061]">{icon}</div>}
      <p className="text-[17px] font-bold">{title}</p>
      {body && (
        <p className="mt-1 max-w-xs text-[14px] text-[#616061]">{body}</p>
      )}
      {children}
    </div>
  );
}
