import FileField from "@/components/FileField";
import { requireAdmin } from "@/lib/admin";
import { saveSiteContent } from "../actions";
import { Card, Page } from "@/components/admin/ui";
import { DEFAULT_SITE } from "@/lib/site";

export default async function Content() {
  const { db } = await requireAdmin();
  const { data } = await db.from("site_content").select("*").eq("id", 1).maybeSingle();
  const s = { ...DEFAULT_SITE, ...(data ?? {}) } as Record<string, string | null>;
  const v = (k: string) => s[k] ?? "";
  return (
    <Page title="Website content" lede="Contact details and the About page. These appear on the site, footer and emails.">
      <form action={saveSiteContent} className="aform">
        <Card title="Contact details">
          <div className="aform">
            <label className="fld"><span>WhatsApp number (with country code)</span><input name="whatsapp" defaultValue={v("whatsapp")} placeholder="+234 801 234 5678" /></label>
            <label className="fld"><span>Phone</span><input name="phone" defaultValue={v("phone")} /></label>
            <label className="fld"><span>Business email (shown on the policy pages)</span><input name="email" type="email" defaultValue={v("email")} /></label>
            <label className="fld wide"><span>Studio address</span><input name="address" defaultValue={v("address")} /></label>
            <label className="fld wide"><span>Opening hours (as shown to visitors)</span><input name="hours_text" defaultValue={v("hours_text")} /></label>
            <label className="fld"><span>Instagram link</span><input name="instagram" defaultValue={v("instagram")} placeholder="https://instagram.com/…" /></label>
            <label className="fld"><span>Facebook link</span><input name="facebook" defaultValue={v("facebook")} /></label>
            <label className="fld"><span>TikTok link</span><input name="tiktok" defaultValue={v("tiktok")} /></label>
          </div>
        </Card>
        <Card title="About the owner">
          <div className="aform">
            <label className="fld"><span>Name</span><input name="owner_name" defaultValue={v("owner_name")} /></label>
            <label className="fld"><span>Title</span><input name="owner_title" defaultValue={v("owner_title")} /></label>
            <label className="fld wide"><span>Short introduction</span><textarea name="owner_bio" rows={3} defaultValue={v("owner_bio")} /></label>
            <label className="fld wide"><span>Her story (training, experience, philosophy)</span><textarea name="owner_story" rows={8} defaultValue={v("owner_story")} /></label>
            <div className="fld"><FileField name="owner_photo" label="Portrait photo" /></div>
          </div>
        </Card>
        <div className="row"><button className="btn btn-dark">Save changes</button></div>
      </form>
    </Page>
  );
}
