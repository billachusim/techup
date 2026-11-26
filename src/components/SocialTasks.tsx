import { useEffect, useState } from "react";
import { Check, ExternalLink, Megaphone } from "lucide-react";
import { GOOGLE_WRITE_REVIEW_URL } from "@/data/googleReviews";
import { cn } from "@/lib/utils";

/**
 * "Support Tech Faculty" checklist (Bill, 26 Nov 2026): shown to every talent we pay and to
 * every student. Follows, likes and shares are simple social tasks; the review is a free,
 * honest ask (never paid, never "5 stars only") so our Google profiles stay safe.
 * Students: following is a standing requirement; the review appears midway through the programme.
 */
type Item = { id: string; label: string; href: string; note?: string };

const FOLLOW: Item[] = [
  { id: "fb", label: "Follow and like Tech Faculty on Facebook", href: "https://facebook.com/TechFacultyNG" },
  { id: "x", label: "Follow Tech Faculty on X", href: "https://x.com/TechFacultyNG" },
  { id: "li", label: "Follow Tech Faculty on LinkedIn", href: "https://www.linkedin.com/company/techfaculty" },
];

const SHARE: Item = {
  id: "status",
  label: "Share techfaculty.ng on your WhatsApp status",
  href: `https://wa.me/?text=${encodeURIComponent("Learn a tech skill or earn from paid tasks with Tech Faculty: https://techfaculty.ng")}`,
};

const REVIEW: Item = {
  id: "review",
  label: "Leave an honest Google review",
  href: GOOGLE_WRITE_REVIEW_URL,
  note: "Free and optional. Say what you really think, good or bad.",
};

const key = (audience: string, id: string) => `tf-social:${audience}:${id}`;
const read = (k: string) => {
  try {
    return localStorage.getItem(k) === "1";
  } catch {
    return false;
  }
};

const SocialTasks = ({ audience, showReview = true }: { audience: "talent" | "student"; showReview?: boolean }) => {
  const items = [...FOLLOW, SHARE, ...(showReview ? [REVIEW] : [])];
  const [done, setDone] = useState<Record<string, boolean>>({});
  useEffect(() => {
    setDone(Object.fromEntries(items.map((i) => [i.id, read(key(audience, i.id))])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audience, showReview]);

  const mark = (id: string) => {
    try {
      localStorage.setItem(key(audience, id), "1");
    } catch {
      /* storage blocked */
    }
    setDone((d) => ({ ...d, [id]: true }));
  };
  const count = items.filter((i) => done[i.id]).length;

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 font-semibold">
            <Megaphone size={18} className="text-primary" />
            {audience === "student" ? "Student checklist: follow Tech Faculty" : "Support Tech Faculty"}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {audience === "student"
              ? "Every student follows our pages so you never miss class news, jobs and paid tasks."
              : "Quick social tasks. Optional, but they help more Nigerians find the work you do."}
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
          </li>
        ))}
      </ul>
    </div>
  );
};

export default SocialTasks;
