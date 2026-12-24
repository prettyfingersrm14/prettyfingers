import AuthForm from "@/components/AuthForm";
import { hasSupabase } from "@/lib/supabase/server";

export const metadata = { title: "Create account" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; ref?: string }> }) {
  const { next = "/account", ref = "" } = await searchParams;
  return (
    <section className="auth">
      <div className="wrap auth-grid">
        <div>
          <p className="kicker">Your account</p>
          <h1 className="pf-title">Join Pretty Fingers.</h1>
          <p className="lede">An account lets you book, reschedule and keep track of every appointment and review in one place.</p>
        </div>
        <div className="ct-card">{hasSupabase() ? <AuthForm mode="signup" next={next} refCode={ref} /> : <p className="lede">Accounts switch on once the database is connected (see README).</p>}</div>
      </div>
    </section>
  );
}
