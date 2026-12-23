import type { Metadata } from "next";
import { EditorialFade } from "@/components/motion-primitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Privacy Policy for BartaWaayaha (https://bartawaayaha.online/) covering data collection, usage, cookies, and visitor rights.",
};

export default function PrivacyPolicyPage() {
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
          <p className="mt-3 font-mono text-xs uppercase tracking-[0.12em] text-muted-foreground">
            Effective Date: 23 December 2026
          </p>
        </header>

        <div className="mt-10 max-w-3xl space-y-8 text-sm leading-relaxed text-foreground/90 sm:text-base">
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-foreground sm:text-2xl">
              1. Introduction
            </h2>
            <p className="text-muted-foreground">
              Welcome to BartaWaayaha (
              <a
                href="https://bartawaayaha.online/"
                className="font-mono text-accent hover:underline"
              >
                https://bartawaayaha.online/
              </a>
              ).
            </p>
            <p className="text-muted-foreground">
              BartaWaayaha is an educational, informational and media platform dedicated to sharing
              reliable knowledge, useful information, research, articles and experiences that
              contribute to the development of Somali society.
            </p>
            <p className="text-muted-foreground">
              Our content covers education and science, Islamic knowledge, livestock, agriculture,
              health and nutrition, business, child upbringing, and the history of Somali land and
              people.
            </p>
            <p className="text-muted-foreground">
              We respect the privacy of our visitors and are committed to protecting any personal
              information collected through our website. This Privacy Policy explains what
              information we may collect, how we use it, and the measures we take to protect it.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-foreground sm:text-2xl">
              2. Information We Collect
            </h2>
            <p className="text-muted-foreground">
              BartaWaayaha may collect the following types of information:
            </p>
            <div>
              <h3 className="font-semibold text-foreground">Personal Information</h3>
              <ul className="mt-2 list-disc space-y-1.5 ps-5 text-muted-foreground">
                <li>
                  Name and email address when voluntarily provided through contact forms or email
                  communication.
                </li>
                <li>
                  Information included in messages, questions, feedback or article submissions.
                </li>
                <li>Any other information visitors voluntarily choose to share with us.</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Technical Information</h3>
              <p className="mt-1.5 text-muted-foreground">
                When visitors access our website, certain technical information may be collected
                automatically, including:
              </p>
              <ul className="mt-2 list-disc space-y-1.5 ps-5 text-muted-foreground">
                <li>IP address.</li>
                <li>Browser type and version.</li>
                <li>Device and operating system information.</li>
                <li>Pages visited and time spent on the website.</li>
                <li>Referring websites and general usage information.</li>
              </ul>
              <p className="mt-2 text-muted-foreground">
                This information helps us understand website performance and improve the visitor
                experience.
              </p>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-foreground sm:text-2xl">
              3. How We Use Information
            </h2>
            <p className="text-muted-foreground">
              Information collected through BartaWaayaha may be used to:
            </p>
            <ul className="list-disc space-y-1.5 ps-5 text-muted-foreground">
              <li>Respond to questions, inquiries and messages.</li>
              <li>Improve our articles, blogs and educational materials.</li>
              <li>Understand how visitors use our website.</li>
              <li>Maintain website security and prevent misuse.</li>
              <li>Improve website performance and functionality.</li>
              <li>Communicate important updates when necessary.</li>
              <li>Review and manage submitted content.</li>
            </ul>
            <p className="text-muted-foreground">
              We do not intentionally collect personal information beyond what is reasonably
              necessary for these purposes.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-foreground sm:text-2xl">
              4. Articles, Blogs and User Submissions
            </h2>
            <p className="text-muted-foreground">
              BartaWaayaha publishes educational articles, informational materials, research-based
              content and general blogs.
            </p>
            <p className="text-muted-foreground">
              Visitors may contact us to suggest topics, share ideas, submit articles or provide
              feedback.
            </p>
            <p className="text-muted-foreground">
              Any personal information voluntarily included in submissions will be handled
              responsibly. We will not intentionally publish private contact information or
              confidential personal details without appropriate permission.
            </p>
            <p className="text-muted-foreground">
              We may review, edit or decline submitted materials to maintain the quality and
              standards of our platform.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-foreground sm:text-2xl">
              5. Cookies and Similar Technologies
            </h2>
            <p className="text-muted-foreground">
              BartaWaayaha may use cookies and similar technologies to:
            </p>
            <ul className="list-disc space-y-1.5 ps-5 text-muted-foreground">
              <li>Improve website functionality.</li>
              <li>Remember certain visitor preferences.</li>
              <li>Understand website traffic and usage.</li>
              <li>Support security and performance.</li>
            </ul>
            <p className="text-muted-foreground">
              Visitors can manage or disable cookies through their browser settings. However,
              disabling certain cookies may affect some website features.
            </p>
            <p className="text-muted-foreground">
              If third-party analytics or advertising services are introduced, those services may
              also use cookies or similar technologies in accordance with their respective privacy
              policies.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-foreground sm:text-2xl">
              6. Third-Party Services and External Links
            </h2>
            <p className="text-muted-foreground">
              Our website may contain links to external websites, research publications, educational
              resources and other third-party platforms.
            </p>
            <p className="text-muted-foreground">
              We may also use third-party services for website hosting, analytics, security and
              performance.
            </p>
            <p className="text-muted-foreground">
              These external services operate under their own privacy policies and practices.
              BartaWaayaha is not responsible for the privacy practices, content or security of
              websites and services that we do not control.
            </p>
            <p className="text-muted-foreground">
              We encourage visitors to review the privacy policies of external websites they access.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-foreground sm:text-2xl">
              7. Data Protection and Security
            </h2>
            <p className="text-muted-foreground">
              We take reasonable technical and organizational measures to protect information against
              unauthorized access, alteration, disclosure, loss or misuse.
            </p>
            <p className="text-muted-foreground">
              Although we work to maintain a secure website, no online platform or electronic
              transmission can be guaranteed to be completely secure.
            </p>
            <p className="text-muted-foreground">
              We continuously aim to improve our security practices and protect the information
              entrusted to us.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-foreground sm:text-2xl">
              8. Information Sharing and Disclosure
            </h2>
            <p className="text-muted-foreground">
              BartaWaayaha does not sell visitors&apos; personal information.
            </p>
            <p className="text-muted-foreground">
              We do not share personal information with unrelated third parties for their independent
              marketing purposes.
            </p>
            <p className="text-muted-foreground">Information may be disclosed when:</p>
            <ul className="list-disc space-y-1.5 ps-5 text-muted-foreground">
              <li>Required by applicable law or a lawful government request.</li>
              <li>
                Necessary to protect the security, rights or property of BartaWaayaha or its
                visitors.
              </li>
              <li>
                Required by trusted service providers to operate and maintain the website, subject to
                appropriate safeguards.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-foreground sm:text-2xl">
              9. Children&apos;s Privacy
            </h2>
            <p className="text-muted-foreground">
              BartaWaayaha publishes educational and informational content that may be useful to
              parents, teachers and families.
            </p>
            <p className="text-muted-foreground">
              Our website is not specifically designed to collect personal information from
              children.
            </p>
            <p className="text-muted-foreground">
              We encourage parents and guardians to supervise children&apos;s internet activities
              and avoid sharing children&apos;s sensitive personal information online.
            </p>
            <p className="text-muted-foreground">
              If we become aware that personal information has been collected from a child without
              appropriate authorization, we will take reasonable steps to address the situation.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-foreground sm:text-2xl">
              10. Health, Religious and Educational Information
            </h2>
            <p className="text-muted-foreground">
              Some BartaWaayaha articles discuss health, nutrition, Islamic knowledge, education and
              other important subjects.
            </p>
            <p className="text-muted-foreground">
              Such content is provided for general informational and educational purposes.
            </p>
            <p className="text-muted-foreground">
              Health-related articles are not a substitute for professional medical advice, diagnosis
              or treatment. Readers should consult qualified healthcare professionals regarding
              personal medical concerns.
            </p>
            <p className="text-muted-foreground">
              Religious and educational materials are intended to promote knowledge and
              understanding. Readers are encouraged to consult qualified scholars, educators and
              relevant professionals when seeking authoritative guidance.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-foreground sm:text-2xl">
              11. Your Privacy Rights
            </h2>
            <p className="text-muted-foreground">
              Depending on applicable laws, visitors may have the right to:
            </p>
            <ul className="list-disc space-y-1.5 ps-5 text-muted-foreground">
              <li>Request information about personal data we hold about them.</li>
              <li>Request correction of inaccurate personal information.</li>
              <li>Request deletion of personal information where applicable.</li>
              <li>Withdraw consent where processing is based on consent.</li>
              <li>Ask questions about how their information is collected and used.</li>
            </ul>
            <p className="text-muted-foreground">
              To make a privacy-related request, please contact us using the details provided below.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-foreground sm:text-2xl">
              12. Changes to This Privacy Policy
            </h2>
            <p className="text-muted-foreground">
              BartaWaayaha may update this Privacy Policy from time to time to reflect changes in
              website functionality, services, technology or applicable legal requirements.
            </p>
            <p className="text-muted-foreground">
              Any updates will be published on this page, together with the revised effective date.
            </p>
            <p className="text-muted-foreground">
              We encourage visitors to review this page periodically.
            </p>
          </section>

          <section className="space-y-3 border-t border-border pt-6">
            <h2 className="font-serif text-xl font-semibold text-foreground sm:text-2xl">
              13. Contact Us
            </h2>
            <p className="text-muted-foreground">
              If you have questions, concerns or requests regarding this Privacy Policy or the
              handling of your personal information, please contact us:
            </p>
            <ul className="space-y-2 text-muted-foreground">
              <li>
                <strong className="font-medium text-foreground">Email:</strong>{" "}
                <a
                  href="mailto:abdicaziizkhalid@gmail.com"
                  className="font-mono text-accent hover:underline"
                >
                  abdicaziizkhalid@gmail.com
                </a>
              </li>
              <li>
                <strong className="font-medium text-foreground">Phone:</strong>{" "}
                <span className="inline-flex flex-wrap gap-x-4 gap-y-1">
                  <a href="tel:+967735718450" className="font-mono text-accent hover:underline">
                    +967 735 718 450
                  </a>
                  <a href="tel:+252907983767" className="font-mono text-accent hover:underline">
                    +252 907 983 767
                  </a>
                </span>
              </li>
              <li>
                <strong className="font-medium text-foreground">Website:</strong>{" "}
                <a
                  href="https://bartawaayaha.online/"
                  className="font-mono text-accent hover:underline"
                >
                  https://bartawaayaha.online/
                </a>
              </li>
            </ul>
            <div className="pt-4">
              <p className="font-serif text-base font-semibold text-foreground">BartaWaayaha</p>
              <p className="text-sm text-muted-foreground">Aqoon, Aragti iyo Waayo-aragnimo.</p>
            </div>
          </section>
        </div>
      </EditorialFade>
    </div>
  );
}
