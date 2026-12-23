"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  ExternalLink,
  FileText,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Tags,
  User,
  X,
} from "lucide-react";
import type { AuthenticatedAdmin } from "@/lib/auth/session";
import { hasPermission, ROLE_LABELS, type Permission } from "@/lib/auth/rbac";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";

interface AdminShellProps {
  admin: AuthenticatedAdmin;
  children: React.ReactNode;
}

interface SearchHit {
  type: "article" | "category" | "tag" | "media";
  id: string;
  title: string;
  meta: string;
  href: string;
}

interface NotificationState {
  pendingComments: number;
  scheduledPosts: number;
  recentLogs: Array<{ id: string; action: string; summary: string; createdAt: string }>;
}

const NAV_ITEMS: Array<{
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: Permission;
}> = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, permission: "dashboard.view" },
  { href: "/admin/articles", label: "Articles", icon: FileText, permission: "articles.read" },
  { href: "/admin/categories", label: "Categories", icon: FolderTree, permission: "categories.manage" },
  { href: "/admin/tags", label: "Tags", icon: Tags, permission: "tags.manage" },
  { href: "/admin/media", label: "Media Library", icon: ImageIcon, permission: "media.read" },
  { href: "/admin/comments", label: "Comments", icon: MessageSquare, permission: "comments.moderate" },
  { href: "/admin/settings", label: "Settings", icon: Settings, permission: "settings.manage" },
];

export function AdminShell({ admin, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchHit[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationState | null>(null);

  const [quickOpen, setQuickOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const quickRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (quickRef.current && !quickRef.current.contains(target)) setQuickOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
        setQuickOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/notifications")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setNotifications(data as NotificationState);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/search?q=${encodeURIComponent(q)}`);
        if (!res.ok) return;
        const data = (await res.json()) as { results?: SearchHit[] };
        setSearchResults(data.results ?? []);
        setSearchOpen(true);
      } catch {
        // ignore transient search errors
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const totalNotifCount =
    (notifications?.pendingComments ?? 0) + (notifications?.scheduledPosts ?? 0);

  const visibleItems = NAV_ITEMS.filter((item) => hasPermission(admin.role, item.permission));

  const renderNavLinks = (collapsed: boolean, onNavigate?: () => void) => (
    <nav aria-label="Admin navigation" className="space-y-1 px-2.5 py-4">
      {!collapsed && (
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Editorial Desk
        </p>
      )}
      {visibleItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            title={collapsed ? item.label : undefined}
            onClick={onNavigate}
            className={cn(
              "relative flex items-center gap-3 rounded-sm px-3 py-2 text-sm transition-colors",
              collapsed && "justify-center px-2",
              isActive
                ? "bg-secondary font-medium text-foreground"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            )}
          >
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute inset-y-1.5 start-0 w-0.5 rounded-full bg-accent"
              />
            )}
            <Icon
              className={cn(
                "h-4 w-4 shrink-0",
                isActive ? "text-accent" : "text-muted-foreground"
              )}
            />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-e border-border bg-card transition-[width] duration-200 lg:flex lg:flex-col",
          sidebarCollapsed ? "w-16" : "w-60"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          {!sidebarCollapsed && (
            <Link
              href="/admin"
              aria-label="BartaWaayaha Admin"
              className="inline-flex items-center transition-opacity hover:opacity-85"
            >
              <BrandLogo siteName="BartaWaayaha" size="sidebar" priority />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer",
              sidebarCollapsed && "mx-auto"
            )}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{renderNavLinks(sidebarCollapsed)}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-60 flex-col border-e border-border bg-card">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <Link
                href="/admin"
                aria-label="BartaWaayaha Admin"
                onClick={() => setSidebarOpen(false)}
                className="inline-flex items-center"
              >
                <BrandLogo siteName="BartaWaayaha" size="sidebar" />
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close sidebar"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderNavLinks(false, () => setSidebarOpen(false))}
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Open sidebar"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>

            {/* Dashboard Search */}
            <div ref={searchRef} className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (!val.trim()) {
                    setSearchResults([]);
                    setSearchOpen(false);
                  }
                }}
                onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
                placeholder="Search articles, categories, media..."
                className="h-9 w-full rounded-sm border border-input bg-background ps-9 pe-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              {searchOpen && searchResults.length > 0 && (
                <div className="absolute start-0 top-full z-50 mt-1.5 w-full min-w-72 border border-border bg-popover p-1 shadow-md">
                  {searchResults.map((hit) => (
                    <Link
                      key={`${hit.type}-${hit.id}`}
                      href={hit.href}
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery("");
                      }}
                      className="flex items-center justify-between gap-3 px-3 py-2 text-xs transition-colors hover:bg-secondary"
                    >
                      <span className="truncate font-medium text-foreground">{hit.title}</span>
                      <span className="shrink-0 font-mono text-[10px] uppercase text-muted-foreground">
                        {hit.type} · {hit.meta}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Quick Create */}
            <div ref={quickRef} className="relative">
              <Button
                type="button"
                variant="accent"
                size="sm"
                onClick={() => setQuickOpen((prev) => !prev)}
                className="gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quick Create</span>
              </Button>
              {quickOpen && (
                <div className="absolute end-0 top-full z-50 mt-1.5 w-48 border border-border bg-popover p-1 shadow-md">
                  {hasPermission(admin.role, "articles.create") && (
                    <Link
                      href="/admin/articles/new"
                      onClick={() => setQuickOpen(false)}
                      className="block px-3 py-2 text-xs font-medium hover:bg-secondary"
                    >
                      New Article
                    </Link>
                  )}
                  {hasPermission(admin.role, "media.upload") && (
                    <Link
                      href="/admin/media"
                      onClick={() => setQuickOpen(false)}
                      className="block px-3 py-2 text-xs font-medium hover:bg-secondary"
                    >
                      Upload Media
                    </Link>
                  )}
                  {hasPermission(admin.role, "categories.manage") && (
                    <Link
                      href="/admin/categories"
                      onClick={() => setQuickOpen(false)}
                      className="block px-3 py-2 text-xs font-medium hover:bg-secondary"
                    >
                      New Category
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* Notifications */}
            <div ref={notifRef} className="relative">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Notifications"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative"
              >
                <Bell className="h-4 w-4" />
                {totalNotifCount > 0 && (
                  <span className="absolute end-1.5 top-1.5 h-2 w-2 rounded-full bg-accent" />
                )}
              </Button>
              {notifOpen && (
                <div className="absolute end-0 top-full z-50 mt-1.5 w-80 border border-border bg-popover p-3 shadow-md">
                  <p className="border-b border-border pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Notifications
                  </p>
                  <div className="mt-2 space-y-2 text-xs">
                    {notifications && totalNotifCount > 0 ? (
                      <>
                        {notifications.pendingComments > 0 && (
                          <Link
                            href="/admin/comments"
                            onClick={() => setNotifOpen(false)}
                            className="block rounded-sm bg-secondary/60 px-2.5 py-2 hover:bg-secondary"
                          >
                            {notifications.pendingComments} comment(s) awaiting moderation
                          </Link>
                        )}
                        {notifications.scheduledPosts > 0 && (
                          <Link
                            href="/admin/articles?status=scheduled"
                            onClick={() => setNotifOpen(false)}
                            className="block rounded-sm bg-secondary/60 px-2.5 py-2 hover:bg-secondary"
                          >
                            {notifications.scheduledPosts} scheduled article(s) queued
                          </Link>
                        )}
                      </>
                    ) : (
                      <p className="py-1 text-muted-foreground">No pending notifications.</p>
                    )}

                    {notifications && notifications.recentLogs.length > 0 && (
                      <div className="border-t border-border pt-2">
                        {notifications.recentLogs.slice(0, 4).map((log) => (
                          <p key={log.id} className="py-1 text-[11px] text-muted-foreground">
                            {log.summary}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <ThemeToggle />

            {/* Profile Menu */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                className="inline-flex h-9 items-center gap-2 rounded-sm border border-border bg-background px-2.5 text-xs transition-colors hover:bg-secondary cursor-pointer"
              >
                <User className="h-3.5 w-3.5 text-accent" />
                <span className="hidden max-w-28 truncate font-medium md:inline">{admin.name}</span>
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              </button>

              {profileOpen && (
                <div className="absolute end-0 top-full z-50 mt-1.5 w-56 border border-border bg-popover p-1.5 shadow-md">
                  <div className="border-b border-border px-2.5 py-2">
                    <p className="truncate text-xs font-semibold">{admin.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{admin.email}</p>
                    <span className="mt-1 inline-block font-mono text-[10px] uppercase tracking-wider text-accent">
                      {ROLE_LABELS[admin.role]}
                    </span>
                  </div>

                  <div className="py-1 text-xs">
                    <Link
                      href="/admin/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-2.5 py-2 hover:bg-secondary"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      <span>Settings</span>
                    </Link>
                    <Link
                      href="/"
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-2.5 py-2 hover:bg-secondary"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>View Website</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 px-2.5 py-2 text-start text-destructive hover:bg-destructive/10 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
