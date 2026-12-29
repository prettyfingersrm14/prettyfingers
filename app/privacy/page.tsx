import Prose from "@/components/Prose";
import ContactBlock from "@/components/ContactBlock";
import { getSite } from "@/lib/site";

export const metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };
export const revalidate = false;

export default async function Page() {
  const s = await getSite();
  return (
    <Prose title="Privacy policy" updated="December 2026">
      <p>Pretty Fingers ("we", "us") respects your privacy and handles personal data in line with the Nigeria Data Protection Act 2023. This page explains what we collect, why, and the choices you have.</p>
      <h2>What we collect</h2>
      <p>When you create an account or book: your name, email address, phone number, your birthday (day and month only, used for your birthday offer), a referral code if you used one, appointment details, your home address for home visits, and any reference photos you upload. Payments are processed by Paystack; we never see or store your card details. If you contact us or write a review, we keep what you send. If you spend with us offline (for example as a walk-in), we may record the order against your name and phone number.</p>
      <h2>Why we use it</h2>
      <p>To run your appointments, take payment, send confirmations and reminders by email, reach you by phone about your booking, apply offers and rewards, keep business and tax records, and improve the service. With your consent we also send news and offers; you can change this at any time in your account.</p>
      <h2>Who sees it</h2>
      <p>Only the business owner and the providers we rely on to run the site: Supabase (secure data storage and sign-in), Paystack (payments), our email provider, and our hosting provider. We don't sell your data. Reference photos are used only to prepare your appointment.</p>
      <h2>Cookies and analytics</h2>
      <p>With your consent we use Google Analytics and the Meta Pixel to understand how the site is used and to measure our adverts. You can decline in the cookie notice. The site also uses essential cookies to keep you signed in.</p>
      <h2>How long we keep it</h2>
      <p>We keep booking and payment records for as long as we need them for our business and legal obligations. You can ask us to delete your account and personal data at any time from your account, or by contacting us; records we must keep for our accounts are anonymised.</p>
      <h2>Your rights</h2>
      <p>You can ask to access, correct or delete your data, withdraw consent, or object to marketing. Most details can be changed in your account. For anything else, contact us below.</p>
      <h2>Contact</h2>
      <ContactBlock s={s} />
    </Prose>
  );
}
