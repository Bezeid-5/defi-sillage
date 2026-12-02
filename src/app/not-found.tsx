import Link from "next/link";
import { Icon } from "@/components/icons";

export default function NotFound() {
  return (
    <div className="card mt-10 p-6 text-center">
      <Icon name="wave" size={48} className="mx-auto text-lagoon" />
      <h1 className="mt-3 text-2xl font-black">Page introuvable</h1>
      <p className="mt-2 text-mist">Cette page a été emportée par la marée.</p>
      <Link
        href="/"
        className="tap mt-5 inline-flex items-center justify-center rounded-2xl bg-lagoon px-6 font-black text-abyss"
      >
        Retour aux spots
      </Link>
    </div>
  );
}
