"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, User, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandLogo } from "@/components/brand-logo";

interface PublicShellProps {
  siteName: string;
  siteTagline: string;
  footerNote: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/", label: "Home", exact: true },
  { href: "/articles", label: "Articles", exact: false },
  { href: "/categories", label: "Categories", exact: false },
  { href: "/about", label: "About", exact: true },
  { href: "/contact", label: "Contact", exact: true },
] as const;

export function PublicShell({
  siteName,
  siteTagline,
  footerNote,
  children,
}: PublicShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const isActivePath = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              aria-label={siteName}
              className="inline-flex items-center transition-opacity hover:opacity-85"
            >
              <BrandLogo siteName={siteName} size="sm" priority />
            </Link>

            <nav aria-label="Main navigation" className="hidden items-center gap-6 md:flex">
              {NAV_ITEMS.map((item) => {
                const active = isActivePath(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "relative py-1 text-sm transition-colors",
                      active
                        ? "font-medium text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {item.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-accent"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/search"
              aria-label="Search articles"
              title="Search articles"
              className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <Search className="h-4 w-4" />
            </Link>

            <ThemeToggle />

            <Link
              href="/admin/login"
              aria-label="Admin Login"
              title="Admin Login"
              className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <User className="h-4 w-4" />
            </Link>

            <button
              type="button"
              className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-foreground transition-colors hover:bg-secondary md:hidden cursor-pointer"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-border bg-card md:hidden"
            >
              <div className="px-4 py-4">
                <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-border">
                  {NAV_ITEMS.map((item) => {
                    const active = isActivePath(item.href, item.exact);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={cn(
                          "py-2.5 text-sm transition-colors",
                          active
                            ? "font-semibold text-accent"
                            : "text-foreground hover:text-accent"
                        )}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                  <Link
                    href="/search"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 py-2.5 text-sm text-foreground hover:text-accent"
                  >
                    <Search className="h-4 w-4" />
                    <span>Search</span>
                  </Link>
                </nav>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <Link
                href="/"
                aria-label={siteName}
                className="inline-flex items-center transition-opacity hover:opacity-85"
              >
                <BrandLogo siteName={siteName} size="md" />
              </Link>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
                {siteTagline}
              </p>
            </div>

            <div className="md:col-span-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Magazine
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link href="/" className="text-foreground/80 transition-colors hover:text-accent">
                    Home
                  </Link>
                </li>
                <li>
                  <Link
                    href="/articles"
                    className="text-foreground/80 transition-colors hover:text-accent"
                  >
                    Articles
                  </Link>
                </li>
                <li>
                  <Link
                    href="/categories"
                    className="text-foreground/80 transition-colors hover:text-accent"
                  >
                    Categories
                  </Link>
                </li>
                <li>
                  <Link
                    href="/search"
                    className="text-foreground/80 transition-colors hover:text-accent"
                  >
                    Search
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Information
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link
                    href="/about"
                    className="text-foreground/80 transition-colors hover:text-accent"
                  >
                    About
                  </Link>
                </li>
                <li>
                  <Link
                    href="/contact"
                    className="text-foreground/80 transition-colors hover:text-accent"
                  >
                    Contact
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy"
                    className="text-foreground/80 transition-colors hover:text-accent"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/admin/login"
                    className="text-foreground/80 transition-colors hover:text-accent"
                  >
                    Admin Login
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
            <p>
              &copy; {new Date().getFullYear()} {siteName}. {footerNote}
            </p>
            <div className="flex items-center gap-5">
              <Link href="/privacy" className="transition-colors hover:text-foreground">
                Privacy Policy
              </Link>
              <Link href="/admin/login" className="transition-colors hover:text-foreground">
                Admin Login
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
