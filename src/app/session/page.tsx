import type { Metadata } from "next";
import { Suspense } from "react";
import { getSpotOptions } from "@/lib/data";
import { SessionFlow } from "./session-flow";

export const metadata: Metadata = { title: "Session" };

export default function SessionPage({ searchParams }: PageProps<"/session">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-surface" aria-label="Chargement" />}>
      <SessionLoader searchParams={searchParams} />
    </Suspense>
  );
}

async function SessionLoader({ searchParams }: Pick<PageProps<"/session">, "searchParams">) {
  const [{ spot }, spots] = await Promise.all([searchParams, getSpotOptions()]);
  return <SessionFlow spots={spots} initialSpot={typeof spot === "string" ? spot : undefined} />;
}
