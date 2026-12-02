"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

const ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Spots", icon: "home" },
  { href: "/session", label: "Session", icon: "timer" },
  { href: "/moi", label: "Moi", icon: "user" },
  { href: "/surfrider", label: "Surfrider", icon: "chart" },
];

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/" || pathname.startsWith("/spot/");
  return pathname.startsWith(href);
}

/** Barre de navigation : en bas sur mobile, en haut sur ordinateur. */
export function BottomNav({ pathname }: { pathname?: string | null }) {
  return (
    <ul className="mx-auto grid max-w-3xl grid-cols-4">
      {ITEMS.map((item) => {
        const active = isActive(pathname ?? null, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`tap flex flex-col items-center justify-center gap-0.5 py-2 text-xs font-semibold transition-colors md:flex-row md:gap-2 md:text-sm ${
                active ? "text-lagoon" : "text-mist hover:text-foam"
              }`}
            >
              <Icon name={item.icon} size={26} />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Variante qui lit l'URL courante pour surligner l'onglet actif. */
export function ActiveBottomNav() {
  return <BottomNav pathname={usePathname()} />;
}
