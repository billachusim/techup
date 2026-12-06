import { useEffect } from "react";
import { ClipboardCheck, Compass, Gift, Home, Trophy, User, Users, Wallet, Shield } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link, useLocation } from "@/lib/router-compat";
import { useIsStaff } from "@/hooks/useIsStaff";
import { useUser } from "@/contexts/UserContext";
import { cn } from "@/lib/utils";

type NavItem = { to: string; label: string; icon: LucideIcon };

const isActive = (pathname: string, rawHash: string, to: string) => {
  const hash = rawHash.replace(/^#/, "");
  const [path, frag] = to.split("#");
  const clean = path.split("?")[0];
  if (frag) return pathname === clean && hash === frag;
  return pathname === clean;
};

/**
 * Talent marketplace navigation.
 * Signed out: a simple scrollable strip under the header.
 * Signed in: an app layout, with a left sidebar on desktop and a bottom tab bar on
 * phones (Explore, Home, Earnings, Leaderboard, Profile). Extra links stay in a small
 * strip at the top on phones.
 */
const TalentNav = () => {
  const { pathname, hash } = useLocation();
  const { isLoggedIn } = useUser();
  const { isStaff } = useIsStaff();

  const primary: NavItem[] = [
    { to: "/careers", label: "Explore", icon: Compass },
    { to: "/talent/dashboard", label: "Home", icon: Home },
    { to: "/talent/earnings", label: "Earnings", icon: Wallet },
    { to: "/talent/leaderboard", label: "Leaderboard", icon: Trophy },
    { to: "/talent/profile", label: "Profile", icon: User },
  ];
  const secondary: NavItem[] = [
    { to: "/talent/referrals", label: "Referrals", icon: Gift },
    { to: "/talent/pool", label: "Talent directory", icon: Users },
    { to: "/talent/reviews", label: "Reviews", icon: ClipboardCheck },
  ];
  if (isStaff) secondary.push({ to: "/admin/talent", label: "Admin", icon: Shield });

  // Make room for the sidebar / tab bar on every talent page without changing each page.
  useEffect(() => {
    if (!isLoggedIn) return;
    document.body.classList.add("has-talent-shell");
    return () => document.body.classList.remove("has-talent-shell");
  }, [isLoggedIn]);

  if (!isLoggedIn) {
    const items = [
      { to: "/careers", label: "Open roles" },
      { to: "/talent/pool", label: "Talent directory" },
      { to: "/talent/leaderboard", label: "Leaderboard" },
      { to: "/hire", label: "For companies" },
      { to: "/login?next=/talent/profile", label: "Join as talent" },
    ];
    return (
      <nav aria-label="Talent marketplace" className="border-b border-border bg-card/40">
        <div className="container mx-auto max-w-6xl px-4">
          <ul className="-mx-1 flex items-center gap-1 overflow-x-auto py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {items.map((item) => {
              const active = isActive(pathname, hash ?? "", item.to);
              return (
                <li key={item.to} className="shrink-0">
                  <Link
                    to={item.to}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "block rounded-full px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                      active ? "bg-primary text-primary-foreground font-medium" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    );
  }

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        aria-label="Talent menu"
        className="fixed bottom-0 left-0 top-20 z-30 hidden w-60 flex-col border-r border-border bg-card/60 px-3 py-5 backdrop-blur lg:flex"
      >
        <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Talent</p>
        <ul className="space-y-0.5">
          {primary.map((item) => (
            <SideLink key={item.to} item={item} active={isActive(pathname, hash ?? "", item.to)} />
          ))}
        </ul>
        <div className="my-4 border-t border-border" />
        <ul className="space-y-0.5">
          {secondary.map((item) => (
            <SideLink key={item.to} item={item} active={isActive(pathname, hash ?? "", item.to)} />
          ))}
        </ul>
        <Link
          to="/side-hustles"
          className="mt-auto rounded-xl border border-primary/30 bg-primary/10 p-3 text-sm hover:bg-primary/15"
        >
          <span className="font-semibold">Find paid tasks</span>
          <span className="block text-xs text-muted-foreground">Side hustles open now</span>
        </Link>
      </aside>

      {/* Phone: secondary links strip */}
      <nav aria-label="More talent links" className="border-b border-border bg-card/40 lg:hidden">
        <ul className="flex items-center gap-1 overflow-x-auto px-4 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {secondary.map((item) => {
            const active = isActive(pathname, hash ?? "", item.to);
            return (
              <li key={item.to} className="shrink-0">
                <Link
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm",
                    active ? "bg-primary text-primary-foreground font-medium" : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  <item.icon size={14} /> {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Phone: bottom tab bar */}
      <nav
        aria-label="Talent tabs"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {primary.map((item) => {
            const active = isActive(pathname, hash ?? "", item.to);
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-12 w-full flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px]",
                    active ? "font-semibold text-primary" : "text-muted-foreground",
                  )}
                >
                  <item.icon size={20} strokeWidth={active ? 2.4 : 1.8} />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
};

const SideLink = ({ item, active }: { item: NavItem; active: boolean }) => (
  <li>
    <Link
      to={item.to}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors",
        active ? "bg-primary/15 font-semibold text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <item.icon size={18} className={active ? "text-primary" : ""} />
      {item.label}
    </Link>
  </li>
);

export default TalentNav;
