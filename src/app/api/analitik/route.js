import { Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/admin-db";
import { requireAdmin } from "@/lib/admin-request";

export const dynamic = "force-dynamic";

const DAY = 86400000;
const LIMIT = 10000;
const LIVE_MS = 80000;
const FIELDS = ["eventType", "path", "deviceType", "source", "sessionId", "label", "createdAt"];

/**
 * Panel analitiği. ?gun=60 ilk yüklemede o kadar günü, ?sonra=<ms> yalnız yeni olayları getirir;
 * böylece birkaç saniyede bir sormak Firestore'da neredeyse hiç okuma harcamaz.
 */
export async function GET(request) {
  const { status } = await requireAdmin(request);
  if (status) return Response.json({ ok: false }, { status });

  const params = new URL(request.url).searchParams;
  const now = Date.now();
  const days = Math.min(181, Math.max(1, Number(params.get("gun")) || 1));
  const since = Number(params.get("sonra")) || 0;
  const from = since > now - 181 * DAY ? since : now - days * DAY;

  try {
    const db = adminDb();
    const [events, live] = await Promise.all([
      db.collection("analyticsEvents").where("createdAt", ">=", Timestamp.fromMillis(from)).orderBy("createdAt", "desc").limit(LIMIT).select(...FIELDS).get(),
      db.collection("analyticsLive").orderBy("lastSeenAt", "desc").limit(100).get(),
    ]);
    const seen = (item) => item.get("lastSeenAt")?.toMillis() || 0;

    // Kapanışı bildiremeden kaybolan eski kayıtlar burada temizlenir.
    const stale = live.docs.filter((item) => now - seen(item) > 3600000);
    if (stale.length) {
      const batch = db.batch();
      stale.forEach((item) => batch.delete(item.ref));
      await batch.commit();
    }

    return Response.json(
      {
        ok: true,
        now,
        truncated: events.size === LIMIT,
        events: events.docs.map((item) => {
          const { createdAt, ...data } = item.data();
          return { id: item.id, ...data, createdAt: createdAt.toMillis() };
        }),
        live: live.docs
          .filter((item) => now - seen(item) < LIVE_MS)
          .map((item) => ({ id: item.id, path: item.get("path"), deviceType: item.get("deviceType"), source: item.get("source"), startedAt: item.get("startedAt")?.toMillis() || seen(item) })),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[analitik]", error?.code || "", error?.message);
    return Response.json({ ok: false }, { status: 500 });
  }
}
