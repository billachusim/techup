import { Link, Navigate, useParams } from "@/lib/router-compat";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import JoinWhatsAppButton from "@/components/JoinWhatsAppButton";
import { COMMUNITY_WHATSAPP_URL } from "@/lib/whatsapp";
import { EnrolProvider } from "@/components/enrol/EnrolProvider";
import {
  DepartmentEnrolCard,
  EnrolButton,
} from "@/components/enrol/DepartmentEnrolCard";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MessageCircle,
  Users,
  TrendingUp,
} from "lucide-react";
import LastUpdated from "@/components/LastUpdated";
import {
  departmentFaqs,
  departments,
  departmentUpdated,
  getDepartmentBySlug,
} from "@/data/departments";
import { DEPARTMENT_GUIDES } from "@/data/internalLinks";
import { planMinimum } from "@/lib/fees";
import {
  Breadcrumbs,
  PUBLIC_CARD,
  PUBLIC_CONTAINER,
  PUBLIC_SECTION,
  PublicHero,
} from "@/components/public/PublicLayout";

const DepartmentDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const dept = slug ? getDepartmentBySlug(slug) : undefined;

  if (!dept) return <Navigate to="/departments" replace />;

  const url = `https://techfaculty.ng/departments/${dept.slug}`;
  // Structured data needs an ISO 8601 duration; "12-16 weeks" becomes P16W (the longest pace).
  const weeks = dept.duration.match(/\d+/g);
  const courseWorkload = weeks ? `P${weeks[weeks.length - 1]}W` : undefined;
  const faqs = departmentFaqs(dept);
  const fee = dept.planId ? planMinimum(dept.planId) : undefined;
  const updated = departmentUpdated(dept);

  const courseSchema = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: `${dept.title} Programme — Tech Faculty NG`,
    description: dept.metaDescription,
    url,
    dateModified: updated,
    keywords: dept.keywords.join(", "),
    inLanguage: "en-NG",
    teaches: dept.courses,
    provider: {
      "@type": "EducationalOrganization",
      name: "Tech Faculty NG",
      url: "https://techfaculty.ng/",
      areaServed: "NG",
    },
    offers: {
      "@type": "Offer",
      category: fee === 0 ? "Free" : "Paid",
      url,
      ...(fee !== undefined && {
        price: String(fee),
        priceCurrency: "NGN",
        availability: "https://schema.org/InStock",
      }),
    },
    hasCourseInstance: [
      { "@type": "CourseInstance", courseMode: "Online", courseWorkload },
      {
        "@type": "CourseInstance",
        courseMode: "Onsite",
        courseWorkload,
        location: {
          "@type": "Place",
          name: "Technology Incubation Centre, Nnewi",
          address: {
            "@type": "PostalAddress",
            addressLocality: "Nnewi",
            addressRegion: "Anambra State",
            addressCountry: "NG",
          },
        },
      },
    ],
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    url,
    dateModified: updated,
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://techfaculty.ng/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Departments",
        item: "https://techfaculty.ng/departments",
      },
      { "@type": "ListItem", position: 3, name: dept.title, item: url },
    ],
  };

  const related = departments.filter((d) => d.slug !== dept.slug).slice(0, 3);
  const guides = DEPARTMENT_GUIDES[dept.slug] ?? [];

  return (
    <EnrolProvider>
      <div className="min-h-screen bg-background">
        <>
          <script type="application/ld+json">
            {JSON.stringify(courseSchema)}
          </script>
          <script type="application/ld+json">
            {JSON.stringify(faqSchema)}
          </script>
          <script type="application/ld+json">
            {JSON.stringify(breadcrumbSchema)}
          </script>
        </>
        <Header />
        <main className="pt-20">
          <section className={`${PUBLIC_CONTAINER} pb-16 pt-6 sm:pt-10`}>
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "Departments", href: "/departments" },
                { label: dept.title },
              ]}
            />
            <Link to="/departments" className="mb-4 inline-flex">
              <Button variant="ghost" className="min-h-11">
                <ArrowLeft size={16} /> All departments
              </Button>
            </Link>
            <PublicHero
              eyebrow={
                <>
                  {dept.trending && (
                    <Badge
                      variant="secondary"
                      className="gap-1 px-3 py-1 text-xs"
                    >
                      <TrendingUp className="h-3 w-3" /> Trending
                    </Badge>
                  )}
                  <Badge variant="outline" className="px-3 py-1 text-xs">
                    {dept.difficulty}
                  </Badge>
                  <Badge variant="outline" className="gap-1 px-3 py-1 text-xs">
                    <Clock className="h-3 w-3" /> {dept.duration}
                  </Badge>
                  <Badge variant="outline" className="gap-1 px-3 py-1 text-xs">
                    <Users className="h-3 w-3" /> {dept.enrollment} enrolled
                  </Badge>
                </>
              }
              title={
                <>
                  <span className="text-gradient">{dept.title}</span> Department
                </>
              }
              description={dept.intro}
            />
            <div className="mx-auto mt-6 max-w-3xl">
              <DepartmentEnrolCard dept={dept} />
            </div>
            <div className="mt-4">
              <LastUpdated date={updated} />
            </div>
          </section>

          {/* Curriculum */}
          <section className={`${PUBLIC_CONTAINER} max-w-4xl pb-12`}>
            <div>
              <h2 className="text-2xl font-bold mb-4">What you will learn</h2>
              <div className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2">
                {dept.courses.map((course) => (
                  <div
                    key={course}
                    className={`${PUBLIC_CARD} flex items-start gap-2 p-4 text-sm`}
                  >
                    <CheckCircle2 className="h-4 w-4 mt-0.5 text-primary flex-shrink-0" />
                    <span>{course}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Tools */}
          <section className={`${PUBLIC_CONTAINER} max-w-4xl pb-12`}>
            <div>
              <h2 className="text-2xl font-bold mb-4">
                Tools and technologies
              </h2>
              <div className="flex flex-wrap gap-2">
                {dept.tools.map((tool) => (
                  <Badge
                    key={tool}
                    variant="secondary"
                    className="px-3 py-1 text-sm"
                  >
                    {tool}
                  </Badge>
                ))}
              </div>
            </div>
          </section>

          {/* Audience */}
          <section className={`${PUBLIC_CONTAINER} max-w-4xl pb-12`}>
            <div>
              <h2 className="text-2xl font-bold mb-4">
                Who this department is for
              </h2>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {dept.audience.map((a) => (
                  <li key={a} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 mt-0.5 text-primary flex-shrink-0" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Outcomes */}
          {dept.outcomes.length > 0 && (
          <section className={`${PUBLIC_CONTAINER} max-w-4xl pb-12`}>
            <div>
              <h2 className="text-2xl font-bold mb-4">
                Career outcomes and earning potential
              </h2>
              <div className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-3">
                {dept.outcomes.map((o) => (
                  <Card key={o.role} className={`${PUBLIC_CARD} h-full`}>
                    <CardContent className="p-5">
                      <p className="font-semibold mb-1">{o.role}</p>
                      <p className="text-sm text-muted-foreground">
                        {o.salary}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-3">
                Ranges reflect advertised Nigerian and remote-contract pay
                observed on our jobs board and partner platforms; individual
                offers vary.
              </p>
            </div>
          </section>
          )}

          {/* Guides */}
          {guides.length > 0 && (
            <section className={`${PUBLIC_CONTAINER} max-w-4xl pb-12`}>
              <div>
                <h2 className="text-2xl font-bold mb-4">
                  {dept.title} guides from our blog
                </h2>
                <div className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-3">
                  {guides.map((g) => (
                    <Link key={g.slug} to={`/blog/${g.slug}`}>
                      <Card className="h-full rounded-2xl shadow-sm transition-colors hover:border-link">
                        <CardContent className="p-5">
                          <p className="font-semibold">{g.label}</p>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* How to join */}
          <section className={`${PUBLIC_CONTAINER} max-w-4xl pb-12`}>
            <div>
              <h2 className="text-2xl font-bold mb-4">How to join</h2>
              <ol className="space-y-2 text-sm text-muted-foreground list-decimal list-inside">
                {dept.planId ? (
                  <>
                    <li>
                      Press Enrol for online classes (add a monthly tutor meetup
                      if you like), or choose your centre for physical classes.
                    </li>
                    <li>
                      Create your free account. Your Faculty ID is issued when
                      you enrol.
                    </li>
                    <li>
                      Pay by card, in full or in two instalments, or send your
                      request on WhatsApp and pay by transfer.
                    </li>
                    <li>
                      Start straight away, complete your projects and receive a
                      verifiable Tech Faculty certificate.
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      Message us on WhatsApp and we confirm the fee for the
                      modules you want.
                    </li>
                    <li>Create your account to receive a Faculty ID.</li>
                    <li>
                      Choose online classes, or physical classes at any of our
                      centres nationwide.
                    </li>
                    <li>
                      Complete your projects and receive a verifiable Tech
                      Faculty certificate.
                    </li>
                  </>
                )}
              </ol>
              <div className="flex flex-wrap gap-3 mt-5">
                {dept.planId && (
                  <EnrolButton
                    planId={dept.planId}
                    label={
                      dept.planId === "bootcamp-starter"
                        ? "Join free"
                        : "Enrol now"
                    }
                  />
                )}
                <JoinWhatsAppButton
                  url={dept.whatsappGroupUrl ?? COMMUNITY_WHATSAPP_URL}
                  groupName={dept.whatsappGroupUrl ? `the ${dept.title} WhatsApp group` : "the Tech Faculty WhatsApp community"}
                  captureSource={`department-footer:${dept.slug}`}
                  captureContext={dept.title}
                >
                  <span className="flex items-center justify-center gap-2">
                    Join Community <MessageCircle size={14} />
                  </span>
                </JoinWhatsAppButton>
                <Link to="/locations">
                  <Button variant="outline">Find a campus near you</Button>
                </Link>
                <Link to="/careers">
                  <Button variant="outline">See live tech jobs</Button>
                </Link>
              </div>
            </div>
          </section>

          {/* FAQ */}
          <section className={`${PUBLIC_CONTAINER} max-w-4xl pb-12`}>
            <div>
              <h2 className="text-2xl font-bold mb-4">
                {dept.title} — frequently asked questions
              </h2>
              <div className="space-y-4">
                {faqs.map((f) => (
                  <Card key={f.q} className={PUBLIC_CARD}>
                    <CardContent className="p-5">
                      <h3 className="font-semibold mb-2">{f.q}</h3>
                      <p className="text-sm text-muted-foreground">{f.a}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </section>

          {/* Related */}
          <section
            className={`${PUBLIC_CONTAINER} max-w-4xl ${PUBLIC_SECTION} border-t border-border`}
          >
            <div>
              <h2 className="text-2xl font-bold mb-4">
                Explore other departments
              </h2>
              <div className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-3">
                {related.map((d) => (
                  <Link key={d.slug} to={`/departments/${d.slug}`}>
                    <Card className="h-full hover:border-primary/50 transition-colors">
                      <CardContent className="p-5">
                        <p className="font-semibold mb-1">{d.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {d.tagline}
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </EnrolProvider>
  );
};

export default DepartmentDetail;
