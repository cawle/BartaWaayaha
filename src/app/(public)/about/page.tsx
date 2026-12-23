import type { Metadata } from "next";
import Link from "next/link";
import { EditorialFade } from "@/components/motion-primitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About BartaWaayaha",
  description:
    "BartaWaayaha waa madal aqooneed, wacyigelineed iyo warbaahineed oo u heellan baahinta xog sugan, aqoon waxtar leh iyo qoraallo kobcinaya fahamka bulshada Soomaaliyeed.",
};

const FOCUS_PILLARS = [
  {
    title: "1. Waxbarashada iyo Cilmiga",
    body: "Baahinta aqoonta, cilmi-baarista, hal-abuurka iyo fikradaha cusub ee kor u qaadaya heerka waxbarasho iyo garaadka bulshada.",
  },
  {
    title: "2. Diinta Islaamka",
    body: "Qoraallo iyo macluumaad ku saabsan diinta Islaamka, cilmigeeda, akhlaaqda, cibaadada iyo hanuunka nolosha, iyadoo lagu salaynayo Qur'aanka Kariimka ah iyo Sunnada Nabiga (NNKH).",
  },
  {
    title: "3. Xoolaha Nool",
    body: "Wacyigelin iyo aqoon ku saabsan dhaqashada xoolaha, daryeelkooda, caafimaadkooda, wax-soo-saarkooda iyo horumarinta xoolo-dhaqatada Soomaaliyeed.",
  },
  {
    title: "4. Beeraha",
    body: "Baahinta aqoonta beeraha, farsamooyinka wax-soo-saarka, waraabka, maaraynta dhulka, ilaalinta deegaanka iyo horumarinta wax-soo-saarka beeraha.",
  },
  {
    title: "5. Caafimaadka iyo Nafaqada",
    body: "Macluumaad ku saabsan caafimaadka qofka iyo bulshada, nafaqada, cunnooyinka caafimaadka leh, ka hortagga cudurrada iyo hab-nololeedka wanaagsan.",
  },
  {
    title: "6. Ganacsiga",
    body: "Qoraallo ku saabsan ganacsiga, dhaqaalaha, hal-abuurka ganacsi, maalgashiga, maaraynta hantida iyo fursadaha kobcinta ganacsiyada Soomaaliyeed.",
  },
  {
    title: "7. Tarbiyadda Carruurta",
    body: "Aqoon iyo talooyin ku saabsan korinta carruurta, tarbiyadooda, waxbarashadooda, caafimaadkooda maskaxeed iyo jireed, iyo dhisidda jiil leh akhlaaq iyo masuuliyad.",
  },
  {
    title: "8. Sooyaalka Dhulka iyo Dadka Soomaaliyeed",
    body: "Daraasado, qoraallo iyo xog taariikheed oo ku saabsan sooyaalka, dhaqanka, hidaha, deegaanka, dhulka iyo bulshada Soomaaliyeed, si loo ilaaliyo loona fahmo dhaxalka jiilasha hore.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <EditorialFade>
        <header className="border-b border-border pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            BartaWaayaha
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight">
            About BartaWaayaha
          </h1>
          <div className="mt-5 space-y-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
            <p>
              <strong className="font-semibold text-foreground">BartaWaayaha</strong> waa madal
              aqooneed, wacyigelineed iyo warbaahineed oo u heellan baahinta xog sugan, aqoon
              waxtar leh iyo qoraallo kobcinaya fahamka bulshada Soomaaliyeed.
            </p>
            <p>
              Ujeeddadeennu waa in aan bulshada u soo gudbinno macluumaad, cilmi-baaris, talooyin
              iyo waayo-aragnimo wax ku ool ah, kuwaas oo ka qayb qaadanaya horumarinta qofka,
              qoyska iyo bulshada Soomaaliyeed.
            </p>
            <p className="text-foreground/90">
              BartaWaayaha waxa ay diiradda saartaa siddeed qaybood oo muhiim u ah nolosha iyo
              horumarka bulshada:
            </p>
          </div>
        </header>

        <div className="mt-10 divide-y divide-border border-b border-border">
          {FOCUS_PILLARS.map((pillar, idx) => (
            <section
              key={pillar.title}
              className="grid gap-3 py-7 first:pt-0 sm:grid-cols-12"
            >
              <div className="sm:col-span-5">
                <span className="font-mono text-xs text-accent">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <h2 className="mt-1 font-serif text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  {pillar.title}
                </h2>
              </div>
              <p className="text-base leading-relaxed text-muted-foreground sm:col-span-7">
                {pillar.body}
              </p>
            </section>
          ))}
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <section className="border border-border bg-card p-7">
            <h2 className="font-serif text-2xl font-semibold">Himiladeenna</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              In BartaWaayaha ay noqoto madal lagu kalsoon yahay oo aqoonta, waayo-aragnimada iyo
              xogta waxtarka leh gaadhsiisa bulshada Soomaaliyeed, isla markaana dhiirrigelisa
              akhriska, fikirka, cilmi-baarista iyo horumarka.
            </p>
          </section>

          <section className="border border-border bg-card p-7">
            <h2 className="font-serif text-2xl font-semibold">Ballanqaadkeenna</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Waxaan ku dadaalaynaa in qoraallada iyo macluumaadka aan baahinno ay noqdaan kuwo
              tayo leh, waxtar leh, la fahmi karo, kuna dhisan xog iyo tixraacyo lagu kalsoonaan
              karo.
            </p>
          </section>
        </div>

        <div className="mt-10 border border-border bg-card p-6 sm:flex sm:items-center sm:justify-between">
          <div>
            <p className="font-serif text-lg font-semibold text-foreground">
              BartaWaayaha – Aqoonta, Waayo-aragnimada iyo Horumarka Bulshada.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Haddii aad qabto su&apos;aal, talo, ama qoraal aad rabto in aad nala wadaagto, nala
              soo xiriir.
            </p>
          </div>
          <Link
            href="/contact"
            className="mt-4 inline-block shrink-0 border border-border bg-background px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors hover:border-accent hover:text-accent sm:mt-0 sm:ms-6"
          >
            Contact Us
          </Link>
        </div>
      </EditorialFade>
    </div>
  );
}
