import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { EditorialFade } from "@/components/motion-primitives";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the BartaWaayaha editorial desk for pitches, corrections, or inquiries.",
};

export default async function ContactPage() {
  const settings = await getSiteSettings();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <EditorialFade>
        <header className="border-b border-border pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Editorial Correspondence
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight">Contact Us</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            For article pitches, letters to the editor, corrections, or general inquiries, please
            reach our editorial team directly.
          </p>
        </header>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <section className="border border-border bg-card p-8">
            <div className="mb-4 inline-flex h-9 w-9 items-center justify-center border border-border bg-secondary text-accent">
              <Mail className="h-4 w-4" />
            </div>
            <h2 className="font-serif text-2xl font-semibold">Editorial Desk</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Send story proposals, guest essay drafts, or reader feedback to our primary editorial
              inbox. We aim to respond within two business days.
            </p>
            <div className="mt-6 border-t border-border pt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Direct Email
              </p>
              <a
                href={`mailto:${settings.contactEmail}`}
                className="mt-1.5 inline-block font-mono text-sm text-accent hover:underline"
              >
                {settings.contactEmail}
              </a>
            </div>
          </section>

          <section className="border border-border bg-card p-8">
            <h2 className="font-serif text-2xl font-semibold">Submission Guidelines</h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
              <li>
                <strong className="font-medium text-foreground">Pitch Summary:</strong> Include a
                working headline and a two-paragraph overview of your angle and reporting plan.
              </li>
              <li>
                <strong className="font-medium text-foreground">Corrections:</strong> If you spot
                a factual error in a published piece, reference the article title and URL so we can
                review promptly.
              </li>
              <li>
                <strong className="font-medium text-foreground">Syndication &amp; Press:</strong>{" "}
                Please include publication details and intended dates when requesting reprint
                rights.
              </li>
            </ul>
          </section>
        </div>
      </EditorialFade>
    </div>
  );
}
