"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="auth"><div className="wrap narrow">
      <p className="kicker">Something went wrong</p><h1 className="pf-title">We tripped over a loose thread.</h1>
      <p className="lede">Please try again. If it keeps happening, message us on WhatsApp and we'll sort it out.</p>
      <div className="row"><button type="button" className="btn btn-dark" onClick={reset}>Try again</button></div>
    </div></section>
  );
}
