// src/app/admin/virksomheder/ny/page.tsx
// NY FIL. Admin: opret en virksomhedsside direkte (godkendt med det samme, CVR valgfrit).

import Link from "next/link";
import { requireSiteAdmin } from "@/lib/supabase/admin";
import { BUSINESS_TYPES } from "@/lib/business-options";
import { REGIONS } from "@/lib/regions";
import { createBusinessAsAdmin } from "./actions";

const input = "w-full rounded-lg border border-mist-100 bg-white px-3 py-2 text-sm text-deep-950 outline-none focus:border-deep-700";
const label = "mb-1 block text-sm font-medium text-deep-900";

export default async function AdminNewBusinessPage({ searchParams }: { searchParams: Promise<{ fejl?: string }> }) {
  await requireSiteAdmin();
  const { fejl } = await searchParams;

  return (
    <div className="max-w-xl space-y-4">
      <div>
        <Link href="/admin/virksomheder" className="text-sm text-deep-700 hover:underline">
          ← Virksomheder
        </Link>
        <h1 className="mt-1 text-xl font-bold text-deep-950">Opret virksomhed</h1>
        <p className="text-sm text-deep-700">Siden bliver godkendt med det samme. CVR er valgfrit.</p>
      </div>

      {fejl && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{fejl}</p>}

      <form action={createBusinessAsAdmin} className="space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100">
        <div>
          <label htmlFor="name" className={label}>Navn *</label>
          <input id="name" name="name" required maxLength={80} className={input} />
        </div>
        <div>
          <span className={label}>Type *</span>
          <div className="grid grid-cols-2 gap-2">
            {BUSINESS_TYPES.map((t) => (
              <label key={t.key} className="flex items-center gap-2 rounded-lg border border-mist-100 px-3 py-2 text-sm">
                <input type="radio" name="type" value={t.key} required className="accent-deep-900" />
                {t.label}
              </label>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="address" className={label}>Adresse</label>
            <input id="address" name="address" maxLength={120} className={input} />
          </div>
          <div>
            <label htmlFor="postal_code" className={label}>Postnr.</label>
            <input id="postal_code" name="postal_code" maxLength={10} className={input} />
          </div>
          <div>
            <label htmlFor="city" className={label}>By *</label>
            <input id="city" name="city" required maxLength={60} className={input} />
          </div>
          <div>
            <label htmlFor="region" className={label}>Landsdel</label>
            <select id="region" name="region" className={input} defaultValue="">
              <option value="">Vælg</option>
              {REGIONS.map((r) => (
                <option key={r.key} value={r.key}>{r.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="phone" className={label}>Telefon</label>
            <input id="phone" name="phone" maxLength={30} className={input} />
          </div>
          <div>
            <label htmlFor="email" className={label}>Mail</label>
            <input id="email" name="email" type="email" maxLength={120} className={input} />
          </div>
          <div>
            <label htmlFor="website" className={label}>Hjemmeside</label>
            <input id="website" name="website" maxLength={200} className={input} />
          </div>
          <div>
            <label htmlFor="cvr" className={label}>CVR (valgfrit)</label>
            <input id="cvr" name="cvr" inputMode="numeric" maxLength={11} className={input} />
          </div>
        </div>
        <div>
          <label htmlFor="opening_hours" className={label}>Åbningstider</label>
          <textarea id="opening_hours" name="opening_hours" rows={2} maxLength={500} className={input} />
        </div>
        <div>
          <label htmlFor="description" className={label}>Beskrivelse</label>
          <textarea id="description" name="description" rows={5} maxLength={3000} className={input} />
        </div>
        <fieldset className="space-y-3 rounded-xl bg-mist-50 p-4">
          <legend className="px-1 text-sm font-semibold text-deep-900">Login til virksomheden (valgfrit)</legend>
          <p className="text-xs text-deep-700">
            Virksomheden bliver ejer af siden og logger ind med mail og adgangskode. Findes mailen allerede som bruger, bliver den bruger ejer, og adgangskoden ændres ikke.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="owner_email" className={label}>Deres mail</label>
              <input id="owner_email" name="owner_email" type="email" maxLength={120} autoComplete="off" className={input} />
            </div>
            <div>
              <label htmlFor="owner_password" className={label}>Adgangskode (min. 8 tegn)</label>
              <input id="owner_password" name="owner_password" type="text" minLength={8} autoComplete="new-password" className={input} />
            </div>
          </div>
        </fieldset>
        <label className="flex items-center gap-2 text-sm text-deep-900">
          <input type="checkbox" name="owner" defaultChecked className="h-4 w-4 accent-deep-900" />
          Gør også mig til administrator af siden, så jeg kan tilføje logo og billeder
        </label>
        <button type="submit" className="rounded-lg bg-deep-900 px-4 py-2.5 text-sm font-bold text-mist-50 hover:bg-deep-800">
          Opret og godkend
        </button>
      </form>
    </div>
  );
}
