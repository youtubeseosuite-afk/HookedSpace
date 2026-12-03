// src/app/(app)/virksomhed/[id]/edit-form.tsx
// NY FIL. Rediger virksomhedssiden: logo, coverbillede, navn, beskrivelse, kontaktinfo og åbningstider.
// Type og CVR kan ikke ændres her (kontakt admin). Billeder komprimeres i browseren og gemmes i business-images/<id>/.

"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Check, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/image";
import { businessImageUrl, businessTypeLabel, type Business } from "@/lib/business-options";
import { REGIONS } from "@/lib/regions";

const inputClass =
  "w-full rounded-lg border border-mist-100 bg-mist-50 px-3 py-2.5 text-deep-950 outline-none focus:border-deep-700 focus:bg-white";
const labelClass = "mb-1 block text-sm font-medium text-deep-900";

type Errors = Partial<Record<"name" | "city" | "email" | "website" | "phone" | "form", string>>;

const clean = (v: FormDataEntryValue | null) => {
  const t = String(v ?? "").trim();
  return t === "" ? null : t;
};

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-xs text-red-700">{msg}</p> : null;
}

export default function EditForm({ business }: { business: Business }) {
  const router = useRouter();
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [descLength, setDescLength] = useState(business.description?.length ?? 0);

  const [logoPath, setLogoPath] = useState(business.logo_path);
  const [coverPath, setCoverPath] = useState(business.cover_path);
  const [imgBusy, setImgBusy] = useState<"logo" | "cover" | null>(null);
  const [imgError, setImgError] = useState<string | null>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);

  async function uploadImage(kind: "logo" | "cover", file: File | undefined) {
    if (!file) return;
    setImgError(null);
    setImgBusy(kind);
    try {
      const img = await compressImage(file, kind === "logo" ? 400 : 1600);
      const supabase = createClient();
      const path = `${business.id}/${kind}-${crypto.randomUUID()}.${img.ext}`;
      const { error: upErr } = await supabase.storage
        .from("business-images")
        .upload(path, img.blob, { contentType: img.blob.type, cacheControl: "31536000" });
      if (upErr) throw upErr;

      const column = kind === "logo" ? "logo_path" : "cover_path";
      const { error: dbErr } = await supabase.from("businesses").update({ [column]: path }).eq("id", business.id);
      if (dbErr) throw dbErr;

      const old = kind === "logo" ? logoPath : coverPath;
      if (old) await supabase.storage.from("business-images").remove([old]);
      if (kind === "logo") setLogoPath(path);
      else setCoverPath(path);
      router.refresh();
    } catch {
      setImgError("Billedet kunne ikke gemmes. Prøv et andet billede.");
    } finally {
      setImgBusy(null);
    }
  }

  async function removeImage(kind: "logo" | "cover") {
    const old = kind === "logo" ? logoPath : coverPath;
    if (!old) return;
    setImgBusy(kind);
    const supabase = createClient();
    const column = kind === "logo" ? "logo_path" : "cover_path";
    const { error } = await supabase.from("businesses").update({ [column]: null }).eq("id", business.id);
    if (!error) {
      await supabase.storage.from("business-images").remove([old]);
      if (kind === "logo") setLogoPath(null);
      else setCoverPath(null);
      router.refresh();
    }
    setImgBusy(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaved(false);
    const fd = new FormData(e.currentTarget);
    const data = {
      name: clean(fd.get("name")),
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
    if (!data.city) errs.city = "Skriv byen.";
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errs.email = "Mailadressen ser forkert ud.";
    if (data.website && !/^(https?:\/\/)?[^\s.]+\.[^\s]+$/i.test(data.website)) errs.website = "Hjemmesiden ser forkert ud.";
    if (data.phone && !/^[+\d\s()-]{6,20}$/.test(data.phone)) errs.phone = "Telefonnummeret ser forkert ud.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    const { error } = await createClient().from("businesses").update(data).eq("id", business.id);
    setBusy(false);
    if (error) {
      setErrors({ form: "Ændringerne kunne ikke gemmes. Prøv igen." });
      return;
    }
    setSaved(true);
    router.refresh();
  }

  const logo = businessImageUrl(logoPath);
  const cover = businessImageUrl(coverPath);

  return (
    <div className="space-y-4">
      {/* Billeder */}
      <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-mist-100">
        <div className="relative h-36 bg-deep-900 sm:h-44">
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="h-full w-full object-cover" />
          )}
          <div className="absolute right-3 top-3 flex gap-2">
            <button
              type="button"
              onClick={() => coverInput.current?.click()}
              disabled={imgBusy !== null}
              className="flex items-center gap-1.5 rounded-lg bg-white/90 px-3 py-1.5 text-xs font-semibold text-deep-950 shadow hover:bg-white disabled:opacity-60"
            >
              {imgBusy === "cover" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" aria-hidden />}
              {cover ? "Skift cover" : "Tilføj coverbillede"}
            </button>
            {cover && (
              <button
                type="button"
                onClick={() => removeImage("cover")}
                disabled={imgBusy !== null}
                aria-label="Fjern coverbillede"
                className="rounded-lg bg-white/90 p-1.5 text-red-700 shadow hover:bg-white disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
          <input ref={coverInput} type="file" accept="image/*" className="hidden" onChange={(e) => uploadImage("cover", e.target.files?.[0])} />
        </div>
        <div className="flex items-end gap-3 px-4 pb-4 sm:px-6">
          <button
            type="button"
            onClick={() => logoInput.current?.click()}
            disabled={imgBusy !== null}
            className="group relative -mt-10 flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white text-2xl font-bold text-deep-900 shadow-md ring-4 ring-white"
            aria-label="Skift logo"
          >
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt="" className="h-full w-full object-cover" />
            ) : (
              business.name.charAt(0).toUpperCase()
            )}
            <span className="absolute inset-0 flex items-center justify-center bg-deep-950/50 text-white opacity-0 transition group-hover:opacity-100">
              {imgBusy === "logo" ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
            </span>
          </button>
          <input ref={logoInput} type="file" accept="image/*" className="hidden" onChange={(e) => uploadImage("logo", e.target.files?.[0])} />
          <div className="pb-1 text-xs text-deep-700">
            Tryk på logoet for at skifte det.
            {logo && (
              <button type="button" onClick={() => removeImage("logo")} className="ml-2 text-red-700 hover:underline">
                Fjern logo
              </button>
            )}
          </div>
        </div>
        {imgError && <p className="px-4 pb-4 text-sm text-red-700 sm:px-6">{imgError}</p>}
      </section>

      {/* Oplysninger */}
      <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-100 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <span className={labelClass}>Type</span>
            <p className="rounded-lg bg-mist-50 px-3 py-2.5 text-sm text-deep-800">{businessTypeLabel(business.type)}</p>
          </div>
          <div>
            <span className={labelClass}>CVR-nummer</span>
            <p className="rounded-lg bg-mist-50 px-3 py-2.5 text-sm text-deep-800">{business.cvr ?? "–"}</p>
          </div>
        </div>
        <p className="-mt-2 text-xs text-deep-700">Type og CVR kan kun ændres af FiskoMan. Skriv til mick@fiskoman.dk.</p>

        <div>
          <label htmlFor="name" className={labelClass}>
            Navn *
          </label>
          <input id="name" name="name" maxLength={80} defaultValue={business.name} className={inputClass} />
          <FieldError msg={errors.name} />
        </div>

        <div>
          <label htmlFor="description" className={labelClass}>
            Beskrivelse
          </label>
          <textarea
            id="description"
            name="description"
            rows={6}
            maxLength={3000}
            defaultValue={business.description ?? ""}
            onChange={(e) => setDescLength(e.target.value.length)}
            className={inputClass}
          />
          <p className="mt-1 text-right text-xs text-deep-700">{descLength}/3000</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
          <div>
            <label htmlFor="address" className={labelClass}>
              Adresse
            </label>
            <input id="address" name="address" maxLength={120} defaultValue={business.address ?? ""} className={inputClass} />
          </div>
          <div>
            <label htmlFor="postal_code" className={labelClass}>
              Postnr.
            </label>
            <input id="postal_code" name="postal_code" maxLength={10} defaultValue={business.postal_code ?? ""} className={inputClass} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="city" className={labelClass}>
              By *
            </label>
            <input id="city" name="city" maxLength={60} defaultValue={business.city ?? ""} className={inputClass} />
            <FieldError msg={errors.city} />
          </div>
          <div>
            <label htmlFor="region" className={labelClass}>
              Landsdel
            </label>
            <select id="region" name="region" defaultValue={business.region ?? ""} className={inputClass}>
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
            <input id="phone" name="phone" type="tel" maxLength={30} defaultValue={business.phone ?? ""} className={inputClass} />
            <FieldError msg={errors.phone} />
          </div>
          <div>
            <label htmlFor="email" className={labelClass}>
              Mail (vises på siden og får beskeder fra FiskoMan)
            </label>
            <input id="email" name="email" type="email" maxLength={120} defaultValue={business.email ?? ""} className={inputClass} />
            <FieldError msg={errors.email} />
          </div>
        </div>

        <div>
          <label htmlFor="website" className={labelClass}>
            Hjemmeside
          </label>
          <input id="website" name="website" maxLength={200} defaultValue={business.website ?? ""} className={inputClass} />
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
            defaultValue={business.opening_hours ?? ""}
            className={inputClass}
          />
        </div>

        {errors.form && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{errors.form}</p>}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={busy}
            className="flex items-center gap-2 rounded-lg bg-deep-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-deep-800 disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            Gem ændringer
          </button>
          {saved && (
            <span className="flex items-center gap-1 text-sm font-medium text-reed-500">
              <Check className="h-4 w-4" aria-hidden /> Gemt
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
