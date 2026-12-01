import { getRouteApi } from "@tanstack/react-router";
import { Instagram, Linkedin, Twitter } from "lucide-react";
import { Link } from "@/lib/router-compat";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { AUTHOR_URL, BLOG_AUTHOR, authorSchema } from "@/data/author";
import {
  Breadcrumbs,
  PUBLIC_CARD,
  PUBLIC_CONTAINER,
  PublicHero,
  PublicSectionHeading,
} from "@/components/public/PublicLayout";

const route = getRouteApi("/team/bill-achusim");
const socialClass =
  "flex h-11 w-11 items-center justify-center rounded-xl border border-border text-muted-foreground transition-colors hover:border-link hover:text-link";

const Founder = () => {
  const { articles } = route.useLoaderData();
  const schema = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: AUTHOR_URL,
    mainEntity: {
      ...authorSchema,
      alternateName: "Mr. Bill",
      description:
        "Nnamdi Bill Achusim, popularly known as Mr. Bill, is an architect, programmer and the founder of Tech Faculty NG, an AI-powered tech education platform licensed through NBTI. He founded it in 2022 at the Digital Village in Nnewi, Anambra State, holds a master's degree in Systems Engineering from the University of Lagos, remains its lead technical developer, and created the consumer apps Dear Claire, Eavesdrop, Ai Clopedia and Exams AI. He loves to write about tech advancement, careers, AI automation and building businesses in Nigeria.",
      knowsAbout: [
        "Software engineering",
        "Software architecture",
        "Tech education",
        "AI automation",
        "Architecture",
        "Consumer apps",
      ],
      homeLocation: { "@type": "Place", name: "Nnewi, Anambra State, Nigeria" },
    },
  };

  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json">{JSON.stringify(schema)}</script>
      <Header />
      <main className="pt-20">
        <section
          className={`${PUBLIC_CONTAINER} max-w-4xl pb-16 pt-6 sm:pt-10`}
        >
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "About Tech Faculty NG", href: "/about" },
              { label: "Team" },
              { label: BLOG_AUTHOR.name },
            ]}
          />
          <PublicHero title={BLOG_AUTHOR.name} description={BLOG_AUTHOR.role}>
            <div className="mt-6 flex items-center justify-center gap-3">
              <a
                href={BLOG_AUTHOR.linkedin}
                target="_blank"
                rel="me noopener"
                aria-label="Bill Achusim on LinkedIn"
                className={socialClass}
              >
                <Linkedin size={20} />
              </a>
              <a
                href={BLOG_AUTHOR.x}
                target="_blank"
                rel="me noopener"
                aria-label="Bill Achusim on X"
                className={socialClass}
              >
                <Twitter size={20} />
              </a>
              <a
                href={BLOG_AUTHOR.instagram}
                target="_blank"
                rel="me noopener"
                aria-label="Bill Achusim on Instagram"
                className={socialClass}
              >
                <Instagram size={20} />
              </a>
            </div>
          </PublicHero>
          <div
            className={`${PUBLIC_CARD} mt-6 space-y-4 p-5 leading-8 text-muted-foreground sm:p-8`}
          >
            <p>
              {BLOG_AUTHOR.fullName}, popularly known as Mr. Bill, is an
              architect, programmer and the founder of Tech Faculty NG, an
              AI-powered tech education platform. He brings an architect's eye
              for structure and a builder's hands-on discipline to everything he
              creates, from physical spaces to the digital platforms thousands
              of young Nigerians now learn and earn on.
            </p>
            <p>
              In 2022, at the Digital Village in Nnewi, Anambra State, Mr. Bill
              founded Tech Faculty NG on one simple conviction: talent in
              South-East Nigeria should not have to move to Lagos to be taken
              seriously. Under his leadership, the school has grown into a
              train, certify and employ ecosystem, licensed by the Federal
              Ministry of Science, Technology and Innovation through NBTI, with
              a Talent Pool that connects graduates to paid work and a growing
              services arm that helps small businesses and solo founders get
              online, get found and grow.
            </p>
            <p>
              He holds a master's degree in Systems Engineering from the
              University of Lagos and remains Tech Faculty NG's lead technical
              developer, personally building the platforms behind its classes
              and talent network. He is also the creator of a growing family of
              consumer apps, including Dear Claire, an anonymous companion app,
              alongside Eavesdrop, Ai Clopedia and Exams AI.
            </p>
            <p>
              Mr. Bill loves to write about tech advancement, careers, AI
              automation and building businesses in Nigeria.
            </p>
          </div>
          <p className="mt-6 text-sm">
            <Link
              to="/outcomes"
              className="inline-flex min-h-11 items-center text-link hover:underline"
            >
              See our student outcomes and how we count them
            </Link>
          </p>
        </section>

        {articles.length > 0 && (
          <section className="border-t border-border bg-muted/30 py-16 sm:py-20">
            <div className={`${PUBLIC_CONTAINER} max-w-4xl`}>
              <PublicSectionHeading
                title="Recent articles by Bill"
                align="left"
              />
              <ul className="grid auto-rows-fr gap-3">
                {articles.map((a) => (
                  <li
                    key={a.slug}
                    className={`${PUBLIC_CARD} flex flex-col gap-2 p-5 sm:flex-row sm:items-baseline sm:gap-4`}
                  >
                    <time
                      dateTime={a.date}
                      className="w-28 shrink-0 text-sm text-muted-foreground"
                    >
                      {new Date(a.date).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </time>
                    <Link
                      to={`/blog/${a.slug}`}
                      className="font-medium leading-relaxed hover:text-link"
                    >
                      {a.title}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-sm">
                <Link
                  to="/blog"
                  className="inline-flex min-h-11 items-center text-link hover:underline"
                >
                  All articles
                </Link>
              </p>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Founder;
