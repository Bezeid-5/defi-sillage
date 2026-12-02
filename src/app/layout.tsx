import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { ActiveBottomNav, BottomNav } from "@/components/bottom-nav";
import { OutboxSync } from "@/components/outbox-sync";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Sillage · l'état de l'eau de ton spot", template: "%s · Sillage" },
  description:
    "Sillage : 30 secondes de débrief après ta session, en échange de l'état de l'eau de ton spot. Données anonymes partagées avec Surfrider Foundation Europe.",
  applicationName: "Sillage",
};

export const viewport: Viewport = {
  themeColor: "#030b18",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full">
        <nav
          aria-label="Navigation principale"
          className="fixed inset-x-0 bottom-0 z-[1000] border-t border-line bg-abyss/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:sticky md:top-0 md:bottom-auto md:border-t-0 md:border-b md:pb-0"
        >
          {/* usePathname attend l'URL sur les routes dynamiques : repli sans onglet actif. */}
          <Suspense fallback={<BottomNav />}>
            <ActiveBottomNav />
          </Suspense>
        </nav>
        <OutboxSync />
        <main className="mx-auto w-full max-w-3xl px-4 pt-5 pb-32 md:pt-8 md:pb-16">{children}</main>
      </body>
    </html>
  );
}
