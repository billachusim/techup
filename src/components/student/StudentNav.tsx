import { useEffect } from "react";
import { BadgeCheck, BookOpen, Gift, Home, User, Wallet } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { cn } from "@/lib/utils";

export type StudentTab = "home" | "courses" | "certificates" | "invite" | "profile";

export const STUDENT_TABS: { id: StudentTab; label: string; icon: LucideIcon }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "courses", label: "Courses", icon: BookOpen },
  { id: "certificates", label: "Certificates", icon: BadgeCheck },
  { id: "invite", label: "Invite", icon: Gift },
  { id: "profile", label: "Profile", icon: User },
];

export const isStudentTab = (v: string): v is StudentTab => STUDENT_TABS.some((t) => t.id === v);

/**
 * Student dashboard navigation, matching the talent area: a left sidebar on
 * desktop and a bottom tab bar on phones. Tabs switch views on /dashboard.
 */
const StudentNav = ({ tab, onSelect }: { tab: StudentTab; onSelect: (t: StudentTab) => void }) => {
  useEffect(() => {
    document.body.classList.add("has-talent-shell");
    return () => document.body.classList.remove("has-talent-shell");
  }, []);

  return (
    <>
      <aside
        aria-label="Student menu"
        className="fixed bottom-0 left-0 top-20 z-30 hidden w-60 flex-col border-r border-border bg-card/60 px-3 py-5 backdrop-blur lg:flex"
      >
        <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Learning</p>
        <ul className="space-y-0.5">
          {STUDENT_TABS.map((t) => {
            const active = t.id === tab;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => onSelect(t.id)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors",
                    active ? "bg-primary/15 font-semibold text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <t.icon size={18} className={active ? "text-primary" : ""} />
                  {t.label}
                </button>
              </li>
            );
          })}
        </ul>
        <Link
          to="/talent/dashboard"
          className="mt-auto flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/10 p-3 text-sm hover:bg-primary/15"
        >
          <Wallet size={18} className="mt-0.5 text-primary" />
          <span>
            <span className="block font-semibold">Start earning</span>
            <span className="block text-xs text-muted-foreground">Paid side hustles while you learn</span>
          </span>
        </Link>
      </aside>

      <nav
        aria-label="Student tabs"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {STUDENT_TABS.map((t) => {
            const active = t.id === tab;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => onSelect(t.id)}
                  aria-current={active ? "page" : undefined}
                  className={cn("flex min-h-12 w-full flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px]", active ? "font-semibold text-primary" : "text-muted-foreground")}
                >
                  <t.icon size={20} strokeWidth={active ? 2.4 : 1.8} />
                  {t.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
};

export default StudentNav;
