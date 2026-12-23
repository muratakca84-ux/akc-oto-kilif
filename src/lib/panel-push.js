import "server-only";
import { createHash } from "node:crypto";
import { applicationDefault, getApp, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { generateRequestDetails, generateVAPIDKeys } from "web-push";
import { SITE_URL } from "@/lib/seo";

// Panel bildirimleri (Web Push). Üç koleksiyon yalnız sunucudan okunur/yazılır:
//   panelSunucu/vapid        imza anahtarı, ilk kullanımda üretilir
//   panelAboneler/{özet}     bildirimi açan cihazlar
//   panelBildirim/{talepId}  gönderilenler; aynı talep iki kez bildirilmez
const EMULATOR = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1";
const APP_NAME = "panel-push";
const LEAD_MAX_AGE = 15 * 60000;
const PUSH_HOSTS = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com)$/;

function db() {
  if (EMULATOR) process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8980";
  const app = getApps().some((item) => item.name === APP_NAME)
    ? getApp(APP_NAME)
    : initializeApp(EMULATOR ? { projectId: "demo-akc" } : { projectId: "akc-oto-kilif", credential: applicationDefault() }, APP_NAME);
  return getFirestore(app);
}

let keysPromise = null;

function vapidKeys() {
  keysPromise ||= db()
    .runTransaction(async (transaction) => {
      const ref = db().doc("panelSunucu/vapid");
      const saved = (await transaction.get(ref)).data();
      if (saved?.publicKey && saved?.privateKey) return saved;
      const keys = generateVAPIDKeys();
      transaction.set(ref, { ...keys, createdAt: FieldValue.serverTimestamp() });
      return keys;
    })
    .catch((error) => {
      keysPromise = null;
      throw error;
    });
  return keysPromise;
}

export const publicKey = async () => (await vapidKeys()).publicKey;

const deviceRef = (endpoint) => db().doc(`panelAboneler/${createHash("sha256").update(endpoint).digest("hex")}`);

/** Yalnız bilinen bildirim sunucuları; sunucu başka bir adrese istek atmaya zorlanamasın. */
function isPushEndpoint(value) {
  try {
    const url = new URL(value);
    if (EMULATOR && url.hostname === "127.0.0.1") return true;
    return url.protocol === "https:" && !url.port && PUSH_HOSTS.test(url.hostname);
  } catch {
    return false;
  }
}

export function cleanSubscription(input) {
  const endpoint = String(input?.endpoint || "");
  const p256dh = String(input?.keys?.p256dh || "");
  const auth = String(input?.keys?.auth || "");
  if (endpoint.length > 1000 || !isPushEndpoint(endpoint)) return null;
  if (!/^[\w-]{80,100}=*$/.test(p256dh) || !/^[\w-]{20,30}=*$/.test(auth)) return null;
  return { endpoint, keys: { p256dh, auth } };
}

export async function saveDevice(uid, subscription, label) {
  const ref = deviceRef(subscription.endpoint);
  const exists = (await ref.get()).exists;
  await ref.set(
    {
      ...subscription,
      uid,
      label: String(label || "Cihaz").slice(0, 40),
      lastSeenAt: FieldValue.serverTimestamp(),
      ...(exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
    },
    { merge: true }
  );
}

export const removeDevice = (endpoint) => deviceRef(endpoint).delete();

async function send(device, payload, options) {
  const keys = await vapidKeys();
  const { endpoint, method, headers, body } = generateRequestDetails({ endpoint: device.endpoint, keys: device.keys }, JSON.stringify(payload), {
    vapidDetails: { subject: SITE_URL.startsWith("https://") ? SITE_URL : "https://akcotokilif.com", publicKey: keys.publicKey, privateKey: keys.privateKey },
    TTL: 86400,
    urgency: "high",
    ...options,
  });
  const response = await fetch(endpoint, { method, headers, body, signal: AbortSignal.timeout(8000) });
  // Kullanıcı uygulamayı sildi veya izni kapattı: kayıt artık işe yaramaz.
  if (response.status === 404 || response.status === 410) await removeDevice(device.endpoint);
  if (!response.ok) console.error("[panel-push] gönderilemedi", response.status, new URL(endpoint).hostname);
  return response.ok;
}

export async function sendTest(endpoint) {
  const device = (await deviceRef(endpoint).get()).data();
  if (!device) return false;
  return send(device, { title: "Bildirimler çalışıyor", body: "Yeni talep gelince böyle haber vereceğiz.", tag: "deneme" });
}

/** Yeni talebi bütün yönetici cihazlarına bildirir. Aynı talep için yalnız bir kez çalışır. */
export async function notifyLead(leadId) {
  const lead = (await db().doc(`leads/${leadId}`).get()).data();
  const created = lead?.createdAt?.toMillis?.() || 0;
  if (!lead || Math.abs(Date.now() - created) > LEAD_MAX_AGE) return { sent: 0 };

  const mark = db().doc(`panelBildirim/${leadId}`);
  try {
    await mark.create({ createdAt: FieldValue.serverTimestamp() });
  } catch (error) {
    if (error?.code === 6) return { sent: 0 };
    throw error;
  }

  const [devices, waiting] = await Promise.all([db().collection("panelAboneler").limit(50).get(), db().collection("leads").where("status", "==", "new").count().get()]);
  const uids = [...new Set(devices.docs.map((item) => item.data().uid))];
  const admins = uids.length ? await db().getAll(...uids.map((uid) => db().doc(`admins/${uid}`))) : [];
  const active = new Set(admins.filter((item) => item.exists && item.data().isActive !== false).map((item) => item.id));

  const payload = {
    title: "Yeni teklif talebi",
    body: [lead.name || "Yeni müşteri", lead.vehicle].filter(Boolean).join(", ").slice(0, 160),
    tag: leadId,
    leadId,
    count: waiting.data().count,
  };
  const results = await Promise.allSettled(devices.docs.filter((item) => active.has(item.data().uid)).map((item) => send(item.data(), payload)));
  const sent = results.filter((item) => item.value === true).length;
  await mark.update({ sent, devices: results.length });
  return { sent };
}
