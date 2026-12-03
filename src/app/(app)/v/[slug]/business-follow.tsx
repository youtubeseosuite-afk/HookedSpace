// src/app/(app)/v/[slug]/business-follow.tsx
// NY FIL. Følg / Følger-knap på virksomhedssiden. Opdaterer med det samme og gemmer i business_follows.

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell, BellRing } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function BusinessFollow({
  myId,
  businessId,
  initiallyFollowing,
}: {
  myId: string;
  businessId: string;
  initiallyFollowing: boolean;
}) {
  const router = useRouter();
  const [following, setFollowing] = useState(initiallyFollowing);
  const [hover, setHover] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  async function toggle() {
    setError(false);
    const next = !following;
    setFollowing(next);
    const supabase = createClient();
    const { error } = next
      ? await supabase.from("business_follows").insert({ business_id: businessId, user_id: myId })
      : await supabase.from("business_follows").delete().eq("business_id", businessId).eq("user_id", myId);
    if (error) {
      setFollowing(!next);
      setError(true);
      return;
    }
    startTransition(() => router.refresh());
  }

  return (
    <div>
      <button
        type="button"
        onClick={toggle}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        disabled={pending}
        className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-60 ${
          following
            ? "bg-mist-100 text-deep-900 hover:bg-red-50 hover:text-red-700"
            : "bg-lure-400 text-deep-950 hover:bg-lure-500"
        }`}
      >
        {following ? <BellRing className="h-4 w-4" aria-hidden /> : <Bell className="h-4 w-4" aria-hidden />}
        {following ? (hover ? "Stop med at følge" : "Følger") : "Følg"}
      </button>
      {error && <p className="mt-1 text-xs text-red-700">Det lykkedes ikke. Prøv igen.</p>}
    </div>
  );
}
