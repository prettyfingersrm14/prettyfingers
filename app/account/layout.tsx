import { redirect } from "next/navigation";
import AccountNav from "@/components/account/AccountNav";
import { createClient, hasSupabase } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/profile";

export const metadata = { title: "My account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  if (!hasSupabase()) return <section className="auth"><div className="wrap narrow"><h1 className="pf-title">Accounts open soon.</h1><p className="lede">Connect Supabase (see the README) to switch on customer accounts.</p></div></section>;
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user) redirect("/login?next=/account");
  const p = await ensureProfile(user);
  const name = p.full_name || "Your account";
  return (
    <div className="acct2">
      <aside className="acct-side">
        <div className="acct-me"><span className="avatar" aria-hidden="true">{name[0].toUpperCase()}</span><div><b>{name}</b><small>{user.email}</small></div></div>
        <AccountNav />
      </aside>
      <div className="acct-main">{children}</div>
    </div>
  );
}
