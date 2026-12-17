import Link from "next/link";
import { ArrowUpRight, FilePlus2, FolderTree, ImagePlus, MessageSquare } from "lucide-react";
import { getAdminOverviewData } from "@/lib/queries/admin";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

function StatusPill({ status }: { status: string }) {
  const styles =
    status === "published"
      ? "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      : status === "scheduled"
        ? "border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
        : "border-border bg-secondary text-muted-foreground";

  return (
    <span className={`inline-block border px-2 py-0.5 font-mono text-[10px] uppercase ${styles}`}>
      {status}
    </span>
  );
}

export default async function AdminOverviewPage() {
  const data = await getAdminOverviewData();

  const metrics = [
    { label: "Total Articles", value: data.totalArticles, href: "/admin/articles" },
    { label: "Published Articles", value: data.publishedArticles, href: "/admin/articles?status=published" },
    { label: "Draft Articles", value: data.draftArticles, href: "/admin/articles?status=draft" },
    { label: "Scheduled Articles", value: data.scheduledArticles, href: "/admin/articles?status=scheduled" },
    { label: "Categories", value: data.totalCategories, href: "/admin/categories" },
    {
      label: data.pendingComments > 0 ? `Comments (${data.pendingComments} pending)` : "Comments",
      value: data.totalComments,
      href: "/admin/comments",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Editorial Overview
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight">
            Publishing Desk
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your English magazine articles, categories, media, and reader comments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="accent" size="lg">
            <Link href="/admin/articles/new">
              <FilePlus2 className="h-4 w-4" />
              <span>Create New Article</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/categories">
              <FolderTree className="h-3.5 w-3.5" />
              <span>Categories</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/media">
              <ImagePlus className="h-3.5 w-3.5" />
              <span>Media</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/comments">
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Comments</span>
            </Link>
          </Button>
        </div>
      </header>

      {/* Metrics Grid */}
      <section
        aria-label="Content statistics"
        className="grid border border-border bg-card sm:grid-cols-2 lg:grid-cols-3"
      >
        {metrics.map((metric, idx) => (
          <Link
            key={metric.label}
            href={metric.href}
            className={`group block p-5 transition-colors hover:bg-secondary/40 ${
              idx >= 3 ? "lg:border-t lg:border-border" : ""
            } ${idx >= 2 ? "sm:max-lg:border-t sm:max-lg:border-border" : ""} ${
              idx >= 1 ? "max-sm:border-t max-sm:border-border" : ""
            } ${idx % 3 !== 0 ? "lg:border-s lg:border-border" : ""} ${
              idx % 2 !== 0 ? "sm:max-lg:border-s sm:max-lg:border-border" : ""
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
                {metric.label}
              </p>
              <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
            <p className="mt-2.5 font-serif text-3xl font-semibold tabular-nums">
              {metric.value}
            </p>
          </Link>
        ))}
      </section>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Recent Articles */}
        <section className="lg:col-span-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-xl font-semibold">Recent Articles</h2>
            <Link href="/admin/articles" className="text-xs text-accent hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-3 overflow-hidden border border-border bg-card">
            {data.recentArticles.length === 0 ? (
              <div className="p-6 text-sm text-muted-foreground">
                No articles created yet.{" "}
                <Link href="/admin/articles/new" className="text-accent underline">
                  Create your first article
                </Link>
                .
              </div>
            ) : (
              <table className="w-full text-start text-sm">
                <thead className="border-b border-border bg-secondary/50 text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5 text-start font-medium">Title</th>
                    <th className="px-4 py-2.5 text-start font-medium">Status</th>
                    <th className="px-4 py-2.5 text-end font-medium">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.recentArticles.map((item) => (
                    <tr key={item.id} className="hover:bg-secondary/30">
                      <td className="px-4 py-3 font-medium">
                        <Link href={`/admin/articles/${item.id}`} className="hover:text-accent">
                          {item.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill status={item.status} />
                      </td>
                      <td className="px-4 py-3 text-end font-mono text-xs text-muted-foreground">
                        {item.createdAt.toISOString().slice(0, 10)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* Recently Updated Articles */}
        <section className="lg:col-span-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-xl font-semibold">Recently Updated</h2>
            <Link href="/admin/articles" className="text-xs text-accent hover:underline">
              Manage
            </Link>
          </div>
          <div className="mt-3 overflow-hidden border border-border bg-card">
            {data.recentlyUpdatedArticles.length === 0 ? (
              <div className="p-6 text-sm text-muted-foreground">
                No article updates recorded yet.
              </div>
            ) : (
              <table className="w-full text-start text-sm">
                <thead className="border-b border-border bg-secondary/50 text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5 text-start font-medium">Title</th>
                    <th className="px-4 py-2.5 text-start font-medium">Status</th>
                    <th className="px-4 py-2.5 text-end font-medium">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.recentlyUpdatedArticles.map((item) => (
                    <tr key={item.id} className="hover:bg-secondary/30">
                      <td className="px-4 py-3 font-medium">
                        <Link href={`/admin/articles/${item.id}`} className="hover:text-accent">
                          {item.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill status={item.status} />
                      </td>
                      <td className="px-4 py-3 text-end font-mono text-xs text-muted-foreground">
                        {item.updatedAt.toISOString().slice(0, 10)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>

      {/* Popular Articles (shown when view data is available) */}
      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-xl font-semibold">Popular Articles</h2>
          <Link href="/articles" target="_blank" className="text-xs text-accent hover:underline">
            View public magazine
          </Link>
        </div>
        <div className="mt-3 border border-border bg-card">
          {data.popularArticles.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              Popular articles will appear here once published stories receive reader views.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {data.popularArticles.map((art) => (
                <li
                  key={art.id}
                  className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                >
                  <Link
                    href={`/admin/articles/${art.id}`}
                    className="truncate font-medium hover:text-accent"
                  >
                    {art.title}
                  </Link>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">
                    {art.viewCount} views
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
