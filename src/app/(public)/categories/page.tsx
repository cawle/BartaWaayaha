import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EditorialFade } from "@/components/motion-primitives";
import { Button } from "@/components/ui/button";
import { checkPublicDatabaseReady, getPublishedCategories } from "@/lib/queries/public";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Categories",
  description: "Explore editorial sections and curated article categories on BartaWaayaha.",
};

export default async function CategoriesIndexPage() {
  const [dbStatus, categories] = await Promise.all([
    checkPublicDatabaseReady(),
    getPublishedCategories(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <EditorialFade>
        <header className="border-b border-border pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Editorial Desks
          </p>
          <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
            Categories
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
            Browse essays, reporting, and commentary organized by editorial section.
          </p>
        </header>

        {!dbStatus.ready ? (
          <div
            role="alert"
            className="mt-10 border border-destructive/40 bg-destructive/10 p-6 text-sm text-destructive"
          >
            <p className="font-semibold">Database Unavailable</p>
            <p className="mt-1">{dbStatus.errorMessage}</p>
          </div>
        ) : categories.length === 0 ? (
          <div className="mt-10 border border-border bg-card p-8 sm:p-10">
            <p className="text-sm text-muted-foreground">
              No categories have been created yet.
            </p>
            <div className="mt-6">
              <Button asChild variant="outline">
                <Link href="/admin/categories">Create Categories in Admin</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-x-8 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat, idx) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="group flex flex-col border-t border-border pt-5 transition-colors hover:border-accent"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-accent">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {cat.articleCount} {cat.articleCount === 1 ? "article" : "articles"}
                  </span>
                </div>
                <h2 className="mt-2 font-serif text-2xl font-semibold transition-colors group-hover:text-accent">
                  {cat.name}
                </h2>
                {cat.description && (
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {cat.description}
                  </p>
                )}
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-foreground group-hover:text-accent">
                  <span>Read section</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </EditorialFade>
    </div>
  );
}
