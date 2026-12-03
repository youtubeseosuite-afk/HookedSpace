// src/app/admin/support/labels.ts
// NY FIL. Tekster og farver til support-tickets i admin.

export const TICKET_STATUS = [
  { key: "ny", label: "Nye", one: "Ny", style: "bg-lure-400/25 text-deep-900" },
  { key: "besvaret", label: "Besvarede", one: "Besvaret", style: "bg-reed-300/40 text-deep-900" },
  { key: "lukket", label: "Lukkede", one: "Lukket", style: "bg-mist-100 text-deep-700" },
] as const;

export const ticketStatus = (key: string) => TICKET_STATUS.find((s) => s.key === key) ?? TICKET_STATUS[0];
