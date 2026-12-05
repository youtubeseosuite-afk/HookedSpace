// src/app/(app)/layout.tsx
// OPDATERET (højre sidebar: GrejAuktionen og under den de 10 nyeste artikler fra Fiskeskolen).
// Fælles layout for siderne bag login. Loggede brugere med færdig profil får app-rammen (sidebar/topbar).

import { getCurrentProfile, requireProfile } from "@/lib/auth";
import AppShell from "@/components/app-shell";
import AuctionRail from "@/components/auction-rail";
import ArticleRail from "@/components/article-rail";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await getCurrentProfile();

  // Gæst: kun feed, profiler og grupper er åbne (resten sender proxy og siderne selv til login)
  // Gæst: samme menu, men punkter der kræver profil åbner opret-profil-boksen
  if (!userId)
    return (
      <AppShell username={null} displayName="Gæst" avatarUrl={null} rightRail={<><AuctionRail loggedIn={false} /><ArticleRail /></>}>
        {children}
      </AppShell>
    );

  const profile = await requireProfile();
  return (
    <AppShell
      username={profile.username}
      displayName={profile.display_name}
      avatarUrl={profile.avatar_url}
      rightRail={<><AuctionRail loggedIn /><ArticleRail /></>}
    >
      {children}
    </AppShell>
  );
}
