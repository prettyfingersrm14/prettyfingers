import { ResetForm } from "@/components/ForgotForm";
export const metadata = { title: "Choose a new password" };
export default function Page() {
  return <section className="auth"><div className="wrap auth-grid"><div><p className="kicker">Your account</p><h1 className="pf-title">Choose a new password.</h1></div><div className="ct-card"><ResetForm /></div></div></section>;
}
