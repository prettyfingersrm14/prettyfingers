import { requireAdmin } from "@/lib/admin";
import { ymd } from "@/lib/time";
import { savePromo, deletePromo } from "../actions";
import { Card, Page } from "@/components/admin/ui";
import Pager from "@/components/Pager";
import { pageOf } from "@/lib/paginate";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function Promotions({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const sp = await searchParams, { db } = await requireAdmin();
  const { page, size, from, to } = pageOf(sp, 8);
  const [{ data: promos, count }, { data: subs }] = await Promise.all([db.from("promotions").select("*", { count: "exact" }).order("code").range(from, to), db.from("sub_services").select("id,name").order("name")]);
  const Form = ({ p }: { p?: any }) => (
    <form action={savePromo} className="aform">
      <input type="hidden" name="id" defaultValue={p?.id ?? ""} />
      <label className="fld"><span>Code</span><input name="code" defaultValue={p?.code} required placeholder="WELCOME10" /></label>
      <label className="fld"><span>Percent off</span><input name="percent_off" type="number" min="0" max="100" defaultValue={p?.percent_off ?? ""} /></label>
      <label className="fld"><span>…or amount off (₦)</span><input name="amount_off" type="number" min="0" defaultValue={p?.amount_off_kobo ? Math.round(p.amount_off_kobo / 100) : ""} /></label>
      <label className="fld"><span>Usage limit</span><input name="usage_limit" type="number" min="0" defaultValue={p?.usage_limit ?? ""} placeholder="Unlimited" /></label>
      <label className="fld"><span>Starts</span><input name="starts_at" type="date" defaultValue={p?.starts_at ? ymd(new Date(p.starts_at)) : ""} /></label>
      <label className="fld"><span>Expires</span><input name="expires_at" type="date" defaultValue={p?.expires_at ? ymd(new Date(p.expires_at)) : ""} /></label>
      <fieldset className="checks wide"><legend>Only for these sub-services (leave all unticked for everything)</legend>{(subs ?? []).map((s: any) => <label key={s.id}><input type="checkbox" name="sub_ids" value={s.id} defaultChecked={p?.sub_service_ids?.includes(s.id)} /> {s.name}</label>)}</fieldset>
      <label className="check"><input type="checkbox" name="active" defaultChecked={p?.active ?? true} /> Active</label>
      <div className="row wide"><button className="btn btn-dark btn-sm">{p ? "Save" : "Create code"}</button></div>
    </form>
  );
  return (
    <Page title="Promotions" lede="Discount codes customers can apply while booking.">
      <Card title="New promo code"><Form /></Card>
      {(promos ?? []).map((p: any) => <Card key={p.id} title={`${p.code} · ${p.percent_off ? `${p.percent_off}% off` : `₦${Math.round((p.amount_off_kobo ?? 0) / 100)} off`} · used ${p.used_count}${p.usage_limit ? ` of ${p.usage_limit}` : ""}${p.active ? "" : " · off"}`}><details className="adet"><summary>Edit</summary><Form p={p} /><form action={deletePromo}><input type="hidden" name="id" value={p.id} /><button className="btn btn-ghost btn-sm">Delete</button></form></details></Card>)}
      <Pager page={page} size={size} total={count ?? 0} base="/admin/promotions" />
    </Page>
  );
}
