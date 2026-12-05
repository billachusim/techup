// First visit: "What brings you to Tech Faculty Work?" Business, talent or student (one or more).
// Business reps are the founder or project manager. The choice joins the matching channels.
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Briefcase, Check, GraduationCap, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { refreshAll, rpc } from "./api";
import { C } from "./format";

const KEY = "tfwork.onboarded";
export const needsOnboarding = () => {
  try {
    return localStorage.getItem(KEY) !== "1";
  } catch {
    return false;
  }
};

export const markOnboarded = () => {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    /* storage blocked */
  }
};

const ROLES = [
  {
    id: "talent",
    icon: Sparkles,
    title: "Talent",
    body: "I do tasks and paid work with Tech Faculty",
  },
  {
    id: "student",
    icon: GraduationCap,
    title: "Student",
    body: "I'm learning with Tech Faculty",
  },
  {
    id: "business",
    icon: Briefcase,
    title: "Business",
    body: "My business works with Tech Faculty",
  },
] as const;

export function Onboarding({
  name,
  onDone,
}: {
  name: string;
  onDone: () => void;
}) {
  const qc = useQueryClient();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [bizRole, setBizRole] = useState<"founder" | "project_manager">(
    "founder",
  );
  const [busy, setBusy] = useState(false);

  const finish = async () => {
    setBusy(true);
    const roles = [...picked];
    try {
      // Saves the roles and joins their channels; harmless if the server doesn't have it yet.
      await rpc("app_work_set_roles", {
        p_roles: roles,
        p_business_role: picked.has("business") ? bizRole : null,
      });
    } catch {
      // Falls back to joining the channels the account already qualifies for.
      await rpc("app_join_my_channels").catch(() => undefined);
    }
    try {
      localStorage.setItem(KEY, "1");
      localStorage.setItem(
        "tfwork.roles",
        JSON.stringify({
          roles,
          business_role: picked.has("business") ? bizRole : null,
        }),
      );
    } catch {
      /* storage blocked */
    }
    refreshAll(qc);
    setBusy(false);
    onDone();
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-end justify-center bg-black/50 sm:items-center">
      <div className="w-full max-w-md rounded-t-2xl bg-white p-6 pb-[max(24px,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl">
        <h2 className="text-[24px] font-black leading-tight">
          Welcome, {name.split(" ")[0]} 👋
        </h2>
        <p className="mt-1 text-[15px] text-[#616061]">
          What brings you to Tech Faculty Work? Pick one or more.
        </p>
        <div className="mt-5 space-y-2.5">
          {ROLES.map((r) => {
            const on = picked.has(r.id);
            return (
              <button
                key={r.id}
                type="button"
                onClick={() =>
                  setPicked((p) => {
                    const n = new Set(p);
                    if (n.has(r.id)) n.delete(r.id);
                    else n.add(r.id);
                    return n;
                  })
                }
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border-2 p-3.5 text-left",
                  on
                    ? "border-[#00A86B] bg-[#00A86B]/[0.06]"
                    : "border-black/10",
                )}
              >
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-white"
                  style={{ background: on ? C.green : C.ink }}
                >
                  <r.icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-black">
                    {r.title}
                  </span>
                  <span className="block text-[13px] text-[#616061]">
                    {r.body}
                  </span>
                </span>
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full border-2",
                    on
                      ? "border-[#00A86B] bg-[#00A86B] text-white"
                      : "border-black/20",
                  )}
                >
                  {on && <Check className="h-4 w-4" />}
                </span>
              </button>
            );
          })}
        </div>
        {picked.has("business") && (
          <div className="mt-4">
            <p className="text-[14px] font-bold">Your role at the business</p>
            <div className="mt-2 flex gap-2">
              {(
                [
                  ["founder", "Founder / owner"],
                  ["project_manager", "Project manager"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBizRole(id)}
                  className={cn(
                    "h-10 flex-1 rounded-lg border-2 text-[14px] font-bold",
                    bizRole === id ? "border-[#00A86B]" : "border-black/10",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
        <button
          type="button"
          disabled={picked.size === 0 || busy}
          onClick={finish}
          className="mt-6 h-12 w-full rounded-lg text-[16px] font-bold text-white disabled:opacity-50"
          style={{ background: C.green }}
        >
          {busy ? "Setting up…" : "Continue"}
        </button>
      </div>
    </div>
  );
}

/**
 * "What should people call you?" (Bill, 5 Dec 2026), like Slack's join step. Every new person answers it when they
 * sign up, and everyone who came over from Slack sees it once with their Slack name already filled in.
 * The answer is the only name others see in TF Work; full names stay in the profile card.
 */
export function NameStep({
  suggested,
  fromSlack,
  onDone,
}: {
  suggested: string;
  fromSlack: boolean;
  onDone: () => void;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState(suggested);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ok = name.trim().length >= 2 && name.trim().length <= 40;

  const save = async () => {
    setBusy(true);
    setErr(null);
    try {
      await rpc("app_work_set_name", { p_name: name.trim() });
      refreshAll(qc);
      qc.invalidateQueries({ queryKey: ["work", "profile"] });
      onDone();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[76] flex items-end justify-center bg-black/50 sm:items-center">
      <div className="w-full max-w-md rounded-t-2xl bg-white p-6 pb-[max(24px,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl">
        <h2 className="text-[24px] font-black leading-tight">
          What should people call you?
        </h2>
        <p className="mt-1 text-[15px] text-[#616061]">
          {fromSlack
            ? "This is your name from our Slack. Keep it or change it. It's the name everyone sees here."
            : "This is the name everyone sees in Tech Faculty Work. A first name or nickname is fine."}
        </p>
        <input
          autoFocus
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && ok && !busy) void save();
          }}
          aria-label="Display name"
          className="mt-5 h-12 w-full rounded-lg border-2 border-black/15 px-3 text-[17px] outline-none focus:border-[#00A86B]"
        />
        {err && <p className="mt-2 text-[13px] text-[#e01e5a]">{err}</p>}
        <button
          type="button"
          disabled={!ok || busy}
          onClick={save}
          className="mt-5 h-12 w-full rounded-lg text-[16px] font-bold text-white disabled:opacity-50"
          style={{ background: C.green }}
        >
          {busy ? "Saving…" : "Continue"}
        </button>
      </div>
    </div>
  );
}
