import assert from "node:assert/strict";
import { test } from "node:test";
import { buildReport, dayStart } from "../src/app/admin/_admin/traffic-report.js";

const now = new Date(2026, 11, 23, 15, 0).getTime();
const HOUR = 3600000;
let id = 0;
const event = (hoursAgo, eventType, sessionId, extra = {}) => ({ id: String(id++), eventType, sessionId, path: "/", deviceType: "mobile", source: "Google", createdAt: now - hoursAgo * HOUR, ...extra });
const report = (events, options = {}) => buildReport({ events: events.sort((a, b) => b.createdAt - a.createdAt), leadTimes: [], days: 1, now, ...options });

test("boş veri sıfır döner, karşılaştırma uydurmaz", () => {
  const result = report([]);
  assert.equal(result.values.visits, 0);
  assert.equal(result.values.rate, 0);
  assert.deepEqual(Object.values(result.deltas), [null, null, null, null, null]);
  assert.equal(result.buckets.length, 24);
});

test("ziyaret, görüntüleme ve iletişim oranı", () => {
  const result = report([
    event(2, "pageview", "a"),
    event(1.9, "pageview", "a", { path: "/urunler" }),
    event(1.8, "contact", "a", { label: "whatsapp", path: "/urunler" }),
    event(1.7, "contact", "a", { label: "whatsapp", path: "/urunler" }),
    event(1, "pageview", "b"),
  ]);
  assert.deepEqual(result.values, { visits: 2, views: 3, contacts: 2, leads: 0, rate: 50 });
  assert.deepEqual(result.funnel.map((item) => item[1]), [2, 1, 1, 0]);
  assert.deepEqual(result.pages[0].path === "/" ? result.pages[1] : result.pages[0], { path: "/urunler", views: 1, contacts: 2 });
  assert.equal(result.pagesPerVisit, 1.5);
});

test("önceki dönem aynı saate kadar alınır", () => {
  // Dün 14:00 sayılır, dün 20:00 sayılmaz.
  const result = report([event(1, "pageview", "a"), event(1, "pageview", "b"), event(25, "pageview", "c"), event(19, "pageview", "d")]);
  assert.equal(result.deltas.visits, 100);
});

test("eski kimliksiz kayıtla ziyaret karşılaştırılmaz, görüntüleme karşılaştırılır", () => {
  const result = report([event(1, "pageview", "a"), event(25, "pageview", undefined)]);
  assert.equal(result.deltas.visits, null);
  assert.equal(result.deltas.views, 0);
});

test("panel sayfaları sayılmaz, sorgu metni ayrı sayfa olmaz", () => {
  const result = report([event(1, "pageview", "a", { path: "/admin" }), event(1, "pageview", "b", { path: "/urunler?utm=1" }), event(1, "pageview", "c", { path: "/urunler" })]);
  assert.equal(result.pages.length, 1);
  assert.equal(result.pages[0].views, 2);
});

test("aynı ziyarette tekrar seçilen araç bir kez sayılır", () => {
  const result = report([event(1, "vehicle", "a", { label: "Fiat Egea" }), event(0.9, "vehicle", "a", { label: "Fiat Egea" }), event(0.8, "vehicle", "b", { label: "Fiat Egea" })]);
  assert.deepEqual(result.vehicles, [["Fiat Egea", 2]]);
});

test("gün kovaları takvim günüdür ve toplam tutar", () => {
  const events = Array.from({ length: 40 }, (_, index) => event(index * 5, "pageview", `s${index}`));
  const result = report(events, { days: 7 });
  assert.equal(result.buckets.length, 7);
  assert.equal(result.buckets[6].key, dayStart(now));
  assert.equal(result.buckets.reduce((sum, item) => sum + item.views, 0), result.values.views);
  assert.equal(result.heat.flat().reduce((sum, value) => sum + value, 0), result.values.views);
});

test("ziyaretin kaynağı ilk olaydan alınır", () => {
  const result = report([event(1, "pageview", "a", { source: "Doğrudan" }), event(2, "pageview", "a", { source: "Instagram" })]);
  assert.deepEqual(result.sources, [["Instagram", 1]]);
});
