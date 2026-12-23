import type { Metadata } from "next";
import Link from "next/link";
import { EditorialFade } from "@/components/motion-primitives";
import { Button } from "@/components/ui/button";
import { formatEditorialDate } from "@/lib/format";
import {
  checkPublicDatabaseReady,
  getPublishedArticles,
  getPublishedCategories,
} from "@/lib/queries/public";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Articles",
  description: "Browse all published essays, features, and editorial dispatches on BartaWaayaha.",
};

export default async function ArticlesIndexPage() {
  const [dbStatus, articles, categories] = await Promise.all([
    checkPublicDatabaseReady(),
    getPublishedArticles({ limit: 36 }),
    getPublishedCategories(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <EditorialFade>
        <header className="border-b border-border pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Editorial Archive
          </p>
          <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
            All Articles
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
            Essays, investigative reporting, and cultural commentary published by BartaWaayaha.
          </p>

          {categories.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">Sections:</span>
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="border border-border bg-card px-2.5 py-1 text-xs transition-colors hover:border-accent hover:text-accent"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}
        </header>

        {!dbStatus.ready ? (
          <div
            role="alert"
            className="mt-10 border border-destructive/40 bg-destructive/10 p-6 text-sm text-destructive"
          >
            <p className="font-semibold">Database Unavailable</p>
            <p className="mt-1">{dbStatus.errorMessage}</p>
          </div>
        ) : articles.length === 0 ? (
          <div className="mt-10 border border-border bg-card p-8 sm:p-10">
            <h2 className="font-serif text-2xl font-semibold">No published articles yet</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Once an article is published in the editorial dashboard, it will appear here
              automatically.
            </p>
            <div className="mt-6">
              <Button asChild variant="accent">
                <Link href="/admin/articles/new">Write an Article</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {articles.map((article) => (
              <article
                key={article.id}
                className="grid gap-6 py-8 md:grid-cols-12 md:items-center"
              >
                {article.featuredImageUrl && (
                  <Link
                    href={`/articles/${article.slug}`}
                    className="block aspect-[4/3] overflow-hidden bg-muted md:col-span-4"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={article.featuredImageUrl}
                      alt={article.featuredImageAlt || article.title}
                      className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                    />
                  </Link>
                )}
                <div className={article.featuredImageUrl ? "md:col-span-8" : "md:col-span-12"}>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-accent">
                    {article.categorySlug && article.categoryName ? (
                      <Link
                        href={`/categories/${article.categorySlug}`}
                        className="hover:underline"
                      >
                        {article.categoryName}
                      </Link>
                    ) : (
                      <span>Editorial</span>
                    )}
                    <span className="text-muted-foreground">&middot;</span>
                    <span className="font-normal text-muted-foreground">
                      {article.readingTimeMinutes} min read
                    </span>
                  </div>
                  <h2 className="mt-2 font-serif text-2xl font-semibold leading-snug">
                    <Link
                      href={`/articles/${article.slug}`}
                      className="transition-colors hover:text-accent"
                    >
                      {article.title}
                    </Link>
                  </h2>
                  {article.excerpt && (
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                      {article.excerpt}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    {article.authorName && (
                      <span className="font-medium text-foreground">{article.authorName}</span>
                    )}
                    {article.publishedAt && (
                      <time dateTime={article.publishedAt.toISOString()}>
                        {formatEditorialDate(article.publishedAt)}
                      </time>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </EditorialFade>
    </div>
  );
}
