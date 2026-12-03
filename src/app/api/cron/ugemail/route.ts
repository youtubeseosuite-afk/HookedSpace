// src/app/api/cron/ugemail/route.ts
// NY FIL. Sender "Ugen på FiskoMan". Kaldes af Vercel Cron hver søndag (se vercel.json).
// Vercel sender "Authorization: Bearer <CRON_SECRET>" – CRON_SECRET skal ligge i Vercel → Settings → Environment Variables.

import { NextResponse } from "next/server";
import { sendDigest } from "@/lib/digest";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Ikke tilladt" }, { status: 401 });
  }
  const result = await sendDigest();
  console.log("ugemail", result);
  return NextResponse.json(result);
}
