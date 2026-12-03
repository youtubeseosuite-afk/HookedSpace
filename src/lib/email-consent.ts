// src/lib/email-consent.ts
// NY FIL. Teksten brugeren siger ja til ved nyhedsmails. Den gemmes sammen med samtykket (email_prefs.news_consent_text),
// så vi kan dokumentere, hvad der blev givet samtykke til. Ændres teksten, gælder den nye kun for nye samtykker.

export const NEWS_CONSENT_TEXT =
  "Ja tak, FiskoMan må sende mig nyhedsmails på email med ugens bedste fangster, nye artikler fra Fiskeskolen og nyheder om FiskoMan – højst én om ugen. Jeg kan altid afmelde mig med linket i mailen eller under Indstillinger.";

// Link til afmelding uden login. Skal stå i alle nyhedsmails (og i List-Unsubscribe-headeren).
export function unsubscribeUrl(token: string) {
  return `https://fiskoman.dk/afmeld?t=${token}`;
}
