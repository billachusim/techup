import { DashboardSkeleton } from "@/components/PageSkeletons";
import { notifyMarketplaceEvent } from "@/lib/marketplace-emails.functions";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "@/lib/router-compat";
import { Sparkles, Briefcase, Pencil, ShieldCheck, Users2, MessageCircle, Wallet, Eye, ArrowLeft, Gift } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TalentNav from "@/components/talent/TalentNav";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { applyWhatsAppMessage, talentIdFor, talentWhatsAppUrl, displayRoleTitle,
  APPLICATION_STATUS_LABEL,
  MATCH_STATUS_LABEL,
  fetchProjectGroupUrl,
  formatBudget,
  projectManagerUrl,
  workTrialText,
  type TalentEngagement,
  type TalentProfile,
} from "@/lib/talent";

import { SLACK_LINK } from "@/data/coursePrograms";
import JoinSlackCard from "@/components/talent/JoinSlackCard";
const SocialTasks = lazy(() => import("@/components/SocialTasks"));
const TalentTasks = lazy(() => import("@/components/talent/TalentTasks"));
const ProjectWorkspace = lazy(() => import("@/components/talent/ProjectWorkspace"));

const MATCHED_STATUSES = ["approved", "accepted", "trial", "assessment", "interview", "hired"];

type MatchRow = {
  id: string;
  score: number;
  reason: string | null;
  status: string;
  role_id: string;
  trial_due_at: string | null;
  talent_roles: {
    slug: string; title: string; company: string; summary: string;
    budget_min: number | null; budget_max: number | null; budget_currency: string; budget_unit: string;
    work_trial_works: number; work_trial_days: number; trial_brief: string | null;
  } | null;
};

type ApplicationRow = {
  id: string;
  role_id: string;
  status: string;
  created_at: string;
  talent_roles: { slug: string; title: string; company: string } | null;
};

const TalentDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<TalentProfile | null>(null);
  // ?welcome=1 after a first profile save: next steps (Slack + free entry task) at the top.
  const welcome = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("welcome") === "1";
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [engagements, setEngagements] = useState<(TalentEngagement & { talent_roles: { title: string } | null })[]>([]);
  const [groupUrls, setGroupUrls] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      navigate("/login?next=/talent/dashboard", { replace: true });
      return;
    }
    let p = (await supabase.from("talent_profiles").select("*").eq("user_id", auth.user.id).maybeSingle()).data;

    // People we added to the talent pool before they signed up: attach the
    // waiting profile (and its Faculty ID) to this account automatically.
    if (!p) {
      const { data: claimedId } = await supabase.rpc("claim_my_talent_profile");
      if (claimedId) {
        p = (await supabase.from("talent_profiles").select("*").eq("id", claimedId).maybeSingle()).data;
      }
    }

    // Students and alumni get their existing Faculty ID linked to the profile.
    if (p && !p.faculty_id) {
      const { data: issued } = await supabase.rpc("claim_talent_faculty_id");
      if (issued) p = { ...p, faculty_id: issued };
    }

    setProfile(p ?? null);
    if (p) {
      const [{ data: m }, { data: a }, { data: e }] = await Promise.all([
        supabase
          .from("role_matches")
          .select("id, score, reason, status, role_id, trial_due_at, talent_roles(slug, title, company, summary, budget_min, budget_max, budget_currency, budget_unit, work_trial_works, work_trial_days, trial_brief)")
          .eq("talent_profile_id", p.id)
          .order("score", { ascending: false }),
        supabase
          .from("talent_applications")
          .select("id, role_id, status, created_at, talent_roles(slug, title, company)")
          .eq("talent_profile_id", p.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("talent_engagements")
          .select("*, talent_roles(title)")
          .eq("talent_profile_id", p.id)
          .order("started_on", { ascending: false }),
      ]);
      const matchRows = (m ?? []) as MatchRow[];
      setMatches(matchRows);
      setApplications((a ?? []) as ApplicationRow[]);
      setEngagements((e ?? []) as (TalentEngagement & { talent_roles: { title: string } | null })[]);

      const matchedRoleIds = Array.from(
        new Set(matchRows.filter((row) => MATCHED_STATUSES.includes(row.status)).map((row) => row.role_id))
      );
      const urls = await Promise.all(matchedRoleIds.map((id) => fetchProjectGroupUrl(id)));
      const urlMap: Record<string, string> = {};
      matchedRoleIds.forEach((id, index) => { const url = urls[index]; if (url) urlMap[id] = url; });
      setGroupUrls(urlMap);
    }
    setLoading(false);
  }, [navigate]);

  useEffect(() => { load(); }, [load]);

  // Selected members get a workspace per project they are on.
  const matchedRoleIds = new Set(matches.map((m) => m.role_id));
  const otherApplications = applications.filter((a) => !matchedRoleIds.has(a.role_id));
  const activeProjects = matches.filter((m) => ["accepted", "trial", "assessment", "interview", "hired"].includes(m.status));
  const otherMatches = matches.filter((m) => !activeProjects.includes(m));

  const respond = async (matchId: string, status: "accepted" | "declined", hasTrial = false) => {
    // On a work-trial role the database turns "accepted" into "trial" (see migration 20261109090000).
    const { error } = await supabase.from("role_matches").update({ status }).eq("id", matchId);
    if (error) {
      toast({ title: "Could not save that", description: error.message, variant: "destructive" });
      return;
    }
    if (status === "accepted") notifyMarketplaceEvent({ data: { event: "match_updated", id: matchId } }).catch(() => {});
    toast({
      title: status === "declined" ? "Match declined" : hasTrial ? "Your work trial has started" : "Interest sent",
      description:
        status === "declined"
          ? "We will keep matching you to other roles."
          : hasTrial
            ? "Read the trial brief under Your roles and submit your work there."
            : "Our team will follow up with next steps.",
    });
    load();
  };

  const setAvailability = async (availability: string) => {
    if (!profile) return;
    const { error } = await supabase.from("talent_profiles").update({ availability }).eq("id", profile.id);
    if (error) {
      toast({ title: "Could not update availability", description: error.message, variant: "destructive" });
      return;
    }
    setProfile({ ...profile, availability });
    toast({ title: availability === "open" ? "Marked as open to work" : "Marked as unavailable" });
  };

  const setDirectoryVisible = async (isPublic: boolean) => {
    if (!profile) return;
    const { error } = await supabase.from("talent_profiles").update({ is_public: isPublic }).eq("id", profile.id);
    if (error) {
      toast({ title: "Could not update that", description: error.message, variant: "destructive" });
      return;
    }
    setProfile({ ...profile, is_public: isPublic });
    toast({ title: isPublic ? "Your profile is listed publicly" : "Your profile is hidden from the directory" });
  };

  const waHelp = applyWhatsAppMessage({
    name: profile?.full_name,
    role: (profile as { task_family?: string | null } | null)?.task_family ?? profile?.headline ?? null,
    email: profile?.email ?? null,
    talentId: profile ? talentIdFor(profile.id) : null,
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto max-w-4xl px-4 pt-28">
          <DashboardSkeleton />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="pt-20">
        <TalentNav />
        <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:space-y-8 sm:py-10">
          <Link to="/careers" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft size={14} /> Back to open roles
          </Link>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 sm:flex sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold sm:text-3xl">
                {profile ? `Welcome, ${profile.full_name.split(" ")[0]}` : "Your talent dashboard"}
              </h1>
              <p className="mt-1 text-muted-foreground">Your roles, applications and availability in one place.</p>
              <p className="mt-1 text-sm">
                <Link to="/talent/leaderboard" className="font-medium text-link hover:underline">
                  Climb the Talent leaderboard and unlock milestone rewards
                </Link>
              </p>
              {profile && (
                <p className="mt-2 text-sm">
                  Talent ID: <span className="font-mono font-medium">{talentIdFor(profile.id)}</span>
                  <span className="text-muted-foreground"> · put it in your Slack message when you submit work</span>
                </p>
              )}
              {profile?.faculty_id && (
                <p className="mt-1 text-sm">
                  Faculty ID: <span className="font-mono font-medium">{profile.faculty_id}</span>
                </p>
              )}
            </div>
            <Button asChild variant="outline" className="min-h-11 shrink-0 px-3 sm:px-4">
              <Link to="/talent/profile"><Pencil size={15} /> <span className="hidden min-[380px]:inline">Edit profile</span><span className="min-[380px]:hidden">Edit</span></Link>
            </Button>
          </div>

          {profile && welcome && (
            <section className="space-y-4 rounded-2xl border border-primary/40 bg-primary/5 p-4 shadow-sm sm:p-6" aria-label="Your next steps">
              <div>
                <h2 className="text-lg font-semibold">You're in, {profile.full_name.split(" ")[0]}. Two steps to start earning</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  No waiting: your free entry task is right here (no rush, do it at your own pace), then paid tasks.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
                <p className="text-sm font-semibold">1. Join our Slack</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Slack is a free work chat app, like WhatsApp for teams. Your tasks come there and you submit your work there.
                  Tap below, sign up with <span className="font-medium text-foreground">{profile.email ?? "your profile email"}</span>, and we add you automatically.
                  It works in your browser too, no download needed.
                </p>
                <a href={SLACK_LINK} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block">
                  <Button className="min-h-11">Join Slack</Button>
                </a>
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold">2. Pick your free entry task</p>
                <Suspense fallback={<div className="h-32 animate-pulse rounded-2xl border border-border bg-card" />}>
                  <TalentTasks
                    profileId={profile.id}
                    family={(profile as { task_family?: string | null }).task_family ?? null}
                    step={(profile as { ladder_step?: string | null }).ladder_step ?? "Trial"}
                  />
                </Suspense>
              </div>
              <p className="text-xs text-muted-foreground">
                Stuck? <a href={talentWhatsAppUrl(waHelp)} target="_blank" rel="noopener noreferrer" className="font-medium text-link hover:underline">Message us on WhatsApp</a> (optional).
              </p>
            </section>
          )}

          {!profile ? (
            <div className="rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-8">
              <h2 className="text-lg font-semibold">You have not built your profile yet</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                Add your skills, CV and availability and you will start being matched to open roles.
              </p>
              <Link to="/talent/profile" className="mt-5 inline-block">
                <Button>Build my profile</Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="h-full rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <p className="text-sm font-medium">Profile strength</p>
                  <p className="mt-1 text-2xl font-bold">{profile.profile_strength}%</p>
                  <Progress className="mt-3" value={profile.profile_strength} />
                  {profile.profile_strength < 80 && (
                    <Link to="/talent/profile" className="mt-3 inline-block text-xs text-link hover:underline">
                      Complete your profile to rank higher
                    </Link>
                  )}
                </div>
                <div className="h-full rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <p className="text-sm font-medium">Availability</p>
                  <Select value={profile.availability} onValueChange={setAvailability}>
                    <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open">Open to work</SelectItem>
                      <SelectItem value="unavailable">Not available</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="mt-3 text-xs text-muted-foreground">Only open profiles enter new matching runs.</p>
                </div>
                <div className="h-full rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <p className="text-sm font-medium">Vetting</p>
                  <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                    <ShieldCheck size={16} className={profile.is_vetted ? "text-primary" : ""} />
                    {profile.is_vetted ? "Vetted talent" : "Not vetted yet"}
                  </p>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {profile.is_vetted
                      ? "You are prioritised for client projects."
                      : "Complete your entry task and first paid tasks well to get the Vetted badge. Tech Faculty students and alumni are vetted automatically."}
                  </p>
                </div>
              </div>

              <div className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { to: "/talent/earnings", icon: Wallet, title: "Earnings", text: "Your pay, what is approved for Friday and what is paid" },
                  { to: "/talent/referrals", icon: Gift, title: "Referrals", text: "₦1,000 for every 10 real talent you invite" },
                  { to: "/side-hustles", icon: Sparkles, title: "Find paid tasks", text: "Side hustles open now. First pay within 48 hours, then weekly" },
                ].map((q) => (
                  <Link key={q.to} to={q.to} className="group flex h-full min-h-11 items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-link">
                    <q.icon size={20} className="mt-0.5 shrink-0 text-primary" />
                    <span>
                      <span className="block text-sm font-semibold group-hover:underline">{q.title}</span>
                      <span className="block text-xs text-muted-foreground">{q.text}</span>
                    </span>
                  </Link>
                ))}
              </div>

              <JoinSlackCard />

              <a
                href={talentWhatsAppUrl(waHelp)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:bg-secondary"
              >
                <MessageCircle size={20} className="shrink-0 text-link" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">Questions? Message us on WhatsApp</span>
                  <span className="block text-xs text-muted-foreground">Optional. Your tasks come here on the website and on Slack.</span>
                </span>
              </a>

              <Suspense fallback={null}><SocialTasks audience="talent" /></Suspense>

              <div className="flex flex-wrap gap-2">
                {profile.is_client_interested && <Badge>A client is interested in you</Badge>}
                {matches.some((m) => MATCHED_STATUSES.includes(m.status)) && (
                  <Badge variant="secondary">Matched to a project</Badge>
                )}
                {engagements.some((e) => e.status === "active") && <Badge variant="outline">Working and earning</Badge>}
              </div>

              <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="flex items-center gap-2 text-sm font-medium"><Eye size={16} /> Show me in the public talent directory</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Businesses see your name, skills and city — never your phone, email or CV.{" "}
                      <Link to={`/talent/pool/${profile.id}`} className="text-link hover:underline">Preview my public profile</Link>
                    </p>
                  </div>
                  <Switch checked={profile.is_public} onCheckedChange={setDirectoryVisible} aria-label="Show me in the public talent directory" />
                </div>
              </div>




              {!welcome && (
                <Suspense fallback={<div className="h-32 animate-pulse rounded-2xl border border-border bg-card" />}>
                  <TalentTasks
                    profileId={profile.id}
                    family={(profile as { task_family?: string | null }).task_family ?? null}
                    step={(profile as { ladder_step?: string | null }).ladder_step ?? "Trial"}
                  />
                </Suspense>
              )}

              {/* Bill, 28 Nov 2026: projects and matches in one section, so an active project shows once. */}
              <section>
                <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
                  <Sparkles size={18} className="text-primary" /> Your roles
                </h2>
                {activeProjects.length > 0 && (
                  <div className="mb-4">
                    <div className="space-y-4">
                    {activeProjects.map((match) => (
                      <div key={match.id} className="space-y-2">
                        <Suspense fallback={<div className="h-32 animate-pulse rounded-2xl border border-border bg-card" />}>
                        <ProjectWorkspace
                          roleId={match.role_id}
                        roleTitle={match.talent_roles?.title ?? "Project"}
                        company={match.talent_roles?.company ?? "Tech Faculty"}
                        profileId={profile.id}
                        mode={match.status === "trial" ? "trial" : "selected"}
                        trialWorks={Math.max(1, match.talent_roles?.work_trial_works ?? 1)}
                        trialDueAt={match.trial_due_at}
                        trialBrief={match.talent_roles?.trial_brief}
                      />
                        </Suspense>
                        <div className="flex flex-wrap gap-3 text-xs">
                          {match.talent_roles && (
                            <Link to={`/talent/roles/${match.talent_roles.slug}`} className="font-medium text-link hover:underline">View role</Link>
                          )}
                          <a
                            href={projectManagerUrl(match.talent_roles?.title ?? "a Tech Faculty role", profile.full_name)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-link hover:underline"
                          >
                            Reach out to the project manager
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                  </div>
                )}
                {otherMatches.length ? (
                  <div className="space-y-4">
                    {activeProjects.length > 0 && <h3 className="text-sm font-semibold text-muted-foreground">New matches</h3>}
                    {otherMatches.map((match) => (
                      <div key={match.id} className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 sm:flex sm:justify-between">
                          <div className="min-w-0">
                            <h3 className="font-semibold">{displayRoleTitle(match.talent_roles?.title ?? "Role", match.talent_roles?.slug)}</h3>
                            <p className="text-sm text-muted-foreground">{match.talent_roles?.company}</p>
                          </div>
                          <Badge variant={match.status === "declined" ? "outline" : "default"}>
                            {match.status === "approved" ? `${match.score}% match` : MATCH_STATUS_LABEL[match.status] ?? match.status}
                          </Badge>
                        </div>
                        {match.reason && <p className="mt-3 text-sm text-muted-foreground">{match.reason}</p>}
                        {match.talent_roles && (
                          <p className="mt-2 text-xs text-muted-foreground">{formatBudget(match.talent_roles)}</p>
                        )}
                        {match.status === "approved" && (match.talent_roles?.work_trial_works ?? 0) > 0 && (
                          <p className="mt-3 text-xs text-muted-foreground">
                            This role starts with a short work trial: if you are interested, you submit{" "}
                            {workTrialText(match.talent_roles?.work_trial_works ?? 1, match.talent_roles?.work_trial_days ?? 14)} from
                            this dashboard, and we confirm your selection based on it.
                          </p>
                        )}
                        {match.status === "trial" && (
                          <p className="mt-3 text-xs text-muted-foreground">
                            Your tasks come by Slack DM. Submit your work there (a Google Drive link is fine), or reply by email or WhatsApp. HR logs it for you.
                          </p>
                        )}
                        {MATCHED_STATUSES.includes(match.status) && match.status !== "trial" && !(match.status === "approved" && (match.talent_roles?.work_trial_works ?? 0) > 0) && (
                          <p className="mt-3 text-xs text-muted-foreground">
                            You'll get a free entry task, sent to you on Slack the same day you join (no rush, do it at your own pace), then paid tasks. If you have not heard from us by the end of
                            the day, reach out to the project manager yourself.
                          </p>
                        )}
                        <div className="mt-4 flex flex-wrap gap-2">
                          {match.talent_roles && (
                            <Link to={`/talent/roles/${match.talent_roles.slug}`}>
                              <Button className="min-h-11" variant="outline">View role</Button>
                            </Link>
                          )}
                          {match.status === "approved" && (
                            <>
                              <Button className="min-h-11" onClick={() => respond(match.id, "accepted", (match.talent_roles?.work_trial_works ?? 0) > 0)}>
                                {(match.talent_roles?.work_trial_works ?? 0) > 0 ? "I am interested, start the trial" : "I am interested"}
                              </Button>
                              <Button className="min-h-11" variant="ghost" onClick={() => respond(match.id, "declined")}>Not for me</Button>
                            </>
                          )}
                          {MATCHED_STATUSES.includes(match.status) && groupUrls[match.role_id] && (
                            <a href={groupUrls[match.role_id]} target="_blank" rel="noopener noreferrer">
                              <Button className="min-h-11"><Users2 className="mr-1.5" size={14} /> Join the project group</Button>
                            </a>
                          )}
                          {MATCHED_STATUSES.includes(match.status) && (
                            <a
                              href={projectManagerUrl(match.talent_roles?.title ?? "a Tech Faculty role", profile.full_name)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Button className="min-h-11" variant="outline">
                                <MessageCircle className="mr-1.5" size={14} /> Reach out to the project manager
                              </Button>
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : activeProjects.length ? null : (
                  <div className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground shadow-sm sm:p-8">
                    No matches yet. Every new role is scored against your profile, so keep it complete and current.
                  </div>
                )}
              </section>

              <section>
                <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
                  <Briefcase size={18} className="text-primary" /> Your applications
                </h2>
                {otherApplications.length ? (
                  <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                    {otherApplications.map((app) => (
                      <div key={app.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 sm:flex sm:justify-between">
                        <div className="min-w-0">
                          <p className="font-medium">{displayRoleTitle(app.talent_roles?.title ?? "Role", app.talent_roles?.slug)}</p>
                          <p className="text-xs text-muted-foreground">
                            {app.talent_roles?.company} · {new Date(app.created_at).toLocaleDateString("en-GB")}
                          </p>
                        </div>
                        <Badge variant="outline">{APPLICATION_STATUS_LABEL[app.status] ?? app.status}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground shadow-sm sm:p-8">
                    {applications.length ? "Every role you applied to is shown under Your roles above." : "You have not applied to anything yet."}{" "}
                    <Link to="/talent" className="text-link hover:underline">Browse open roles</Link>.
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default TalentDashboard;
