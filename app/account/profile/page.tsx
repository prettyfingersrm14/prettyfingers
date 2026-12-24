import ProfileForm from "@/components/account/ProfileForm";
import { getUser } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/profile";
import { redirect } from "next/navigation";

export const metadata = { title: "My profile" };

export default async function Profile() {
  const user = await getUser();
  if (!user) redirect("/login?next=/account/profile");
  const p = await ensureProfile(user);
  return (
    <div className="acct-page">
      <p className="kicker">Profile</p><h1 className="pf-title">Your details.</h1>
      <ProfileForm id={user.id} email={user.email ?? ""} name={p.full_name ?? ""} phone={p.phone ?? ""} consent={!!p.marketing_consent} bMonth={p.birth_month ?? null} bDay={p.birth_day ?? null} />
    </div>
  );
}
