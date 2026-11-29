import { useQuery } from "@tanstack/react-query";
import { Link } from "@/lib/router-compat";
import {
  Award,
  BriefcaseBusiness,
  GraduationCap,
  ShieldCheck,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TalentBoard from "@/components/TalentBoard";
import { Button } from "@/components/ui/button";
import { OUTCOMES } from "@/data/outcomes";
import {
  GOOGLE_RATING,
  GOOGLE_REVIEWS_URL,
  GOOGLE_WRITE_REVIEW_URL,
  googleReviews,
} from "@/data/googleReviews";
import { fetchPublicTalent } from "@/lib/talent";
import GraduateStories from "@/components/GraduateStories";
import {
  Breadcrumbs,
  PUBLIC_CARD,
  PUBLIC_CONTAINER,
  PUBLIC_SECTION,
  PublicHero,
  PublicSectionHeading,
} from "@/components/public/PublicLayout";

const headline = [
  { icon: GraduationCap, ...OUTCOMES.studentsTrained },
  { icon: TrendingUp, ...OUTCOMES.employmentRate },
  { icon: Award, ...OUTCOMES.courses },
];

const TalentPoolEvidence = () => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["public-talent-pool"],
    queryFn: fetchPublicTalent,
    staleTime: 5 * 60 * 1000,
  });
  const counts =
    data &&
    [
      {
        icon: Users,
        value: data.length,
        label: "Graduates and students with a public Talent Pool profile",
      },
      {
        icon: ShieldCheck,
        value: data.filter((p) => p.is_vetted).length,
        label: "Vetted by our instructors",
      },
      {
        icon: BriefcaseBusiness,
        value: data.filter((p) => p.is_matched).length,
        label: "Matched to a client role",
      },
      {
        icon: TrendingUp,
        value: data.filter((p) => p.is_working).length,
        label: "Working on a client engagement now",
      },
    ].filter((c) => c.value > 0);

  return (
    <div className={`${PUBLIC_CARD} p-5 sm:p-8`}>
      {counts && counts.length > 0 ? (
        <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {counts.map((c) => (
            <div
              key={c.label}
              className="rounded-xl border border-border bg-background p-4 text-center"
            >
              <c.icon
                className="mx-auto mb-2 h-6 w-6 text-primary"
                aria-hidden="true"
              />
              <div className="text-3xl font-bold">
                {c.value.toLocaleString()}
              </div>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {c.label}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-center text-sm text-muted-foreground">
          {isLoading && !isError
            ? "Loading live Talent Pool counts…"
            : data
              ? "Graduates are just starting to publish Talent Pool profiles. Browse the ones that are up."
              : "Live counts are unavailable right now. You can browse the profiles directly."}
        </p>
      )}
      <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
        Counted live from the{" "}
        <Link to="/talent/pool" className="text-link underline">
          public Talent Pool
        </Link>
        . Only people who chose to publish a profile appear there, so these
        numbers are a floor, not the full picture.
      </p>
    </div>
  );
};

const Outcomes = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-20">
        <section className={`${PUBLIC_CONTAINER} pb-16 pt-6 sm:pt-10`}>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Student Outcomes" },
            ]}
          />
          <PublicHero
            title="Student outcomes at Tech Faculty NG"
            description={
              <>
                The numbers we quote across this site, what each one counts, and
                the evidence you can check yourself. Figures as of{" "}
                {OUTCOMES.asOf}.
              </>
            }
          />
        </section>

        <section className={`${PUBLIC_CONTAINER} pb-16 sm:pb-20`}>
          <div className="grid auto-rows-fr gap-4 md:grid-cols-3">
            {headline.map((item) => (
              <article
                key={item.label}
                className={`${PUBLIC_CARD} flex h-full flex-col p-5 sm:p-6`}
              >
                <item.icon
                  className="mb-4 h-7 w-7 text-primary"
                  aria-hidden="true"
                />
                <div className="text-4xl font-bold tracking-tight">
                  {item.value}
                </div>
                <h2 className="mt-1 text-base font-semibold">{item.label}</h2>
                <div className="mt-5 border-t border-border pt-4">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    How we count it
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.method}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="border-y border-border bg-muted/30 py-16 sm:py-20">
          <div className={PUBLIC_CONTAINER}>
            <PublicSectionHeading
              title="Where graduates work"
              description="Graduates work at companies in Nigeria and abroad, and many take paid client projects through our Talent Pool, where we match them to roles and track the engagement from start to finish."
            />
            <TalentPoolEvidence />
          </div>
        </section>

        <div className={`${PUBLIC_CONTAINER} py-12 sm:py-16`}>
          <p className="mx-auto mb-5 max-w-2xl text-sm leading-relaxed text-muted-foreground">As a student or graduate you can take paid tasks too. Here is who is earning now.</p>
          <TalentBoard variant="filtered" />
        </div>

        <GraduateStories />

        <section className={PUBLIC_SECTION}>
          <div className={PUBLIC_CONTAINER}>
            <PublicSectionHeading title="What students say on Google" />
            <p className="mx-auto mb-8 max-w-2xl text-center text-muted-foreground">
              <Star
                className="-mt-1 inline h-4 w-4 fill-primary text-primary"
                aria-hidden="true"
              />{" "}
              {GOOGLE_RATING.rating} from {GOOGLE_RATING.count} reviews on our{" "}
              <a
                href={GOOGLE_REVIEWS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link underline"
              >
                Google Business Profile
              </a>{" "}
              ({GOOGLE_RATING.checked}).
            </p>
            <div className="grid auto-rows-fr gap-4 md:grid-cols-3">
              {googleReviews.slice(0, 3).map((r) => (
                <blockquote
                  key={r.name}
                  className={`${PUBLIC_CARD} flex h-full flex-col p-5 text-sm`}
                >
                  <p className="flex-1 leading-relaxed text-muted-foreground">
                    “{r.text}”
                  </p>
                  <footer className="mt-4 border-t border-border pt-4 font-semibold">
                    {r.name}
                    {r.context && (
                      <span className="block font-normal text-muted-foreground">
                        {r.context}
                      </span>
                    )}
                  </footer>
                </blockquote>
              ))}
            </div>
            <p className="mt-8 text-center text-sm">
              Studied with us?{" "}
              <a
                href={GOOGLE_WRITE_REVIEW_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link hover:underline"
              >
                Leave a Google review
              </a>
              .
            </p>
          </div>
        </section>

        <section className="border-t border-border bg-muted/30 py-16 sm:py-20">
          <div className={`${PUBLIC_CONTAINER} max-w-3xl`}>
            <PublicSectionHeading title="Other ways to check us" />
            <ul className="space-y-4 text-muted-foreground">
              <li>
                <span className="font-semibold text-foreground">
                  Certificates.
                </span>{" "}
                Every certificate we issue carries an ID anyone can look up on
                our{" "}
                <a href="/verify" className="text-link hover:underline">
                  certificate verification page
                </a>
                .
              </li>
              <li>
                <span className="font-semibold text-foreground">Licence.</span>{" "}
                Tech Faculty NG is licensed by the Federal Ministry of Science,
                Technology and Innovation through the National Board for
                Technology Incubation (NBTI).
              </li>
              <li>
                <span className="font-semibold text-foreground">People.</span>{" "}
                Our founder,{" "}
                <Link
                  to="/team/bill-achusim"
                  className="text-link hover:underline"
                >
                  Bill Achusim
                </Link>
                , and many of our graduates are on{" "}
                <a
                  href="https://www.linkedin.com/company/techfaculty"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link hover:underline"
                >
                  LinkedIn
                </a>
                .
              </li>
            </ul>
            <div className="mt-10 text-center">
              <Link to="/departments">
                <Button size="lg" className="h-12 rounded-xl">
                  See our courses
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Outcomes;
