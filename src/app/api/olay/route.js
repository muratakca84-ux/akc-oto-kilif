import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/admin-db";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

const TYPES = new Set(["pageview", "contact", "vehicle", "material", "form"]);
const DEVICES = new Set(["mobile", "tablet", "desktop"]);
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview/i;
const PER_MINUTE = 120;
const DAY = 86400000;

// Yalnız bellekte ve bir dakikalık; IP adresi hiçbir yere yazılmaz.
let windowStart = 0;
let hits = new Map();
function tooMany(request) {
  const now = Date.now();
  if (now - windowStart > 60000) {
    windowStart = now;
    hits = new Map();
  }
  const key = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "yerel";
  const count = (hits.get(key) || 0) + 1;
  hits.set(key, count);
  return count > PER_MINUTE;
}

function sameSite(request) {
  try {
    const { hostname } = new URL(request.headers.get("origin"));
    return hostname === new URL(SITE_URL).hostname || hostname === "akcotokilif.com" || hostname === "www.akcotokilif.com" || hostname.endsWith(".hosted.app") || hostname === "localhost";
  } catch {
    return false;
  }
}

const text = (value, max) => String(value || "").replace(/\s+/g, " ").trim().slice(0, max);

/**
 * Ziyaret olayı. Yalnız çerez izni verilince istemciden gelir. type "ping" ziyaretçinin hâlâ sayfada olduğunu,
 * "leave" ayrıldığını bildirir; ikisi yalnız analyticsLive'ı günceller.
 */
export async function POST(request) {
  if (!sameSite(request)) return Response.json({ ok: false }, { status: 403 });
  if (BOT.test(request.headers.get("user-agent") || "")) return Response.json({ ok: true });
  if (tooMany(request)) return Response.json({ ok: false }, { status: 429 });

  const raw = await request.text();
  let input = null;
  try {
    input = raw.length <= 2000 ? JSON.parse(raw) : null;
  } catch {
    // Aşağıda 400 döner.
  }
  const sessionId = String(input?.sessionId || "");
  const path = String(input?.path || "");
  const known = TYPES.has(input?.type) || input?.type === "ping" || input?.type === "leave";
  if (!known || !/^[a-z0-9]{16,40}$/.test(sessionId) || !/^\/[^\s?#]{0,200}$/.test(path)) {
    return Response.json({ ok: false }, { status: 400 });
  }

  try {
    const db = adminDb();
    const live = db.doc(`analyticsLive/${sessionId}`);
    if (input.type === "leave") {
      // Sayfa geçişinde "ayrıldı" yeni sayfanın kaydından sonra gelebilir; o zaman yok sayılır.
      const at = Number(input.at) || 0;
      await db.runTransaction(async (transaction) => {
        const current = await transaction.get(live);
        if (current.exists && (current.get("clientAt") || 0) <= at) transaction.delete(live);
      });
      return Response.json({ ok: true });
    }

    const base = {
      path,
      deviceType: DEVICES.has(input.deviceType) ? input.deviceType : "desktop",
      source: text(input.source, 40) || "Doğrudan",
    };
    const batch = db.batch();
    const elapsed = Math.min(DAY, Math.max(0, Number(input.elapsed) || 0));
    batch.set(live, { ...base, clientAt: Number(input.at) || 0, startedAt: Timestamp.fromMillis(Date.now() - elapsed), lastSeenAt: FieldValue.serverTimestamp() });
    if (input.type !== "ping") {
      batch.create(db.collection("analyticsEvents").doc(), {
        ...base,
        eventType: input.type,
        sessionId,
        ...(input.label ? { label: text(input.label, 80) } : {}),
        createdAt: FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();
    return Response.json({ ok: true });
  } catch (error) {
    console.error("[olay]", error?.code || "", error?.message);
    return Response.json({ ok: false }, { status: 500 });
  }
}
