"use client";

import { Icon } from "@/components/icons";
import { PrimaryButton, SecondaryButton } from "@/components/ui";

/** Consentement explicite, affiché avant le tout premier envoi de données. */
export function ConsentScreen({ onAccept, onDecline }: { onAccept: () => void; onDecline: () => void }) {
  return (
    <div className="space-y-5">
      <span className="grid size-16 place-items-center rounded-2xl bg-lagoon/15 text-lagoon">
        <Icon name="shield" size={36} />
      </span>
      <h1 className="text-3xl font-black tracking-tight">Avant ton premier envoi</h1>

      <section className="card space-y-2 p-4">
        <h2 className="font-bold">Ce qui est envoyé</h2>
        <p className="text-mist">
          Le spot, la date et la durée de ta session, ta pratique, la fréquentation, les produits, les pollutions
          observées, ta perception de l&apos;eau et la pluie des 48 h. Plus tard, si tu le veux bien, ton suivi
          santé à J+1 et J+2 (oreille, ventre, peau).
        </p>
      </section>

      <section className="card space-y-2 p-4">
        <h2 className="font-bold">À quoi ça sert</h2>
        <p className="text-mist">
          Calculer l&apos;état de l&apos;eau des spots pour tous les pratiquants, et fournir à Surfrider Foundation
          Europe des données de terrain toute l&apos;année pour défendre une meilleure surveillance des eaux de
          baignade en Europe.
        </p>
      </section>

      <section className="card space-y-2 p-4">
        <h2 className="font-bold">Ton anonymat</h2>
        <ul className="list-disc space-y-1 pl-5 text-mist">
          <li>Ni compte, ni nom, ni e-mail, ni position GPS.</li>
          <li>Un identifiant aléatoire est créé sur ce téléphone uniquement.</li>
          <li>Les exports pour Surfrider ne contiennent aucun identifiant.</li>
          <li>Tu peux exporter ou supprimer tes données à tout moment depuis « Moi ».</li>
        </ul>
      </section>

      <div className="space-y-3">
        <PrimaryButton onClick={onAccept}>
          <Icon name="check" /> J&apos;accepte et j&apos;envoie
        </PrimaryButton>
        <SecondaryButton className="w-full" onClick={onDecline}>
          Pas maintenant
        </SecondaryButton>
        <p className="text-center text-sm text-mist">Sans accord, rien n&apos;est envoyé : ta session reste sur ce téléphone.</p>
      </div>
    </div>
  );
}
