import { createClient } from "@supabase/supabase-js";
/** Service-role client: server only. Bypasses RLS, so always check the user first. */
export const createAdmin = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
