// Usage: npx tsx scripts/gen-auth-emails.ts   (writes supabase/email-templates/*.html)
// Paste each into Supabase > Authentication > Emails (Confirm signup / Reset password).
import { writeFileSync } from "fs";
import { layout } from "../lib/email-templates";

writeFileSync("supabase/email-templates/confirm-signup.html", layout({ preheader: "Confirm your email to finish creating your account", heading: "Welcome to Pretty Fingers.", intro: "Thanks for joining. Confirm your email address to finish creating your account, then you can book, reschedule and keep track of every appointment.", button: { label: "Confirm my email", url: "{{ .ConfirmationURL }}" }, note: "If you didn't create this account, you can safely ignore this email.", banner: "confirmed.jpg", footerLinks: false }));
writeFileSync("supabase/email-templates/reset-password.html", layout({ preheader: "Choose a new password", heading: "Reset your password.", intro: "We received a request to reset the password on your account. Choose a new one with the button below. The link works once and expires soon.", button: { label: "Choose a new password", url: "{{ .ConfirmationURL }}" }, note: "If you didn't ask for this, ignore this email. Your password won't change.", footerLinks: false }));
console.log("ok");
