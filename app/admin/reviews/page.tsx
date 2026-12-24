import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { fmtWhen } from "@/lib/time";
import { reviewAction } from "../actions";
import { Card, OpBtn, Page } from "@/components/admin/ui";
import Pager from "@/components/Pager";
import { pageOf } from "@/lib/paginate";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function Reviews({ searchParams }: { searchParams: Promise<{ show?: string; page?: string }> }) {
  const sp = await searchParams, { db } = await requireAdmin();
  const show = sp.show === "published" || sp.show === "all" ? sp.show : "waiting";
  const { page, size, from, to } = pageOf(sp, 10);
  let q = db.from("reviews").select("*", { count: "exact" }).order("created_at", { ascending: false });
  if (show !== "all") q = q.eq("approved", show === "published");
  const { data, count } = await q.range(from, to);
  const tabs = [["waiting", "Waiting for approval"], ["published", "Published"], ["all", "All"]];
  return (
    <Page title="Reviews" lede="Approved reviews appear on the homepage and portfolio, three at a time.">
      <div className="filters">{tabs.map(([v, l]) => <Link key={v} href={`/admin/reviews?show=${v}`} className={show === v ? "on" : ""}>{l}</Link>)}</div>
      <Card>
        <ul className="alist">{(data ?? []).map((r: any) => <li key={r.id} className="arow"><div><b>{r.author_name}</b> <span className="stars">{"★".repeat(r.rating)}</span> <span className="muted">· {r.service_name ?? "General"} · {fmtWhen(r.created_at)}</span><p>{r.body}</p></div><div className="arow-r">{r.approved ? <OpBtn action={reviewAction} id={r.id} op="unapprove" label="Unpublish" /> : <OpBtn action={reviewAction} id={r.id} op="approve" label="Approve" cls="btn-accent" />}<OpBtn action={reviewAction} id={r.id} op="delete" label="Delete" /></div></li>)}{!(data ?? []).length && <li className="muted">Nothing here.</li>}</ul>
        <Pager page={page} size={size} total={count ?? 0} base="/admin/reviews" params={{ show }} />
      </Card>
    </Page>
  );
}
