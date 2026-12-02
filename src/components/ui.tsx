"use client";

/** Briques d'interface tactiles (≥ 56 px) partagées par le débrief et le profil. */
import type { ReactNode } from "react";
import { Icon, type IconName } from "./icons";

export function Counter({
  label,
  icon,
  value,
  onStep,
}: {
  label: string;
  icon: IconName;
  value: number;
  /** Reçoit +1 ou -1 : l'appelant applique le pas sur la valeur à jour. */
  onStep: (delta: 1 | -1) => void;
}) {
  return (
    <div className="card flex items-center gap-3 p-2 pl-4">
      <Icon name={icon} size={28} className="shrink-0 text-lagoon" />
      <span className="flex-1 leading-tight font-semibold">{label}</span>
      <button
        type="button"
        onClick={() => onStep(-1)}
        disabled={value === 0}
        aria-label={`Retirer un : ${label}`}
        className="tap grid place-items-center rounded-xl bg-raised text-foam disabled:opacity-30"
      >
        <Icon name="minus" size={28} />
      </button>
      <output aria-live="polite" className="w-10 text-center text-2xl font-black tabular-nums">
        {value}
      </output>
      <button
        type="button"
        onClick={() => onStep(1)}
        aria-label={`Ajouter un : ${label}`}
        className="tap grid place-items-center rounded-xl bg-lagoon text-abyss"
      >
        <Icon name="plus" size={28} />
      </button>
    </div>
  );
}

export function ToggleTile({
  label,
  icon,
  pressed,
  onToggle,
}: {
  label: string;
  icon: IconName;
  pressed: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onToggle}
      className={`tap relative flex min-h-[92px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 p-2 text-sm leading-tight font-semibold transition-colors ${
        pressed ? "border-lagoon bg-lagoon/15 text-foam" : "border-line bg-surface text-mist"
      }`}
    >
      {pressed && (
        <span className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-lagoon text-abyss">
          <Icon name="check" size={14} strokeWidth={3} />
        </span>
      )}
      <Icon name={icon} size={30} className={pressed ? "text-lagoon" : ""} />
      {label}
    </button>
  );
}

export function PrimaryButton({
  children,
  className = "",
  ...props
}: { children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`tap flex w-full items-center justify-center gap-2 rounded-2xl bg-lagoon px-5 text-lg font-black text-abyss shadow-[0_8px_30px_rgb(46_230_214/0.3)] transition-colors hover:bg-lagoon-deep disabled:bg-raised disabled:text-mist disabled:shadow-none ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  className = "",
  ...props
}: { children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`tap flex items-center justify-center gap-2 rounded-2xl border-2 border-line px-5 text-lg font-bold text-foam hover:border-mist ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
