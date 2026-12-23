import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { EditorialFade } from "@/components/motion-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatEditorialDate } from "@/lib/format";
import {
  checkPublicDatabaseReady,
  getPublishedCategories,
  getPublishedTags,
  searchPublishedArticles,
} from "@/lib/queries/public";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search",
  description: "Search published articles across BartaWaayaha.",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; tag?: string }>;
}) {
  const { q = "", category = "", tag = "" } = await searchParams;
  const query = q.trim();
  const categorySlug = category.trim();
  const tagSlug = tag.trim();

  const [dbStatus, results, categories, tags] = await Promise.all([
    checkPublicDatabaseReady(),
    query || categorySlug || tagSlug
      ? searchPublishedArticles(query, {
          categorySlug: categorySlug || undefined,
          tagSlug: tagSlug || undefined,
        })
      : Promise.resolve([]),
    getPublishedCategories(),
    getPublishedTags(),
  ]);

  const hasFilters = Boolean(query || categorySlug || tagSlug);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <EditorialFade>
        <header className="border-b border-border pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Archive Search
          </p>
          <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
            Search Articles
          </h1>
          <p className="mt-3 text-base text-muted-foreground">
            Search published essays, reports, and dispatches by keyword, category, or tag.
          </p>

          <form action="/search" method="get" className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                name="q"
                defaultValue={query}
                placeholder="Search titles, excerpts, or topics..."
                className="h-10 ps-9"
              />
            </div>
            {categories.length > 0 && (
              <select
                name="category"
                defaultValue={categorySlug}
                aria-label="Filter by category"
                className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            )}
            <Button type="submit" variant="default" className="h-10 px-5">
              Search
            </Button>
          </form>

          {tags.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Topics:</span>
              {tags.slice(0, 12).map((t) => (
                <Link
                  key={t.id}
                  href={`/search?tag=${encodeURIComponent(t.slug)}`}
                  className={
                    tagSlug === t.slug
                      ? "border border-accent bg-accent px-2 py-0.5 text-xs text-accent-foreground"
                      : "border border-border bg-card px-2 py-0.5 text-xs text-muted-foreground hover:border-accent hover:text-foreground"
                  }
                >
                  #{t.name}
                </Link>
              ))}
              {hasFilters && (
                <Link
                  href="/search"
                  className="ms-2 text-xs text-accent hover:underline"
                >
                  Clear filters
                </Link>
              )}
            </div>
          )}
        </header>

        <div className="mt-8">
          {!dbStatus.ready ? (
            <div
              role="alert"
              className="border border-destructive/40 bg-destructive/10 p-6 text-sm text-destructive"
            >
              <p className="font-semibold">Database Unavailable</p>
              <p className="mt-1">{dbStatus.errorMessage}</p>
            </div>
          ) : !hasFilters ? (
            <p className="text-sm text-muted-foreground">
              Enter a search term above or pick a topic tag to discover published articles.
            </p>
          ) : results.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No published articles matched your search. Try a different keyword or browse{" "}
              <Link href="/articles" className="text-accent underline">
                all articles
              </Link>
              .
            </p>
          ) : (
            <div>
              <p className="mb-4 font-mono text-xs text-muted-foreground">
                {results.length} {results.length === 1 ? "result" : "results"} found
              </p>
              <div className="divide-y divide-border">
                {results.map((article) => (
                  <article key={article.id} className="py-6">
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
                      <span>{article.categoryName ?? "Editorial"}</span>
                      <span className="text-muted-foreground">&middot;</span>
                      <span className="font-normal text-muted-foreground">
                        {article.readingTimeMinutes} min read
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-serif text-2xl font-semibold">
                      <Link
                        href={`/articles/${article.slug}`}
                        className="transition-colors hover:text-accent"
                      >
                        {article.title}
                      </Link>
                    </h2>
                    {article.excerpt && (
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {article.excerpt}
                      </p>
                    )}
                    <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                      {article.authorName && <span>{article.authorName}</span>}
                      {article.publishedAt && (
                        <time dateTime={article.publishedAt.toISOString()}>
                          {formatEditorialDate(article.publishedAt)}
                        </time>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </EditorialFade>
    </div>
  );
}
