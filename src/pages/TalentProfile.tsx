import { DashboardSkeleton } from "@/components/PageSkeletons";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "@/lib/router-compat";
import { Loader2, Upload, FileCheck2, ArrowLeft, Sparkles, ShieldCheck, Eye } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TalentNav from "@/components/talent/TalentNav";
import { TalentNoFees } from "@/components/talent/TalentTrust";
import { CertificationEditor, EducationEditor, ExperienceEditor } from "@/components/talent/ProfileSections";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { applyWhatsAppMessage, closeWhatsAppTab, prepareWhatsAppTab, sendToWhatsApp, SKILL_SUGGESTIONS, parseList, profileStrength } from "@/lib/talent";
import { asCertifications, asEducation, asExperiences, type Certification, type Education, type Experience } from "@/lib/cv";
import { parseCv } from "@/lib/cv.functions";
import { notifyMarketplaceEvent } from "@/lib/marketplace-emails.functions";
import SocialTasks from "@/components/SocialTasks";
import { triggerAutoMatch } from "@/lib/automatch.functions";

type FormState = {
  full_name: string;
  email: string;
  phone: string;
  whatsapp: string;
  invited_by: string;
  city: string;
  country: string;
  headline: string;
  bio: string;
  linkedin_url: string;
  github_url: string;
  portfolio_url: string;
  intro_video_url: string;
  skills: string[];
  tools: string;
  languages: string;
  years_experience: string;
  hours_per_week: string;
  work_mode: string;
  rate_amount: string;
  rate_currency: string;
  availability: string;
  cv_path: string | null;
  experiences: Experience[];
  education: Education[];
  certifications: Certification[];
};

const empty: FormState = {
  full_name: "", email: "", phone: "", whatsapp: "", invited_by: "", city: "", country: "Nigeria",
  headline: "", bio: "", linkedin_url: "", github_url: "", portfolio_url: "", intro_video_url: "",
  skills: [], tools: "", languages: "", years_experience: "", hours_per_week: "", work_mode: "remote",
  rate_amount: "", rate_currency: "NGN", availability: "open", cv_path: null,
  experiences: [], education: [], certifications: [],
};

const TalentProfile = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const nextPath = params.get("next");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [form, setForm] = useState<FormState>(empty);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [facultyId, setFacultyId] = useState<string | null>(null);
  const [skillInput, setSkillInput] = useState("");
  // Status moved here from the dashboard (Bill, 2 Dec 2026): vetting, directory listing, badges.
  const [status, setStatus] = useState({ isVetted: false, isPublic: false, clientInterested: false, earning: false });

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        navigate("/login?next=/talent/profile", { replace: true });
        return;
      }
      const [{ data: existing }, { data: account }] = await Promise.all([
        supabase.from("talent_profiles").select("*").eq("user_id", auth.user.id).maybeSingle(),
        supabase.from("profiles").select("faculty_id, name, email, phone, department").eq("id", auth.user.id).maybeSingle(),
      ]);
      let profile = existing;
      // Someone we added to the pool before they had an account: claim it by email.
      if (!profile) {
        const { data: claimedId } = await supabase.rpc("claim_my_talent_profile");
        if (claimedId) {
          profile = (await supabase.from("talent_profiles").select("*").eq("id", claimedId).maybeSingle()).data;
          if (profile) toast({ title: "We found your existing talent profile", description: "It is now linked to this account." });
        }
      }
      setFacultyId(profile?.faculty_id ?? account?.faculty_id ?? null);
      if (profile) {
        setProfileId(profile.id);
        const { data: active } = await supabase
          .from("talent_engagements")
          .select("id")
          .eq("talent_profile_id", profile.id)
          .eq("status", "active")
          .limit(1);
        setStatus({
          isVetted: !!profile.is_vetted,
          isPublic: !!profile.is_public,
          clientInterested: !!profile.is_client_interested,
          earning: (active ?? []).length > 0,
        });
        setForm({
          full_name: profile.full_name ?? "",
          email: profile.email ?? auth.user.email ?? "",
          phone: profile.phone ?? "",
          whatsapp: profile.whatsapp ?? "",
          invited_by: profile.invited_by ?? "",
          city: profile.city ?? "",
          country: profile.country ?? "Nigeria",
          headline: profile.headline ?? "",
          bio: profile.bio ?? "",
          linkedin_url: profile.linkedin_url ?? "",
          github_url: profile.github_url ?? "",
          portfolio_url: profile.portfolio_url ?? "",
          intro_video_url: profile.intro_video_url ?? "",
          skills: profile.skills ?? [],
          tools: (profile.tools ?? []).join(", "),
          languages: (profile.languages ?? []).join(", "),
          years_experience: profile.years_experience?.toString() ?? "",
          hours_per_week: profile.hours_per_week?.toString() ?? "",
          work_mode: profile.work_mode ?? "remote",
          rate_amount: profile.rate_amount?.toString() ?? "",
          rate_currency: profile.rate_currency ?? "NGN",
          availability: profile.availability ?? "open",
          cv_path: profile.cv_path,
          experiences: asExperiences(profile.experiences),
          education: asEducation(profile.education),
          certifications: asCertifications(profile.certifications),
        });
      } else {
        setForm({
          ...empty,
          full_name: account?.name ?? "",
          email: account?.email ?? auth.user.email ?? "",
          phone: account?.phone ?? "",
          whatsapp: account?.phone ?? "",
          skills: account?.department ? [account.department] : [],
        });
      }
      setLoading(false);
    })();
  }, [navigate]);

  // One tap saves at once (no need to scroll down and press Save).
  const setAvailabilityNow = async (availability: string) => {
    set("availability", availability);
    if (!profileId) return;
    const { error } = await supabase.from("talent_profiles").update({ availability }).eq("id", profileId);
    if (error) {
      toast({ title: "Could not update availability", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: availability === "open" ? "Marked as open to work" : "Marked as unavailable" });
  };

  const setDirectoryVisible = async (isPublic: boolean) => {
    if (!profileId) return;
    const { error } = await supabase.from("talent_profiles").update({ is_public: isPublic }).eq("id", profileId);
    if (error) {
      toast({ title: "Could not update that", description: error.message, variant: "destructive" });
      return;
    }
    setStatus((s) => ({ ...s, isPublic }));
    toast({ title: isPublic ? "Your profile is listed publicly" : "Your profile is hidden from the directory" });
  };

  const strength = profileStrength({
    full_name: form.full_name,
    city: form.city,
    phone: form.phone,
    skills: form.skills,
    cv_path: form.cv_path,
    headline: form.headline,
    bio: form.bio,
    linkedin_url: form.linkedin_url,
    github_url: form.github_url,
    portfolio_url: form.portfolio_url,
    years_experience: form.years_experience ? Number(form.years_experience) : null,
    hours_per_week: form.hours_per_week ? Number(form.hours_per_week) : null,
    rate_amount: form.rate_amount ? Number(form.rate_amount) : null,
  });

  const addSkill = (skill: string) => {
    const clean = skill.trim();
    if (!clean) return;
    if (form.skills.some((s) => s.toLowerCase() === clean.toLowerCase())) return;
    set("skills", [...form.skills, clean].slice(0, 25));
  };

  const uploadCv = async (file: File) => {
    setUploading(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Please sign in again.");
      if (file.size > 10 * 1024 * 1024) throw new Error("Please keep your CV under 10MB.");
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "pdf";
      const path = `${auth.user.id}/cv-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("talent-cvs").upload(path, file, { upsert: true });
      if (error) throw error;
      set("cv_path", path);
      toast({ title: "CV uploaded", description: "Remember to save your profile." });
    } catch (err) {
      toast({
        title: "Upload failed",
        description: err instanceof Error ? err.message : "Please try a PDF or Word file.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  /** Reads the uploaded CV and pre-fills empty fields; nothing is saved until they press save. */
  const autofillFromCv = async () => {
    if (!form.cv_path) return;
    setParsing(true);
    try {
      const result = await parseCv({ data: { path: form.cv_path } });
      if ("error" in result) {
        toast({ title: "Could not read that CV", description: result.error, variant: "destructive" });
        return;
      }
      const p = result.parsed;
      setForm((f) => ({
        ...f,
        headline: f.headline || (p.headline ?? ""),
        bio: f.bio || (p.bio ?? ""),
        city: f.city || (p.city ?? ""),
        country: f.country || (p.country ?? "Nigeria"),
        years_experience: f.years_experience || (p.years_experience != null ? String(p.years_experience) : ""),
        tools: f.tools || (p.tools ?? []).join(", "),
        languages: f.languages || (p.languages ?? []).join(", "),
        skills: f.skills.length ? f.skills : (p.skills ?? []).slice(0, 25),
        experiences: f.experiences.length ? f.experiences : (p.experiences ?? []),
        education: f.education.length ? f.education : (p.education ?? []),
        certifications: f.certifications.length ? f.certifications : (p.certifications ?? []),
      }));
      toast({
        title: "We filled in what we found",
        description: "Check every detail, edit anything that is wrong, then save.",
      });
    } catch (err) {
      toast({
        title: "Could not read that CV",
        description: err instanceof Error ? err.message : "Please try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setParsing(false);
    }
  };



  const save = async () => {
    if (!form.full_name.trim() || !form.phone.trim() || !form.city.trim() || form.skills.length === 0) {
      toast({
        title: "A few details are missing",
        description: "Name, phone, city and at least one skill are required.",
        variant: "destructive",
      });
      return;
    }
    setSaving(true);
    // First-time profiles are applications: open WhatsApp with the apply message after saving.
    const isNewProfile = !profileId;
    // Bill, 29 Nov 2026: a plain new profile no longer opens WhatsApp (the message carried no name
    // or role, so 29 people got stuck there). The dashboard welcome view shows the free entry task
    // and the Slack step instead. Profiles made while applying for a role still open the role's
    // apply message (it names the role and the person).
    const appliesToRole = /^\/talent\/roles\/[^/?#]+/.test(nextPath ?? "");
    const waTab = isNewProfile && appliesToRole ? prepareWhatsAppTab() : null;
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Please sign in again.");
      const payload = {
        user_id: auth.user.id,
        faculty_id: facultyId,
        full_name: form.full_name.trim().slice(0, 120),
        email: form.email.trim() || null,
        phone: form.phone.trim().slice(0, 40),
        whatsapp: form.whatsapp.trim().slice(0, 40) || null,
        invited_by: form.invited_by.trim().slice(0, 80) || null,
        city: form.city.trim().slice(0, 80),
        country: form.country.trim() || "Nigeria",
        headline: form.headline.trim().slice(0, 160) || null,
        bio: form.bio.trim().slice(0, 2000) || null,
        linkedin_url: form.linkedin_url.trim() || null,
        github_url: form.github_url.trim() || null,
        portfolio_url: form.portfolio_url.trim() || null,
        intro_video_url: form.intro_video_url.trim() || null,
        skills: form.skills,
        tools: parseList(form.tools),
        languages: parseList(form.languages),
        experiences: form.experiences.filter((e) => e.title || e.company),
        education: form.education.filter((e) => e.qualification || e.institution),
        certifications: form.certifications.filter((c) => c.name),
        years_experience: form.years_experience ? Number(form.years_experience) : null,
        hours_per_week: form.hours_per_week ? Number(form.hours_per_week) : null,
        work_mode: form.work_mode,
        rate_amount: form.rate_amount ? Number(form.rate_amount) : null,
        rate_currency: form.rate_currency,
        availability: form.availability,
        profile_strength: strength,
      };

      let savedId = profileId;
      if (profileId) {
        const { error } = await supabase.from("talent_profiles").update({ ...payload, cv_path: form.cv_path }).eq("id", profileId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("talent_profiles")
          .insert({ ...payload, cv_path: form.cv_path })
          .select("id")
          .single();
        if (error) throw error;
        setProfileId(data.id);
        savedId = data.id;
      }
      toast({ title: "Profile saved", description: "You are now in the matching pool." });

      // Students and alumni get their existing Faculty ID linked to the profile.
      if (!facultyId) {
        const { data: issued } = await supabase.rpc("claim_talent_faculty_id");
        if (issued) {
          setFacultyId(issued);
          toast({ title: "Faculty ID linked", description: `${issued}: as a Tech Faculty student you are vetted and get priority matching.` });
        }
      }

      if (savedId) {
        notifyMarketplaceEvent({ data: { event: "profile_submitted", id: savedId } }).catch(() => {});
        triggerAutoMatch({ data: { talentId: savedId } }).catch(() => {});
      }
      if (isNewProfile && appliesToRole) {
        const roleSlug = nextPath?.match(/^\/talent\/roles\/([^/?#]+)/)?.[1] ?? null;
        let roleTitle: string | null = null;
        if (roleSlug) {
          const { data: r } = await supabase.from("talent_roles").select("title").eq("slug", roleSlug).maybeSingle();
          roleTitle = r?.title ?? null;
        }
        sendToWhatsApp(waTab, applyWhatsAppMessage({ roleTitle, slug: roleSlug, name: form.full_name }));
      }
      navigate(nextPath && nextPath.startsWith("/") ? nextPath : isNewProfile ? "/talent/dashboard?welcome=1" : "/talent/dashboard");
    } catch (err) {
      closeWhatsAppTab(waTab);
      toast({
        title: "Could not save your profile",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto max-w-3xl px-4 pt-28">
          <DashboardSkeleton cards={4} />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="pt-20">
        <TalentNav />
        <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:py-10">
          <Link to="/talent/dashboard" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft size={14} /> Back to dashboard
          </Link>

          <h1 className="text-2xl font-bold sm:text-3xl">Your talent profile</h1>
          <div className="mt-3"><TalentNoFees /></div>
          <p className="mt-2 text-muted-foreground">
            Only your name, city and skills are shown to hiring teams we match you with. Your CV and contact details stay private
            until you are shortlisted.
          </p>

          <div className="mt-6">
            <SocialTasks audience="talent" />
          </div>

          <div className="mt-6 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium">Profile strength</span>
              <span className="text-muted-foreground">{strength}%</span>
            </div>
            <Progress value={strength} />
            {facultyId ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Faculty ID: <span className="font-mono font-medium text-foreground">{facultyId}</span>
              </p>
            ) : (
              <p className="mt-3 text-xs text-muted-foreground">
                Your profile is approved and listed as soon as you save it. A fuller profile ranks higher in matches.
              </p>
            )}
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
              <div>
                <p className="text-sm font-medium">Availability</p>
                <Select value={form.availability} onValueChange={setAvailabilityNow}>
                  <SelectTrigger className="mt-2 min-h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open to work</SelectItem>
                    <SelectItem value="unavailable">Not available right now</SelectItem>
                  </SelectContent>
                </Select>
                <p className="mt-2 text-xs text-muted-foreground">Only open profiles enter new matching runs.</p>
              </div>
              <div>
                <p className="text-sm font-medium">Vetting</p>
                <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <ShieldCheck size={16} className={status.isVetted ? "text-primary" : ""} />
                  {status.isVetted ? "Vetted talent" : "Not vetted yet"}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {status.isVetted
                    ? "You are prioritised for client projects."
                    : "Complete your entry task and first paid tasks well to get the Vetted badge. Tech Faculty students and alumni are vetted automatically."}
                </p>
              </div>
            </div>

            {(status.clientInterested || status.earning) && (
              <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                {status.clientInterested && <Badge>A client is interested in you</Badge>}
                {status.earning && <Badge variant="outline">Working and earning</Badge>}
              </div>
            )}

            {profileId && (
              <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
                <div>
                  <p className="flex items-center gap-2 text-sm font-medium"><Eye size={16} /> Show me in the public talent directory</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Businesses see your name, skills and city, never your phone, email or CV.{" "}
                    <Link to={`/talent/pool/${profileId}`} className="text-link hover:underline">Preview my public profile</Link>
                  </p>
                </div>
                <Switch checked={status.isPublic} onCheckedChange={setDirectoryVisible} aria-label="Show me in the public talent directory" />
              </div>
            )}
          </div>

          <nav aria-label="Profile sections" className="sticky top-20 z-20 -mx-4 mt-6 border-b border-border bg-background/95 px-4 py-2 backdrop-blur">
            <ul className="flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {[
                ["basics", "Basics"],
                ["skills", "Skills and links"],
                ["experience", "Experience"],
                ["education", "Education"],
                ["certificates", "Certificates"],
              ].map(([id, label]) => (
                <li key={id} className="shrink-0">
                  <a href={`#${id}`} className="flex min-h-11 items-center rounded-full px-3.5 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-6 space-y-6 [&_input]:min-h-11 [&_input]:rounded-xl [&_textarea]:rounded-xl">
            <section id="basics" className="scroll-mt-36 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
              <h2 className="text-lg font-semibold">Required details</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="full_name">Full name *</Label>
                  <Input id="full_name" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="phone">Phone *</Label>
                  <Input id="phone" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="08012345678" />
                </div>
                <div>
                  <Label htmlFor="whatsapp">WhatsApp number</Label>
                  <Input id="whatsapp" value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="invited_by">Who invited you? (optional)</Label>
                  <Input
                    id="invited_by"
                    value={form.invited_by}
                    onChange={(e) => set("invited_by", e.target.value)}
                    placeholder="Their name or phone number"
                    maxLength={80}
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="city">City *</Label>
                  <Input id="city" value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="Nnewi" />
                </div>
                <div>
                  <Label htmlFor="country">Country</Label>
                  <Input id="country" value={form.country} onChange={(e) => set("country", e.target.value)} />
                </div>
              </div>

              <div>
                <Label>Skills *</Label>
                <div className="mt-2 flex gap-2">
                  <Input
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { e.preventDefault(); addSkill(skillInput); setSkillInput(""); }
                    }}
                    placeholder="Type a skill and press Enter"
                  />
                  <Button type="button" variant="outline" className="min-h-11 shrink-0" onClick={() => { addSkill(skillInput); setSkillInput(""); }}>
                    Add
                  </Button>
                </div>
                {form.skills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {form.skills.map((skill) => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => set("skills", form.skills.filter((s) => s !== skill))}
                        className="min-h-11 rounded-full border border-primary/40 bg-primary/10 px-3.5 py-2 text-xs text-foreground"
                      >
                        {skill} ×
                      </button>
                    ))}
                  </div>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {SKILL_SUGGESTIONS.filter((s) => !form.skills.includes(s)).slice(0, 14).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => addSkill(s)}
                      className="min-h-11 rounded-full border border-border px-3.5 py-2 text-xs text-muted-foreground hover:border-primary hover:text-foreground"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="cv">CV or résumé</Label>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <Input
                    id="cv"
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="max-w-xs"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadCv(f); }}
                  />
                  {uploading && <Loader2 size={16} className="animate-spin text-muted-foreground" />}
                  {form.cv_path && !uploading && (
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <FileCheck2 size={14} /> CV on file
                    </span>
                  )}
                  {!form.cv_path && !uploading && (
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Upload size={14} /> PDF or Word, up to 10MB
                    </span>
                  )}
                </div>
                {form.cv_path && (
                  <div className="mt-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
                    <p className="text-sm font-medium">Save time — fill this profile from your CV</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      We read your PDF CV and fill in your headline, experience, education, certificates and skills. Nothing is
                      saved until you check it and press save.
                    </p>
                    <Button type="button" variant="outline" className="mt-3 min-h-11 w-full sm:w-auto" onClick={autofillFromCv} disabled={parsing}>
                      {parsing ? <Loader2 size={14} className="mr-1.5 animate-spin" /> : <Sparkles size={14} className="mr-1.5" />}
                      {parsing ? "Reading your CV…" : "Fill in from my CV"}
                    </Button>
                  </div>
                )}
              </div>
            </section>

            <section id="skills" className="scroll-mt-36 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
              <div>
                <h2 className="text-lg font-semibold">Optional — but it raises your matches</h2>
                <p className="text-sm text-muted-foreground">You can come back and add these any time.</p>
              </div>
              <div>
                <Label htmlFor="headline">Headline</Label>
                <Input
                  id="headline"
                  value={form.headline}
                  onChange={(e) => set("headline", e.target.value)}
                  placeholder="Frontend developer building dashboards for SMEs"
                />
              </div>
              <div>
                <Label htmlFor="bio">Short bio</Label>
                <Textarea id="bio" rows={4} value={form.bio} onChange={(e) => set("bio", e.target.value)} />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="linkedin_url">LinkedIn</Label>
                  <Input id="linkedin_url" value={form.linkedin_url} onChange={(e) => set("linkedin_url", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="github_url">GitHub</Label>
                  <Input id="github_url" value={form.github_url} onChange={(e) => set("github_url", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="portfolio_url">Portfolio or work samples</Label>
                  <Input id="portfolio_url" value={form.portfolio_url} onChange={(e) => set("portfolio_url", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="intro_video_url">Short intro video link</Label>
                  <Input id="intro_video_url" value={form.intro_video_url} onChange={(e) => set("intro_video_url", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="tools">Tools you use</Label>
                  <Input id="tools" value={form.tools} onChange={(e) => set("tools", e.target.value)} placeholder="Figma, Excel, VS Code" />
                </div>
                <div>
                  <Label htmlFor="years_experience">Years of experience</Label>
                  <Input id="years_experience" type="number" min="0" max="50" value={form.years_experience} onChange={(e) => set("years_experience", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="hours_per_week">Hours available per week</Label>
                  <Input id="hours_per_week" type="number" min="1" max="80" value={form.hours_per_week} onChange={(e) => set("hours_per_week", e.target.value)} />
                </div>
                <div>
                  <Label>Preferred work mode</Label>
                  <Select value={form.work_mode} onValueChange={(v) => set("work_mode", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="remote">Remote</SelectItem>
                      <SelectItem value="hybrid">Hybrid</SelectItem>
                      <SelectItem value="onsite">On-site</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="rate_amount">Expected pay (per month)</Label>
                  <Input id="rate_amount" type="number" min="0" value={form.rate_amount} onChange={(e) => set("rate_amount", e.target.value)} />
                </div>
                <div>
                  <Label>Currency</Label>
                  <Select value={form.rate_currency} onValueChange={(v) => set("rate_currency", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NGN">Naira (₦)</SelectItem>
                      <SelectItem value="USD">US Dollar ($)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="languages">Languages you speak</Label>
                <Input id="languages" value={form.languages} onChange={(e) => set("languages", e.target.value)} placeholder="English, Igbo, French" />
              </div>
            </section>

            <section id="experience" className="scroll-mt-36 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
              <div>
                <h2 className="text-lg font-semibold">Work experience</h2>
                <p className="text-sm text-muted-foreground">
                  Roles, internships and freelance work. This is what hiring teams read first.
                </p>
              </div>
              <ExperienceEditor items={form.experiences} onChange={(v) => set("experiences", v)} />
            </section>

            <section id="education" className="scroll-mt-36 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
              <div>
                <h2 className="text-lg font-semibold">Education</h2>
                <p className="text-sm text-muted-foreground">Degrees, diplomas and training programmes.</p>
              </div>
              <EducationEditor items={form.education} onChange={(v) => set("education", v)} />
            </section>

            <section id="certificates" className="scroll-mt-36 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
              <div>
                <h2 className="text-lg font-semibold">Certificates</h2>
                <p className="text-sm text-muted-foreground">Anything you have been awarded, including your Tech Faculty certificate.</p>
              </div>
              <CertificationEditor items={form.certifications} onChange={(v) => set("certifications", v)} />
            </section>

            <Button size="lg" className="h-12 w-full sm:w-auto" onClick={save} disabled={saving}>
              {saving ? "Saving…" : profileId ? "Save changes" : "Join the talent pool"}
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default TalentProfile;
