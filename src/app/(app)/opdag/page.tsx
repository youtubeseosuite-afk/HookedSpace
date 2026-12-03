// src/app/(app)/opdag/page.tsx
// OPDATERET (siden er erstattet af søgningen i topbjælken). Gamle links til /opdag sendes videre til /soeg med samme søgeord.

import { redirect } from "next/navigation";

export default async function OpdagPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  redirect(q ? `/soeg?q=${encodeURIComponent(q)}` : "/soeg");
}
