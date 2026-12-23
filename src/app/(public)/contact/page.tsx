import type { Metadata } from "next";
import { Mail, MessageSquare, Phone } from "lucide-react";
import { EditorialFade } from "@/components/motion-primitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact BartaWaayaha",
  description:
    "Nala soo xiriir BartaWaayaha wixii su'aal, talo, aragti, sixitaan, ama qoraal iyo cilmi-baaris ah.",
};

const CONTACT_EMAIL = "abdicaziizkhalid@gmail.com";
const PHONE_NUMBERS = [
  { display: "+967 735 718 450", href: "tel:+967735718450" },
  { display: "+252 907 983 767", href: "tel:+252907983767" },
];

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <EditorialFade>
        <header className="border-b border-border pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            BartaWaayaha
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight">
            Contact BartaWaayaha
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Waxaan mar walba diyaar u nahay in aan idinla xiriirno, idinna dhageysanno. Haddii aad
            qabto su&apos;aal, talo, aragti, sixitaan ama aad doonayso in aad nala wadaagto qoraal
            iyo cilmi-baaris waxtar u leh bulshada, waxaan kugu dhiirrigelinaynaa in aad nala soo
            xiriirto.
          </p>
        </header>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <section className="border border-border bg-card p-8">
            <div className="mb-4 inline-flex h-9 w-9 items-center justify-center border border-border bg-secondary text-accent">
              <Mail className="h-4 w-4" />
            </div>
            <h2 className="font-serif text-2xl font-semibold">Email</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Noogu soo dir farriintaada, qoraalladaada, ama wixii sixitaan ah ciwaanka rasmiga ah:
            </p>
            <div className="mt-5 border-t border-border pt-5">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-block font-mono text-sm text-accent hover:underline"
              >
                {CONTACT_EMAIL}
              </a>
            </div>
          </section>

          <section className="border border-border bg-card p-8">
            <div className="mb-4 inline-flex h-9 w-9 items-center justify-center border border-border bg-secondary text-accent">
              <Phone className="h-4 w-4" />
            </div>
            <h2 className="font-serif text-2xl font-semibold">Telefoon</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Waxaad si toos ah nooga soo wici kartaa ama noogu soo diri kartaa farriin lambaradan:
            </p>
            <ul className="mt-5 space-y-2.5 border-t border-border pt-5">
              {PHONE_NUMBERS.map((phone) => (
                <li key={phone.href}>
                  <a
                    href={phone.href}
                    className="inline-block font-mono text-sm text-accent hover:underline"
                  >
                    {phone.display}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="mt-6 border border-border bg-card p-8">
          <div className="flex items-start gap-4">
            <div className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center border border-border bg-secondary text-accent">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-serif text-2xl font-semibold">Nala Soo Xiriir</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Fikradahaaga, talooyinkaaga iyo ka-qaybqaadashadaadu waxay muhiim u yihiin horumarka
                BartaWaayaha.
              </p>
              <p className="mt-4 font-serif text-base font-semibold text-foreground">
                BartaWaayaha – Aqoonta, Aragti iyo Waayo-aragnimo.
              </p>
            </div>
          </div>
        </section>
      </EditorialFade>
    </div>
  );
}
