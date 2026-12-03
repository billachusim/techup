// Mid-article call to action for blog posts that aren't SIWES posts (those have their own
// funnel). Weekend conversion pass, 3 Dec 2026: most search visitors land on salary, AI-jobs
// and pricing articles and left with no next step. Match the offer to why they came.

export type BlogCtaKind = "business" | "earn" | "learn";

export type BlogCta = {
  kind: BlogCtaKind;
  heading: string;
  text: string;
  primary: { href: string; label: string };
  secondary: { href: string; label: string };
};

type PostLike = { slug: string; title: string; tags: string[] };

const BUSINESS = /startups? & business|nigerian business|small business|\bsme\b|hire |hiring|how to hire|cost to build|website cost|for businesses|first customers|pricing|services|agency|digiti[sz]ation/i;
const EARN = /remote|ai jobs|ai training|side hustle|pay[- ]per[- ]task|freelanc|outlier|mercor|micro1|handshake|\bearn(ing)?\b|make money|dollars/i;

export function blogCtaKind(post: PostLike): BlogCtaKind {
  const text = `${post.slug} ${post.title} ${post.tags.join(" ")}`;
  // A pricing article for buyers ("cost to build a website") is business, even if tagged Freelancing.
  if (/cost-to-build|how-to-hire|hire-|first-customers|for-nigerian-businesses|small-business/i.test(post.slug)) return "business";
  if (EARN.test(text)) return "earn";
  if (BUSINESS.test(text)) return "business";
  return "learn";
}

export function blogCtaFor(post: PostLike): BlogCta {
  const kind = blogCtaKind(post);
  if (kind === "business") {
    return {
      kind,
      heading: "Want this done for your business?",
      text: "Our vetted talents build websites, run social media, design flyers and more. You pay per result, with the price shown upfront.",
      primary: { href: "/services", label: "See services and prices" },
      secondary: { href: "/business", label: "Register your business free" },
    };
  }
  if (kind === "earn") {
    return {
      kind,
      heading: "Start earning while you learn",
      text: "Do a free entry task, get approved, then take paid tasks. First pay within 48 hours of approval, then every Friday. We never charge you to join or withdraw.",
      primary: { href: "/talent", label: "Start earning" },
      secondary: { href: "/careers", label: "See remote jobs" },
    };
  }
  return {
    kind,
    heading: "Ready to train for this?",
    text: "Online classes from ₦50,000 or physical classes at 22 centres, with a certificate and job support. Not sure yet? Start with the Free AI Course.",
    primary: { href: "/departments", label: "See courses and fees" },
    secondary: { href: "/talent", label: "Or start earning now" },
  };
}
