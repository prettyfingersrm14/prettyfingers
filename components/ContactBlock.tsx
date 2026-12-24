import type { SiteContent } from "@/lib/site";

/** The business's contact details, pulled from the dashboard so the legal pages never go stale. */
export default function ContactBlock({ s }: { s: SiteContent }) {
  const wa = s.whatsapp.replace(/\D/g, "");
  return (
    <p>
      <b>Pretty Fingers</b>{s.address ? <><br /><a className="text-link" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}`} target="_blank" rel="noopener noreferrer">{s.address}</a></> : null}
      {s.email ? <><br />Email: <a className="text-link" href={`mailto:${s.email}`}>{s.email}</a></> : null}
      {s.phone ? <><br />Phone: <a className="text-link" href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a></> : null}
      {wa.length > 7 ? <><br />WhatsApp: <a className="text-link" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">{s.whatsapp}</a></> : null}
    </p>
  );
}
