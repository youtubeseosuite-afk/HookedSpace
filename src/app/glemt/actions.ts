// src/app/glemt/actions.ts
// NY FIL. "Glemt hvilken email du bruger?": brugeren skriver sit brugernavn, og vi sender en mail til den email, kontoen er oprettet med.
// Emailen vises aldrig på siden (så ingen kan slå andres email op). Svaret er det samme, uanset om brugernavnet findes.
// Max én mail pr. konto i timen (tidspunktet gemmes på kontoen).

"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { emailLayout, sendEmail } from "@/lib/email";

export type HintState = { done?: boolean; error?: string };

export async function sendEmailHint(_prev: HintState, form: FormData): Promise<HintState> {
  const username = String(form.get("username") ?? "").trim().replace(/^@/, "").toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(username)) return { error: "Skriv dit brugernavn (3–20 tegn, fx lars_fisker)." };

  const db = createAdminClient();
  const { data: profile } = await db.from("profiles").select("id, display_name").eq("username", username).maybeSingle();
  if (!profile) return { done: true };

  const { data } = await db.auth.admin.getUserById(profile.id);
  const user = data?.user;
  if (!user?.email) return { done: true };

  const last = Number((user.app_metadata as { email_hint_at?: number } | undefined)?.email_hint_at ?? 0);
  if (Date.now() - last < 60 * 60 * 1000) return { done: true };
  await db.auth.admin.updateUserById(user.id, { app_metadata: { ...user.app_metadata, email_hint_at: Date.now() } });

  const providers = (user.identities ?? []).map((i) => i.provider);
  const google = providers.includes("google");
  const password = providers.includes("email");
  const how =
    google && !password
      ? "Du logger ind med <b>Google</b>. Tryk på \"Fortsæt med Google\" og vælg den Google-konto, der har denne email."
      : google
        ? "Du kan logge ind med <b>Google</b> eller med denne email og din adgangskode."
        : "Du logger ind med denne email og din adgangskode. Har du glemt adgangskoden, kan du lave en ny på login-siden.";

  await sendEmail({
    to: user.email,
    subject: "Din login-email til FiskoMan",
    html: emailLayout({
      heading: `Hej ${(profile.display_name ?? username).split(" ")[0]}`,
      paragraphs: [
        `Nogen (forhåbentlig dig) spurgte, hvilken email profilen <b>@${username}</b> bruger på FiskoMan.`,
        "Det er den email, du læser denne mail på.",
        how,
        `<span style="font-size:14px;color:#6b7f87;">Var det ikke dig, kan du bare ignorere mailen.</span>`,
      ],
      button: { label: "Log ind på FiskoMan", url: "https://fiskoman.dk/login" },
    }),
    text: `Profilen @${username} på FiskoMan bruger den email, du læser denne mail på.\n\nLog ind: https://fiskoman.dk/login\n\nVar det ikke dig, kan du ignorere mailen.`,
  });
  return { done: true };
}
