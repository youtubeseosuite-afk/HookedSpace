// src/lib/email.ts
// OPDATERET (påmindelse om at gøre profilen færdig; tidligere: sendEmailBatch til nyhedsmails, med afmeldings-headers). Sender mails fra FiskoMan via Resend (domænet fiskoman.dk er sat op hos Resend).
// Kræver RESEND_API_KEY i Vercel. Mangler nøglen, eller fejler Resend, sker der ingenting – mail må aldrig stoppe en handling.
// Kun til serveren.

const FROM = "FiskoMan <noreply@fiskoman.dk>";
const SITE = "https://fiskoman.dk";

type SendArgs = { to: string; subject: string; html: string; text: string; replyTo?: string };

// Nyhedsmails: op til 100 pr. kald til Resend. Hver mail får List-Unsubscribe, så Gmail/Outlook viser "Afmeld".
export type BatchMail = { to: string; subject: string; html: string; text: string; unsubscribeUrl: string };

export async function sendEmailBatch(mails: BatchMail[]): Promise<number> {
  const key = process.env.RESEND_API_KEY;
  if (!key || !mails.length) return 0;
  let sent = 0;
  for (let i = 0; i < mails.length; i += 100) {
    const chunk = mails.slice(i, i + 100);
    try {
      const res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(
          chunk.map((m) => ({
            from: FROM,
            to: [m.to],
            subject: m.subject,
            html: m.html,
            text: m.text,
            reply_to: "mick@fiskoman.dk",
            headers: {
              "List-Unsubscribe": `<${m.unsubscribeUrl.replace("/afmeld?", "/api/afmeld?")}>`,
              "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
            },
          }))
        ),
        signal: AbortSignal.timeout(20000),
      });
      if (res.ok) sent += chunk.length;
    } catch {
      // Næste bunke prøves alligevel
    }
  }
  return sent;
}

export async function sendEmail({ to, subject, html, text, replyTo }: SendArgs): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key || !to) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [to], subject, html, text, reply_to: replyTo ?? "mick@fiskoman.dk" }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Enkel FiskoMan-skabelon: mørk top med logo, hvid boks med tekst og en gul knap
export function emailLayout({
  heading,
  paragraphs,
  button,
  after,
}: {
  heading: string;
  paragraphs: string[];
  button?: { label: string; url: string };
  after?: string; // lille tekst under knappen (HTML)
}) {
  const ps = paragraphs
    .map((p) => `<p style="margin:0 0 14px 0;font-size:16px;line-height:24px;color:#2b4250;">${p}</p>`)
    .join("");
  const btn = button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 4px 0;"><tr><td bgcolor="#f2b84b" style="border-radius:10px;"><a href="${esc(button.url)}" style="display:inline-block;padding:14px 28px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;color:#06141b;text-decoration:none;border-radius:10px;">${esc(button.label)}</a></td></tr></table>`
    : "";
  return `<!DOCTYPE html><html lang="da"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#e9efed;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#e9efed;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden;">
<tr><td align="center" style="background:#0b2230;padding:22px;">
<img src="${SITE}/icons/icon-192.png" width="40" height="40" alt="" style="display:inline-block;vertical-align:middle;border-radius:10px;">
<span style="display:inline-block;vertical-align:middle;margin-left:10px;font-family:Arial,Helvetica,sans-serif;font-size:22px;font-weight:bold;color:#ffffff;">FiskoMan</span>
</td></tr>
<tr><td style="padding:30px 32px 26px 32px;font-family:Arial,Helvetica,sans-serif;">
<h1 style="margin:0 0 16px 0;font-size:24px;line-height:30px;color:#0b2230;">${heading}</h1>
${ps}${btn}${after ? `<p style="margin:18px 0 0 0;font-size:13px;line-height:19px;color:#6b7f87;">${after}</p>` : ""}
</td></tr>
<tr><td align="center" style="background:#f2f6f4;padding:16px;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#6b7f87;">
FiskoMan · Det sociale netværk for lystfiskere · <a href="${SITE}" style="color:#6b7f87;">fiskoman.dk</a>
</td></tr>
</table></td></tr></table></body></html>`;
}

// ---------- Virksomhedssider ----------

export function businessApprovedEmail(name: string, slug: string) {
  const url = `${SITE}/v/${slug}`;
  const safe = esc(name);
  return {
    subject: `${name} er godkendt på FiskoMan`,
    html: emailLayout({
      heading: "Din virksomhedsside er godkendt 🎉",
      paragraphs: [
        `<b>${safe}</b> er nu synlig for alle lystfiskere på FiskoMan.`,
        "Tilføj gerne logo og et coverbillede, og lav jeres første opslag, så følgerne har noget at se.",
      ],
      button: { label: "Se jeres side", url },
    }),
    text: `Din virksomhedsside er godkendt.\n\n${name} er nu synlig for alle lystfiskere på FiskoMan.\nTilføj gerne logo og coverbillede, og lav jeres første opslag.\n\nSe siden: ${url}\n\nFiskoMan`,
  };
}

export function businessRejectedEmail(name: string, reason: string | null) {
  const url = `${SITE}/virksomhed/ny`;
  const safe = esc(name);
  const why = reason ? esc(reason) : "Der mangler oplysninger i ansøgningen.";
  return {
    subject: `Din ansøgning om ${name} på FiskoMan`,
    html: emailLayout({
      heading: "Ansøgningen blev ikke godkendt",
      paragraphs: [
        `Vi har kigget på ansøgningen om virksomhedssiden <b>${safe}</b>, men kunne ikke godkende den.`,
        `<b>Begrundelse:</b> ${why}`,
        "Du er velkommen til at sende en ny ansøgning med de rettede oplysninger. Har du spørgsmål, så svar bare på denne mail.",
      ],
      button: { label: "Send ny ansøgning", url },
    }),
    text: `Ansøgningen blev ikke godkendt.\n\nVi kunne ikke godkende virksomhedssiden ${name}.\nBegrundelse: ${reason ?? "Der mangler oplysninger i ansøgningen."}\n\nSend en ny ansøgning: ${url}\n\nHar du spørgsmål, så svar på denne mail.\nFiskoMan`,
  };
}

// ---------- Påmindelse om at gøre profilen færdig ----------

// confirmed = false: emailen er ikke bekræftet, knappen bekræfter og logger ind.
// confirmed = true: emailen er bekræftet, men profilen (brugernavn m.m.) er ikke lavet færdig.
export function completeProfileReminderEmail(url: string, confirmed: boolean) {
  const heading = confirmed ? "Din profil er næsten klar" : "Du mangler kun ét klik";
  const first = confirmed
    ? "Du har oprettet dig på FiskoMan, men din profil er ikke gjort færdig endnu."
    : "Du er begyndt at oprette en profil på FiskoMan, men din email er ikke bekræftet endnu.";
  const second = confirmed
    ? "Vælg et brugernavn og fortæl lidt om dit fiskeri, så kan du dele fangster og følge andre lystfiskere. Det tager et par minutter."
    : "Klik på knappen for at bekræfte din email og gøre profilen færdig. Det tager et par minutter.";
  const label = confirmed ? "Gør min profil færdig" : "Bekræft og kom i gang";
  const after = "Har du ikke oprettet dig på FiskoMan, kan du se bort fra denne mail.";
  return {
    subject: confirmed ? "Gør din profil på FiskoMan færdig" : "Bekræft din email og kom i gang på FiskoMan",
    html: emailLayout({ heading, paragraphs: [first, second], button: { label, url }, after }),
    text: `${heading}\n\n${first}\n${second}\n\n${label}: ${url}\n\n${after}\nFiskoMan`,
  };
}

// ---------- Support ----------

// Svar fra support-indbakken. Brugerens egen besked citeres nederst. Svarer brugeren igen, går mailen til mick@fiskoman.dk.
export function supportReplyEmail(name: string, reply: string, original: string) {
  const para = (t: string) => esc(t).replace(/\n/g, "<br>");
  const first = name.split(" ")[0] || name;
  return {
    subject: "Svar på din henvendelse til FiskoMan",
    html: emailLayout({
      heading: `Hej ${esc(first)}`,
      paragraphs: [
        para(reply),
        `<span style="font-size:14px;color:#6b7f87;">Svar bare på denne mail, hvis du har flere spørgsmål.</span>`,
        `<span style="display:block;border-left:3px solid #d5dfdb;padding-left:12px;font-size:14px;line-height:21px;color:#6b7f87;"><b>Du skrev:</b><br>${para(original)}</span>`,
      ],
    }),
    text: `Hej ${first}\n\n${reply}\n\nSvar bare på denne mail, hvis du har flere spørgsmål.\n\n— Du skrev:\n${original}\n\nFiskoMan`,
  };
}
