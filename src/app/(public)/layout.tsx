import { PublicShell } from "@/components/public/public-shell";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();

  return (
    <PublicShell
      siteName={settings.siteName}
      siteTagline={settings.siteTagline}
      footerNote={settings.footerNote}
    >
      {children}
    </PublicShell>
  );
}
