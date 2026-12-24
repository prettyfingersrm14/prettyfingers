import FileField from "@/components/FileField";
import { requireAdmin } from "@/lib/admin";
import { saveCategory, deleteCategory, saveSub, deleteSub } from "../actions";
import { Card, Page } from "@/components/admin/ui";

/* eslint-disable @typescript-eslint/no-explicit-any */
const MOODS = ["petal", "gel", "acrylic", "art", "pedi", "home"];

function SubForm({ s, categoryId }: { s?: any; categoryId: string }) {
  const opts: string[] = s?.payment_options ?? ["full", "deposit", "at_salon"];
  return (
    <form action={saveSub} className="aform">
      <input type="hidden" name="id" defaultValue={s?.id ?? ""} /><input type="hidden" name="category_id" value={categoryId} />
      <label className="fld"><span>Name</span><input name="name" defaultValue={s?.name} required /></label>
      <label className="fld"><span>Price (₦)</span><input name="price" type="number" min="0" defaultValue={s ? Math.round(s.price_kobo / 100) : ""} required /></label>
      <label className="fld"><span>Duration (min)</span><input name="duration_min" type="number" min="5" defaultValue={s?.duration_min ?? 60} required /></label>
      <label className="fld"><span>Prep buffer (min)</span><input name="buffer_min" type="number" min="0" defaultValue={s?.buffer_min ?? 15} /></label>
      <label className="fld wide"><span>Short description</span><input name="description" defaultValue={s?.description ?? ""} /></label>
      <label className="fld"><span>Where</span><select name="kind" defaultValue={s?.kind ?? "salon"}><option value="salon">At the studio</option><option value="home">Home visit</option></select></label>
      <label className="fld"><span>Deposit %</span><input name="deposit_percent" type="number" min="1" max="100" defaultValue={s?.deposit_percent ?? 30} /></label>
      <label className="fld"><span>Sort order</span><input name="sort_order" type="number" defaultValue={s?.sort_order ?? 0} /></label>
      <div className="fld"><FileField name="image" label="Photo" /></div>
      <fieldset className="checks wide"><legend>Payment options customers can choose</legend>
        <label><input type="checkbox" name="pay_full" defaultChecked={opts.includes("full")} /> Pay in full</label><label><input type="checkbox" name="pay_deposit" defaultChecked={opts.includes("deposit")} /> Deposit</label><label><input type="checkbox" name="pay_at_salon" defaultChecked={opts.includes("at_salon")} /> Pay at the appointment</label>
        <label><input type="checkbox" name="active" defaultChecked={s?.active ?? true} /> Visible on the site</label>
      </fieldset>
      <div className="row wide"><button className="btn btn-dark btn-sm">{s ? "Save" : "Add sub-service"}</button></div>
    </form>
  );
}

export default async function Services() {
  const { db } = await requireAdmin();
  const { data } = await db.from("categories").select("*, sub_services(*)").order("sort_order");
  return (
    <Page title="Services" lede="Everything customers see and book. Changes appear on the site within a minute.">
      {(data ?? []).map((c: any) => (
        <Card key={c.id} title={`${c.name}${c.active ? "" : " (hidden)"}`}>
          <details className="adet"><summary>Edit category</summary>
            <form action={saveCategory} className="aform">
              <input type="hidden" name="id" defaultValue={c.id} />
              <label className="fld"><span>Name</span><input name="name" defaultValue={c.name} required /></label>
              <label className="fld"><span>Web address</span><input name="slug" defaultValue={c.slug} /></label>
              <label className="fld wide"><span>Tagline</span><input name="tagline" defaultValue={c.tagline ?? ""} /></label>
              <label className="fld wide"><span>Description</span><textarea name="body" rows={3} defaultValue={c.body ?? ""} /></label>
              <label className="fld wide"><span>Lovely for</span><input name="best_for" defaultValue={c.best_for ?? ""} /></label>
              <label className="fld"><span>Page colour mood</span><select name="mood" defaultValue={c.mood}>{MOODS.map((m) => <option key={m}>{m}</option>)}</select></label>
              <label className="fld"><span>Sort order</span><input name="sort_order" type="number" defaultValue={c.sort_order} /></label>
              <div className="fld"><FileField name="image" label="Cover photo" /></div>
              <label className="check"><input type="checkbox" name="active" defaultChecked={c.active} /> Visible on the site</label>
              <div className="row wide"><button className="btn btn-dark btn-sm">Save category</button></div>
            </form>
            <form action={deleteCategory} className="delform"><input type="hidden" name="id" value={c.id} /><button className="btn btn-ghost btn-sm">Delete category</button><small className="muted">Hidden instead if it has bookings.</small></form>
          </details>
          {(c.sub_services ?? []).sort((a: any, b: any) => a.sort_order - b.sort_order).map((s: any) => (
            <details className="adet sub" key={s.id}><summary><b>{s.name}</b> · ₦{Math.round(s.price_kobo / 100).toLocaleString("en-NG")} · {s.duration_min} min · {s.kind === "home" ? "Home" : "Studio"}{s.active ? "" : " · hidden"}</summary>
              <SubForm s={s} categoryId={c.id} />
              <form action={deleteSub} className="delform"><input type="hidden" name="id" value={s.id} /><button className="btn btn-ghost btn-sm">Delete sub-service</button></form>
            </details>
          ))}
          <details className="adet add"><summary>+ Add a sub-service to {c.name}</summary><SubForm categoryId={c.id} /></details>
        </Card>
      ))}
      <Card title="Add a new category">
        <form action={saveCategory} className="aform">
          <label className="fld"><span>Name</span><input name="name" required /></label><label className="fld"><span>Tagline</span><input name="tagline" /></label>
          <label className="fld wide"><span>Description</span><textarea name="body" rows={3} /></label><label className="fld"><span>Lovely for</span><input name="best_for" /></label>
          <label className="fld"><span>Page colour mood</span><select name="mood">{MOODS.map((m) => <option key={m}>{m}</option>)}</select></label>
          <div className="fld"><FileField name="image" label="Cover photo" /></div><input type="hidden" name="active" defaultValue="on" /><input type="hidden" name="sort_order" defaultValue="99" />
          <div className="row wide"><button className="btn btn-dark btn-sm">Add category</button></div>
        </form>
      </Card>
    </Page>
  );
}
