import { useEffect, useState } from "react";
import { BadgeCheck, Check, ExternalLink, Megaphone, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { reviewLinkFor } from "@/lib/review-location";
import { SLACK_LINK } from "@/data/coursePrograms";

/**
 * Good standing checklist (Bill, 26 Nov 2026; talent also "Join Tech Faculty Work" from 28 Nov): expected of every talent, student and
 * staff member to stay in good standing (checked from time to time), shown at many points:
 * dashboards, enrolment, earnings page and emails. Follows, likes and shares are simple social tasks; the review is a free,
 * honest ask (never paid, never "5 stars only") so our Google profiles stay safe.
 * Students: following is a standing requirement; the review appears midway through the programme.
 */
type Item = { id: string; label: string; href: string; note?: string; alt?: { label: string; href: string } };

const FOLLOW: Item[] = [
  { id: "fb", label: "Follow and like Tech Faculty on Facebook", href: "https://facebook.com/TechFacultyNG" },
  { id: "x", label: "Follow Tech Faculty on X", href: "https://x.com/TechFacultyNG" },
  { id: "li", label: "Follow Tech Faculty on LinkedIn", href: "https://www.linkedin.com/company/techfaculty" },
  { id: "ig", label: "Follow Tech Faculty on Instagram", href: "https://www.instagram.com/techfacultyng/" },
  { id: "tt", label: "Follow Tech Faculty on TikTok", href: "https://www.tiktok.com/@thetechfaculty" },
  { id: "yt", label: "Subscribe to Tech Faculty on YouTube", href: "https://www.youtube.com/@TheTechFaculty" },
];

const LINKEDIN_PROFILE: Record<"talent" | "student", Item> = {
  student: {
    id: "li-profile",
    label: "Add Tech Faculty to your LinkedIn profile (Education)",
    href: "https://www.linkedin.com/in/me/edit/forms/education/new/",
    note: "School: Tech Faculty. Add your programme as the degree or field of study.",
  },
  talent: {
    id: "li-profile",
    label: "Add Tech Faculty to your LinkedIn profile (Experience)",
    href: "https://www.linkedin.com/in/me/edit/forms/position/new/",
    note: "Company: Tech Faculty. Title: your track, e.g. Freelance Video Creator or Sales Rep.",
  },
};

// Bill, 28 Nov 2026: everyone saves our official WhatsApp number to stay in touch.
const SAVE_NUMBER: Item = {
  id: "save-number",
  label: "Save our WhatsApp number: 0806 859 7140",
  // Opens the phone's Add contact card (vCard served by src/routes/save-contact.ts).
  href: "/save-contact",
  note: "Tap to add it to your contacts as Mr. Bill Achusim (Tech Faculty NG), to stay in touch and get updates on tasks, trainings and jobs.",
  alt: { label: "Or open it in WhatsApp", href: `https://wa.me/2348068597140?text=${encodeURIComponent("Hi, I have saved your number.")}` },
};

const SHARE: Item = {
  id: "status",
  label: "Share techfaculty.ng on your WhatsApp status",
  href: `https://wa.me/?text=${encodeURIComponent("Learn a tech skill or earn from paid tasks with Tech Faculty: https://techfaculty.ng")}`,
};


const key = (audience: string, id: string) => `tf-social:${audience}:${id}`;
const read = (k: string) => {
  try {
    return localStorage.getItem(k) === "1";
  } catch {
    return false;
  }
};

/** Talent never get the review item (they haven't been to our centres). Students review the centre in their own city. */
const SocialTasks = ({ audience, showReview = true }: { audience: "talent" | "student"; showReview?: boolean }) => {
  const [review, setReview] = useState<Item | null>(null);
  useEffect(() => {
    if (audience !== "student" || !showReview) return;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const { data } = await supabase.from("profiles").select("location").eq("id", auth.user.id).maybeSingle();
      const link = reviewLinkFor(data?.location, auth.user.id);
      if (link)
        setReview({
          id: `review:${link.campus.slug}`,
          label: `Leave an honest Google review for ${link.campus.name}`,
          href: link.url,
          note: "Say what you really think, good or bad.",
        });
    })();
  }, [audience, showReview]);
  // Joining Slack is part of good standing for talent and students (Bill, 28 Nov 2026).
  // It ticks from real data: the talent sync, or a Tech Faculty Work account linked to the profile.
  const [slack, setSlack] = useState<{ email: string | null; joined: boolean } | null>(null);
  // Ticks are kept on the account (auth user metadata) as well as this browser, so a box
  // ticked on the phone stays ticked on the laptop (Bill saw his reset across devices).
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const meta = (auth.user.user_metadata?.tf_social as string[] | undefined) ?? [];
      setSaved(meta);
      const [{ data: t }, { data: p }] = await Promise.all([
        supabase
          .from("talent_profiles")
          .select("email, slack_general_joined_at, slack_user_id")
          .eq("user_id", auth.user.id)
          .maybeSingle(),
        supabase.from("profiles").select("slack_user_id").eq("id", auth.user.id).maybeSingle(),
      ]);
      setSlack({
        email: t?.email ?? auth.user.email ?? null,
        joined: !!(t?.slack_general_joined_at || t?.slack_user_id || p?.slack_user_id),
      });
    })();
  }, []);
  const slackItem: Item = {
    id: "slack",
    label: "Join Tech Faculty Work",
    href: SLACK_LINK,
    note:
      audience === "talent"
        ? `Join with ${slack?.email ?? "your profile email"} so we add you automatically. Tasks come there and you submit your work there.`
        : `Join with ${slack?.email ?? "your account email"} so we add you to your class channel automatically.`,
  };
  const items = [slackItem, SAVE_NUMBER, ...FOLLOW, LINKEDIN_PROFILE[audience], SHARE, ...(review ? [review] : [])];
  const [done, setDone] = useState<Record<string, boolean>>({});
  useEffect(() => {
    const next = Object.fromEntries(
      items.map((i) => [i.id, i.id === "slack" ? !!slack?.joined : read(key(audience, i.id)) || saved.includes(i.id)]),
    );
    setDone(next);
    // Copy ticks made in this browser up to the account, so other devices see them too.
    const local = items.filter((i) => i.id !== "slack" && read(key(audience, i.id)) && !saved.includes(i.id)).map((i) => i.id);
    if (local.length) {
      const merged = [...saved, ...local];
      setSaved(merged);
      void supabase.auth.updateUser({ data: { tf_social: merged } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audience, review?.id, slack?.joined, saved.join(",")]);

  const mark = (id: string) => {
    if (id === "slack") return;
    try {
      localStorage.setItem(key(audience, id), "1");
    } catch {
      /* storage blocked */
    }
    setDone((d) => ({ ...d, [id]: true }));
    if (!saved.includes(id)) {
      const merged = [...saved, id];
      setSaved(merged);
      void supabase.auth.updateUser({ data: { tf_social: merged } });
    }
  };
  const [cardClosed, setCardClosed] = useState(() => read(key(audience, "good-standing-card-closed")));
  const count = items.filter((i) => done[i.id]).length;

  const allDone = slack !== null && count === items.length;
  if (allDone) {
    if (cardClosed) return null;
    return (
      <div className="flex items-center gap-3 rounded-xl border border-primary/40 bg-primary/5 p-3 sm:p-4">
        <BadgeCheck size={22} className="shrink-0 text-primary" />
        <p className="min-w-0 flex-1 text-sm">
          <span className="font-semibold">Thank you, you're in good standing with Tech Faculty.</span>{" "}
          <span className="text-muted-foreground">
            {audience === "talent" ? (
              <>
                Keep it up: join this week's challenge and win up to ₦5,000.{" "}
                <a href="/talent/leaderboard" className="font-medium text-link hover:underline">See the challenges</a>
              </>
            ) : (
              <>Watch our WhatsApp and Tech Faculty Work for new trainings and job openings, shared there first.</>
            )}
          </span>
        </p>
        <button
          type="button"
          aria-label="Close"
          onClick={() => {
            try {
              localStorage.setItem(key(audience, "good-standing-card-closed"), "1");
            } catch {
              /* storage blocked */
            }
            setCardClosed(true);
          }}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-accent"
        >
          <X size={16} />
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 font-semibold">
            <Megaphone size={18} className="text-primary" />
            {audience === "student" ? "Student checklist: sign in to Tech Faculty Work, follow and support Tech Faculty" : "Talent checklist: sign in to Tech Faculty Work, follow and support Tech Faculty"}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {audience === "student"
              ? "Every student does these to stay in good standing with us. We check from time to time."
              : "Every talent we work with does these to stay in good standing. We check from time to time."}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
          {count}/{items.length}
        </span>
      </div>
      <ul className="mt-3 space-y-1.5">
        {items.map((i) => (
          <li key={i.id}>
            <a
              href={i.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => mark(i.id)}
              className={cn(
                "flex min-h-[44px] items-center gap-3 rounded-lg border px-3 py-2 text-sm transition-colors hover:bg-accent",
                done[i.id] ? "border-primary/40 bg-primary/5" : "border-border",
              )}
            >
              <span
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                  done[i.id] ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40",
                )}
              >
                {done[i.id] && <Check size={12} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block">{i.label}</span>
                {i.note && <span className="block text-xs text-muted-foreground">{i.note}</span>}
              </span>
              <ExternalLink size={14} className="shrink-0 text-muted-foreground" />
            </a>
            {i.alt && (
              <a
                href={i.alt.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => mark(i.id)}
                className="ml-11 mt-1 inline-flex min-h-11 items-center text-xs font-medium text-link hover:underline"
              >
                {i.alt.label}
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default SocialTasks;
