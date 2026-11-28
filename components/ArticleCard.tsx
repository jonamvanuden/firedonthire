import Link from "next/link";
import ArticleArt from "./ArticleArt";
import { Calendar, Clock } from "./icons";
import { formatDate, type PostSummary } from "@/lib/content";

export default function ArticleCard({ post }: { post: PostSummary }) {
  return (
    <Link href={`/blog/${post.slug}`} className="card article-card">
      <div className="article-art">
        {post.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.coverUrl} alt="" />
        ) : (
          <ArticleArt variant={post.art} />
        )}
        {post.category && <span className={`tag cat-${post.category.color ?? "orange"}`}>{post.category.name}</span>}
      </div>
      <div className="article-body">
        <h3>{post.title}</h3>
        <p>{post.excerpt}</p>
        {post.tags.length > 0 && (
          <div className="card-tags">
            {post.tags.slice(0, 3).map((t) => (
              <span key={t.id}>#{t.slug}</span>
            ))}
          </div>
        )}
        <div className="meta">
          <span>
            <Calendar /> {formatDate(post.publishedAt)}
          </span>
          <span>
            <Clock /> {post.readTime} min read
          </span>
        </div>
      </div>
    </Link>
  );
}
