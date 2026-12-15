import { db } from "@/db/client";

export const dynamic = "force-dynamic";

export function GET() {
  try {
    const row = db().prepare(`SELECT COUNT(*) AS n FROM articles`).get() as { n: number };
    return Response.json({ ok: true, articles: row.n });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 503 });
  }
}
