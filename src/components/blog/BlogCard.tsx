import { ArrowRight, Clock, Heart } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { Badge } from "@/components/ui/badge";
import { getCategoryByName } from "@/data/blogCategories";
import type { BlogPost } from "@/types/blog";

const BlogCard = ({
  post,
  likeCount = 0,
}: {
  post: BlogPost;
  likeCount?: number;
}) => {
  const category = getCategoryByName(post.tags[0]);
  return (
    <article className="group relative flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-link sm:p-6">
      <div className="relative z-10 mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        {category ? (
          <Link to={`/blog/category/${category.slug}`} className="inline-flex">
            <Badge
              variant="secondary"
              className="px-3 py-1 text-[11px] font-medium hover:bg-secondary/80"
            >
              {post.tags[0]}
            </Badge>
          </Link>
        ) : (
          <Badge
            variant="secondary"
            className="px-3 py-1 text-[11px] font-medium"
          >
            {post.tags[0]}
          </Badge>
        )}
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <Clock size={12} /> {post.readTime} min read
        </span>
        {likeCount > 0 && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Heart size={12} /> {likeCount}
          </span>
        )}
      </div>
      <h2 className="text-lg font-semibold leading-snug tracking-tight group-hover:text-link">
        <Link
          to={`/blog/${post.slug}`}
          className="after:absolute after:inset-0 after:content-['']"
        >
          {post.title}
        </Link>
      </h2>
      <p className="mb-6 mt-3 line-clamp-4 flex-1 text-sm leading-relaxed text-muted-foreground">
        {post.description}
      </p>
      <span className="mt-auto inline-flex items-center gap-1.5 border-t border-border pt-4 text-sm font-medium text-link">
        Read article <ArrowRight size={14} />
      </span>
    </article>
  );
};

export default BlogCard;
