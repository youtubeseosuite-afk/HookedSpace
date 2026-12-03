// src/app/(app)/virksomhed/ny/business-form.tsx
// NY FIL (med CVR-nummer). Formular til at ansøge om en virksomhedsside (put & take, grejbutik, forening, fiskeguide).
// Gemmes direkte i Supabase. Siden får status "afventer godkendelse", indtil admin godkender den.
// Logo og coverbillede tilføjes bagefter i kontrolpanelet.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BUSINESS_TYPES, cvrRequired, normalizeCvr } from "@/lib/business-options";
import { REGIONS } from "@/lib/regions";

const inputClass =
  "w-full rounded-lg border border-mist-100 bg-mist-50 px-3 py-2.5 text-deep-950 outline-none focus:border-deep-700 focus:bg-white";
const labelClass = "mb-1 block text-sm font-medium text-deep-900";

type Errors = Partial<Record<"name" | "type" | "cvr" | "city" | "email" | "website" | "phone" | "form", string>>;

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-xs text-red-700">{msg}</p> : null;
}

const clean = (v: FormDataEntryValue | null) => {
  const t = String(v ?? "").trim();
  return t === "" ? null : t;
};

export default function BusinessForm({ defaultCity, defaultRegion }: { defaultCity: string | null; defaultRegion: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [descLength, setDescLength] = useState(0);
  const [type, setType] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      name: clean(fd.get("name")),
      type: clean(fd.get("type")),
      cvr: normalizeCvr(clean(fd.get("cvr"))),
      description: clean(fd.get("description")),
      address: clean(fd.get("address")),
      postal_code: clean(fd.get("postal_code")),
      city: clean(fd.get("city")),
      region: clean(fd.get("region")),
      phone: clean(fd.get("phone")),
      email: clean(fd.get("email")),
      website: clean(fd.get("website")),
      opening_hours: clean(fd.get("opening_hours")),
    };

    const errs: Errors = {};
    if (!data.name || data.name.length < 2) errs.name = "Skriv virksomhedens navn.";
    if (data.name && data.name.length > 80) errs.name = "Navnet må højst være 80 tegn.";
    if (!data.type) errs.type = "Vælg en type.";
    if (data.cvr && !/^\d{8}$/.test(data.cvr)) errs.cvr = "Et CVR-nummer er 8 cifre.";
    else if (!data.cvr && cvrRequired(data.type)) errs.cvr = "Skriv virksomhedens CVR-nummer.";
    if (!data.city) errs.city = "Skriv byen.";
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errs.email = "Mailadressen ser forkert ud.";
    if (data.website && !/^(https?:\/\/)?[^\s.]+\.[^\s]+$/i.test(data.website)) errs.website = "Hjemmesiden ser forkert ud.";
    if (data.phone && !/^[+\d\s()-]{6,20}$/.test(data.phone)) errs.phone = "Telefonnummeret ser forkert ud.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    const { error } = await createClient().from("businesses").insert(data);
    setBusy(false);
    if (error) {
      setErrors({ form: "Ansøgningen kunne ikke sendes. Prøv igen om lidt." });
      return;
    }
    router.push("/virksomhed/ny?sendt=1");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="name" className={labelClass}>
          Virksomhedens navn *
        </label>
        <input id="name" name="name" maxLength={80} className={inputClass} placeholder="Fx Søndergårds Put & Take" />
        <FieldError msg={errors.name} />
      </div>

      <div>
        <span className={labelClass}>Type *</span>
        <div className="grid grid-cols-2 gap-2">
          {BUSINESS_TYPES.map((t) => (
            <label
              key={t.key}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-mist-100 bg-mist-50 px-3 py-2.5 text-sm text-deep-950 has-[:checked]:border-deep-700 has-[:checked]:bg-white has-[:checked]:font-semibold"
            >
              <input type="radio" name="type" value={t.key} onChange={() => setType(t.key)} className="accent-deep-900" />
              {t.label}
            </label>
          ))}
        </div>
        <FieldError msg={errors.type} />
      </div>

      <div>
        <label htmlFor="cvr" className={labelClass}>
          CVR-nummer {cvrRequired(type) ? "*" : type === "forening" ? "(valgfrit for foreninger)" : "*"}
        </label>
        <input id="cvr" name="cvr" inputMode="numeric" maxLength={11} className={inputClass} placeholder="8 cifre" />
        <FieldError msg={errors.cvr} />
      </div>

      <div>
        <label htmlFor="description" className={labelClass}>
          Beskrivelse
        </label>
        <textarea
          id="description"
          name="description"
          rows={5}
          maxLength={3000}
          onChange={(e) => setDescLength(e.target.value.length)}
          className={inputClass}
          placeholder="Hvad tilbyder I? Fx fiskearter, faciliteter, priser, mærker I fører eller hvad foreningen laver."
        />
        <p className="mt-1 text-right text-xs text-deep-700">{descLength}/3000</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <div>
          <label htmlFor="address" className={labelClass}>
            Adresse
          </label>
          <input id="address" name="address" maxLength={120} className={inputClass} autoComplete="street-address" />
        </div>
        <div>
          <label htmlFor="postal_code" className={labelClass}>
            Postnr.
          </label>
          <input id="postal_code" name="postal_code" maxLength={10} inputMode="numeric" className={inputClass} autoComplete="postal-code" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="city" className={labelClass}>
            By *
          </label>
          <input id="city" name="city" maxLength={60} defaultValue={defaultCity ?? ""} className={inputClass} />
          <FieldError msg={errors.city} />
        </div>
        <div>
          <label htmlFor="region" className={labelClass}>
            Landsdel
          </label>
          <select id="region" name="region" defaultValue={defaultRegion ?? ""} className={inputClass}>
            <option value="">Vælg landsdel</option>
            {REGIONS.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="phone" className={labelClass}>
            Telefon
          </label>
          <input id="phone" name="phone" type="tel" maxLength={30} className={inputClass} autoComplete="tel" />
          <FieldError msg={errors.phone} />
        </div>
        <div>
          <label htmlFor="email" className={labelClass}>
            Mail
          </label>
          <input id="email" name="email" type="email" maxLength={120} className={inputClass} autoComplete="email" />
          <FieldError msg={errors.email} />
        </div>
      </div>

      <div>
        <label htmlFor="website" className={labelClass}>
          Hjemmeside
        </label>
        <input id="website" name="website" maxLength={200} className={inputClass} placeholder="fx www.dinsø.dk" />
        <FieldError msg={errors.website} />
      </div>

      <div>
        <label htmlFor="opening_hours" className={labelClass}>
          Åbningstider
        </label>
        <textarea
          id="opening_hours"
          name="opening_hours"
          rows={3}
          maxLength={500}
          className={inputClass}
          placeholder={"Fx\nMan–fre: 7–20\nLør–søn: 6–21"}
        />
      </div>

      {errors.form && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{errors.form}</p>}

      <button
        type="submit"
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-lure-400 py-3 text-sm font-bold text-deep-950 hover:bg-lure-500 disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
        Send ansøgning
      </button>
      <p className="text-center text-xs text-deep-700">
        Vi kigger på ansøgningen hurtigst muligt. Du får en notifikation, når siden er godkendt.
      </p>
    </form>
  );
}
