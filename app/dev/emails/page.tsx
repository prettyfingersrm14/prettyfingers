import { notFound } from "next/navigation";
import { emailFor, type EmailKind } from "@/lib/email-templates";

export const metadata = { title: "Email previews", robots: { index: false } };

const kinds: EmailKind[] = ["custom", "followup", "thanks", "balance", "confirmed", "requested", "approved", "declined", "cancelled", "rescheduled", "reminder24", "reminder2", "receipt", "refund", "owner_booking", "owner_contact"];
const sample = { name: "Ada Obi", customer: "Ada Obi", reference: "PF-7K2M9Q", service: "Acrylic full set", when: "Sat, 3 Jan, 11:00 am", where: "At the studio", total: "₦25,000", paid: "₦7,500", balance: "₦17,500", amount: "₦7,500", grace: 20, windowHours: 24, accountUrl: "/account", adminUrl: "/admin", payUrl: "/pay/PF-7K2M9Q", phone: "+234 801 234 5678", email: "ada@example.com", subject: "A little something for your next set", buttonLabel: "Book now", buttonUrl: "/book", resumeUrl: "/book", calendarUrl: "/api/calendar/PF-7K2M9Q", topic: "Custom design", message: "Hi {name},\n\nThis month, book any gel set and add nail art for half price. We'd love to see you.\n\nWith love,\nPretty Fingers", };

/** Development-only gallery of every email, so you can review the designs. */
export default function Previews() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div style={{ padding: "2rem", display: "grid", gap: "2rem", background: "#ddd" }}>
      {kinds.map((k) => { const e = emailFor(k, k === "owner_contact" ? { ...sample, message: "Hi! I'd love a set like the burgundy one in your portfolio for my sister's wedding on the 14th. Is that doable?" } : sample); return <div key={k}><p style={{ font: "600 14px sans-serif" }}>{k} · {e.subject}</p><iframe title={k} srcDoc={e.html} style={{ width: "100%", height: 760, border: 0, background: "#fff" }} /></div>; })}
    </div>
  );
}
