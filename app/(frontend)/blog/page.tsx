import type { Metadata } from "next";
import Link from "next/link";
import ArticleCard from "@/components/ArticleCard";
import { getCategories, getPosts, termBySlug } from "@/lib/content";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ category?: string; tag?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { category, tag } = await searchParams;
  const [c, t] = await Promise.all([termBySlug("categories", category), termBySlug("tags", tag)]);
  return { title: t ? `#${t.name}` : c ? c.name : "All Articles" };
}

export default async function BlogIndex({ searchParams }: Props) {
  const { category, tag } = await searchParams;
  const [posts, categories, activeTag] = await Promise.all([
    getPosts(100, { category, tag }),
    getCategories(),
    termBySlug("tags", tag),
  ]);
  const activeCat = categories.find((c) => c.slug === category);

  const href = (c?: string) => {
    const q = new URLSearchParams();
    if (c) q.set("category", c);
    if (tag) q.set("tag", tag);
    const s = q.toString();
    return s ? `/blog?${s}` : "/blog";
  };

  return (
    <section className="container page">
      <h1 className="page-title">{activeTag ? `#${activeTag.name}` : activeCat ? activeCat.name : "All Articles"}</h1>
      <p className="lead">Practical writing on AI agents, automation and running a leaner business.</p>

      <nav className="filter-bar" aria-label="Categories">
        <Link href={href()} className={`filter-pill ${!category ? "on" : ""}`}>
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={href(c.slug)}
            className={`filter-pill cat-${c.color ?? "orange"} ${category === c.slug ? "on" : ""}`}
          >
            {c.name}
          </Link>
        ))}
        {activeTag && (
          <Link href={category ? `/blog?category=${category}` : "/blog"} className="filter-pill tag-active">
            #{activeTag.name} ✕
          </Link>
        )}
      </nav>

      {posts.length === 0 ? (
        <p className="muted empty-state">No articles here yet.</p>
      ) : (
        <div className="articles articles-wide">
          {posts.map((post) => (
            <ArticleCard key={post.slug} post={post} />
          ))}
        </div>
      )}
    </section>
  );
}
