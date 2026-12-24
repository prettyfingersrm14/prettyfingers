import AuthForm from "@/components/AuthForm";
import { hasSupabase } from "@/lib/supabase/server";

export const metadata = { title: "Sign in" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; ref?: string }> }) {
  const { next = "/account", ref = "" } = await searchParams;
  return (
    <section className="auth">
      <div className="wrap auth-grid">
        <div>
          <p className="kicker">Your account</p>
          <h1 className="pf-title">Welcome back.</h1>
          <p className="lede">Sign in to book, manage your appointments and leave reviews.</p>
        </div>
        <div className="ct-card">{hasSupabase() ? <AuthForm mode="login" next={next} refCode={ref} /> : <p className="lede">Accounts switch on once the database is connected (see README).</p>}</div>
      </div>
    </section>
  );
}
