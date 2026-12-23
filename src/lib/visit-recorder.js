import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

// Ziyaret kaydı. Yalnız çerez izni verildikten sonra çağrılır; kimlik bilgisi taşımaz.
const SESSION_KEY = "akc-visit";
const SKIP_KEY = "akc-visit-skip";
const IDLE_MS = 30 * 60000;

export function getDeviceType() {
  const agent = navigator.userAgent.toLowerCase();
  if (/ipad|tablet/.test(agent) || (/macintosh/.test(agent) && navigator.maxTouchPoints > 1)) return "tablet";
  return /mobile|iphone|android/.test(agent) ? "mobile" : "desktop";
}

const HOSTS = [
  [/(^|\.)google\./, "Google"],
  [/(^|\.)(instagram\.com)$/, "Instagram"],
  [/(^|\.)(facebook\.com|fb\.com)$/, "Facebook"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "WhatsApp"],
  [/(^|\.)(bing\.com|yandex\.[a-z.]+|duckduckgo\.com|yahoo\.com)$/, "Diğer arama"],
  [/(^|\.)(youtube\.com|tiktok\.com|x\.com|t\.co)$/, "Diğer sosyal"],
];

/** Ziyaretin nereden geldiği. Reklam bağlantıları adresteki işaretten anlaşılır. */
export function visitSource(search, referrer, ownHost) {
  const params = new URLSearchParams(search);
  if (params.has("gclid") || params.has("gbraid") || params.has("wbraid")) return "Google reklam";
  const tag = (params.get("utm_source") || "").toLowerCase();
  if (tag) {
    if (/^(ig|instagram)/.test(tag)) return "Instagram";
    if (/^(fb|facebook|meta)/.test(tag)) return "Facebook";
    if (/google/.test(tag)) return /cpc|ppc|paid|ads/i.test(params.get("utm_medium") || "") ? "Google reklam" : "Google";
    if (/whatsapp/.test(tag)) return "WhatsApp";
    return tag.slice(0, 40);
  }
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    if (host.replace(/^www\./, "") === ownHost.replace(/^www\./, "")) return "Doğrudan";
    return HOSTS.find(([pattern]) => pattern.test(host))?.[1] || host.replace(/^www\./, "");
  } catch {
    return "Doğrudan";
  }
}

let memory = null;

/** 30 dakika hareketsizlikten sonra yeni ziyaret başlar. */
function session() {
  const now = Date.now();
  let saved = memory;
  try {
    saved = JSON.parse(sessionStorage.getItem(SESSION_KEY)) || memory;
  } catch {
    // Depolama kapalıysa bellekteki ziyaret kullanılır.
  }
  const fresh = !saved?.id || now - saved.last > IDLE_MS;
  const current = fresh
    ? { id: crypto.randomUUID().replaceAll("-", ""), source: visitSource(location.search, document.referrer, location.hostname), started: now, seen: [] }
    : saved;
  current.last = now;
  memory = current;
  save(current);
  return current;
}

function save(value) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(value));
  } catch {
    // Bellekteki kopya yeterli.
  }
}

export function isSkipped() {
  try {
    return localStorage.getItem(SKIP_KEY) === "1";
  } catch {
    return false;
  }
}

/** Panelden açılır: işletmenin kendi cihazı istatistiğe karışmasın. */
export function setSkipped(value) {
  try {
    if (value) localStorage.setItem(SKIP_KEY, "1");
    else localStorage.removeItem(SKIP_KEY);
  } catch {
    // Gizli pencerede tercih saklanmaz.
  }
}

export async function recordVisit(type, label = "") {
  const path = location.pathname;
  const current = session();
  if (type === "pageview") {
    // Bir ziyarette aynı sayfa bir kez sayılır (yenileme sayıyı şişirmesin); canlı konum yine güncellenir.
    if (current.seen.includes(path)) type = "ping";
    else {
      current.seen = [...current.seen, path].slice(-100);
      save(current);
    }
  }
  const body = JSON.stringify({ type, path, label, at: current.last, elapsed: current.last - current.started, sessionId: current.id, deviceType: getDeviceType(), source: current.source });
  if (type === "leave") {
    navigator.sendBeacon?.("/api/olay", new Blob([body], { type: "application/json" }));
    return;
  }
  const status = await fetch("/api/olay", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).then(
    (response) => response.status,
    () => 0
  );
  // Sunucu yazamıyorsa görüntüleme eski yoldan, doğrudan Firestore'a yazılır.
  if (status >= 500 && type === "pageview") {
    addDoc(collection(db, "analyticsEvents"), {
      eventType: "pageview",
      path,
      pageTitle: document.title.slice(0, 180),
      referrer: document.referrer.slice(0, 500),
      deviceType: getDeviceType(),
      createdAt: serverTimestamp(),
    }).catch(() => undefined);
  }
}
