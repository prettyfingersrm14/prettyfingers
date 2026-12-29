"use client";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Category, Sub } from "@/lib/catalog";
import { naira } from "@/lib/content";
import { cartTotals, discountFor, type PayOption } from "@/lib/pricing";
import { fmtDateLong, label12 } from "@/lib/time";
import SlotPicker from "./SlotPicker";
import { trackAnalyticsEvent, trackAnalyticsOnce } from "@/lib/analytics";

export interface Area { id: string; name: string; transport_fee_kobo: number; needs_approval: boolean }
export interface BookSettings { grace_minutes: number; change_window_hours: number; late_change_fee_percent: number; late_arrival_fee_kobo: number; deposit_non_refundable: boolean; late_change_rule: string; max_advance_days: number; salon_open: boolean; home_open: boolean; home_requires_approval: boolean; openWeekdays: number[] }
type Step = "service" | "treatment" | "place" | "time" | "confirm";
type Line = { id: string; qty: number };
type OfferOpt = { id: string; label: string; percent: number };
type Promo = { code: string; percent_off: number | null; amount_off: number | null; eligible: string[] | null };

const MAX_PEOPLE = 6;
const KEY = "pf-booking";

async function toJpeg(file: File, max = 1400): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.8);
}

function RefPhotos({ photos, setPhotos }: { photos: string[]; setPhotos: (p: string[]) => void }) {
  const [busy, setBusy] = useState(false);
  async function add(files: FileList | null) {
    if (!files) return;
    setBusy(true);
    const out = [...photos];
    for (const f of Array.from(files)) { if (out.length >= 3) break; try { out.push(await toJpeg(f)); } catch { /* skip unreadable file */ } }
    setPhotos(out); setBusy(false);
  }
  return (
    <div className="ff">
      <span className="ff-label">Reference photos <i>(optional, up to 3)</i></span>
      {photos.length < 3 && (
        <label className="ff-drop">
          <input type="file" accept="image/*" multiple onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" /></svg>
          <span><b>{busy ? "Preparing…" : "Add inspiration photos"}</b><small>Nail designs you love, screenshots, a colour you want</small></span>
        </label>
      )}
      {photos.length > 0 && <ul className="ff-grid">{photos.map((p, i) => <li key={i}><img src={p} alt={`Reference ${i + 1}`} /><button type="button" aria-label="Remove photo" onClick={() => setPhotos(photos.filter((_, n) => n !== i))}>×</button></li>)}</ul>}
    </div>
  );
}
const payLabel = (o: PayOption, home: boolean, sub: Sub[]) => {
  const pct = Math.max(...sub.map((s) => s.depositPercent));
  return o === "full" ? "Pay in full now" : o === "deposit" ? `Pay a deposit now (about ${pct}%)` : home ? "Pay at the appointment" : "Pay at the studio";
};
const dur = (m: number) => { const h = Math.floor(m / 60), r = m % 60; return h ? `${h} hr${r ? ` ${r} min` : ""}` : `${r} min`; };
const catKind = (c: Category) => (c.subs.length && c.subs.every((s) => s.kind === "home") ? "home" : "salon");

export default function BookingFlow({ catalog, areas, settings, profile, initial, signedIn, resume }: {
  catalog: Category[]; areas: Area[]; settings: BookSettings; profile: { name: string; phone: string }; initial: { service?: string; sub?: string }; signedIn: boolean; resume: boolean;
}) {
  const router = useRouter();
  const all = useMemo(() => catalog.flatMap((c) => c.subs.map((s) => ({ ...s, cat: c.slug }))), [catalog]);
  const byId = (id: string) => all.find((s) => s.id === id)!;
  const firstSub = all.find((s) => s.slug === initial.sub && (!initial.service || s.cat === initial.service));

  const [browse, setBrowse] = useState(firstSub?.cat ?? catalog.find((c) => c.slug === initial.service)?.slug ?? "");
  const [cart, setCart] = useState<Line[]>(firstSub ? [{ id: firstSub.id, qty: 1 }] : []);
  const items = cart.map((l) => ({ ...byId(l.id), qty: l.qty }));
  const kind = items[0]?.kind ?? (browse ? catKind(catalog.find((c) => c.slug === browse)!) : "salon");
  const home = kind === "home";

  const [step, setStep] = useState<Step>(!browse ? "service" : !cart.length ? "treatment" : home ? "place" : "time");
  const [areaId, setArea] = useState(""); const [address, setAddress] = useState("");
  const [date, setDate] = useState(""); const [time, setTime] = useState("");
  const [phone, setPhone] = useState(profile.phone); const [notes, setNotes] = useState(""); const [guests, setGuests] = useState("");
  const [option, setOption] = useState<PayOption | "">(""); const [agree, setAgree] = useState(false);
  const [code, setCode] = useState(""); const [promo, setPromo] = useState<Promo | null>(null); const [promoMsg, setPromoMsg] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [offers, setOffers] = useState<OfferOpt[]>([]); const [offerId, setOfferId] = useState("");
  useEffect(() => { if (!signedIn) return; fetch("/api/offers").then((r) => r.json()).then((j) => { setOffers(j.offers ?? []); if (j.offers?.[0]) setOfferId((cur) => cur || j.offers[0].id); }).catch(() => {}); }, [signedIn]);
  useEffect(() => {
    trackAnalyticsOnce("pf-ga:begin_booking", "begin_checkout", { currency: "NGN" });
  }, []);

  // Visitors can sign in at the end without losing their choices.
  const goAuth = (path: "/login" | "/signup") => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ cart, browse, areaId, address, date, time, notes, guests, option, code, photos })); } catch { /* storage full: continue without photos */ }
    window.location.href = `${path}?next=${encodeURIComponent("/book?resume=1")}`;
  };
  useEffect(() => {
    if (!resume || !signedIn) return;
    try {
      const raw = sessionStorage.getItem(KEY); if (!raw) return;
      const v = JSON.parse(raw);
      const ok = (v.cart ?? []).filter((l: Line) => all.some((a) => a.id === l.id));
      if (!ok.length) return;
      setCart(ok); setBrowse(v.browse ?? ""); setArea(v.areaId ?? ""); setAddress(v.address ?? ""); setDate(v.date ?? ""); setTime(v.time ?? "");
      setNotes(v.notes ?? ""); setGuests(v.guests ?? ""); setOption(v.option ?? ""); setCode(v.code ?? ""); setPhotos(v.photos ?? []);
      setStep(v.date && v.time ? "confirm" : "time");
      sessionStorage.removeItem(KEY);
    } catch { /* ignore a corrupt snapshot */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const area = areas.find((a) => a.id === areaId);
  const fee = area ? area.transport_fee_kobo / 100 : 0;
  const approval = home && (!!area?.needs_approval || settings.home_requires_approval);
  const options = (["full", "deposit", "at_salon"] as PayOption[]).filter((o) => items.length > 0 && items.every((i) => i.payOptions.includes(o)));
  const opt: PayOption | "" = approval ? "at_salon" : option && options.includes(option) ? option : "";
  const minutes = items.reduce((n, i) => n + i.mins * i.qty, 0);
  const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
  const eligible = promo ? items.filter((i) => !promo.eligible || promo.eligible.includes(i.id)).reduce((n, i) => n + i.price * i.qty, 0) : 0;
  const offer = offers.find((o) => o.id === offerId);
  const discount = offer ? Math.round((subtotal * offer.percent) / 100) : promo ? discountFor(eligible, promo) : 0;
  const q = items.length && opt ? cartTotals(items.map((i) => ({ price: i.price, qty: i.qty, depositPercent: i.depositPercent })), fee, discount, opt) : null;
  useEffect(() => {
    if (step !== "confirm") return;
    if (!opt) return;
    trackAnalyticsOnce("pf-ga:add_payment_info", "add_payment_info", {
      currency: "NGN",
      value: q?.total ?? subtotal,
      payment_type: opt,
    });
  }, [step, opt, q?.total, subtotal]);
  const query = `items=${cart.map((l) => `${l.id}:${l.qty}`).join(",")}`;
  const paused = items.length > 0 && (home ? !settings.home_open : !settings.salon_open);
  const people = Math.max(1, ...items.map((i) => i.qty));

  const steps: { id: Step; label: string }[] = [{ id: "service", label: "Service" }, { id: "treatment", label: "Treatments" }, ...(home ? [{ id: "place" as Step, label: "Place" }] : []), { id: "time", label: "Time" }, { id: "confirm", label: "Confirm" }];
  const placeOk = !home || (!!area && address.trim().length >= 5);
  const reached = (s: Step) => s === "service" || (s === "treatment" && !!browse) || (s === "place" && cart.length > 0) || (s === "time" && cart.length > 0 && placeOk) || (s === "confirm" && cart.length > 0 && placeOk && !!date && !!time);

  const touch = (next: Line[]) => { setCart(next); setDate(""); setTime(""); setPromo(null); setPromoMsg(""); if (!next.some((l) => byId(l.id).kind === "home")) setArea(""); };
  const setQty = (id: string, d: number) => touch(cart.map((l) => (l.id === id ? { ...l, qty: Math.min(MAX_PEOPLE, Math.max(1, l.qty + d)) } : l)));
  const toggle = (s: Sub) => {
    const removing = cart.some((l) => l.id === s.id);
    touch(removing ? cart.filter((l) => l.id !== s.id) : [...cart, { id: s.id, qty: Math.max(1, ...cart.map((l) => l.qty)) }]);
    if (!removing) {
      trackAnalyticsEvent("add_to_cart", {
        currency: "NGN",
        value: s.price,
        item_id: s.id,
        item_name: s.name,
        item_category: shown?.name ?? browse,
      });
    }
  };
  const afterTreatments = () => {
    trackAnalyticsEvent("booking_treatments_selected", {
      currency: "NGN",
      value: subtotal,
      item_count: cart.length,
    });
    setStep(home ? "place" : "time");
  };

  async function applyPromo() {
    if (!code.trim() || !cart.length) return;
    const r = await fetch(`/api/promo?code=${encodeURIComponent(code)}&${query}`).then((x) => x.json()).catch(() => ({ ok: false }));
    if (r.ok) { setPromo(r); setOfferId(""); setPromoMsg("Code applied."); } else { setPromo(null); setPromoMsg(r.error ?? "That code isn't valid."); }
  }
  async function submit() {
    if (!opt) return;
    setBusy(true); setErr("");
    trackAnalyticsEvent("booking_submit", {
      currency: "NGN",
      value: q?.total ?? subtotal,
      payment_type: opt,
      booking_type: home ? "home" : "studio",
    });
    const r = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ photos, items: cart.map((l) => ({ sub: l.id, qty: l.qty })), area: areaId || undefined, address, date, time, option: opt, promo: offerId ? undefined : promo?.code, offer: offerId || undefined, phone, notes: [guests && `Guests: ${guests}`, notes].filter(Boolean).join("\n") }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? "Something went wrong."); setBusy(false); return; }
    if (j.payUrl) window.location.href = j.payUrl; else router.push(`/book/done?reference=${j.reference}`);
  }

  const canConfirm = items.length > 0 && !!opt && (!signedIn || phone.replace(/\D/g, "").length >= 7) && agree && !paused;
  const shown = catalog.find((c) => c.slug === browse);
  return (
    <section className="bk">
      <div className="wrap">
        <p className="kicker">Reserve your time</p>
        <h1 className="bk-title">{!cart.length && !browse ? "What shall we treat you to?" : !cart.length ? "Choose your treatments." : "Almost there."}</h1>
        <ol className="steps" aria-label="Booking steps">
          {steps.map((s) => <li key={s.id}><button type="button" disabled={!reached(s.id)} className={s.id === step ? "on" : reached(s.id) ? "done" : ""} onClick={() => setStep(s.id)}>{s.label}</button></li>)}
        </ol>

        <div className="bk-grid">
          <div className="bk-panel" key={step}>
            {step === "service" && (<>
              {cart.length > 0 && <p className="note">You can add treatments from more than one category. Home visits are booked separately from studio treatments.</p>}
              <div className="pick-grid">
                {catalog.map((c) => {
                  const blocked = cart.length > 0 && catKind(c) !== kind;
                  return (
                    <button type="button" key={c.slug} disabled={blocked} className={`pick ${c.slug === browse ? "on" : ""}`} onClick={() => {
                      setBrowse(c.slug);
                      setStep("treatment");
                      trackAnalyticsEvent("service_selected", { item_id: c.slug, item_name: c.name, item_category: c.name });
                    }}>
                      <span className="pick-img"><Image src={c.image} alt="" fill sizes="(min-width: 900px) 22vw, 46vw" /></span>
                      <b>{c.name}</b><small>{blocked ? "Booked separately" : c.tagline}</small>
                    </button>
                  );
                })}
              </div>
            </>)}

            {step === "treatment" && shown && (<>
              <p className="lede" style={{ marginTop: 0 }}>Pick one or more. Booking for two? Set <b>people</b> on a treatment and we'll allow time and price for everyone.</p>
              <ul className="tlist">
                {shown.subs.map((s) => {
                  const line = cart.find((l) => l.id === s.id);
                  return (
                    <li key={s.id}><div className={`tcard ${line ? "on" : ""}`}>
                      <div className="tcard-img"><Image src={s.image} alt="" fill sizes="120px" />{line && <span className="tcard-check" aria-hidden="true">✓</span>}</div>
                      <div className="tcard-body">
                        <h3>{s.name}</h3><p>{s.desc}</p>
                        <div className="tcard-meta"><span>{dur(s.mins)}</span><b>{naira(s.price)}</b></div>
                      </div>
                      <div className="tcard-act">
                        {line ? <><span className="qty" role="group" aria-label={`People for ${s.name}`}><button type="button" onClick={() => setQty(s.id, -1)} disabled={line.qty <= 1} aria-label="Fewer people">−</button><b>{line.qty}</b><button type="button" onClick={() => setQty(s.id, 1)} disabled={line.qty >= MAX_PEOPLE} aria-label="More people">+</button></span><small>{line.qty === 1 ? "person" : "people"}</small><button type="button" className="link" onClick={() => toggle(s)}>Remove</button></>
                          : <button type="button" className="btn btn-dark btn-sm" disabled={cart.length > 0 && s.kind !== kind} onClick={() => toggle(s)}>Add</button>}
                      </div>
                    </div></li>
                  );
                })}
              </ul>
              <div className="row">
                <button type="button" className="btn btn-dark" disabled={!cart.length} onClick={afterTreatments}>Continue</button>
                <button type="button" className="btn btn-ghost" onClick={() => setStep("service")}>Add from another category</button>
              </div>
            </>)}

            {step === "place" && home && (
              <div className="cf">
                <p className="lede" style={{ marginTop: 0 }}>Where should we come to? The travel fee for your area is added once, however many treatments or people.</p>
                <div className="area-grid">
                  {areas.map((a) => <button type="button" key={a.id} className={`area ${a.id === areaId ? "on" : ""}`} onClick={() => setArea(a.id)}><b>{a.name}</b><small>{naira(a.transport_fee_kobo / 100)}</small></button>)}
                </div>
                {settings.home_requires_approval || area?.needs_approval ? <p className="note">Home visits are approved individually. You won't pay now: we'll confirm and send payment details.</p> : null}
                <label className="fld"><span>Full address</span><textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={3} maxLength={300} placeholder="House number, street, estate, a landmark if helpful" /></label>
                <button type="button" className="btn btn-dark cf-send" disabled={!area || address.trim().length < 5} onClick={() => {
                  trackAnalyticsEvent("add_shipping_info", { currency: "NGN", value: subtotal, address_area: area?.name });
                  setStep("time");
                }}>Continue</button>
              </div>
            )}

            {step === "time" && cart.length > 0 && (
              <div>
                <p className="lede" style={{ marginTop: 0 }}>Your appointment will take about <b>{dur(minutes)}</b>. These are the times with enough room for all of it.</p>
                <SlotPicker query={query} openWeekdays={settings.openWeekdays} days={settings.max_advance_days} date={date} time={time} onChange={(d, t) => { setDate(d); setTime(t); }} />
                <button type="button" className="btn btn-dark cf-send" style={{ marginTop: "1.2rem" }} disabled={!date || !time} onClick={() => setStep("confirm")}>Continue</button>
              </div>
            )}

            {step === "confirm" && cart.length > 0 && (
              <div className="cf">
                {paused && <p className="cf-err">Bookings for this option are paused for now. Please contact us.</p>}
                {signedIn && <label className="fld"><span>Phone or WhatsApp</span><input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" autoComplete="tel" placeholder="+234 …" /></label>}
                {people > 1 && <label className="fld"><span>Who's coming along? <i>(optional)</i></span><input value={guests} onChange={(e) => setGuests(e.target.value)} placeholder="Names, so we can greet everyone" maxLength={150} /></label>}
                <label className="fld"><span>Anything we should know? <i>(optional)</i></span><textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={500} placeholder="Allergies, how you'd like the set to feel, the shape and length you have in mind" /></label>
                <RefPhotos photos={photos} setPhotos={setPhotos} />
                <fieldset className="cf-topics"><legend>How would you like to pay?</legend>
                  {approval ? <p className="note">No payment now. This visit needs a quick approval first, then we'll send payment details.</p>
                    : options.map((o) => <label key={o} className={opt === o ? "on" : ""}><input type="radio" name="pay" checked={opt === o} onChange={() => setOption(o)} />{payLabel(o, home, items)}</label>)}
                </fieldset>
                {offers.length > 0 && (
                  <fieldset className="cf-topics"><legend>Your offers</legend>
                    {offers.map((o) => <label key={o.id} className={offerId === o.id ? "on" : ""}><input type="radio" name="offer" checked={offerId === o.id} onChange={() => { setOfferId(o.id); setPromo(null); setPromoMsg(""); }} />{o.label} · {o.percent}% off</label>)}
                    <label className={offerId === "" ? "on" : ""}><input type="radio" name="offer" checked={offerId === ""} onChange={() => setOfferId("")} />No offer</label>
                  </fieldset>
                )}
                <div className="promo"><input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Promo code" aria-label="Promo code" /><button type="button" className="btn btn-ghost btn-sm" onClick={applyPromo}>Apply</button>{promoMsg && <small className={promo ? "ok" : "bad"}>{promoMsg}</small>}</div>
                <label className="check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                  <span>I've read and agree to the <a href="/policy" target="_blank" rel="noopener noreferrer" className="text-link">booking policy</a>: a deposit secures my appointment{settings.deposit_non_refundable ? " and is non-refundable" : ""}; there's a {settings.grace_minutes}-minute grace period, after which a {naira(settings.late_arrival_fee_kobo / 100)} late fee applies; changes need {settings.change_window_hours} hours' notice{settings.late_change_rule === "new_deposit" ? ", and later changes need a new deposit" : ", and later changes carry a fee"}.</span></label>
                {err && <p className="cf-err" role="alert">{err}</p>}
                {signedIn ? (
                  <button type="button" className="btn btn-dark cf-send" disabled={!canConfirm || busy} onClick={submit}>
                    {busy ? "One moment…" : approval ? "Send request" : opt === "at_salon" ? "Confirm booking" : q ? `Pay ${naira(q.payNow)} and confirm` : "Choose how to pay"}
                  </button>
                ) : (
                  <div className="note authgate"><p><b>Last step.</b> Sign in or create a free account to confirm. We'll keep everything you've chosen, even the photos.</p>
                    <div className="row"><button type="button" className="btn btn-dark" disabled={!canConfirm} onClick={() => goAuth("/login")}>Sign in to confirm</button><button type="button" className="btn btn-ghost" disabled={!canConfirm} onClick={() => goAuth("/signup")}>Create an account</button></div>
                    {!canConfirm && <small className="muted">Choose how to pay and tick the policy box first.</small>}</div>
                )}
              </div>
            )}
          </div>

          <aside className="sum" aria-label="Your booking">
            <h2>Your booking</h2>
            {items.length === 0 ? <p className="muted">Nothing chosen yet.</p> : (<>
              <ul className="sum-lines">{items.map((i) => <li key={i.id}><span><b>{i.name}</b>{i.qty > 1 && <small> × {i.qty} people</small>}<button type="button" className="link" onClick={() => toggle(i)}>Remove</button></span><span>{naira(i.price * i.qty)}</span></li>)}</ul>
              <dl>
                <div><dt>Time needed</dt><dd>About {dur(minutes)}{people > 1 ? ` · for ${people}` : ""}</dd></div>
                {home && area && <div><dt>Place</dt><dd>{area.name}<button type="button" onClick={() => setStep("place")}>Change</button></dd></div>}
                {date && time && <div><dt>When</dt><dd>{fmtDateLong(date)}, {label12(time)}<button type="button" onClick={() => setStep("time")}>Change</button></dd></div>}
              </dl>
              <div className="sum-total">
                <p><span>Services</span><span>{naira(subtotal)}</span></p>
                {home && area && <p><span>Travel to {area.name}</span><span>{naira(fee)}</span></p>}
                {discount > 0 && <p className="ok"><span>Promo</span><span>−{naira(discount)}</span></p>}
                <p className="grand"><span>Total</span><span>{naira(Math.max(0, subtotal + fee - discount))}</span></p>
                {q && q.payNow > 0 && <p><span>Due now</span><span>{naira(q.payNow)}</span></p>}
                {q && q.balance > 0 && <p className="muted"><span>Balance later</span><span>{naira(q.balance)}</span></p>}
              </div>
            </>)}
          </aside>
        </div>
      </div>
    </section>
  );
}
