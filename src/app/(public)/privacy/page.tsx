import type { Metadata } from "next";
import { EditorialFade } from "@/components/motion-primitives";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy Policy for BartaWaayaha readers and contributors.",
};

export default async function PrivacyPolicyPage() {
  const settings = await getSiteSettings();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <EditorialFade>
        <header className="border-b border-border pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Legal &amp; Trust
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight">
            Privacy Policy
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
            How {settings.siteName} handles reader privacy, comments, and aggregate readership data.
          </p>
        </header>

        <div className="mt-10 max-w-2xl space-y-8 text-sm leading-relaxed text-foreground/90">
          <section>
            <h2 className="font-serif text-xl font-semibold text-foreground">
              1. Information We Collect
            </h2>
            <p className="mt-2 text-muted-foreground">
              Reading public articles on {settings.siteName} does not require an account. We record
              basic, non-identifying article view counts and device category metrics to understand
              which stories resonate with readers.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl font-semibold text-foreground">
              2. Reader Comments
            </h2>
            <p className="mt-2 text-muted-foreground">
              When you submit a comment on an article, we store your display name, email address,
              comment text, and a one-way cryptographic hash of your IP address for spam
              prevention. Your email address is kept private for editorial moderation and is never
              displayed publicly.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl font-semibold text-foreground">
              3. Cookies &amp; Local Preferences
            </h2>
            <p className="mt-2 text-muted-foreground">
              We store your light/dark appearance preference in browser local storage. HTTP-only
              authentication cookies are used solely for authorized editorial administrators.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl font-semibold text-foreground">
              4. Data Requests &amp; Contact
            </h2>
            <p className="mt-2 text-muted-foreground">
              If you would like a comment you submitted removed or have questions about this policy,
              please contact{" "}
              <a
                href={`mailto:${settings.contactEmail}`}
                className="font-mono text-accent hover:underline"
              >
                {settings.contactEmail}
              </a>
              .
            </p>
          </section>
        </div>
      </EditorialFade>
    </div>
  );
}
