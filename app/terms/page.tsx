import Prose from "@/components/Prose";
import ContactBlock from "@/components/ContactBlock";
import { getSite } from "@/lib/site";

export const metadata = { title: "Terms and conditions", alternates: { canonical: "/terms" } };
export const revalidate = false;

export default async function Page() {
  const s = await getSite();
  return (
    <Prose title="Terms and conditions" updated="December 2026">
      <p>By creating an account or booking with Pretty Fingers, you agree to these terms, our <a href="/policy" className="text-link">booking policy</a> and our <a href="/privacy" className="text-link">privacy policy</a>.</p>
      <h2>Your account</h2>
      <p>Please give accurate details, including a phone number we can reach you on, and keep your password private. You're responsible for activity on your account. We may suspend accounts that are misused.</p>
      <h2>Services and prices</h2>
      <p>Services, durations and prices are shown on the site and confirmed when you book. Prices are in naira. You can book several treatments, or the same treatment for more than one person, in one appointment; the time and total reflect it. Final pricing for custom work may be discussed with you before your appointment, and extra fees can apply as set out in the booking policy (for example late arrival or design changes).</p>
      <h2>Deposits, changes and cancellations</h2>
      <p>Deposits secure your appointment and are handled as described in the booking policy, including what happens when you reschedule, cancel or don't arrive. The policy is part of these terms.</p>
      <h2>Offers, rewards and promo codes</h2>
      <p>Birthday treats, loyalty rewards, referral rewards and promo codes are offered at our discretion, apply as explained in the booking policy, have no cash value, and can't be combined. We may refuse or reverse an offer that has been misused, including through duplicate or fake accounts.</p>
      <h2>Your health</h2>
      <p>Please tell us about allergies, skin or nail conditions before your appointment. We may decline or adapt a service if we believe it isn't safe for you.</p>
      <h2>Photos you send and photos we take</h2>
      <p>Reference photos you upload are used only to prepare your appointment. We may photograph finished nails for our portfolio and social media; tell us if you'd rather we didn't, and we'll respect that.</p>
      <h2>Reviews</h2>
      <p>Any customer with an account may leave a review. Reviews are checked before they're published, and we may decline reviews that are abusive, misleading, unrelated to our work, or not genuine. By submitting a review you allow us to display it on our website and social media with your first name.</p>
      <h2>Liability</h2>
      <p>We take great care with every service. To the extent the law allows, our liability is limited to the amount you paid for the affected service. Nothing in these terms limits any right you have that can't be limited by law.</p>
      <h2>Changes to these terms</h2>
      <p>We may update these terms; the date above shows the latest version. Nigerian law governs these terms.</p>
      <h2>Contact</h2>
      <ContactBlock s={s} />
    </Prose>
  );
}
