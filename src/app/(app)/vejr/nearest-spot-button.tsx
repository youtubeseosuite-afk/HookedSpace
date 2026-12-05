// src/app/(app)/vejr/nearest-spot-button.tsx
// NY FIL. Knappen "Brug min placering": spørger browseren om position og går til den nærmeste plads.
// Positionen bruges kun i browseren og gemmes ikke.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LocateFixed, Loader2 } from "lucide-react";

type Point = { slug: string; lat: number; lon: number };

function km(aLat: number, aLon: number, bLat: number, bLon: number) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLon - aLon) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export default function NearestSpotButton({ spots }: { spots: Point[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function locate() {
    if (!navigator.geolocation) {
      setError("Din browser kan ikke finde din placering. Vælg en plads på listen.");
      return;
    }
    setBusy(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        let best = spots[0];
        let bestKm = Infinity;
        for (const s of spots) {
          const d = km(latitude, longitude, s.lat, s.lon);
          if (d < bestKm) {
            best = s;
            bestKm = d;
          }
        }
        router.push(`/vejr/${best.slug}`);
      },
      () => {
        setBusy(false);
        setError("Vi fik ikke lov at se din placering. Vælg en plads på listen.");
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 600_000 },
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={locate}
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-full bg-lure-400 px-5 py-2.5 font-semibold text-deep-950 hover:bg-lure-500 disabled:opacity-70"
      >
        {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <LocateFixed className="h-5 w-5" aria-hidden />}
        {busy ? "Finder nærmeste plads …" : "Brug min placering"}
      </button>
      {error && <p className="mt-2 text-sm text-reed-300">{error}</p>}
    </div>
  );
}
