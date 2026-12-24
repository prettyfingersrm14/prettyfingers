import Link from "next/link";
export default function NotFound() {
  return (
    <section className="auth"><div className="wrap narrow center-text">
      <p className="kicker">404</p><h1 className="pf-title">That page slipped away.</h1>
      <p className="lede">The link may be old, or the page has moved. Let's get you back to something lovely.</p>
      <div className="row"><Link href="/" className="btn btn-dark">Back home</Link><Link href="/services" className="btn btn-ghost">See services</Link></div>
    </div></section>
  );
}
