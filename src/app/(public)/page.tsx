import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EditorialFade, EditorialReveal } from "@/components/motion-primitives";
import { Button } from "@/components/ui/button";
import { formatEditorialDate } from "@/lib/format";
import {
  checkPublicDatabaseReady,
  getPopularPublishedArticles,
  getPublishedArticles,
  getPublishedCategories,
} from "@/lib/queries/public";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const EDITORIAL_PRINCIPLES = [
  {
    index: "01",
    title: "Independent Essays & Reporting",
    summary:
      "Measured journalism on culture, civic life, technology, and contemporary affairs.",
  },
  {
    index: "02",
    title: "Curated Editorial Desks",
    summary:
      "Organized into focused topic sections so readers can follow the subjects that matter most.",
  },
  {
    index: "03",
    title: "Designed for Quiet Reading",
    summary:
      "Restrained typography, deliberate whitespace, and clear hierarchy across desktop and mobile.",
  },
];

export default async function HomePage() {
  const [dbStatus, settings, articles, popularArticles, categories] = await Promise.all([
    checkPublicDatabaseReady(),
    getSiteSettings(),
    getPublishedArticles({ limit: 12 }),
    getPopularPublishedArticles(4),
    getPublishedCategories(),
  ]);

  const leadArticle = articles.find((a) => a.isFeatured) ?? articles[0] ?? null;
  const featuredHighlights = articles
    .filter((a) => a.id !== leadArticle?.id && (a.isFeatured || a.isEditorsPick))
    .slice(0, 3);
  const latestSidebar =
    featuredHighlights.length > 0
      ? featuredHighlights
      : articles.filter((a) => a.id !== leadArticle?.id).slice(0, 3);

  const sidebarIds = new Set(latestSidebar.map((a) => a.id));
  const latestGrid = articles
    .filter((a) => a.id !== leadArticle?.id && !sidebarIds.has(a.id))
    .slice(0, 6);

  const formattedToday = formatEditorialDate(new Date());

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Masthead Dateline & Category Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          <span className="font-semibold uppercase tracking-[0.14em] text-accent">
            Digital Magazine
          </span>
          <span aria-hidden="true">&middot;</span>
          <time dateTime={new Date().toISOString().slice(0, 10)}>{formattedToday}</time>
        </div>
        {categories.length > 0 && (
          <nav aria-label="Category links" className="flex flex-wrap items-center gap-4">
            {categories.slice(0, 6).map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="transition-colors hover:text-foreground"
              >
                {cat.name}
              </Link>
            ))}
          </nav>
        )}
      </div>

      {!dbStatus.ready ? (
        <section className="border-b border-border py-12">
          <div
            role="alert"
            className="border border-destructive/40 bg-destructive/10 p-6 text-sm text-destructive"
          >
            <p className="font-semibold">Database Unavailable</p>
            <p className="mt-1">{dbStatus.errorMessage}</p>
          </div>
        </section>
      ) : leadArticle ? (
        <EditorialFade>
          {/* Featured & Latest Lead Section */}
          <section className="grid gap-10 border-b border-border py-10 lg:grid-cols-12 lg:gap-12">
            <article className="lg:col-span-7">
              {leadArticle.featuredImageUrl && (
                <Link href={`/articles/${leadArticle.slug}`} className="block">
                  <div className="mb-6 aspect-[16/10] w-full overflow-hidden bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={leadArticle.featuredImageUrl}
                      alt={leadArticle.featuredImageAlt || leadArticle.title}
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.015]"
                    />
                  </div>
                </Link>
              )}
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                {leadArticle.categorySlug && leadArticle.categoryName ? (
                  <Link href={`/categories/${leadArticle.categorySlug}`} className="hover:underline">
                    {leadArticle.categoryName}
                  </Link>
                ) : (
                  <span>Featured Story</span>
                )}
                <span className="text-muted-foreground">&middot;</span>
                <span className="font-normal text-muted-foreground">
                  {leadArticle.readingTimeMinutes} min read
                </span>
              </div>
              <h1 className="mt-3 font-serif text-3xl font-semibold leading-[1.15] tracking-tight sm:text-4xl lg:text-[2.75rem]">
                <Link
                  href={`/articles/${leadArticle.slug}`}
                  className="transition-colors hover:text-accent"
                >
                  {leadArticle.title}
                </Link>
              </h1>
              {leadArticle.excerpt && (
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
                  {leadArticle.excerpt}
                </p>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                {leadArticle.authorName && (
                  <span className="font-medium text-foreground">{leadArticle.authorName}</span>
                )}
                {leadArticle.publishedAt && (
                  <time dateTime={leadArticle.publishedAt.toISOString()}>
                    {formatEditorialDate(leadArticle.publishedAt)}
                  </time>
                )}
              </div>
            </article>

            <aside className="flex flex-col justify-between border-t border-border pt-8 lg:col-span-5 lg:border-s lg:border-t-0 lg:ps-10 lg:pt-0">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {featuredHighlights.length > 0 ? "Featured & Editor's Picks" : "Latest Dispatches"}
                </h2>
                {latestSidebar.length === 0 ? (
                  <p className="mt-4 text-sm text-muted-foreground">
                    More stories will appear here as new articles are published.
                  </p>
                ) : (
                  <div className="mt-4 divide-y divide-border">
                    {latestSidebar.map((article) => (
                      <article key={article.id} className="py-5 first:pt-2 last:pb-0">
                        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
                          <span>{article.categoryName ?? "Editorial"}</span>
                          <span className="text-muted-foreground">&middot;</span>
                          <span className="font-normal text-muted-foreground">
                            {article.readingTimeMinutes} min read
                          </span>
                        </div>
                        <h3 className="mt-1.5 font-serif text-xl font-semibold leading-snug">
                          <Link
                            href={`/articles/${article.slug}`}
                            className="transition-colors hover:text-accent"
                          >
                            {article.title}
                          </Link>
                        </h3>
                        {article.excerpt && (
                          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                            {article.excerpt}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
              <div className="mt-8 border-t border-border pt-5">
                <Link
                  href="/articles"
                  className="inline-flex items-center gap-2 text-sm font-medium text-foreground transition-colors hover:text-accent"
                >
                  <span>Browse all articles</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </aside>
          </section>

          {/* Latest Posts Grid */}
          {latestGrid.length > 0 && (
            <EditorialReveal>
              <section className="border-b border-border py-12">
                <div className="mb-8 flex items-baseline justify-between border-b border-border pb-3">
                  <h2 className="font-serif text-2xl font-semibold tracking-tight">Latest Posts</h2>
                  <Link
                    href="/articles"
                    className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-accent"
                  >
                    View archive
                  </Link>
                </div>
                <div className="grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
                  {latestGrid.map((article) => (
                    <article key={article.id} className="flex flex-col">
                      {article.featuredImageUrl && (
                        <Link href={`/articles/${article.slug}`} className="mb-4 block">
                          <div className="aspect-[4/3] w-full overflow-hidden bg-muted">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={article.featuredImageUrl}
                              alt={article.featuredImageAlt || article.title}
                              className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                            />
                          </div>
                        </Link>
                      )}
                      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
                        <span>{article.categoryName ?? "Article"}</span>
                        <span className="text-muted-foreground">&middot;</span>
                        <span className="font-normal text-muted-foreground">
                          {article.readingTimeMinutes} min read
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-serif text-xl font-semibold leading-snug">
                        <Link
                          href={`/articles/${article.slug}`}
                          className="transition-colors hover:text-accent"
                        >
                          {article.title}
                        </Link>
                      </h3>
                      {article.excerpt && (
                        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                          {article.excerpt}
                        </p>
                      )}
                      <div className="mt-auto pt-4 text-xs text-muted-foreground">
                        {article.authorName && <span>{article.authorName}</span>}
                        {article.authorName && article.publishedAt && <span> &middot; </span>}
                        {article.publishedAt && (
                          <time dateTime={article.publishedAt.toISOString()}>
                            {formatEditorialDate(article.publishedAt)}
                          </time>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            </EditorialReveal>
          )}

          {/* Popular Articles (shown when view data is available) */}
          {popularArticles.length > 0 && (
            <EditorialReveal>
              <section className="border-b border-border py-12">
                <div className="mb-8 flex items-baseline justify-between border-b border-border pb-3">
                  <h2 className="font-serif text-2xl font-semibold tracking-tight">
                    Most Read
                  </h2>
                  <span className="text-xs font-mono uppercase tracking-[0.12em] text-muted-foreground">
                    Reader Favorites
                  </span>
                </div>
                <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
                  {popularArticles.map((article, idx) => (
                    <article key={article.id} className="border-t border-border pt-4">
                      <span className="font-mono text-xs text-accent">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <h3 className="mt-2 font-serif text-lg font-semibold leading-snug">
                        <Link
                          href={`/articles/${article.slug}`}
                          className="transition-colors hover:text-accent"
                        >
                          {article.title}
                        </Link>
                      </h3>
                      <p className="mt-2 font-mono text-[11px] text-muted-foreground">
                        {article.viewCount} views &middot; {article.readingTimeMinutes} min read
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            </EditorialReveal>
          )}
        </EditorialFade>
      ) : (
        <EditorialFade>
          {/* Editorial Frontispiece when no articles are published yet */}
          <section className="grid gap-10 border-b border-border py-12 lg:grid-cols-12 lg:gap-12 lg:py-16">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                {settings.siteName}
              </p>
              <h1 className="mt-4 font-serif text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl">
                Independent Journalism, Essays &amp; Cultural Reporting
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                {settings.siteTagline}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild variant="default" size="lg">
                  <Link href="/articles">
                    <span>Browse Articles</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/categories">Explore Categories</Link>
                </Button>
              </div>
            </div>

            <div className="border-t border-border pt-8 lg:col-span-5 lg:border-s lg:border-t-0 lg:ps-10 lg:pt-0">
              <div className="divide-y divide-border">
                {EDITORIAL_PRINCIPLES.map((item) => (
                  <div key={item.index} className="py-5 first:pt-0 last:pb-0">
                    <span className="font-mono text-xs text-accent">{item.index}</span>
                    <h2 className="mt-1 font-serif text-xl font-semibold leading-snug">
                      {item.title}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {item.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <EditorialReveal>
            <section className="border-b border-border py-12">
              <div className="flex flex-col items-start justify-between gap-6 border border-border bg-card p-8 sm:flex-row sm:items-center">
                <div className="max-w-xl">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    First Edition Coming Soon
                  </p>
                  <h2 className="mt-2 font-serif text-2xl font-semibold">
                    No published stories yet
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Publish your first article from the editorial desk and it will appear here
                    automatically with category links and reader discussion.
                  </p>
                </div>
                <Button asChild variant="accent" className="shrink-0">
                  <Link href="/admin/articles/new">Write First Article</Link>
                </Button>
              </div>
            </section>
          </EditorialReveal>
        </EditorialFade>
      )}

      {/* Categories Section */}
      {categories.length > 0 && (
        <EditorialReveal>
          <section className="py-12">
            <div className="mb-8 flex items-baseline justify-between border-b border-border pb-3">
              <h2 className="font-serif text-2xl font-semibold tracking-tight">
                Editorial Sections
              </h2>
              <Link
                href="/categories"
                className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-accent"
              >
                All categories
              </Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {categories.slice(0, 6).map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="group border border-border bg-card p-6 transition-colors hover:border-accent"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-xl font-semibold transition-colors group-hover:text-accent">
                      {cat.name}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {cat.articleCount} {cat.articleCount === 1 ? "story" : "stories"}
                    </span>
                  </div>
                  {cat.description && (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {cat.description}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </section>
        </EditorialReveal>
      )}
    </div>
  );
}
