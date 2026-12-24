import { connection } from "next/server";

import { getSupabaseAdmin } from "@/lib/supabase-admin";

// Daily Vercel cron target: keeps the free Supabase project from pausing.
// Cache Components rejects `dynamic = "force-dynamic"`, so connection() is used.
export async function GET(request: Request) {
  await connection();

  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return new Response("Keepalive failed", { status: 500 });
    }
    const { error } = await supabase.from("album_memories").select("id").limit(1);
    if (error) {
      return new Response("Keepalive failed", { status: 500 });
    }
    return new Response(null, { status: 204 });
  } catch {
    return new Response("Keepalive failed", { status: 500 });
  }
}
