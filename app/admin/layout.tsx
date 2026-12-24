import AdminNav from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/admin";

export const metadata = { title: "Dashboard", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { db } = await requireAdmin();
  const [a, r] = await Promise.all([
    db.from("bookings").select("id", { count: "exact", head: true }).eq("status", "awaiting_approval"),
    db.from("reviews").select("id", { count: "exact", head: true }).eq("approved", false),
  ]);
  return <div className="adm"><AdminNav badges={{ "/admin/bookings": a.count ?? 0, "/admin/reviews": r.count ?? 0 }} /><div className="adm-main">{children}</div></div>;
}
