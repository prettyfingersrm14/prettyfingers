import Image from "next/image";
import FileField from "@/components/FileField";
import { requireAdmin } from "@/lib/admin";
import { uploadGallery, saveGalleryItem, deleteGalleryItem } from "../actions";
import { Card, Page } from "@/components/admin/ui";
import Pager from "@/components/Pager";
import { pageOf } from "@/lib/paginate";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function Portfolio({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const sp = await searchParams, { db } = await requireAdmin();
  const { page, size, from, to } = pageOf(sp, 24);
  const [{ data, count }, { data: tagRows }] = await Promise.all([db.from("gallery_items").select("*", { count: "exact" }).order("sort_order").order("created_at", { ascending: false }).range(from, to), db.from("gallery_items").select("tags")]);
  const known = Array.from(new Set((tagRows ?? []).flatMap((g: any) => g.tags ?? [])));
  return (
    <Page title="Portfolio" lede="Photos shown on the Portfolio page. Star a few to feature them in the homepage reel.">
      <Card title="Upload photos">
        <form action={uploadGallery} className="aform">
          <div className="fld wide"><FileField name="images" label="Photos (you can pick several)" multiple hint="Up to 12MB per upload" /></div>
          <fieldset className="checks wide"><legend>Tags</legend>{known.map((t) => <label key={t}><input type="checkbox" name="tags" value={t} /> {t}</label>)}</fieldset>
          <label className="fld"><span>New tag(s), comma separated</span><input name="new_tag" /></label>
          <label className="check"><input type="checkbox" name="featured" /> Feature on the homepage</label>
          <div className="row wide"><button className="btn btn-dark btn-sm">Upload</button></div>
        </form>
      </Card>
      <div className="agallery">
        {(data ?? []).map((g: any) => (
          <form key={g.id} action={saveGalleryItem} className="acard gitem">
            <input type="hidden" name="id" value={g.id} />
            <div className="gimg"><Image src={g.image_url} alt={g.caption ?? ""} fill sizes="240px" /></div>
            <label className="fld"><span>Tags</span><input name="tags" defaultValue={(g.tags ?? []).join(", ")} /></label>
            <label className="fld"><span>Caption / alt text</span><input name="caption" defaultValue={g.caption ?? ""} /></label>
            <div className="checks"><label><input type="checkbox" name="featured" defaultChecked={g.featured} /> Featured</label><label><input type="checkbox" name="active" defaultChecked={g.active} /> Visible</label></div>
            <input type="hidden" name="sort_order" defaultValue={g.sort_order} />
            <div className="row"><button className="btn btn-dark btn-sm">Save</button><button className="btn btn-ghost btn-sm" formAction={deleteGalleryItem}>Delete</button></div>
          </form>
        ))}
      </div>
      <Pager page={page} size={size} total={count ?? 0} base="/admin/portfolio" />
    </Page>
  );
}
