// src/app/(app)/vejr/spot-map.tsx
// NY FIL. Kort over vejrpladserne (Leaflet + OpenStreetMap). Tryk på en prik: popup med vejret lige nu
// (hentes fra /api/vejr/[plads], kun for den plads man trykker på) og et link til hele prognosen.

"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

type Spot = { slug: string; name: string; lat: number; lon: number };
type Summary = {
  airTemp: number | null;
  windSpeed: number | null;
  windGust: number | null;
  windFrom: string | null;
  waterLevel: number | null;
  currentSpeed: number | null;
  waterTemp: number | null;
  scores: { name: string; score: number | null }[];
};

const f = (n: number | null, unit: string, d = 0) => (n === null ? "–" : `${n.toFixed(d).replace(".", ",").replace(/^-(0(,0+)?)$/, "$1")}${unit}`);
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function popupHtml(spot: Spot, d: Summary | null, failed = false) {
  const head = `<p style="font-weight:700;margin:0 0 6px">${esc(spot.name)}</p>`;
  const link = `<a href="/vejr/${spot.slug}" style="font-weight:600">Se hele prognosen →</a>`;
  if (failed) return `${head}<p style="margin:0 0 6px">DMI svarer ikke lige nu.</p>${link}`;
  if (!d) return `${head}<p style="margin:0">Henter vejret fra DMI …</p>`;
  const row = (k: string, v: string) => `<tr><td style="padding:1px 10px 1px 0;color:#6b7c74">${k}</td><td style="padding:1px 0">${v}</td></tr>`;
  const level = d.waterLevel === null ? "–" : `${d.waterLevel > 0 ? "+" : ""}${d.waterLevel} cm`;
  const scores = d.scores
    .filter((s) => s.score !== null && s.score > 0)
    .map((s) => `${esc(s.name)} ${s.score}`)
    .join(" · ");
  return `${head}<table style="font-size:13px;margin-bottom:6px">${row("Luft", f(d.airTemp, " °C", 1))}${row(
    "Vind",
    `${f(d.windSpeed, "")} (${f(d.windGust, "")}) m/s ${esc(d.windFrom ?? "")}`,
  )}${row("Vandstand", level)}${row("Strøm", f(d.currentSpeed, " cm/s"))}${row("Vand", f(d.waterTemp, " °C", 1))}</table>${
    scores ? `<p style="margin:0 0 6px;font-size:12px">Fiskescore: ${scores}</p>` : ""
  }${link}`;
}

export default function SpotMap({ spots }: { spots: Spot[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let map: import("leaflet").Map | null = null;
    let cancelled = false;
    const cache = new Map<string, Summary>();

    import("leaflet").then((L) => {
      if (cancelled || !ref.current) return;
      map = L.map(ref.current, { scrollWheelZoom: false }).setView([56.0, 10.9], 6);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 13,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Data: DMI',
      }).addTo(map);

      for (const spot of spots) {
        const marker = L.circleMarker([spot.lat, spot.lon], {
          radius: 8,
          color: "#0f2a2e",
          weight: 2,
          fillColor: "#f2b544",
          fillOpacity: 0.95,
        }).addTo(map);
        marker.bindTooltip(spot.name);
        marker.bindPopup(popupHtml(spot, cache.get(spot.slug) ?? null), { minWidth: 200 });
        marker.on("popupopen", async () => {
          if (cache.has(spot.slug)) return;
          try {
            const res = await fetch(`/api/vejr/${spot.slug}`);
            if (!res.ok) throw new Error();
            const data = (await res.json()) as Summary;
            cache.set(spot.slug, data);
            marker.setPopupContent(popupHtml(spot, data));
          } catch {
            marker.setPopupContent(popupHtml(spot, null, true));
          }
        });
      }
    });

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [spots]);

  return <div ref={ref} className="relative z-0 h-[420px] w-full overflow-hidden rounded-2xl ring-1 ring-mist-100" aria-label="Kort over vejrpladser" />;
}
