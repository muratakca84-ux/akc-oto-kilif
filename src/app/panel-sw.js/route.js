// Panelin servis çalışanı. Yalnız /admin kapsamında çalışır, siteye karışmaz.
// Bilerek hiçbir şeyi önbelleğe almaz: panel hep güncel açılır, eski sürüm takılı kalmaz.
export const dynamic = "force-static";

const OFFLINE = `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bağlantı yok</title>
<style>body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-content:center;gap:14px;padding:32px;background:#0b1626;color:#eaf0f7;font:16px/1.5 system-ui,sans-serif;text-align:center}
h1{margin:0;font-size:26px}p{margin:0;color:#b9c7d9;max-width:32ch}hr{width:120px;border:0;border-top:3px dashed #d9965a;margin:0 auto 6px}
button{justify-self:center;margin-top:8px;padding:13px 24px;border:0;border-radius:10px;background:#d9965a;color:#1b1108;font:600 16px system-ui}</style>
<hr><h1>İnternet bağlantısı yok</h1><p>Bağlantı gelince panel kendiliğinden açılır.</p><button onclick="location.reload()">Yeniden dene</button>
<script>addEventListener("online",()=>location.reload())</script></html>`;

const WORKER = `const OFFLINE = ${JSON.stringify(OFFLINE).replaceAll("</", "<\\/")};
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } })));
});
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data.json(); } catch {}
  // iPhone, bildirim göstermeyen push'larda izni geri alır; içerik okunamasa da bir şey gösterilir.
  const work = [self.registration.showNotification(data.title || "Yeni talep", {
    body: data.body || "Ayrıntı için paneli açın.",
    icon: "/images/panel/simge-192.png",
    badge: "/images/panel/rozet-96.png",
    tag: data.tag || "talep",
    data: { leadId: data.leadId || "" },
  })];
  if (typeof data.count === "number" && self.navigator.setAppBadge) work.push(self.navigator.setAppBadge(data.count).catch(() => {}));
  event.waitUntil(Promise.all(work));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const leadId = event.notification.data && event.notification.data.leadId;
  event.waitUntil((async () => {
    const pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const page = pages.find((item) => new URL(item.url).pathname === "/admin");
    if (page) {
      if (leadId) page.postMessage({ type: "talep", leadId });
      return page.focus();
    }
    return self.clients.openWindow("/admin#" + (leadId ? "talep=" + encodeURIComponent(leadId) : "leads"));
  })());
});
`;

export function GET() {
  return new Response(WORKER, { headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache" } });
}
