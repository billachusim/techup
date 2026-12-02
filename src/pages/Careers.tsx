import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@/lib/router-compat";
import { useQuery } from "@tanstack/react-query";
import {
  BriefcaseBusiness,
  Search,
  Sparkles,
  UserRoundSearch,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TalentBoard from "@/components/TalentBoard";
import { CareersPlatformLinks, CareersSideHustles } from "@/components/careers/CareersSideHustles";
import RoleCard from "@/components/talent/RoleCard";
import TalentNav from "@/components/talent/TalentNav";
import { Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Breadcrumbs,
  PUBLIC_CARD,
  PUBLIC_CONTAINER,
  PUBLIC_SECTION,
  PublicHero,
  PublicSectionHeading,
} from "@/components/public/PublicLayout";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUser } from "@/contexts/UserContext";
import {
  EMPLOYMENT_LABEL,
  fetchPublishedRoles,
  payRank,
  roleLocationLabel, isSideHustleRole } from "@/lib/talent";

const steps = [
  {
    icon: UserRoundSearch,
    title: "Build one profile",
    body: "Add your skills, CV, availability and preferred rate once, then keep improving your profile.",
  },
  {
    icon: Sparkles,
    title: "Earn while you wait",
    body: "Do paid tasks from your phone while we look for the right role for you. Your first paid task is paid within 48 hours of approval, then every Friday.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Get matched to full-time roles",
    body: "When Tech Faculty or a partner company is hiring, we review matches by hand and share the roles that fit you.",
  },
];

const Careers = () => {
  // Old shared links (/careers#leaderboard) now open the leaderboard page.
  const navigate = useNavigate();
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.location.hash === "#leaderboard"
    )
      navigate("/talent/leaderboard", { replace: true });
  }, [navigate]);
  const { isLoggedIn, facultyId, userData } = useUser();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [workplace, setWorkplace] = useState("all");
  const [category, setCategory] = useState("all");
  const { data: roles = [], isLoading } = useQuery({
    queryKey: ["talent-roles-careers", "jobs-only"],
    // Bill, 2 Dec 2026: real Tech Faculty jobs only; side hustles live on /side-hustles.
    queryFn: () => fetchPublishedRoles().then((list) => list.filter((role) => !isSideHustleRole(role.slug))),
    staleTime: 1000 * 60 * 10,
  });

  const types = useMemo(
    () => Array.from(new Set(roles.map((role) => role.employment_type))).sort(),
    [roles],
  );
  const categories = useMemo(
    () =>
      Array.from(
        new Set(roles.map((role) => role.category).filter(Boolean) as string[]),
      ).sort(),
    [roles],
  );
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    // Best-paying roles first (Bill, 26 Nov 2026); filters still apply.
    const byPay = [...roles].sort((a, b) => payRank(b) - payRank(a));
    return byPay.filter((role) => {
      if (type !== "all" && role.employment_type !== type) return false;
      if (category !== "all" && role.category !== category) return false;
      if (workplace === "remote" && !role.is_remote) return false;
      if (workplace === "onsite" && role.is_remote) return false;
      if (!query) return true;
      return `${role.title} ${role.company} ${role.summary} ${role.description} ${role.category ?? ""} ${role.required_skills.join(" ")} ${roleLocationLabel(role)}`
        .toLowerCase()
        .includes(query);
    });
  }, [roles, search, type, workplace, category]);
  const totalOpenings = useMemo(
    () => filtered.reduce((sum, role) => sum + (role.openings ?? 1), 0),
    [filtered],
  );

  const joinHref = isLoggedIn
    ? "/talent/profile"
    : "/login?next=/talent/profile";
  const itemList = filtered.map((role, index) => ({
    "@type": "ListItem",
    position: index + 1,
    url: `https://techfaculty.ng/talent/roles/${role.slug}`,
    name: `${role.title} at ${role.company}`,
  }));

  return (
    <div className="min-h-screen bg-background">
      <>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "Tech Faculty Careers and Talent Marketplace",
            description:
              "Full-time roles at Tech Faculty and partner companies, with paid weekly tasks while you wait.",
            url: "https://techfaculty.ng/careers",
            mainEntity: {
              "@type": "ItemList",
              numberOfItems: itemList.length,
              itemListElement: itemList,
            },
          })}
        </script>
      </>
      <Header />
      <main className="pt-20">
        <TalentNav />
        <section className={`${PUBLIC_CONTAINER} pb-16 pt-6 sm:pb-20 sm:pt-10`}>
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Careers" }]}
          />
          <PublicHero
            eyebrow={
              <Badge variant="secondary" className="px-3 py-1">
                Tech Faculty Talent
              </Badge>
            }
            title={
              <>
                Full-time roles.{" "}
                <span className="text-gradient">Weekly pay while you wait.</span>
              </>
            }
            description="Jobs at Tech Faculty and at partner companies hiring full-time. Proper roles take time, so while you wait, take on paid tasks that pay weekly, starting with a free entry task. We never charge you to join, to get tasks or to withdraw your pay."
          >
            <div className="mx-auto mt-8 grid max-w-xl gap-3 sm:grid-cols-2">
              <Button asChild size="lg" className="h-12 w-full rounded-xl">
                <Link to={joinHref}>
                  {isLoggedIn ? "Enter talent portal" : "Join as talent"}
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 w-full rounded-xl bg-background"
              >
                <Link to="/talent">See paid tasks and weekly pay</Link>
              </Button>
            </div>
            {isLoggedIn && (
              <div className="mx-auto mt-6 max-w-md rounded-2xl border border-border bg-background p-4 text-left text-sm">
                {userData?.name ? (
                  <p className="font-medium">Signed in as {userData.name}</p>
                ) : (
                  <p className="font-medium">You are signed in</p>
                )}
                {facultyId ? (
                  <p className="mt-1 text-muted-foreground">
                    Your Faculty ID:{" "}
                    <span className="font-mono font-semibold text-foreground">
                      {facultyId}
                    </span>
                  </p>
                ) : (
                  <p className="mt-1 text-muted-foreground">
                    No Faculty ID needed to apply. You get one when you enrol in
                    a programme, or the moment your talent profile is 100%
                    complete.
                  </p>
                )}
              </div>
            )}
          </PublicHero>
        </section>

        <TalentBoard variant="strip" />

        <section className="border-y border-border bg-muted/30 py-16 sm:py-20">
          <div
            className={`${PUBLIC_CONTAINER} grid auto-rows-fr gap-4 md:grid-cols-3`}
          >
            {steps.map((step, index) => (
              <div key={step.title} className={`${PUBLIC_CARD} h-full p-6`}>
                <div className="mb-5 flex h-9 min-w-9 items-center justify-center rounded-full bg-secondary px-3 text-xs font-bold text-link">
                  <step.icon size={16} className="mr-1.5" /> Step {index + 1}
                </div>
                <h2 className="text-lg font-semibold tracking-tight">
                  {step.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className={`${PUBLIC_CONTAINER} pt-8`}>
          <div>
            <Link
              to="/talent/leaderboard"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-link"
            >
              <span className="flex items-center gap-3">
                <Trophy className="text-primary" size={28} />
                <span>
                  <span className="block font-semibold">
                    Talent leaderboard
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    See who is working and getting paid, the ladder and this
                    month's rewards.
                  </span>
                </span>
              </span>
              <span className="text-sm font-medium text-link">
                Open the leaderboard
              </span>
            </Link>
          </div>
        </section>

        <section
          className={PUBLIC_SECTION}
          aria-labelledby="open-roles-heading"
        >
          <div className={PUBLIC_CONTAINER}>
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <PublicSectionHeading
                id="open-roles-heading"
                title="Open roles"
                description="Full-time and contract roles at Tech Faculty and partner companies."
                align="left"
              />
              {filtered.length > 0 && <span className="text-sm text-muted-foreground">
                {filtered.length} {filtered.length === 1 ? "role" : "roles"} ·{" "}
                {totalOpenings} {totalOpenings === 1 ? "opening" : "openings"}
              </span>}
            </div>

            <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_11rem_11rem_11rem]">
              <div className="relative">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  size={16}
                />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search role, skill, company or location"
                  className="h-12 rounded-xl bg-card pl-10 shadow-sm"
                  aria-label="Search open roles"
                />
              </div>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger aria-label="Filter by category">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger aria-label="Filter by role type">
                  <SelectValue placeholder="Role type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All role types</SelectItem>
                  {types.map((item) => (
                    <SelectItem key={item} value={item}>
                      {EMPLOYMENT_LABEL[item] ?? item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={workplace} onValueChange={setWorkplace}>
                <SelectTrigger aria-label="Filter by workplace">
                  <SelectValue placeholder="Workplace" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any workplace</SelectItem>
                  <SelectItem value="remote">Remote friendly</SelectItem>
                  <SelectItem value="onsite">On-site</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {isLoading ? (
              <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-64 animate-pulse rounded-2xl border border-border bg-card"
                  />
                ))}
              </div>
            ) : filtered.length ? (
              <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((role) => (
                  <RoleCard key={role.id} role={role} />
                ))}
              </div>
            ) : (
              <div className={`${PUBLIC_CARD} p-10 text-center`}>
                <p className="text-muted-foreground">
                  {roles.length
                    ? "No roles match those filters right now."
                    : "No full-time openings right now. New roles are shared with talents first, so build your profile and start earning from paid tasks while you wait."}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <Link to="/talent">
                    <Button>Start earning from paid tasks</Button>
                  </Link>
                  <Link to={joinHref}>
                    <Button variant="outline">Complete my profile for future matches</Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="border-t border-border bg-muted/30 py-12 sm:py-16">
          <div className={PUBLIC_CONTAINER}>
            <CareersSideHustles />
          </div>
        </section>

        <section className="border-t border-border py-10">
          <div className={PUBLIC_CONTAINER}>
            <CareersPlatformLinks />
          </div>
        </section>

        <section className="border-t border-border px-4 py-6">
          <p className="text-center text-sm text-muted-foreground">
            Are you a company hiring?{" "}
            <Link to="/hire" className="font-medium text-link hover:underline">
              Hire talent for your business
            </Link>
            . Looking for work now?{" "}
            <Link to="/talent" className="font-medium text-link hover:underline">
              Start with paid tasks
            </Link>
            .
          </p>
        </section>

      </main>
      <Footer />
    </div>
  );
};

export default Careers;
