"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import AdminIcon from "./AdminIcon";
import { Card } from "./AdminUI";
import { formatDay, formatMoney, formatTime, LEAD_STATUS, waitText } from "./lead-model";
import { useMinute } from "./live-hooks";
import { AreaChart, Bars, Clock, Count, Ring } from "./live-ui";
import { buildStats, leadLook, siteHealth } from "./overview-data";
import SeatStage from "./SeatStage";

const SERIES = [
  ["leads", "Talep", "talep"],
  ["visits", "Ziyaret", "sayfa görüntüleme"],
];

function greeting(hour) {
  if (hour < 5) return "İyi geceler";
  if (hour < 12) return "Günaydın";
  if (hour < 18) return "İyi günler";
  return "İyi akşamlar";
}

/** Günün tek cümlelik özeti. */
function daySummary(stats, newLeads) {
  if (stats.late) return `${stats.late} talep 24 saatten uzun süredir cevap bekliyor. Önce onlara dönün.`;
  if (newLeads) return `${newLeads} yeni talep dönüş bekliyor.`;
  if (stats.todayAppointments.length) return `Bugün ${stats.todayAppointments.length} randevu var, ilki ${formatTime(stats.todayAppointments[0].date)}.`;
  if (stats.today.visits) return `Bekleyen iş yok. Bugün siteye ${stats.today.visits} kez bakıldı.`;
  return "Bekleyen iş yok. Yeni talep gelince burada göreceksiniz.";
}

function Spark({ values }) {
  const max = Math.max(1, ...values);
  return (
    <span className="adm-spark" aria-hidden="true">
      {values.map((value, index) => (
        <i key={index} style={{ height: `${8 + (value / max) * 92}%`, "--n": index }} className={value ? "" : "is-zero"} />
      ))}
    </span>
  );
}

const INVITE_KEY = "akc-panel-ekle-gizle";

/** Ana ekrana ekleme çağrısı; kapatılınca o cihazda bir daha çıkmaz (sol menüden yine açılır). */
function InstallInvite({ onOpen }) {
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(INVITE_KEY) === "1";
    } catch {
      return false;
    }
  });
  if (hidden) return null;

  function hide() {
    setHidden(true);
    try {
      localStorage.setItem(INVITE_KEY, "1");
    } catch {
      // Gizli pencerede yalnız bu açılışta kapanır.
    }
  }

  return (
    <div className="adm-invite">
      <Image src="/images/panel/simge-192.png" alt="" width={44} height={44} unoptimized />
      <span>
        <strong>Panel ana ekranınızda dursun</strong>
        <small>Uygulama gibi tek dokunuşla açılır.</small>
      </span>
      <button type="button" className="adm-btn adm-btn--primary" onClick={onOpen}>
        Ekle
      </button>
      <button type="button" className="adm-icon-btn" onClick={hide} aria-label="Bir daha gösterme">
        <AdminIcon name="close" size={16} />
      </button>
    </div>
  );
}

export default function OverviewTab({ counts, leads, products, galleryItems, visits, visitAccess, settings, userName, setActiveTab, openSettings, openLead, openLive, liveOpen, openInstall }) {
  const now = useMinute();
  const [series, setSeries] = useState("leads");
  const stats = useMemo(() => buildStats({ leads, visits, products, now }), [leads, visits, products, now]);
  const health = useMemo(() => siteHealth({ settings, products, galleryItems }), [settings, products, galleryItems]);
  const look = useMemo(() => leadLook(leads[0], settings), [leads, settings]);
  const done = health.filter((item) => item.ok).length;
  const [, , unit] = SERIES.find(([key]) => key === series);
  const total = stats.days.reduce((sum, item) => sum + item[series], 0);
  const maxStage = Math.max(1, ...stats.stages.map((item) => item.count));

  const metrics = [
    { key: "open", label: "Açık talep", value: counts.openLeads, note: `${counts.newLeads} yeni`, spark: stats.days.map((item) => item.leads), tab: "leads" },
    visitAccess === "restricted"
      ? { key: "product", label: "Yayındaki ürün", value: counts.activeProducts, note: `${counts.products} toplam`, tab: "products" }
      : { key: "visit", label: "Bugünkü ziyaret", value: stats.today.visits, note: `dün ${stats.yesterday.visits}`, spark: stats.days.map((item) => item.visits), tab: "analytics" },
    { key: "quote", label: "Bekleyen teklif", value: stats.quoted, format: formatMoney, note: `${stats.quotedCount} açık teklif`, tab: "leads" },
    { key: "date", label: "Yaklaşan randevu", value: stats.appointments.length, note: stats.appointments[0] ? `${formatDay(stats.appointments[0].date)}, ${formatTime(stats.appointments[0].date)}` : "takvim boş", tab: "leads" },
  ];

  return (
    <div className="adm-over">
      <section className="adm-hero">
        <div className="adm-hero-copy">
          <p className="adm-hero-date">
            <Clock />
            {new Date(now).toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" })}
          </p>
          <h2>
            {greeting(new Date(now).getHours())}
            {userName ? `, ${userName}` : ""}.
          </h2>
          <p className="adm-hero-text">{daySummary(stats, counts.newLeads)}</p>
          <div className="adm-row">
            <button type="button" className="adm-btn adm-hero-live" onClick={openLive}>
              <AdminIcon name="screen" /> Canlı ekranı aç
            </button>
            <button type="button" className="adm-btn adm-hero-ghost" onClick={() => setActiveTab("leads")}>
              Talepler
            </button>
          </div>
        </div>
        {liveOpen ? null : <SeatStage look={look} />}
        <p className="adm-hero-look">{leads[0] ? `Son talep: ${look.label}` : look.label}</p>
      </section>

      {openInstall ? <InstallInvite onOpen={openInstall} /> : null}

      <div className="adm-metrics">
        {metrics.map((item, index) => (
          <button key={item.key} type="button" className="adm-metric" style={{ "--n": index }} onClick={() => setActiveTab(item.tab)}>
            <span>{item.label}</span>
            <strong>
              <Count value={item.value} format={item.format} />
            </strong>
            <small>{item.note}</small>
            {item.spark ? <Spark values={item.spark} /> : null}
          </button>
        ))}
      </div>

      <div className="adm-grid adm-grid--main">
        <Card
          title="Son 14 gün"
          actions={
            visitAccess === "restricted" ? null : (
              <div className="adm-segment" role="group" aria-label="Grafik verisi">
                {SERIES.map(([key, label]) => (
                  <button key={key} type="button" aria-pressed={series === key} className={series === key ? "is-active" : ""} onClick={() => setSeries(key)}>
                    {label}
                  </button>
                ))}
              </div>
            )
          }
        >
          <p className="adm-area-total">
            <strong>
              <Count value={total} />
            </strong>{" "}
            {unit}
          </p>
          <AreaChart unit={unit} data={stats.days.map((item) => ({ key: item.key, date: item.date, value: item[series] }))} />
          {series === "visits" ? <p className="adm-hint">Yalnız çerez izni veren ziyaretçiler sayılır.</p> : null}
        </Card>

        <Card title="Site hazırlığı" description={done === health.length ? "Her şey tamam." : "Eksikleri tamamladıkça halka dolar."}>
          <div className="adm-health">
            <Ring value={done / health.length} size={116}>
              <strong>
                {done}/{health.length}
              </strong>
            </Ring>
            <ul>
              {[...health]
                .sort((a, b) => a.ok - b.ok)
                .map((item) => (
                  <li key={item.label} className={item.ok ? "is-ok" : ""}>
                    <button type="button" onClick={() => (item.settings ? openSettings(item.settings) : setActiveTab(item.tab))}>
                      <i>{item.ok ? <AdminIcon name="check" size={12} /> : null}</i>
                      <span>{item.label}</span>
                      {item.ok ? null : <small>{item.note || "Ekle"}</small>}
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        </Card>
      </div>

      <Card title="Talepten teslime">
        <ol className="adm-pipe">
          {stats.stages.map((item, index) => (
            <li key={item.status} style={{ "--n": index, "--v": item.count / maxStage }}>
              <button type="button" onClick={() => setActiveTab("leads")}>
                <strong>
                  <Count value={item.count} />
                </strong>
                <span>{LEAD_STATUS[item.status].label}</span>
              </button>
            </li>
          ))}
        </ol>
      </Card>

      <div className="adm-grid adm-grid--main">
        <Card title="Bu haftanın randevuları">
          <ol className="adm-week">
            {stats.week.map((day, index) => (
              <li key={day.key} className={index ? "" : "is-today"}>
                <span>{index ? day.date.toLocaleDateString("tr-TR", { weekday: "short" }) : "Bugün"}</span>
                <strong>{day.date.getDate()}</strong>
                {day.items.slice(0, 3).map(({ lead, date }) => (
                  <button key={lead.id} type="button" onClick={() => openLead(lead.id)} title={lead.vehicle}>
                    <b>{formatTime(date)}</b> {lead.name || "İsimsiz"}
                  </button>
                ))}
                {day.items.length > 3 ? <small>+{day.items.length - 3}</small> : null}
              </li>
            ))}
          </ol>
          {stats.appointments.length ? null : <p className="adm-muted">Bir talebi açıp randevu tarihi girince bu haftaya düşer.</p>}
        </Card>

        <Card title="Canlı akış">
          {stats.feed.length === 0 ? (
            <p className="adm-muted">Talep geldikçe ve site gezildikçe burada akar.</p>
          ) : (
            <ul className="adm-feed">
              {stats.feed.slice(0, 7).map((item) => (
                <li key={item.id} className={`is-${item.type}`}>
                  <AdminIcon name={item.type === "lead" ? "inbox" : "eye"} size={16} />
                  {item.type === "lead" ? (
                    <button type="button" onClick={() => openLead(item.lead.id)}>
                      <strong>{item.lead.name || "İsimsiz"}</strong> teklif istedi
                      {item.lead.vehicle ? <small>{item.lead.vehicle}</small> : null}
                    </button>
                  ) : (
                    <span>
                      <strong>{item.page}</strong> açıldı<small>{item.device === "desktop" ? "Bilgisayar" : "Telefon"}</small>
                    </span>
                  )}
                  <time>{waitText(item.date)}</time>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="adm-trio">
        <Card title="En çok sorulan araçlar">
          <Bars items={stats.vehicles} empty="Talep geldikçe dolar." />
        </Card>
        <Card title="En çok seçilen malzemeler">
          <Bars items={stats.materials} empty="Müşteri 3D koltukta seçim yaptıkça dolar." />
        </Card>
        <Card title="En çok bakılan sayfalar">
          <Bars items={stats.pages} empty={visitAccess === "restricted" ? "Firebase kuralları ziyaret okumaya izin vermiyor." : "Henüz ziyaret kaydı yok."} />
        </Card>
      </div>
    </div>
  );
}
