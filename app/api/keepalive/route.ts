import { connection } from "next/server";

import { getPrisma } from "@/lib/prisma";

// Daily Vercel cron target: keeps the free Supabase project from pausing.
// Cache Components rejects `dynamic = "force-dynamic"`, so connection() is used.
export async function GET(request: Request) {
  await connection();

  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    await getPrisma().$queryRaw`SELECT 1`;
    return new Response(null, { status: 204 });
  } catch {
    return new Response("Keepalive failed", { status: 500 });
  }
}
