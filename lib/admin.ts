import { notFound, redirect } from "next/navigation";
import { getUser } from "./supabase/server";
import { createAdmin } from "./supabase/admin";

/** Call at the top of every admin page AND every admin server action (actions are public endpoints). */
export async function requireAdmin() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) notFound();
  const user = await getUser();
  if (!user) redirect("/login?next=/admin");
  const db = createAdmin();
  const { data, error } = await db.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!data) {
    // In development, say exactly why; in production keep the dashboard's existence quiet with a plain 404.
    if (process.env.NODE_ENV !== "production") {
      throw new Error(error
        ? `Admin check failed: ${error.message}. Check that SUPABASE_SERVICE_ROLE_KEY is set in .env.local, then restart the dev server.`
        : `${user.email} is signed in but isn't an admin yet. Run this in the Supabase SQL editor: insert into public.admins (user_id) select id from auth.users where email = '${user.email}';`);
    }
    notFound();
  }
  return { user, db };
}

export const toKobo = (naira: number) => Math.round(naira * 100);
export const money = (kobo: number) => (kobo < 0 ? "−" : "") + "₦" + Math.abs(Math.round(kobo / 100)).toLocaleString("en-NG");

type Pay = { kind: string; amount_kobo: number; status: string };
/** Money in = successful non-refund payments; money out = refunds that were issued. */
export const paidOf = (ps: Pay[] = []) => ps.filter((p) => p.status === "success" && p.kind !== "refund").reduce((n, p) => n + p.amount_kobo, 0);
export const refundedOf = (ps: Pay[] = []) => ps.filter((p) => p.kind === "refund" && p.status !== "failed").reduce((n, p) => n + p.amount_kobo, 0);
export const netOf = (ps: Pay[] = []) => paidOf(ps) - refundedOf(ps);
