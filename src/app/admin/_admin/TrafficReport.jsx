"use client";

import { useMemo, useState } from "react";
import { isSkipped, setSkipped } from "@/lib/visit-recorder";
import AdminIcon from "./AdminIcon";
import { Card, Toggle } from "./AdminUI";
import { formatTime, toDate, waitText } from "./lead-model";
import { useMinute, useSecond } from "./live-hooks";
import { AreaChart, Bars, Count } from "./live-ui";
import { pageName } from "./overview-data";
import { buildReport, RANGES } from "./traffic-report";
import { useTraffic } from "./use-traffic";

const SERIES = [
  ["visits", "Ziyaret", "ziyaret"],
  ["views", "Görüntüleme", "görüntüleme"],
  ["contacts", "İletişim", "iletişim tıklaması"],
];
const DEVICE = { mobile: "Telefon", tablet: "Tablet", desktop: "Bilgisayar" };
const CONTACT = { whatsapp: "WhatsApp", phone: "Telefon araması", email: "E-posta" };
const EVENT = { contact: "iletişime bastı", vehicle: "aracını seçti", material: "malzeme denedi", form: "teklif formu gönderdi" };
const WEEK = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const WEEK_LONG = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];

const percent = (value) => `%${value.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}`;
const hourLabel = (date) => `${String(date.getHours()).padStart(2, "0")}:00`;
const named = (items, names) => items.map(([key, count]) => [names[key] || key || "Bilinmiyor", count]);

function Delta({ value, points = false, against }) {
  if (value === null) return <small>karşılaştırma için veri yok</small>;
  const rounded = Math.round(value * (points ? 10 : 1)) / (points ? 10 : 1);
  if (!rounded) return <small>{against} göre aynı</small>;
  const up = rounded > 0;
  return (
    <small className={up ? "is-up" : "is-down"}>
      <b aria-hidden="true">{up ? "↑" : "↓"}</b> {points ? `${Math.abs(rounded).toLocaleString("tr-TR")} puan` : `%${Math.abs(rounded).toLocaleString("tr-TR")}`} {up ? "arttı" : "azaldı"}
    </small>
  );
}

function StayTime({ since }) {
  const now = useSecond();
  const seconds = Math.max(0, Math.floor((now - since) / 1000));
  return (
    <time>
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
    </time>
  );
}

const STATUS = {
  loading: "Veriler alınıyor",
  live: "Canlı",
  offline: "Bağlantı koptu, yeniden deneniyor. Son veriler gösteriliyor.",
  direct: "Yedek bağlantı: sayılar güncel, anlık ziyaretçi gösterilemiyor.",
  failed: "Ziyaret verisi alınamadı. Yeniden deneniyor.",
};

function LiveBand({ traffic, minutes, products }) {
  const max = Math.max(1, ...minutes);
  const available = traffic.status === "live";
  return (
    <section className="trf-live">
      <div className="trf-live-now">
        <p className={`trf-status is-${traffic.status}`} role="status">
          <i aria-hidden="true" />
          {STATUS[traffic.status]}
        </p>
        <strong>{available ? <Count value={traffic.live.length} /> : "–"}</strong>
        <span>kişi şu an sitede</span>
      </div>

      <div className="trf-live-minutes">
        <h3>Son 30 dakika</h3>
        <div role="img" aria-label={`Son 30 dakikada ${minutes.reduce((sum, value) => sum + value, 0)} sayfa görüntüleme`}>
          {minutes.map((value, index) => (
            <i key={index} className={value ? "" : "is-zero"} style={{ height: `${6 + (value / max) * 94}%` }} title={`${29 - index} dk önce: ${value} görüntüleme`} />
          ))}
        </div>
        <footer aria-hidden="true">
          <span>30 dk önce</span>
          <span>şimdi</span>
        </footer>
      </div>

      <div className="trf-live-people">
        <h3>Şu an baktıkları</h3>
        {traffic.live.length ? (
          <ul>
            {traffic.live.slice(0, 5).map((item) => (
              <li key={item.id}>
                <AdminIcon name={item.deviceType === "desktop" ? "screen" : "phone"} size={17} />
                <span>
                  <strong>{pageName(item.path, products)}</strong>
                  <small>{item.source}</small>
                </span>
                <StayTime since={item.startedAt} />
              </li>
            ))}
            {traffic.live.length > 5 ? <li className="is-more">ve {traffic.live.length - 5} kişi daha</li> : null}
          </ul>
        ) : (
          <p>{available ? "Şu an sitede kimse yok. Biri girince burada belirir." : "Bağlantı kurulunca burada görünür."}</p>
        )}
      </div>
    </section>
  );
}

function Funnel({ steps }) {
  const first = steps[0][1];
  if (!first) return <p className="adm-muted">Yeni ziyaretler geldikçe dolar.</p>;
  return (
    <ol className="trf-funnel">
      {steps.map(([label, count], index) => (
        <li key={label} style={{ "--w": count / first, "--n": index }}>
          <span>{label}</span>
          <strong>
            {count}
            {index ? <small>{percent(Math.round((count / first) * 1000) / 10)}</small> : null}
          </strong>
          <i aria-hidden="true" />
        </li>
      ))}
    </ol>
  );
}

function HeatMap({ heat }) {
  const max = Math.max(...heat.flat());
  const [spot, setSpot] = useState(null);
  if (!max) return <p className="adm-muted">Ziyaret geldikçe yoğun saatler burada belirir.</p>;
  let best = [0, 0];
  heat.forEach((row, day) => row.forEach((value, hour) => value > heat[best[0]][best[1]] && (best = [day, hour])));
  const [day, hour] = spot || best;
  return (
    <div className="trf-heat">
      <p>
        {spot ? "" : "En yoğun: "}
        <strong>
          {WEEK_LONG[day]} {String(hour).padStart(2, "0")}:00
        </strong>
        , {heat[day][hour]} görüntüleme
      </p>
      <div className="trf-heat-grid" onPointerLeave={() => setSpot(null)}>
        {heat.map((row, dayIndex) => (
          <div key={WEEK[dayIndex]}>
            <span>{WEEK[dayIndex]}</span>
            {row.map((value, hourIndex) => (
              <i key={hourIndex} style={{ "--v": value ? 0.14 + (value / max) * 0.86 : 0 }} onPointerEnter={() => setSpot([dayIndex, hourIndex])} />
            ))}
          </div>
        ))}
        <div aria-hidden="true" className="trf-heat-hours">
          <span />
          {Array.from({ length: 24 }, (_, index) => (
            <em key={index}>{index % 6 === 0 ? String(index).padStart(2, "0") : ""}</em>
          ))}
        </div>
      </div>
    </div>
  );
}

function downloadReport(report, rangeLabel, products) {
  const cell = (value) => {
    const text = String(value ?? "");
    return `"${(/^[=+\-@\t]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
  };
  const rows = [
    ["AKC Oto Kılıf ziyaret raporu", rangeLabel, new Date().toLocaleString("tr-TR")],
    [],
    ["Ziyaret", report.values.visits],
    ["Sayfa görüntüleme", report.values.views],
    ["İletişim tıklaması", report.values.contacts],
    ["Teklif talebi", report.values.leads],
    [],
    ["Zaman", "Ziyaret", "Görüntüleme", "İletişim"],
    ...report.buckets.filter((item) => !item.future).map((item) => [item.date.toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" }), item.visits, item.views, item.contacts]),
    [],
    ["Sayfa", "Görüntüleme", "İletişim ve form"],
    ...report.pages.map((item) => [pageName(item.path, products), item.views, item.contacts]),
    [],
    ["Kaynak", "Ziyaret"],
    ...report.sources,
    [],
    ["Aranan araç", "Ziyaret"],
    ...report.vehicles,
  ];
  const url = URL.createObjectURL(new Blob([`\ufeff${rows.map((row) => row.map(cell).join(";")).join("\r\n")}`], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `akc-ziyaret-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function TrafficReport({ leads, products }) {
  const [days, setDays] = useState(7);
  const [series, setSeries] = useState("visits");
  const [skip, setSkip] = useState(isSkipped);
  const minute = useMinute();
  // Karşılaştırma için dönemin iki katı alınır.
  const traffic = useTraffic({ days: days * 2 });
  const leadTimes = useMemo(() => leads.map((lead) => toDate(lead.createdAt)?.getTime()).filter(Boolean), [leads]);
  const newest = traffic.events[0]?.createdAt || 0;
  const report = useMemo(
    () => buildReport({ events: traffic.events, leadTimes, days, now: Math.max(minute, newest) }),
    [traffic.events, leadTimes, days, minute, newest]
  );

  const [, rangeLabel, against] = RANGES.find(([key]) => key === days);
  const [, , unit] = SERIES.find(([key]) => key === series);
  const waiting = traffic.days < days * 2 && traffic.status !== "failed";
  const compare = report.hasBefore[series];
  const { values, deltas } = report;
  const metrics = [
    { key: "visits", label: "Ziyaret", value: values.visits, extra: report.pagesPerVisit ? `ziyaret başına ${report.pagesPerVisit.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} sayfa` : "" },
    { key: "views", label: "Sayfa görüntüleme", value: values.views },
    { key: "contacts", label: "WhatsApp ve arama", value: values.contacts, extra: named(report.contacts, CONTACT).map(([name, count]) => `${name} ${count}`).join(", ") },
    { key: "leads", label: "Teklif talebi", value: values.leads },
    { key: "rate", label: "İletişime geçme oranı", value: values.rate, format: percent, points: true },
  ];

  return (
    <div className="trf">
      <LiveBand traffic={traffic} minutes={report.minutes} products={products} />

      <div className="trf-bar">
        <div className="adm-segment" role="group" aria-label="Dönem">
          {RANGES.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={days === key} className={days === key ? "is-active" : ""} onClick={() => setDays(key)}>
              {label}
            </button>
          ))}
        </div>
        <span>{against} göre</span>
        <button type="button" className="adm-btn adm-btn--secondary" disabled={waiting} onClick={() => downloadReport(report, rangeLabel, products)}>
          <AdminIcon name="download" size={16} /> Excel&apos;e aktar
        </button>
      </div>

      {traffic.truncated ? (
        <div className="adm-notice">
          <AdminIcon name="alert" />
          <p>Bu dönemde kayıt çok fazla, en yeni 10.000 tanesi gösteriliyor. Daha kısa bir dönem seçin.</p>
        </div>
      ) : null}

      <div className={`trf-body ${waiting ? "is-waiting" : ""}`} aria-busy={waiting}>
        <div className="adm-metrics trf-metrics">
          {metrics.map((item, index) => (
            <div key={item.key} className="adm-metric" style={{ "--n": index }}>
              <span>{item.label}</span>
              <strong>
                <Count value={item.value} format={item.format} />
              </strong>
              <Delta value={deltas[item.key]} points={item.points} against={against} />
              {item.extra ? <small>{item.extra}</small> : null}
            </div>
          ))}
        </div>
        {report.legacy ? <p className="adm-hint">Ziyaret, kaynak ve iletişim sayıları bu sürümle tutulmaya başladı. Önceki günlerde yalnız sayfa görüntüleme var.</p> : null}

        <div className="adm-grid adm-grid--main">
          <Card
            title={days === 1 ? "Saat saat bugün" : `Son ${days} gün`}
            actions={
              <div className="adm-segment" role="group" aria-label="Grafik verisi">
                {SERIES.map(([key, label]) => (
                  <button key={key} type="button" aria-pressed={series === key} className={series === key ? "is-active" : ""} onClick={() => setSeries(key)}>
                    {label}
                  </button>
                ))}
              </div>
            }
          >
            {compare ? (
              <p className="trf-legend">
                <span>Bu dönem</span>
                <span className="is-before">Önceki dönem</span>
              </p>
            ) : null}
            <AreaChart
              height={250}
              unit={unit}
              label={days === 1 ? hourLabel : undefined}
              endLabel={days === 1 ? "23:00" : "Bugün"}
              beforeLabel={compare ? "Önceki" : ""}
              data={report.buckets.map((item) => ({ key: item.key, date: item.date, future: item.future, value: item[series], before: item.before[series] }))}
            />
            <details className="trf-table">
              <summary>Tablo olarak göster</summary>
              <table>
                <thead>
                  <tr>
                    <th>{days === 1 ? "Saat" : "Gün"}</th>
                    <th>Ziyaret</th>
                    <th>Görüntüleme</th>
                    <th>İletişim</th>
                  </tr>
                </thead>
                <tbody>
                  {report.buckets
                    .filter((item) => !item.future)
                    .reverse()
                    .map((item) => (
                      <tr key={item.key}>
                        <td>{days === 1 ? hourLabel(item.date) : item.date.toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "short" })}</td>
                        <td>{item.visits}</td>
                        <td>{item.views}</td>
                        <td>{item.contacts}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </details>
          </Card>

          <Card title="Ziyaretten talebe">
            <Funnel steps={report.funnel} />
          </Card>
        </div>

        <div className="adm-grid adm-grid--main">
          <Card title="Sayfalar">
            {report.pages.length ? (
              <table className="trf-pages">
                <thead>
                  <tr>
                    <th>Sayfa</th>
                    <th>Görüntüleme</th>
                    <th>İletişim ve form</th>
                  </tr>
                </thead>
                <tbody>
                  {report.pages.map((item) => (
                    <tr key={item.path}>
                      <td>
                        <a href={item.path} target="_blank" rel="noreferrer" title={item.path}>
                          {pageName(item.path, products)}
                        </a>
                        <i aria-hidden="true" style={{ width: `${(item.views / Math.max(1, report.pages[0].views)) * 100}%` }} />
                      </td>
                      <td>{item.views}</td>
                      <td>{item.contacts || "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="adm-muted">Bu dönemde görüntüleme yok.</p>
            )}
          </Card>

          <Card title="Nereden geldiler">
            <Bars items={report.sources} empty="Yeni ziyaretler geldikçe dolar." />
            <h4 className="trf-sub">Cihaz</h4>
            <Bars items={named(report.devices, DEVICE)} empty="Henüz veri yok." />
          </Card>
        </div>

        <div className="adm-grid adm-grid--main">
          <Card title="Yoğun saatler">
            <HeatMap heat={report.heat} />
          </Card>
          <Card title="Son hareketler">
            {report.recent.length ? (
              <ul className="adm-feed">
                {report.recent.slice(0, 7).map((item) => (
                  <li key={item.id} className={item.eventType === "pageview" ? "is-visit" : "is-lead"}>
                    <AdminIcon name={item.eventType === "pageview" ? "eye" : item.eventType === "form" ? "inbox" : "check"} size={16} />
                    <span>
                      <strong>{item.eventType === "pageview" ? pageName(item.path, products) : item.eventType === "contact" ? CONTACT[item.label] || "İletişim" : item.label || "Ziyaretçi"}</strong>{" "}
                      {item.eventType === "pageview" ? "açıldı" : item.eventType === "contact" ? "düğmesine basıldı" : EVENT[item.eventType]}
                      <small>{[item.source, DEVICE[item.deviceType]].filter(Boolean).join(", ")}</small>
                    </span>
                    <time title={formatTime(new Date(item.time))}>{minute - item.time < 60000 ? "şimdi" : waitText(item.time)}</time>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="adm-muted">Site gezildikçe burada akar.</p>
            )}
          </Card>
        </div>

        <div className="trf-duo">
          <Card title="Aracını seçenler" description="Ana sayfadaki araç seçiciden.">
            <Bars items={report.vehicles} empty="Müşteri aracını seçtikçe dolar." />
          </Card>
          <Card title="Denenen malzemeler" description="3D koltukta seçilen malzeme ve renk.">
            <Bars items={report.materials} empty="Müşteri koltukta malzeme denedikçe dolar." />
          </Card>
        </div>
      </div>

      <div className="trf-foot">
        <p>Yalnız çerez izni veren ziyaretçiler sayılır. Gerçek ziyaret bundan fazladır.</p>
        <Toggle
          checked={skip}
          onChange={(value) => {
            setSkipped(value);
            setSkip(value);
          }}
          label="Bu cihazdan yaptığım ziyaretleri sayma"
        />
      </div>
    </div>
  );
}
