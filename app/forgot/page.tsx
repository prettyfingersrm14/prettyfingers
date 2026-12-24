import { ForgotForm } from "@/components/ForgotForm";
export const metadata = { title: "Reset password" };
export default function Page() {
  return <section className="auth"><div className="wrap auth-grid"><div><p className="kicker">Your account</p><h1 className="pf-title">Forgot your password?</h1><p className="lede">Enter your email and we'll send you a link to choose a new one.</p></div><div className="ct-card"><ForgotForm /></div></div></section>;
}
