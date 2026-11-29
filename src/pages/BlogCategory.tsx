import { Link, useParams, Navigate } from "@/lib/router-compat";
import { useMemo } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCategoryBySlug, blogCategories } from "@/data/blogCategories";
import { useBlogLikeCounts } from "@/hooks/useBlogLikeCounts";
import { useAllBlogPosts } from "@/hooks/useBlogPostsData";
import BlogCard from "@/components/blog/BlogCard";
import {
  Breadcrumbs,
  PUBLIC_CONTAINER,
  PUBLIC_SECTION,
  PublicHero,
} from "@/components/public/PublicLayout";

const BlogCategory = () => {
  const { slug } = useParams<{ slug: string }>();
  const category = slug ? getCategoryBySlug(slug) : undefined;
  const likeCounts = useBlogLikeCounts();
  const { posts: allPosts } = useAllBlogPosts();

  const posts = useMemo(() => {
    if (!category) return [];
    return allPosts.filter((p) => p.tags[0] === category.name);
  }, [category, allPosts]);

  if (!category) return <Navigate to="/blog" replace />;
  const url = `https://techfaculty.ng/blog/category/${category.slug}`;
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
        name: "Blog",
        item: "https://techfaculty.ng/blog",
      },
      { "@type": "ListItem", position: 3, name: category.name, item: url },
    ],
  };
  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${category.name} — Tech Faculty NG Blog`,
    description: category.description,
    url,
    isPartOf: {
      "@type": "Blog",
      name: "Tech Faculty NG Blog",
      url: "https://techfaculty.ng/blog",
    },
    keywords: category.keywords.join(", "),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: posts.length,
      itemListElement: posts.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `https://techfaculty.ng/blog/${p.slug}`,
        name: p.title,
      })),
    },
  };

  return (
    <div className="min-h-screen bg-background">
      <>
        <script type="application/ld+json">
          {JSON.stringify(breadcrumbSchema)}
        </script>
        <script type="application/ld+json">
          {JSON.stringify(collectionSchema)}
        </script>
      </>
      <Header />
      <main className="pt-20">
        <section className={`${PUBLIC_CONTAINER} pb-10 pt-6 sm:pt-10`}>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Blog", href: "/blog" },
              { label: category.name },
            ]}
          />
          <PublicHero
            title={<span className="text-gradient">{category.name}</span>}
            description={category.intro}
          />
          <Link to="/blog" className="mt-4 inline-flex">
            <Button variant="ghost" className="min-h-11">
              <ArrowLeft size={16} /> All categories
            </Button>
          </Link>
        </section>

        <section className={`${PUBLIC_CONTAINER} pb-8`}>
          <div className="flex flex-wrap justify-center gap-2">
            <Link to="/blog">
              <Badge
                variant="outline"
                className="min-h-9 cursor-pointer px-4 py-1.5 text-sm"
              >
                All
              </Badge>
            </Link>
            {blogCategories.map((c) => (
              <Link key={c.slug} to={`/blog/category/${c.slug}`}>
                <Badge
                  variant={c.slug === category.slug ? "default" : "outline"}
                  className="min-h-9 cursor-pointer px-4 py-1.5 text-sm"
                >
                  {c.name}
                </Badge>
              </Link>
            ))}
          </div>
        </section>

        <section className={`${PUBLIC_CONTAINER} ${PUBLIC_SECTION} pt-8`}>
          {posts.length === 0 ? (
            <p className="text-muted-foreground">
              No posts in this category yet — check back soon.
            </p>
          ) : (
            <div className="grid auto-rows-fr gap-4 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <BlogCard
                  key={post.slug}
                  post={post}
                  likeCount={likeCounts[post.slug]}
                />
              ))}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default BlogCategory;
