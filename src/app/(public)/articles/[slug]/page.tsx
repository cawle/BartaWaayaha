import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EditorialFade } from "@/components/motion-primitives";
import { ArticleComments } from "@/components/public/article-comments";
import { ArticleViewTracker } from "@/components/public/article-view-tracker";
import { StructuredArticleContent } from "@/components/public/structured-content";
import { formatEditorialDate } from "@/lib/format";
import { getPublishedArticleBySlug } from "@/lib/queries/public";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublishedArticleBySlug(slug);
  if (!result) {
    return { title: "Article Not Found" };
  }

  const { article } = result;
  return {
    title: article.seoTitle || article.title,
    description: article.seoDescription || article.excerpt || undefined,
    alternates: article.canonicalUrl ? { canonical: article.canonicalUrl } : undefined,
    openGraph: {
      type: "article",
      title: article.seoTitle || article.title,
      description: article.seoDescription || article.excerpt || undefined,
      images: article.featuredImageUrl ? [article.featuredImageUrl] : undefined,
      publishedTime: article.publishedAt?.toISOString(),
    },
  };
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await getPublishedArticleBySlug(slug);

  if (!result) {
    notFound();
  }

  const { article, related } = result;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <ArticleViewTracker postId={article.id} path={`/articles/${article.slug}`} />
      <EditorialFade>
        <article>
          <header className="border-b border-border pb-8">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              {article.categorySlug && article.categoryName ? (
                <Link href={`/categories/${article.categorySlug}`} className="hover:underline">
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

            <h1 className="mt-4 font-serif text-3xl font-semibold leading-[1.15] tracking-tight sm:text-5xl">
              {article.title}
            </h1>

            {article.excerpt && (
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
                {article.excerpt}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              {article.authorName && (
                <span className="font-medium text-foreground">By {article.authorName}</span>
              )}
              {article.publishedAt && (
                <time dateTime={article.publishedAt.toISOString()}>
                  {formatEditorialDate(article.publishedAt)}
                </time>
              )}
              <Link href="/articles" className="ms-auto text-accent hover:underline">
                All Articles
              </Link>
            </div>
          </header>

          {article.featuredImageUrl && (
            <figure className="my-8">
              <div className="aspect-[16/10] w-full overflow-hidden border border-border bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={article.featuredImageUrl}
                  alt={article.featuredImageAlt || article.title}
                  className="h-full w-full object-cover"
                />
              </div>
              {article.featuredImageCaption && (
                <figcaption className="mt-2.5 text-center text-xs text-muted-foreground">
                  {article.featuredImageCaption}
                </figcaption>
              )}
            </figure>
          )}

          <div className="pt-6">
            <StructuredArticleContent contentJson={article.contentJson} />
          </div>

          {/* Tags */}
          {article.tags.length > 0 && (
            <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-border pt-6">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Topics:
              </span>
              {article.tags.map((tag) => (
                <Link
                  key={tag.id}
                  href={`/search?tag=${encodeURIComponent(tag.slug)}`}
                  className="border border-border bg-card px-2.5 py-1 text-xs transition-colors hover:border-accent hover:text-accent"
                >
                  #{tag.name}
                </Link>
              ))}
            </div>
          )}

          {/* Author Bio */}
          {article.authorName && (
            <div className="mt-10 border border-border bg-card p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                Author
              </p>
              <p className="mt-1 font-serif text-xl font-semibold">{article.authorName}</p>
              {article.authorBio && (
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {article.authorBio}
                </p>
              )}
            </div>
          )}
        </article>

        {/* Comments */}
        <ArticleComments
          postId={article.id}
          allowComments={article.allowComments}
          initialComments={article.comments.map((c) => ({
            id: c.id,
            authorName: c.authorName,
            body: c.body,
            createdAt: c.createdAt.toISOString(),
          }))}
        />

        {/* Related Articles */}
        {related.length > 0 && (
          <section aria-label="Related articles" className="mt-14 border-t border-border pt-10">
            <div className="mb-6 flex items-baseline justify-between">
              <h2 className="font-serif text-2xl font-semibold tracking-tight">
                Related Articles
              </h2>
              <Link href="/articles" className="text-xs text-accent hover:underline">
                View all
              </Link>
            </div>
            <div className="grid gap-8 md:grid-cols-3">
              {related.map((rel) => (
                <article key={rel.id} className="flex flex-col">
                  {rel.featuredImageUrl && (
                    <Link href={`/articles/${rel.slug}`} className="mb-3 block">
                      <div className="aspect-[4/3] overflow-hidden bg-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={rel.featuredImageUrl}
                          alt={rel.featuredImageAlt || rel.title}
                          className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                        />
                      </div>
                    </Link>
                  )}
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
                    {rel.categoryName ?? "Editorial"}
                  </p>
                  <h3 className="mt-1 font-serif text-lg font-semibold leading-snug">
                    <Link
                      href={`/articles/${rel.slug}`}
                      className="transition-colors hover:text-accent"
                    >
                      {rel.title}
                    </Link>
                  </h3>
                  {rel.publishedAt && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      {formatEditorialDate(rel.publishedAt)}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
      </EditorialFade>
    </div>
  );
}
