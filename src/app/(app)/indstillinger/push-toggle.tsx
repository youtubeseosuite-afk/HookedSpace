// src/app/(app)/indstillinger/push-toggle.tsx
// NY FIL. Slå push-notifikationer til/fra på denne enhed (telefon eller browser).
// Spørger om tilladelse, opretter et push-abonnement og gemmer det i Supabase (save_push_subscription).
// På iPhone virker push kun, når FiskoMan er lagt på hjemmeskærmen – så viser vi en kort besked i stedet.

"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type State = "loading" | "unsupported" | "ios-browser" | "denied" | "off" | "on";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

// VAPID-nøglen skal gives til browseren som bytes
function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export default function PushToggle() {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!supported) {
        setState(isIos() && !isStandalone() ? "ios-browser" : "unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        setState("denied");
        return;
      }
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        setState(sub ? "on" : "off");
      } catch {
        setState("off");
      }
    })();
  }, []);

  async function turnOn() {
    setBusy(true);
    setError(null);
    try {
      if (!VAPID_PUBLIC_KEY) throw new Error("Push er ikke sat op endnu.");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        }));
      const json = sub.toJSON();
      const { error: dbError } = await createClient().rpc("save_push_subscription", {
        p_endpoint: sub.endpoint,
        p_p256dh: json.keys?.p256dh ?? "",
        p_auth: json.keys?.auth ?? "",
        p_user_agent: navigator.userAgent,
      });
      if (dbError) throw new Error("Kunne ikke gemme. Prøv igen.");
      setState("on");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Noget gik galt. Prøv igen.");
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    setError(null);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await createClient().rpc("delete_push_subscription", { p_endpoint: sub.endpoint });
        await sub.unsubscribe();
      }
      setState("off");
    } catch {
      setError("Kunne ikke slå push fra. Prøv igen.");
    } finally {
      setBusy(false);
    }
  }

  if (state === "loading") {
    return <p className="text-sm text-deep-700">Tjekker …</p>;
  }

  if (state === "ios-browser") {
    return (
      <p className="text-sm text-deep-700">
        På iPhone skal FiskoMan først lægges på hjemmeskærmen. Tryk på <b>Installer FiskoMan</b> i menuen, åbn appen fra
        hjemmeskærmen og kom tilbage hertil.
      </p>
    );
  }

  if (state === "unsupported") {
    return <p className="text-sm text-deep-700">Din browser understøtter ikke push-notifikationer.</p>;
  }

  if (state === "denied") {
    return (
      <p className="text-sm text-deep-700">
        Du har blokeret notifikationer for FiskoMan. Slå dem til igen i telefonens eller browserens indstillinger for siden.
      </p>
    );
  }

  const on = state === "on";
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-deep-700">
          {on ? "Push er slået til på denne enhed." : "Få besked om likes, kommentarer, beskeder og auktioner – også når appen er lukket."}
        </p>
        <button
          type="button"
          onClick={on ? turnOff : turnOn}
          disabled={busy}
          className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold disabled:opacity-60 ${
            on ? "bg-mist-100 text-deep-900 hover:bg-mist-50" : "bg-lure-400 text-deep-950 hover:bg-lure-500"
          }`}
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : on ? (
            <BellOff className="h-4 w-4" aria-hidden />
          ) : (
            <Bell className="h-4 w-4" aria-hidden />
          )}
          {on ? "Slå fra" : "Slå til"}
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
