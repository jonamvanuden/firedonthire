import Link from "next/link";
import HeroLaptop from "@/components/HeroLaptop";
import ArticleCard from "@/components/ArticleCard";
import AboutCard from "@/components/AboutCard";
import ContactLink from "@/components/ContactLink";
import Newsletter from "@/components/Newsletter";
import { ArrowRight, BarChart, Hierarchy, Layers, Play, Robot } from "@/components/icons";
import { getHeroNarratives, getPosts } from "@/lib/content";

export const dynamic = "force-dynamic";

const topics = [
  { label: "AI Agents", Icon: Robot },
  { label: "Automation", Icon: Layers },
  { label: "System Design", Icon: Hierarchy },
  { label: "Business Efficiency", Icon: BarChart },
];

const DEFAULT_HERO = {
  slug: "default",
  headline: "Insights on AI, Automation & the",
  highlight: "Future of Work",
  subline: "A practical blog for companies that want to use AI and automation to get more done with fewer people.",
};

export default async function Home() {
  const [latest, heroes] = await Promise.all([getPosts(3), getHeroNarratives()]);
  // A/B/n test: each request gets one of the active hero narratives at random.
  const hero = heroes.length ? heroes[Math.floor(Math.random() * heroes.length)] : DEFAULT_HERO;

  return (
    <div data-track-page data-track-narrative={hero.slug} data-track-variant={hero.slug}>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1>
              {hero.headline} <span className="accent-text">{hero.highlight}</span>
            </h1>
            <p className="lead">{hero.subline}</p>
            <div className="hero-ctas">
              <Link href="#articles" className="btn btn-primary btn-lg" data-track-cta="hero_read_blog">
                Read the Blog <ArrowRight />
              </Link>
              <ContactLink cta="hero_work_with_me" className="btn btn-outline btn-lg">
                <Play /> Work With Me
              </ContactLink>
            </div>
          </div>

          <HeroLaptop />

          <ul className="topics">
            {topics.map(({ label, Icon }) => (
              <li key={label}>
                <span className="topic-icon">
                  <Icon />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="articles" className="container home-grid">
        <div>
          <div className="section-head">
            <h2>Latest Articles</h2>
            <Link href="/blog" className="link-accent" data-track-cta="home_view_all">
              View All Articles <ArrowRight />
            </Link>
          </div>
          <div className="articles">
            {latest.map((post) => (
              <ArticleCard key={post.slug} post={post} />
            ))}
          </div>
        </div>

        <aside className="sidebar">
          <AboutCard />
          <Newsletter />
        </aside>
      </section>
    </div>
  );
}
