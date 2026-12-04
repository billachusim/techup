import { notifyMarketplaceEvent } from "@/lib/marketplace-emails.functions";
import LeaderboardLink from "@/components/talent/LeaderboardLink";
import TalentBoard from "@/components/TalentBoard";
import { getServiceCategory } from "@/data/services";
import { Link, useNavigate, useParams } from "@/lib/router-compat";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  MapPin,
  Wallet,
  Users,
  CalendarClock,
  ArrowLeft,
  MessageCircle,
  Users2,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/contexts/UserContext";
import TalentNav from "@/components/talent/TalentNav";
import {
  Breadcrumbs,
  PUBLIC_CARD,
  PUBLIC_CONTAINER,
  PUBLIC_SECTION,
  PublicSectionHeading,
} from "@/components/public/PublicLayout";
import {
  applyWhatsAppMessage,
  closeWhatsAppTab,
  prepareWhatsAppTab,
  sendToWhatsApp,
  displayRoleTitle,
  EMPLOYMENT_LABEL,
  SENIORITY_LABEL,
  fetchProjectGroupUrl,
  fetchRoleBySlug,
  formatBudget,
  openingsLabel,
  projectManagerUrl,
  roleBadges,
  roleLocationLabel,
  hiringStepsText,
} from "@/lib/talent";

const TalentRoleDetail = () => {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const { isLoggedIn } = useUser();
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data: role, isLoading } = useQuery({
    queryKey: ["talent-role", slug],
    queryFn: () => fetchRoleBySlug(slug),
    enabled: Boolean(slug),
  });

  const { data: mine } = useQuery({
    queryKey: ["talent-role-mine", role?.id, isLoggedIn],
    enabled: Boolean(role?.id) && isLoggedIn,
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user || !role) return null;
      const { data: profile } = await supabase
        .from("talent_profiles")
        .select("id, full_name")
        .eq("user_id", auth.user.id)
        .maybeSingle();
      if (!profile)
        return {
          profile: null,
          matched: false,
          applied: false,
          groupUrl: null as string | null,
        };
      const [{ data: match }, { data: application }, groupUrl] =
        await Promise.all([
          supabase
            .from("role_matches")
            .select("id, status")
            .eq("role_id", role.id)
            .eq("talent_profile_id", profile.id)
            .maybeSingle(),
          supabase
            .from("talent_applications")
            .select("id")
            .eq("role_id", role.id)
            .eq("talent_profile_id", profile.id)
            .maybeSingle(),
          fetchProjectGroupUrl(role.id),
        ]);
      return {
        profile,
        matched: Boolean(
          match &&
          ["approved", "accepted", "assessment", "interview", "hired"].includes(
            match.status,
          ),
        ),
        applied: Boolean(application),
        groupUrl,
      };
    },
  });

  const apply = async () => {
    if (!role) return;
    if (!isLoggedIn) {
      navigate(`/login?next=/talent/roles/${slug}`);
      return;
    }
    setSubmitting(true);
    // Opened during the click so pop-up blockers allow it; pointed at WhatsApp after saving.
    const waTab = prepareWhatsAppTab();
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Please sign in again.");
      const { data: profile } = await supabase
        .from("talent_profiles")
        .select("id, full_name")
        .eq("user_id", auth.user.id)
        .maybeSingle();
      if (!profile) {
        closeWhatsAppTab(waTab);
        toast({
          title: "Create your profile first",
          description:
            "We need your skills and CV before we can send your application.",
        });
        navigate(`/talent/profile?next=/talent/roles/${slug}`);
        return;
      }
      const { data: inserted, error } = await supabase
        .from("talent_applications")
        .insert({
          role_id: role.id,
          talent_profile_id: profile.id,
          message: message.trim() || null,
        })
        .select("id")
        .single();
      if (error) {
        if (
          error.code === "23505" ||
          error.code === "23514" ||
          error.message.includes("duplicate")
        ) {
          closeWhatsAppTab(waTab);
          toast({
            title: "Already applied",
            description: "You have applied to this role already.",
          });
          return;
        }
        throw error;
      }
      if (inserted?.id)
        notifyMarketplaceEvent({
          data: { event: "application_submitted", id: inserted.id },
        }).catch(() => {});
      sendToWhatsApp(
        waTab,
        applyWhatsAppMessage({
          roleTitle: role.title,
          slug: role.slug,
          name: profile.full_name,
        }),
      );
      toast({
        title: "Application sent",
        description:
          "Your free entry task is on your dashboard and comes to you on Tech Faculty Work. The WhatsApp message is optional, for questions.",
      });
      setMessage("");
      navigate("/talent/dashboard");
    } catch (err) {
      closeWhatsAppTab(waTab);
      toast({
        title: "Could not send your application",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto max-w-3xl px-4 pt-28">
          <div className="h-64 animate-pulse rounded-lg border border-border bg-card" />
        </main>
      </div>
    );
  }

  if (!role || role.status !== "published") {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto max-w-3xl px-4 pt-28 pb-20 text-center">
          <h1 className="mb-3 text-2xl font-bold">
            This role is no longer open
          </h1>
          <p className="mb-6 text-muted-foreground">
            It may have been filled or closed.
          </p>
          <Link to="/talent">
            <Button>See open roles</Button>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const canonical = `https://techfaculty.ng/talent/roles/${role.slug}`;
  const sideHustleFamily = role.slug.startsWith("side-hustles-")
    ? getServiceCategory(role.slug.slice("side-hustles-".length))
    : undefined;

  return (
    <div className="min-h-screen bg-background">
      <>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "JobPosting",
            title: role.title,
            description: role.description,
            datePosted: role.created_at.slice(0, 10),
            employmentType:
              role.employment_type === "internship"
                ? "INTERN"
                : role.employment_type === "contract"
                  ? "CONTRACTOR"
                  : role.employment_type === "part_time"
                    ? "PART_TIME"
                    : "FULL_TIME",
            hiringOrganization: {
              "@type": "Organization",
              name: role.company,
              sameAs: "https://techfaculty.ng",
            },
            jobLocation: {
              "@type": "Place",
              address: {
                "@type": "PostalAddress",
                addressLocality: role.city ?? "Nnewi",
                addressRegion: role.city === "Lagos" ? "Lagos" : "Anambra",
                addressCountry:
                  role.country === "Nigeria" ? "NG" : role.country,
              },
            },
            ...(role.is_remote
              ? {
                  jobLocationType: "TELECOMMUTE",
                  applicantLocationRequirements: {
                    "@type": "Country",
                    name: role.country,
                  },
                }
              : {}),
            ...(role.budget_min && role.budget_max
              ? {
                  baseSalary: {
                    "@type": "MonetaryAmount",
                    currency: role.budget_currency,
                    value: {
                      "@type": "QuantitativeValue",
                      minValue: Number(role.budget_min),
                      maxValue: Number(role.budget_max),
                      unitText: role.budget_unit,
                    },
                  },
                }
              : {}),
            ...(role.apply_deadline
              ? { validThrough: role.apply_deadline }
              : {}),
            totalJobOpenings: role.openings,
            directApply: true,
            identifier: {
              "@type": "PropertyValue",
              name: role.company,
              value: role.slug,
            },
            ...(role.category ? { occupationalCategory: role.category } : {}),
          })}
        </script>
      </>
      <Header />

      <main className="pt-20">
        <TalentNav />
        <article
          className={`${PUBLIC_CONTAINER} max-w-4xl pb-16 pt-6 sm:pb-20 sm:pt-10`}
        >
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Careers", href: "/careers" },
              { label: displayRoleTitle(role.title, role.slug) },
            ]}
          />
          <Link
            to="/careers"
            className="mb-5 inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-link"
          >
            <ArrowLeft size={14} /> All open roles
          </Link>

          <header className={`${PUBLIC_CARD} p-5 sm:p-8`}>
            <div className="mb-5 flex flex-wrap gap-1.5">
              {roleBadges(role).map((badge) => (
                <Badge
                  key={badge}
                  variant={
                    badge === "Paid training" || badge === "New"
                      ? "default"
                      : "secondary"
                  }
                  className="px-3 py-1"
                >
                  {badge}
                </Badge>
              ))}
            </div>
            <h1 className="text-balance text-3xl font-extrabold tracking-tight sm:text-4xl">
              {displayRoleTitle(role.title, role.slug)}
            </h1>
            <p className="mt-3 text-muted-foreground">{role.company}</p>
            <div className="mt-5">
              <LeaderboardLink label="See who is working and getting paid on the Talent leaderboard" />
            </div>
            <div className="mt-6 grid grid-cols-1 gap-3 border-t border-border pt-5 text-sm text-muted-foreground sm:grid-cols-2">
              <p className="flex items-center gap-2">
                <MapPin size={15} className="shrink-0 text-link" />{" "}
                {roleLocationLabel(role)}
              </p>
              <p className="flex items-center gap-2">
                <Wallet size={15} className="shrink-0 text-link" />{" "}
                {formatBudget(role)}
              </p>
              <p className="flex items-center gap-2">
                <Users size={15} className="shrink-0 text-link" />{" "}
                {openingsLabel(role.openings)} ·{" "}
                {SENIORITY_LABEL[role.seniority] ?? role.seniority}
              </p>
              <p className="flex items-center gap-2">
                <CalendarClock size={15} className="shrink-0 text-link" />{" "}
                {EMPLOYMENT_LABEL[role.employment_type] ?? role.employment_type}
              </p>
            </div>
          </header>

          <section className={`${PUBLIC_SECTION} space-y-10 pb-0`}>
            <div>
              <PublicSectionHeading title="About this role" align="left" />
              <p className="whitespace-pre-line leading-8 text-muted-foreground">
                {role.description}
              </p>
            </div>

            {role.responsibilities.length > 0 && (
              <div>
                <PublicSectionHeading title="What you will do" align="left" />
                <ul className="list-disc space-y-2 pl-5 leading-relaxed text-muted-foreground">
                  {role.responsibilities.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {role.required_skills.length > 0 && (
              <div>
                <PublicSectionHeading title="Skills we look for" align="left" />
                <div className="flex flex-wrap gap-2">
                  {role.required_skills.map((s) => (
                    <Badge
                      key={s}
                      variant="outline"
                      className="px-3 py-1.5 text-sm text-muted-foreground"
                    >
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div>
              <PublicSectionHeading title="Hiring steps" align="left" />
              <p className="leading-relaxed text-muted-foreground">
                {hiringStepsText(role)}
              </p>
            </div>

            {role.nice_to_have.length > 0 && (
              <div>
                <PublicSectionHeading title="Nice to have" align="left" />
                <ul className="list-disc space-y-2 pl-5 leading-relaxed text-muted-foreground">
                  {role.nice_to_have.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {sideHustleFamily && (
            <div className="my-12">
              <TalentBoard variant="filtered" filter={`family:${sideHustleFamily.slug}`} />
            </div>
          )}

          {mine?.matched && (
            <section className="mt-12 rounded-2xl border border-primary/40 bg-primary/5 p-5 shadow-sm sm:p-8">
              <h2 className="text-xl font-semibold tracking-tight">
                You have been matched to this role
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {role.selection_process === "direct" || !role.selection_process
                  ? "You'll get a free entry task, sent to you on Tech Faculty Work the same day you join (no rush, do it at your own pace), then paid tasks."
                  : "Watch your email for the assessment or interview link."}{" "}
                If you have not heard from us by the end of the day, message the
                project manager yourself.
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {mine.groupUrl && (
                  <Button asChild className="h-12 rounded-xl">
                    <a
                      href={mine.groupUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Users2 size={16} /> Join the project group
                    </a>
                  </Button>
                )}
                <Button
                  asChild
                  variant="outline"
                  className="h-12 rounded-xl bg-background"
                >
                  <a
                    href={projectManagerUrl(
                      role.title,
                      mine.profile?.full_name,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle size={16} /> Reach out to the project manager
                  </a>
                </Button>
              </div>
            </section>
          )}

          <section className={`${PUBLIC_CARD} mt-12 p-5 sm:p-8`}>
            <h2 className="text-xl font-semibold tracking-tight">
              {role.applications_closed && !mine?.applied
                ? "Applications are closed"
                : "Apply with your talent profile"}
            </h2>
            {role.applications_closed && !mine?.applied ? (
              <>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  This project has already selected its team. Keep your profile
                  complete and you will be matched to the next one.
                </p>
                <Link to="/careers" className="mt-4 inline-block">
                  <Button variant="outline" className="h-11 rounded-xl">
                    See other open roles
                  </Button>
                </Link>
              </>
            ) : mine?.applied ? (
              <>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  You have already applied to this role. Track it on your
                  dashboard.
                </p>
                <Link to="/talent/dashboard" className="mt-4 inline-block">
                  <Button variant="outline" className="h-11 rounded-xl">
                    Go to my dashboard
                  </Button>
                </Link>
              </>
            ) : isLoggedIn && mine?.profile ? (
              <>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  One click sends your profile, skills and CV to the hiring
                  team. No forms.
                </p>
                <Button
                  className="mt-5 h-12 w-full rounded-xl sm:w-auto"
                  onClick={apply}
                  disabled={submitting}
                >
                  {submitting ? "Sending…" : "Apply with my Faculty profile"}
                </Button>
                <details className="mt-5 rounded-xl border border-border bg-background p-4">
                  <summary className="min-h-8 cursor-pointer text-sm text-muted-foreground">
                    Add a short note (optional)
                  </summary>
                  <Textarea
                    className="mt-3"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value.slice(0, 1000))}
                    placeholder="Why you are a good fit"
                  />
                </details>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {isLoggedIn
                    ? "Build your talent profile once and applying becomes one click, here and on every other role."
                    : "Sign in with your Faculty account and applying takes one click."}
                </p>
                <Button
                  className="mt-5 h-12 w-full rounded-xl sm:w-auto"
                  onClick={apply}
                  disabled={submitting}
                >
                  {isLoggedIn ? "Build my profile" : "Sign in and apply"}
                </Button>
              </>
            )}
          </section>
        </article>
      </main>
      <Footer />
    </div>
  );
};

export default TalentRoleDetail;
