import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RichText } from "@payloadcms/richtext-lexical/react";
import { auth } from "@/auth";
import ArticleArt from "@/components/ArticleArt";
import ContactLink from "@/components/ContactLink";
import CommentsSection from "@/components/CommentsSection";
import LikeButton from "@/components/LikeButton";
import Newsletter from "@/components/Newsletter";
import { ArrowRight, Calendar, Clock } from "@/components/icons";
import { formatDate, getLikeInfo, getPostBySlug, getRelatedPosts } from "@/lib/content";
import ArticleCard from "@/components/ArticleCard";

type Props = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  return post ? { title: post.title, description: post.excerpt } : {};
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();

  const session = await auth();
  const userId = session?.user?.id || undefined;
  const [likes, related] = await Promise.all([getLikeInfo(post.id, userId), getRelatedPosts(post)]);

  return (
    <article
      className="container post"
      data-track-page
      data-track-post={post.slug}
      data-track-narrative={post.narrative ?? undefined}
    >
      <Link href="/blog" className="link-accent back">
        ← All articles
      </Link>
      {post.category && (
        <Link href={`/blog?category=${post.category.slug}`} className={`tag tag-static cat-${post.category.color ?? "orange"}`}>
          {post.category.name}
        </Link>
      )}
      <h1 className="post-title">{post.title}</h1>
      <div className="post-meta-row">
        <div className="meta">
          <span>
            <Calendar /> {formatDate(post.publishedAt)}
          </span>
          <span>
            <Clock /> {post.readTime} min read
          </span>
        </div>
        <div className="post-actions">
          <LikeButton postId={post.id} initialCount={likes.count} initialLiked={likes.liked} signedIn={!!userId} />
          <a href="#comments" className="comment-jump">
            Comments ↓
          </a>
        </div>
      </div>

      <div className="post-cover">
        {post.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.coverUrl} alt="" />
        ) : (
          <ArticleArt variant={post.art} />
        )}
      </div>

      <div className="post-body">
        <p className="lead">{post.excerpt}</p>
        {post.content && <RichText data={post.content} />}
      </div>

      {post.tags.length > 0 && (
        <div className="post-tags">
          {post.tags.map((t) => (
            <Link key={t.id} href={`/blog?tag=${t.slug}`} className="tag-chip">
              #{t.name}
            </Link>
          ))}
        </div>
      )}

      <div className="post-end-actions">
        <span>Enjoyed this?</span>
        <LikeButton postId={post.id} initialCount={likes.count} initialLiked={likes.liked} signedIn={!!userId} />
      </div>

      <div className="post-cta card">
        <div>
          <h2>Want this in your business?</h2>
          <p>Let’s find the work in your company that an AI agent could own.</p>
        </div>
        <ContactLink cta="post_work_with_me" className="btn btn-primary">
          Work With Me <ArrowRight />
        </ContactLink>
      </div>

      <CommentsSection postId={post.id} slug={post.slug} />

      {related.length > 0 && (
        <section className="related">
          <h2>Related articles</h2>
          <div className="articles">
            {related.map((p) => (
              <ArticleCard key={p.slug} post={p} />
            ))}
          </div>
        </section>
      )}

      <div className="post-newsletter">
        <Newsletter />
      </div>
    </article>
  );
}
