import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { EditorialFade } from "@/components/motion-primitives";
import { formatEditorialDate } from "@/lib/format";
import { getCategoryBySlug, getPublishedArticles } from "@/lib/queries/public";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) return { title: "Category Not Found" };

  return {
    title: category.name,
    description:
      category.description || `Published articles in the ${category.name} section on BartaWaayaha.`,
  };
}

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const articles = await getPublishedArticles({ categorySlug: slug, limit: 36 });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <EditorialFade>
        <div className="mb-6">
          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Categories</span>
          </Link>
        </div>

        <header className="border-b border-border pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Section &middot; {category.articleCount}{" "}
            {category.articleCount === 1 ? "Article" : "Articles"}
          </p>
          <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
            {category.name}
          </h1>
          {category.description && (
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
              {category.description}
            </p>
          )}
        </header>

        {articles.length === 0 ? (
          <div className="mt-10 border border-border bg-card p-8 text-sm text-muted-foreground">
            No published articles in this category yet.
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
                  <p className="text-xs font-mono text-muted-foreground">
                    {article.readingTimeMinutes} min read
                    {article.publishedAt ? ` · ${formatEditorialDate(article.publishedAt)}` : ""}
                  </p>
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
                  {article.authorName && (
                    <p className="mt-3 text-xs font-medium text-foreground">
                      By {article.authorName}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </EditorialFade>
    </div>
  );
}
