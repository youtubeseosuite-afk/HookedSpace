// src/lib/indexnow.ts
// NY FIL. IndexNow: giver Bing (og andre søgemaskiner, der bruger IndexNow) besked, når sider er nye eller ændret,
// så de ikke skal vente på næste crawl. Nøglen er offentlig efter protokollen og ligger også som /<nøgle>.txt i public/.
// Fejl ignoreres altid: en mislykket besked må aldrig forhindre, at en artikel bliver gemt.

const SITE = "https://fiskoman.dk";
export const INDEXNOW_KEY = "7ad3abe8e51429a10b877d9529e2a373";

export async function submitIndexNow(paths: string[]) {
  // Kun på produktion, så preview-deploys og lokale test ikke sender noget
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") return { skipped: true };

  const urlList = [...new Set(paths.filter(Boolean).map((p) => (p.startsWith("http") ? p : `${SITE}${p}`)))].slice(0, 10000);
  if (urlList.length === 0) return { sent: 0 };

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: "fiskoman.dk", key: INDEXNOW_KEY, keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`, urlList }),
      signal: AbortSignal.timeout(8000),
    });
    return { sent: urlList.length, status: res.status };
  } catch (e) {
    console.error("IndexNow", e);
    return { sent: 0, error: true };
  }
}
