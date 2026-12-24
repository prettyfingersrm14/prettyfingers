import { requireAdmin } from "@/lib/admin";
import { saveArea, deleteArea } from "../actions";
import { Card, Page } from "@/components/admin/ui";
import Pager from "@/components/Pager";
import { pageOf } from "@/lib/paginate";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function Areas({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const sp = await searchParams, { db } = await requireAdmin();
  const { page, size, from, to } = pageOf(sp, 10);
  const { data, count } = await db.from("service_areas").select("*", { count: "exact" }).order("name").range(from, to);
  const Form = ({ a }: { a?: any }) => (
    <form action={saveArea} className="arow-form">
      <input type="hidden" name="id" defaultValue={a?.id ?? ""} />
      <label className="fld"><span>Area</span><input name="name" defaultValue={a?.name} required placeholder="e.g. Maitama" /></label>
      <label className="fld"><span>Travel fee (₦)</span><input name="fee" type="number" min="0" defaultValue={a ? Math.round(a.transport_fee_kobo / 100) : 0} /></label>
      <label className="check"><input type="checkbox" name="needs_approval" defaultChecked={a?.needs_approval} /> Needs approval</label>
      <label className="check"><input type="checkbox" name="active" defaultChecked={a?.active ?? true} /> Available</label>
      <button className="btn btn-dark btn-sm">{a ? "Save" : "Add area"}</button>
    </form>
  );
  return (
    <Page title="Home-visit areas" lede="Where you travel to, and the fee for each. 'Needs approval' areas take no payment until you approve the visit.">
      <Card title="Add an area"><Form /></Card>
      <Card title="Your areas">{(data ?? []).map((a: any) => <div key={a.id} className="arow-wrap"><Form a={a} /><form action={deleteArea}><input type="hidden" name="id" value={a.id} /><button className="btn btn-ghost btn-sm">Delete</button></form></div>)}<Pager page={page} size={size} total={count ?? 0} base="/admin/areas" /></Card>
    </Page>
  );
}
