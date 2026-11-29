import { Link } from "@/lib/router-compat";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { blogCategories, getCategoryByName } from "@/data/blogCategories";
import { useBlogLikeCounts } from "@/hooks/useBlogLikeCounts";
import { useAllBlogPosts } from "@/hooks/useBlogPostsData";
import BlogCard from "@/components/blog/BlogCard";
import {
  Breadcrumbs,
  PUBLIC_CONTAINER,
  PUBLIC_SECTION,
  PublicHero,
} from "@/components/public/PublicLayout";

const Blog = () => {
  const { posts: sortedPosts } = useAllBlogPosts();
  const categories = blogCategories;
  const likeCounts = useBlogLikeCounts();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const filtered = activeCategory
    ? sortedPosts.filter((p) => p.tags[0] === activeCategory)
    : sortedPosts;

  return (
    <div className="min-h-screen bg-background">
      <>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Blog",
            name: "Tech Faculty NG Blog",
            description:
              "Tech career guides, course deep-dives, and industry insights from Tech Faculty NG.",
            url: "https://techfaculty.ng/blog",
            publisher: {
              "@type": "Organization",
              name: "Tech Faculty NG",
              url: "https://techfaculty.ng",
            },
            blogPost: sortedPosts.map((post) => ({
              "@type": "BlogPosting",
              headline: post.title,
              description: post.description,
              datePublished: post.date,
              author: { "@type": "Organization", name: "Tech Faculty NG" },
              url: `https://techfaculty.ng/blog/${post.slug}`,
              keywords: post.tags.join(", "),
            })),
          })}
        </script>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Tech Faculty NG Blog Categories",
            itemListElement: blogCategories.map((c, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: c.name,
              url: `https://techfaculty.ng/blog/category/${c.slug}`,
            })),
          })}
        </script>
      </>
      <Header />
      <main className="pt-20">
        <section className={`${PUBLIC_CONTAINER} pb-12 pt-6 sm:pt-10`}>
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Blog" }]}
          />
          <PublicHero
            title={
              <>
                Blog &amp; <span className="text-gradient">Resources</span>
              </>
            }
            description="Practical guides, career tips, and industry insights to help you launch and grow your tech career in Nigeria."
          />
        </section>

        <section className={`${PUBLIC_CONTAINER} pb-8`}>
          <h2 className="sr-only">Browse by Category</h2>
          <div className="flex flex-wrap justify-center gap-2">
            <Badge
              variant={activeCategory === null ? "default" : "outline"}
              className="min-h-9 cursor-pointer px-4 py-1.5 text-sm"
              onClick={() => setActiveCategory(null)}
            >
              All
            </Badge>
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                to={`/blog/category/${cat.slug}`}
                aria-label={`${cat.name} category`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  setActiveCategory(cat.name);
                }}
              >
                <Badge
                  variant={activeCategory === cat.name ? "default" : "outline"}
                  className="min-h-9 cursor-pointer px-4 py-1.5 text-sm"
                >
                  {cat.name}
                </Badge>
              </Link>
            ))}
          </div>
          {activeCategory && getCategoryByName(activeCategory) && (
            <div className="mt-5 text-center">
              <Link
                to={`/blog/category/${getCategoryByName(activeCategory)!.slug}`}
                className="inline-flex min-h-11 items-center text-sm font-medium text-link hover:underline"
              >
                View full {activeCategory} category page →
              </Link>
            </div>
          )}
        </section>

        <section className={`${PUBLIC_CONTAINER} ${PUBLIC_SECTION} pt-8`}>
          <h2 className="sr-only">Recent Articles</h2>
          <div className="grid auto-rows-fr gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((post) => (
              <BlogCard
                key={post.slug}
                post={post}
                likeCount={likeCounts[post.slug]}
              />
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Blog;
