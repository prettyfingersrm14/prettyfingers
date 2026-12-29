import Prose from "@/components/Prose";
import ContactBlock from "@/components/ContactBlock";
import { getSite } from "@/lib/site";
import { publicClient } from "@/lib/supabase/public";
import { DEFAULT_SETTINGS, getSettings, type Settings } from "@/lib/booking-server";

export const metadata = { title: "Booking policy", alternates: { canonical: "/policy" } };
export const revalidate = false;

const n = (kobo: number) => "₦" + Math.round(kobo / 100).toLocaleString("en-NG");

/** The numbers below come from the dashboard (Hours & settings, Rewards), so this page always matches how the site behaves. */
export default async function Page() {
  let s: Settings = DEFAULT_SETTINGS;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) { try { s = await getSettings(publicClient()); } catch { /* defaults */ } }
  const win = s.change_window_hours;
  const site = await getSite();
  return (
    <Prose title="Client booking and service policies" updated="December 2026">
      <p>To make sure everyone has a smooth and enjoyable experience, please read these policies before you book. By booking, you agree to them.</p>

      <h2>1. Booking and deposit</h2>
      <p>A {s.default_deposit_percent}% deposit secures every appointment{s.deposit_non_refundable ? ". Deposits are non-refundable" : ""}. Your deposit is deducted from your total service fee. Appointments are not confirmed until the deposit has been received. If a payment isn't completed, the time is held for about {s.hold_minutes} minutes and then released, so someone else can have it. The exact amount due is always shown before you pay, and some services may also be paid in full.</p>

      <h2>2. More than one treatment, or more than one person</h2>
      <p>You can book several treatments, or the same treatment for more than one person, in a single appointment. We allow time for everyone, and the total reflects it. Treatments are done one after another. Studio treatments and home visits are booked separately.</p>

      <h2>3. Home visits</h2>
      <p>Home visits include a travel fee for your area, shown before you pay, and it's charged once however many treatments or people. Some visits are approved individually: you won't be charged until we confirm. Please make sure someone is available at the address and that there is a suitable space, with good light, for the service.</p>

      <h2>4. Nail repairs</h2>
      <p>Any nail damage reported within {s.repair_window_hours} hours ({Math.round(s.repair_window_hours / 24)} days) of your appointment will be repaired free of charge. This covers service-related issues only. It does not cover damage from accidents, intentional picking, biting or improper handling. You can send a repair request from your account.</p>

      <h2>5. Late arrivals</h2>
      <p>A {s.grace_minutes}-minute grace period is allowed for all appointments. Arrivals beyond it attract a {n(s.late_arrival_fee_kobo)} late fee, and the appointment may be shortened or marked as a no-show. Please let us know in advance if you expect to be late.</p>

      <h2>6. Design changes</h2>
      <p>Once a design has been agreed and the service has started, any change to the design attracts an additional fee of {n(s.design_change_min_kobo)}–{n(s.design_change_max_kobo)}, depending on the nature and complexity of the change. Please make sure you're happy with your design before we begin. Reference photos you add when booking are used only to prepare your appointment.</p>

      <h2>7. Rescheduling</h2>
      <p>Requests to change an appointment date or time must be made at least {win} hours before the appointment, and are free, subject to availability, with your deposit carried over. You can reschedule from your account; we'll ask for a reason.{s.late_change_rule === "new_deposit" ? ` Requests made less than ${win} hours before the appointment require a new deposit to secure another booking, and the earlier deposit is forfeited.` : ` Requests made less than ${win} hours before the appointment carry a fee of ${s.late_change_fee_percent}% of the services booked.`}</p>

      <h2>8. Cancellations and no-shows</h2>
      <p>Please tell us in advance if you can't make your appointment; you can cancel from your account.{s.deposit_non_refundable ? " Deposits are non-refundable." : ` Cancelling less than ${win} hours before your appointment forfeits your deposit.`} Failing to show up without notice forfeits your deposit. If we ever need to change your appointment, we'll contact you early and offer a new time or a full refund of anything you've paid.</p>

      <h2>9. Offers and rewards</h2>
      <p>Offers (the birthday treat, loyalty rewards and referral rewards) apply to the service price, not travel, can't be combined with each other or with promo codes, and are applied one per booking. {s.birthday_enabled ? `The birthday treat is ${s.birthday_percent}% off one booking during your birthday month, once a year. ` : ""}{s.loyalty_enabled ? `Every ${s.loyalty_visits} completed visits earns ${s.loyalty_percent}% off your next booking. ` : ""}{s.referral_enabled ? `A friend you refer gets ${s.referral_new_percent}% off their first booking, and once they've completed it you get ${s.referral_reward_percent}% off your next. ` : ""}We may change or end offers, but never for a booking that's already confirmed.</p>

      <h2>10. Reminders and your details</h2>
      <p>We email reminders 24 hours and 2 hours before your appointment. Please keep your phone number up to date, as we may call if we need to reach you. See our <a href="/privacy" className="text-link">privacy policy</a> for how we look after your information.</p>
      {s.policy_notes ? <><h2>Additional notes</h2><p style={{ whiteSpace: "pre-line" }}>{s.policy_notes}</p></> : null}

      <h2>Questions?</h2>
      <ContactBlock s={site} />

      <h2>Thank you for choosing Pretty Fingers!</h2>
      <p>We appreciate your patronage and look forward to giving you a beautiful nail experience.</p>
    </Prose>
  );
}
