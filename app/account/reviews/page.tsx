import ReviewForm from "@/components/account/ReviewForm";
import { Badge } from "@/components/admin/ui";
import { createClient } from "@/lib/supabase/server";
import { getCatalog } from "@/lib/catalog";
import { fmtWhen } from "@/lib/time";
import Pager from "@/components/Pager";
import { pageOf } from "@/lib/paginate";

export const metadata = { title: "My reviews" };

export default async function Reviews({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const sp = await searchParams, { page, size, from, to } = pageOf(sp, 5);
  const [{ data, count }, catalog] = await Promise.all([(await createClient()).from("reviews").select("*", { count: "exact" }).order("created_at", { ascending: false }).range(from, to), getCatalog()]);
  return (
    <div className="acct-page">
      <p className="kicker">Reviews</p><h1 className="pf-title">Share your experience.</h1>
      <p className="lede">Been to see us, or just love the work? Leave a review. We check each one before it appears on the site.</p>
      <div className="acct-two">
        <div className="acard2"><ReviewForm services={catalog.flatMap((c) => c.subs.map((s) => s.name))} /></div>
        <div>
          <h2 className="acct-h" style={{ marginTop: 0 }}>Your reviews</h2>
          {(data ?? []).length ? data!.map((r) => (
            <article className="acard2" key={r.id}><div className="appt-top"><span className="stars">{"★".repeat(r.rating)}</span><span className={`badge ${r.approved ? "s-confirmed" : "s-pending"}`}>{r.approved ? "Published" : "Awaiting approval"}</span></div><p>{r.body}</p><p className="muted">{r.service_name ? `${r.service_name} · ` : ""}{fmtWhen(r.created_at)}</p></article>
          ))           : <p className="muted">You haven't left a review yet.</p>}
          <Pager page={page} size={size} total={count ?? 0} base="/account/reviews" />
        </div>
      </div>
    </div>
  );
}
