// src/app/(app)/post/weather-actions.ts
// NY FIL. Gemmer vejrpladsen og DMI-vejret på en fangst.
// Kaldes fra opslagsformularen, når en fangst er gemt. Svarer med det samme; DMI hentes bagefter (after),
// så man ikke skal vente på DMI for at se sit opslag. Skrives med service role, fordi brugere ikke selv må sætte vejret.

"use server";

import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { spotBySlug } from "@/lib/fishing-spots";
import { buildCatchWeather } from "@/lib/catch-weather";

export async function saveCatchWeather(postId: string, spotSlug: string | null) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { data: post } = await supabase
    .from("posts")
    .select("id, user_id, species_id, created_at, weather_spot")
    .eq("id", postId)
    .maybeSingle();
  if (!post || post.user_id !== user.id) return;

  const admin = createAdminClient();
  const spot = spotSlug ? spotBySlug(spotSlug) : null;

  // Ingen plads, eller opslaget er ikke (længere) en fangst: ryd felterne
  if (!spot || !post.species_id) {
    if (post.weather_spot) await admin.from("posts").update({ weather_spot: null, catch_weather: null }).eq("id", postId);
    return;
  }
  // Samme plads som før: behold det gemte vejr
  if (post.weather_spot === spot.slug) return;

  after(async () => {
    const weather = await buildCatchWeather(spot, new Date(post.created_at as string));
    // Findes der ikke DMI-data for tidspunktet (fx et gammelt opslag), gemmes kun pladsen
    const { error } = await admin.from("posts").update({ weather_spot: spot.slug, catch_weather: weather }).eq("id", postId);
    if (error) console.error("Fangstvejr kunne ikke gemmes", error.message);
  });
}
