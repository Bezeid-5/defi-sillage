import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";

export const metadata: Metadata = { title: "Hors ligne" };

/** Page servie par le service worker quand une page n'est pas en cache et que le réseau manque. */
export default function OfflinePage() {
  return (
    <div className="card mt-6 space-y-4 p-6 text-center">
      <Icon name="wave" size={48} className="mx-auto text-lagoon" />
      <h1 className="text-2xl font-black">Pas de réseau</h1>
      <p className="text-mist">
        Cette page n&apos;est pas disponible hors ligne. Tu peux quand même lancer le chrono et faire ton débrief :
        la session partira toute seule au retour du réseau.
      </p>
      <Link
        href="/session"
        className="tap flex items-center justify-center gap-2 rounded-2xl bg-lagoon px-6 text-lg font-black text-abyss"
      >
        <Icon name="play" /> Démarrer une session
      </Link>
    </div>
  );
}
