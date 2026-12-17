import type { Metadata } from "next";
import Link from "next/link";
import { EditorialFade } from "@/components/motion-primitives";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About",
  description: "About BartaWaayaha — editorial mission, publishing standards, and journalism.",
};

const ABOUT_SECTIONS = [
  {
    heading: "Editorial Mission",
    body: "BartaWaayaha is an independent digital magazine dedicated to thoughtful essays, cultural criticism, and reported stories. We prioritize depth over haste—giving writers the room to examine complex ideas and giving readers a calm space to engage with them.",
  },
  {
    heading: "Standards & Independence",
    body: "Every published article goes through careful editorial review for factual accuracy, clarity, and fairness. We keep our reading experience uncluttered so the writing and photography carry the page.",
  },
  {
    heading: "Reader Community",
    body: "We welcome respectful discussion on our articles and encourage readers, researchers, and contributors to get in touch with story pitches, corrections, or feedback.",
  },
];

export default async function AboutPage() {
  const settings = await getSiteSettings();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <EditorialFade>
        <header className="border-b border-border pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            About {settings.siteName}
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight">
            Independent Journalism &amp; Long-Form Ideas
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {settings.siteTagline}
          </p>
        </header>

        <div className="mt-10 space-y-10">
          {ABOUT_SECTIONS.map((section, idx) => (
            <section
              key={section.heading}
              className="grid gap-3 border-b border-border pb-8 last:border-b-0 sm:grid-cols-12"
            >
              <div className="sm:col-span-4">
                <span className="font-mono text-xs text-accent">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <h2 className="mt-1 font-serif text-2xl font-semibold">{section.heading}</h2>
              </div>
              <p className="text-base leading-relaxed text-muted-foreground sm:col-span-8">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <div className="mt-10 border border-border bg-card p-6 sm:flex sm:items-center sm:justify-between">
          <div>
            <p className="font-serif text-lg font-semibold">Have a story pitch or inquiry?</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Reach our editorial desk directly via our contact page.
            </p>
          </div>
          <Link
            href="/contact"
            className="mt-4 inline-block border border-border bg-background px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors hover:border-accent hover:text-accent sm:mt-0"
          >
            Contact Us
          </Link>
        </div>
      </EditorialFade>
    </div>
  );
}
