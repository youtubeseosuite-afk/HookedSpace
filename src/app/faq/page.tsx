// src/app/faq/page.tsx
// OPDATERET (FAQ er flyttet til supportsiden). Gamle links til /faq sendes videre til /support#faq.

import { permanentRedirect } from "next/navigation";

export default function FaqPage() {
  permanentRedirect("/support#faq");
}
