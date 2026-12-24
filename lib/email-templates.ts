// Designed HTML emails: table layout + inline styles so they render in Gmail, Outlook and phones.
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const C = { page: "#f4ece1", card: "#ffffff", ink: "#2a1f1a", muted: "#6b5d52", line: "#eee3d6", tint: "#fbf5ec", accent: "#b5785a", dark: "#241813", gold: "#e0bd7a" };
const FONT = "'Montserrat','Helvetica Neue',Helvetica,Arial,sans-serif";
export const esc = (v: unknown) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export interface EmailParts { preheader: string; heading: string; intro: string; rows?: [string, string][]; button?: { label: string; url: string }; note?: string; banner?: string; footerLinks?: boolean; secondary?: { label: string; url: string }; footerNote?: string }

export function layout(p: EmailParts): string {
  const rows = (p.rows ?? []).filter(([, v]) => v);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(p.heading)}</title></head>
<body style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(p.preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${C.page};"><tr><td align="center" style="padding:28px 12px;">
 <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;">
  <tr><td style="background:${C.dark};border-radius:28px 28px 0 0;padding:22px 28px;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
      <td width="46" valign="middle"><img src="${SITE}/logo.png" width="40" alt="" style="display:block;border:0;"></td>
      <td valign="middle" style="font-family:${FONT};font-size:19px;font-weight:600;color:#f6ecdc;letter-spacing:-0.2px;">Pretty Fingers</td>
      <td align="right" valign="middle" style="font-family:${FONT};font-size:11px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:#f0d9a3;">Pretty Fingers nailed it</td>
    </tr></table>
  </td></tr>
  ${p.banner ? `<tr><td style="background:${C.card};line-height:0;"><img src="${SITE}/email/${p.banner}" width="600" alt="" style="display:block;width:100%;height:auto;border:0;"></td></tr>` : ""}
  <tr><td style="background:${C.card};padding:36px 32px 12px;border-radius:${p.banner ? "0" : "0"};">
    <h1 style="margin:0 0 14px;font-family:${FONT};font-size:30px;line-height:1.15;font-weight:500;letter-spacing:-0.8px;color:${C.ink};">${esc(p.heading)}</h1>
    <p style="margin:0;font-family:${FONT};font-size:16px;line-height:1.65;font-weight:400;color:${C.muted};">${p.intro}</p>
  </td></tr>
  ${rows.length ? `<tr><td style="background:${C.card};padding:18px 32px 6px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${C.tint};border-radius:20px;"><tr><td style="padding:18px 22px;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${rows.map(([l, v], i) => `<tr><td style="padding:9px 0;${i ? `border-top:1px solid ${C.line};` : ""}font-family:${FONT};font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:${C.accent};font-weight:700;" width="38%" valign="top">${esc(l)}</td><td style="padding:9px 0;${i ? `border-top:1px solid ${C.line};` : ""}font-family:${FONT};font-size:15px;font-weight:600;color:${C.ink};" valign="top">${esc(v)}</td></tr>`).join("")}</table>
  </td></tr></table></td></tr>` : ""}
  ${p.button ? `<tr><td style="background:${C.card};padding:22px 32px 8px;"><table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="${C.ink}" style="border-radius:999px;"><a href="${p.button.url}" style="display:inline-block;padding:15px 30px;font-family:${FONT};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px;">${esc(p.button.label)}</a></td></tr></table></td></tr>` : ""}
  ${p.secondary ? `<tr><td style="background:${C.card};padding:6px 32px 0;"><a href="${p.secondary.url}" style="font-family:${FONT};font-size:14px;font-weight:600;color:${C.accent};text-decoration:underline;">${esc(p.secondary.label)}</a></td></tr>` : ""}
  ${p.note ? `<tr><td style="background:${C.card};padding:20px 32px 8px;"><p style="margin:0;font-family:${FONT};font-size:13px;line-height:1.65;font-weight:400;color:${C.muted};border-left:3px solid ${C.accent};padding-left:14px;">${p.note}</p></td></tr>` : ""}
  <tr><td style="background:${C.card};padding:26px 32px 34px;border-radius:0 0 28px 28px;"><p style="margin:0;font-family:${FONT};font-size:14px;font-weight:400;color:${C.muted};">With care,<br><b style="color:${C.ink};">The Pretty Fingers team</b></p></td></tr>
  <tr><td align="center" style="padding:22px 10px 6px;font-family:${FONT};font-size:12px;line-height:1.7;color:${C.muted};">
    ${p.footerLinks === false ? "" : `<a href="${SITE}" style="color:${C.muted};">Website</a> &nbsp;·&nbsp; <a href="${SITE}/account" style="color:${C.muted};">My account</a> &nbsp;·&nbsp; <a href="${SITE}/policy" style="color:${C.muted};">Booking policy</a><br>`}
    © Pretty Fingers · ${p.footerNote ?? "You're receiving this because of activity on your account or an enquiry you sent."}
  </td></tr>
 </table>
</td></tr></table></body></html>`;
}

export interface EmailData {
  name?: string; reference?: string; service?: string; when?: string; where?: string; total?: string; paid?: string; balance?: string;
  payUrl?: string; accountUrl?: string; adminUrl?: string; grace?: number; windowHours?: number; amount?: string; customer?: string; phone?: string; email?: string;
  topic?: string; message?: string; heading?: string; intro?: string; reason?: string; lateFee?: string; percent?: string; friend?: string; people?: string; calendarUrl?: string; resumeUrl?: string; buttonLabel?: string; buttonUrl?: string; subject?: string; offers?: boolean;
}
export type EmailKind = "birthday" | "reward" | "custom" | "followup" | "thanks" | "balance" | "confirmed" | "requested" | "approved" | "declined" | "cancelled" | "rescheduled" | "reminder24" | "reminder2" | "receipt" | "refund" | "owner_booking" | "owner_contact" | "owner_note";

export function emailFor(kind: EmailKind, d: EmailData): { subject: string; html: string } {
  const hi = d.name ? d.name.split(" ")[0] : "there";
  const rows: [string, string][] = [["Reference", d.reference ?? ""], ["Service", d.service ?? ""], ["When", d.when ?? ""], ["For", d.people ?? ""], ["Where", d.where ?? ""], ["Total", d.total ?? ""], ["Late-change fee", d.lateFee ?? ""], ["Paid", d.paid ?? ""], ["Balance", d.balance ?? ""]];
  const policy = `Please arrive on time. After a ${d.grace ?? 20}-minute grace period the appointment may be marked as a no-show and any deposit forfeited, as set out in our booking policy. Changes need ${d.windowHours ?? 24} hours' notice; later changes carry a late-change fee.`;
  const cal = d.calendarUrl ? { label: "Add to my calendar", url: d.calendarUrl } : undefined;
  const view = d.accountUrl ? { label: "View my appointment", url: d.accountUrl } : undefined;
  const para = (t = "") => esc(t).replace(/\n{2,}/g, "<br><br>").replace(/\n/g, "<br>");
  const m: Record<EmailKind, [string, EmailParts]> = {
    birthday: [`Happy birthday, ${hi}!`, { preheader: `${d.percent} off your next visit, our gift`, heading: `Happy birthday, ${hi}!`, intro: `To celebrate you, enjoy <b>${esc(d.percent)} off</b> your next booking this month. It's applied for you at checkout, a small thank-you from all of us.`, button: { label: "Treat yourself", url: `${SITE}/book` }, banner: "confirmed.jpg" }],
    reward: [d.heading ?? "A reward for you", { preheader: d.intro ?? "", heading: d.heading ?? "A reward for you", intro: d.intro ?? "", button: { label: "Use my reward", url: `${SITE}/book` }, secondary: { label: "See my rewards", url: `${SITE}/account/rewards` }, banner: "confirmed.jpg" }],
    custom: [d.subject ?? "A note from Pretty Fingers", { preheader: (d.message ?? "").slice(0, 90), heading: d.heading ?? `Hi ${hi},`, intro: para((d.message ?? "").replace(/\{name\}/g, hi)), button: d.buttonLabel && d.buttonUrl ? { label: d.buttonLabel, url: d.buttonUrl } : undefined, banner: "confirmed.jpg", footerNote: d.offers ? "You're receiving this because you agreed to hear from us. You can change this any time in your account." : undefined }],
    followup: [`Still thinking about ${d.service}?`, { preheader: "We'd love to find you a time", heading: `You were so close, ${hi}.`, intro: `We noticed you didn't finish booking <b>${esc(d.service)}</b>. That time wasn't kept for you, but we'd love to find you another. If something got in the way, just reply to this email and we'll help.`, rows: [["Service", d.service ?? ""], ["Total", d.total ?? ""]], button: { label: "Pick a time", url: d.resumeUrl ?? `${SITE}/book` }, banner: "reminder.jpg" }],
    thanks: [`Thank you, ${hi}`, { preheader: "It was a pleasure looking after you", heading: `Thank you for visiting, ${hi}.`, intro: `It was a pleasure looking after your hands today. If you loved your <b>${esc(d.service)}</b>, a short review helps other women find us, and it means a great deal to us.`, button: { label: "Leave a review", url: `${SITE}/account/reviews` }, secondary: { label: "Book your next visit", url: `${SITE}/book` }, banner: "confirmed.jpg" }],
    balance: [`Your balance for ${d.service}`, { preheader: `${d.amount} to pay`, heading: "Your balance is ready.", intro: `Thank you for visiting, ${esc(hi)}. The remaining balance for <b>${esc(d.service)}</b> is <b>${esc(d.amount)}</b>. You can pay securely online with the button below.`, rows: [["Reference", d.reference ?? ""], ["Service", d.service ?? ""], ["Amount due", d.amount ?? ""]], button: { label: `Pay ${d.amount ?? ""}`, url: d.payUrl ?? SITE } }],
    confirmed: [`You're booked (${d.reference})`, { preheader: `${d.service} · ${d.when}`, heading: `You're booked, ${hi}.`, intro: `Your <b>${esc(d.service)}</b> is confirmed. We're looking forward to seeing you.`, rows, button: view, secondary: cal, note: policy, banner: "confirmed.jpg" }],
    requested: [`We've received your request (${d.reference})`, { preheader: "We'll confirm your home visit shortly", heading: `Request received, ${hi}.`, intro: `Visits to your area are approved individually. We'll confirm shortly and send payment details if needed. Nothing to pay right now.`, rows: rows.slice(0, 5), button: view, banner: "reminder.jpg" }],
    approved: [`Your visit is approved (${d.reference})`, { preheader: "One step left: secure your slot", heading: "Good news, it's approved.", intro: d.payUrl ? "Your home visit is approved. Pay to secure your slot. It's held for you for 24 hours." : "Your home visit is approved and confirmed.", rows, button: d.payUrl ? { label: "Pay and confirm", url: d.payUrl } : view, secondary: cal, note: policy, banner: "confirmed.jpg" }],
    declined: [`About your request (${d.reference})`, { preheader: "We couldn't take this booking", heading: "We couldn't take this one.", intro: `Hi ${esc(hi)}, we're sorry: we're unable to take this booking${d.reason ? ` (${esc(d.reason)})` : ""}. Please choose another time or get in touch and we'll find a way.`, rows: rows.slice(0, 4), button: { label: "Choose another time", url: `${SITE}/book` } }],
    cancelled: [`Appointment cancelled (${d.reference})`, { preheader: "Your appointment has been cancelled", heading: "Appointment cancelled.", intro: `Hi ${esc(hi)}, your appointment has been cancelled. Any deposit is handled under our booking policy; if you're due a refund we'll be in touch.`, rows: [rows[0], rows[1], rows[2], ["Late-change fee", d.lateFee ?? ""]], button: { label: "Book again", url: `${SITE}/book` } }],
    rescheduled: [`New time confirmed (${d.reference})`, { preheader: `Now ${d.when}`, heading: "Your new time is set.", intro: `Hi ${esc(hi)}, your appointment has moved. Here are the updated details.`, rows, button: view, secondary: cal, note: policy }],
    reminder24: [`Tomorrow: ${d.service}`, { preheader: `${d.when}`, heading: "See you tomorrow.", intro: `A friendly reminder of your appointment tomorrow, ${esc(hi)}.`, rows: rows.slice(0, 4), button: view, note: policy, banner: "reminder.jpg" }],
    reminder2: [`In 2 hours: ${d.service}`, { preheader: `${d.when}`, heading: "Almost time.", intro: `Your appointment starts in about two hours, ${esc(hi)}.`, rows: rows.slice(0, 4), button: view, note: `Running late? Please message us. The ${d.grace ?? 20}-minute grace period applies.`, banner: "reminder.jpg" }],
    receipt: [`Payment received (${d.reference})`, { preheader: `${d.amount} received`, heading: "Payment received.", intro: `Thank you, ${esc(hi)}. We've received <b>${esc(d.amount)}</b>.`, rows: [["Reference", d.reference ?? ""], ["Service", d.service ?? ""], ["Amount", d.amount ?? ""], ["Balance", d.balance ?? ""]], button: view }],
    refund: [`Refund issued (${d.reference})`, { preheader: `${d.amount} refunded`, heading: "Your refund is on its way.", intro: `Hi ${esc(hi)}, we've issued a refund of <b>${esc(d.amount)}</b>. Depending on your bank or card it can take several working days to appear.`, rows: [["Reference", d.reference ?? ""], ["Service", d.service ?? ""], ["Refund", d.amount ?? ""]], button: view }],
    owner_booking: [`[Booking] ${d.service} · ${d.when}`, { preheader: `${d.customer} booked ${d.service}`, heading: "New booking.", intro: `<b>${esc(d.customer)}</b> booked <b>${esc(d.service)}</b>.`, rows: [...rows, ["Customer", d.customer ?? ""], ["Phone", d.phone ?? ""], ["Email", d.email ?? ""]], button: d.adminUrl ? { label: "Open in dashboard", url: d.adminUrl } : undefined, footerLinks: false }],
    owner_contact: [`[Website] ${d.topic}: ${d.customer}`, { preheader: (d.message ?? "").slice(0, 90), heading: "New message.", intro: `<span style="white-space:pre-wrap;color:${C.ink}">${esc(d.message)}</span>`, rows: [["From", d.customer ?? ""], ["Email", d.email ?? ""], ["Phone", d.phone ?? ""], ["About", d.topic ?? ""]], button: d.email ? { label: "Reply by email", url: `mailto:${d.email}` } : undefined, footerLinks: false }],
    owner_note: [d.heading ?? "Update", { preheader: d.heading ?? "", heading: d.heading ?? "Update", intro: d.intro ?? "", rows, button: d.adminUrl ? { label: "Open in dashboard", url: d.adminUrl } : undefined, footerLinks: false }],
  };
  const [subject, parts] = m[kind];
  return { subject, html: layout(parts) };
}
