import { useEffect, useState } from "react";
import { Link, useLocation } from "@/lib/router-compat";
import logo from "@/assets/tech-faculty-logo.png";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Compass,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  ShieldCheck,
  ShoppingBag,
  Store,
  Wallet,
  GraduationCap,
} from "lucide-react";
import { useUser } from "@/contexts/UserContext";
import { useIsStaff } from "@/hooks/useIsStaff";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CurrencyToggle } from "@/components/CurrencyToggle";

const navGroups = [
  {
    label: "Earn",
    icon: Wallet,
    items: [
      {
        label: "Work with us (talent home)",
        description: "Paid tasks, weekly pay and the talent ladder",
        href: "/talent",
      },
      {
        label: "Paid tasks (side hustles)",
        description: "Small tasks, paid every week",
        href: "/side-hustles",
      },
      {
        label: "Full-time jobs",
        description: "Tech Faculty and partner company roles",
        href: "/careers",
      },
      {
        label: "Earning dashboard",
        description: "Your tasks, matches and projects",
        href: "/talent/dashboard",
      },
      { label: "My earnings", href: "/talent/earnings" },
      { label: "Leaderboard", href: "/talent/leaderboard" },
    ],
  },
  {
    label: "Programmes",
    icon: BookOpen,
    items: [
      {
        label: "Departments",
        description: "Explore our training courses",
        href: "/departments",
      },
      { label: "SIWES / IT placements", href: "/siwes" },
      { label: "Virtual SIWES (online IT)", href: "/virtual-siwes" },
      { label: "SIWES Success Kit", href: "/siwes-success-kit" },
      { label: "Pricing", description: "Plans and fees", href: "/#pricing" },
    ],
  },
  {
    label: "For businesses",
    icon: Store,
    items: [
      {
        label: "Register your business",
        description: "Get work done for less",
        href: "/business",
      },
      { label: "Browse services", description: "Pay-per-task services", href: "/services" },
      { label: "Starter packs", description: "One price bundles", href: "/services/bundles" },
    ],
  },
  {
    // Explore + Resources merged (Bill, 29 Nov 2026) so the header fits beside the logo.
    label: "Explore",
    icon: Compass,
    items: [
      { label: "Blog", href: "/blog" },
      { label: "Events", href: "/events" },
      { label: "Tech hubs directory", href: "/hubs" },
      { label: "Products", href: "/products" },
      { label: "Tech Store", href: "/tech-store" },
      { label: "Business partnerships", href: "/business-partnerships" },
      { label: "School collaborations", href: "/school-collaborations" },
      { label: "About us", href: "/about" },
    ],
  },
];

const dashboardLinks = [
  {
    label: "Earning dashboard",
    description: "Paid tasks, matches and earnings",
    href: "/talent/dashboard",
    icon: Wallet,
  },
  {
    label: "Learning dashboard",
    description: "Your courses and classes",
    href: "/dashboard",
    icon: GraduationCap,
  },
];

const directLinks = [
  { label: "Home", href: "/" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Locations", href: "/locations", icon: MapPin },
  { label: "About", href: "/about" },
];

const Header = () => {
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { isLoggedIn, logout } = useUser();
  // Only staff accounts see the Admin link; the admin pages check the role again.
  const { isStaff } = useIsStaff();

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          const scrollDifference = Math.abs(currentScrollY - lastScrollY);
          if (scrollDifference > 5) {
            if (currentScrollY > lastScrollY && currentScrollY > 100) {
              setIsVisible(false);
            } else if (currentScrollY < lastScrollY) {
              setIsVisible(true);
            }
            setLastScrollY(currentScrollY);
          }
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  const handleNavClick = (href: string) => {
    setMobileOpen(false);
    if (href.startsWith("/#")) {
      const id = href.replace("/#", "");
      if (location.pathname === "/") {
        const el = document.getElementById(id);
        el?.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  const handleSignUpClick = () => {
    setMobileOpen(false);
    if (location.pathname === "/") {
      const el = document.getElementById("get-started");
      el?.scrollIntoView({ behavior: "smooth" });
    } else {
      window.location.href = "/#get-started";
    }
  };

  const isActive = (href: string) => {
    if (href === "/") return location.pathname === "/";
    if (href.startsWith("/#")) return false;
    return (
      location.pathname === href || location.pathname.startsWith(`${href}/`)
    );
  };

  const isGroupActive = (items: Array<{ href: string }>) =>
    items.some((item) => isActive(item.href));

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b border-border bg-background/95 backdrop-blur-md transition-transform duration-300 ${
        isVisible ? "translate-y-0" : "-translate-y-full"
      }`}
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3">
          {/* Logo */}
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 sm:gap-2.5"
            aria-label="Tech Faculty home"
          >
            <img
              src={logo}
              alt=""
              width={36}
              height={36}
              decoding="async"
              className="h-8 w-8 shrink-0 sm:h-9 sm:w-9"
            />
            <div className="min-w-0">
              <div className="truncate text-sm font-bold leading-tight sm:text-base">
                Tech Faculty NG
              </div>
              <div className="truncate text-[9px] leading-tight text-muted-foreground sm:text-[10px]">
                Train, Certify and Employ
              </div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav
            className="hidden min-w-0 flex-1 items-center justify-end gap-1 min-[1320px]:flex"
            aria-label="Main navigation"
          >
            {navGroups.map((group) => (
              <DropdownMenu key={group.label}>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`gap-1 ${isGroupActive(group.items) ? "bg-muted font-semibold text-foreground" : "text-muted-foreground"}`}
                  >
                    {group.label} <ChevronDown className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-64 p-1.5">
                  {group.items.map((item) => (
                    <DropdownMenuItem key={item.href} asChild className="p-0">
                      <Link
                        to={item.href}
                        className={`flex w-full flex-col items-start rounded-sm px-3 py-2.5 ${isActive(item.href) ? "bg-muted font-semibold text-foreground" : ""}`}
                      >
                        <span>{item.label}</span>
                        {"description" in item && item.description ? (
                          <span className="text-xs font-normal text-muted-foreground">
                            {item.description}
                          </span>
                        ) : null}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ))}

            <Button
              asChild
              variant="ghost"
              size="sm"
              className={`gap-1.5 ${isActive("/locations") ? "bg-muted font-semibold text-foreground" : "text-muted-foreground"}`}
            >
              <Link to="/locations">
                <MapPin className="h-3.5 w-3.5" /> Locations
              </Link>
            </Button>

            <div className="ml-2 flex items-center gap-1 border-l border-border pl-3">
              <CurrencyToggle />
              {isLoggedIn ? (
                <>
                  {isStaff && (
                    <Button
                      asChild
                      size="sm"
                      variant="ghost"
                      className={`gap-1 ${isActive("/admin") ? "bg-muted font-semibold" : ""}`}
                    >
                      <Link to="/admin">
                        <ShieldCheck size={14} /> Admin
                      </Link>
                    </Button>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="sm" variant="ghost" className="gap-1">
                        <LayoutDashboard size={14} /> Dashboard{" "}
                        <ChevronDown className="h-3.5 w-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-60 p-1.5">
                      {dashboardLinks.map((d) => (
                        <DropdownMenuItem key={d.href} asChild className="p-0">
                          <Link
                            to={d.href}
                            className="flex w-full items-start gap-2.5 rounded-sm px-3 py-2.5"
                          >
                            <d.icon className="mt-0.5 h-4 w-4 text-primary" />
                            <span>
                              <span className="block font-medium">
                                {d.label}
                              </span>
                              <span className="block text-xs text-muted-foreground">
                                {d.description}
                              </span>
                            </span>
                          </Link>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={logout}
                    className="gap-1"
                    aria-label="Log out"
                  >
                    <span className="sr-only">Log Out</span>
                    <LogOut size={14} />
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  onClick={handleSignUpClick}
                  className="ml-1 h-10 gap-1 rounded-xl px-5"
                >
                  Sign Up Free <ArrowRight size={14} />
                </Button>
              )}
            </div>
          </nav>

          {/* Mobile Menu */}
          <div className="flex items-center gap-2 min-[1320px]:hidden">
            <CurrencyToggle />
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Open navigation menu"
                >
                  <Menu size={22} />
                  <span className="sr-only">Open navigation menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-[min(23rem,92vw)] gap-0 overflow-y-auto p-0"
              >
                <div className="border-b border-border px-5 pb-5 pt-14">
                  <SheetTitle className="text-lg font-bold tracking-tight">
                    Menu
                  </SheetTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Learn, explore and connect
                  </p>
                </div>
                <nav
                  className="flex flex-col gap-4 px-4 py-5 pb-8"
                  aria-label="Mobile navigation"
                >
                  <div className="grid grid-cols-2 gap-2">
                    {directLinks.map((link) => (
                      <Button
                        key={link.href}
                        asChild
                        variant={isActive(link.href) ? "secondary" : "outline"}
                        className="h-11 justify-start gap-2 rounded-xl"
                      >
                        <Link
                          to={link.href}
                          onClick={() => handleNavClick(link.href)}
                        >
                          {link.icon ? <link.icon className="h-4 w-4" /> : null}
                          {link.label}
                        </Link>
                      </Button>
                    ))}
                  </div>

                  {navGroups.map((group) => (
                    <div
                      key={group.label}
                      className="rounded-2xl border border-border bg-card p-2 shadow-sm"
                    >
                      <div className="mb-1.5 flex items-center gap-2 px-2 pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <group.icon className="h-3.5 w-3.5" />
                        <span>{group.label}</span>
                      </div>
                      <div className="space-y-0.5">
                        {group.items.map((item) => (
                          <Button
                            key={item.href}
                            asChild
                            variant="ghost"
                            className={`h-11 w-full justify-start rounded-xl px-3 ${isActive(item.href) ? "bg-muted font-semibold text-foreground" : "text-foreground"}`}
                          >
                            <Link
                              to={item.href}
                              onClick={() => setMobileOpen(false)}
                            >
                              {item.label === "Tech Store" ? (
                                <ShoppingBag className="h-4 w-4" />
                              ) : null}
                              {item.label}
                            </Link>
                          </Button>
                        ))}
                      </div>
                    </div>
                  ))}

                  {isLoggedIn ? (
                    <div className="space-y-2 border-t border-border pt-4">
                      {isStaff && (
                        <Button
                          asChild
                          variant="outline"
                          className="w-full justify-start gap-2"
                        >
                          <Link
                            to="/admin"
                            onClick={() => setMobileOpen(false)}
                          >
                            <ShieldCheck size={16} /> Admin
                          </Link>
                        </Button>
                      )}
                      {dashboardLinks.map((d) => (
                        <Button
                          key={d.href}
                          asChild
                          variant="outline"
                          className="w-full justify-start gap-2"
                        >
                          <Link
                            to={d.href}
                            onClick={() => setMobileOpen(false)}
                          >
                            <d.icon size={16} /> {d.label}
                          </Link>
                        </Button>
                      ))}
                      <Button
                        variant="outline"
                        onClick={() => {
                          setMobileOpen(false);
                          logout();
                        }}
                        className="w-full gap-1"
                      >
                        Log Out <LogOut size={14} />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      onClick={handleSignUpClick}
                      className="h-12 w-full gap-1 rounded-xl text-base"
                    >
                      Sign Up Free <ArrowRight size={16} />
                    </Button>
                  )}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
