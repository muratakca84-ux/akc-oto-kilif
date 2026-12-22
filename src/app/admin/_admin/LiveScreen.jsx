"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { SITE_FALLBACK } from "@/lib/site-config";
import AdminIcon from "./AdminIcon";
import { formatTime, LEAD_STATUS, statusOf, waitText } from "./lead-model";
import { useMinute } from "./live-hooks";
import { Clock, Count, Ring } from "./live-ui";
import { buildStats, leadLook, shortName } from "./overview-data";
import SeatStage from "./SeatStage";

const SHOW_MS = 14000;
const ANNOUNCE_MS = 12000;
const GOAL_KEY = "akc-canli-hedef";
const SOUND_KEY = "akc-canli-ses";

function read(key, fallback) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Gizli pencerede ayar yalnız bu açılışta geçerli olur.
  }
}

const onFullscreen = (notify) => {
  document.addEventListener("fullscreenchange", notify);
  return () => document.removeEventListener("fullscreenchange", notify);
};

/** Üç notalı kısa zil. */
function chime(context) {
  [659.3, 880, 1318.5].forEach((frequency, index) => {
    const start = context.currentTime + index * 0.16;
    const tone = context.createOscillator();
    const gain = context.createGain();
    tone.type = "sine";
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.22, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.1);
    tone.connect(gain).connect(context.destination);
    tone.start(start);
    tone.stop(start + 1.2);
  });
}

/**
 * Canlı ekran: atölyedeki TV veya ikinci monitör için tam ekran pano.
 * Müşteri adı kısaltılır, telefon hiç gösterilmez. Yeni talepte koltuk, müşterinin seçtiği renkle baştan giyinir.
 */
export default function LiveScreen({ leads, products, visits, visitAccess, settings, onClose }) {
  const now = useMinute();
  const rootRef = useRef(null);
  const closeRef = useRef(onClose);
  const audioRef = useRef(null);
  const known = useRef(null);
  const wakeRef = useRef(null);
  const full = useSyncExternalStore(onFullscreen, () => Boolean(document.fullscreenElement), () => false);
  const [sound, setSound] = useState(() => read(SOUND_KEY, "0") === "1");
  const soundRef = useRef(sound);
  const [goal, setGoal] = useState(() => Math.max(1, Number(read(GOAL_KEY, 40)) || 40));
  const [turn, setTurn] = useState(0);
  const [news, setNews] = useState(null);
  const stats = useMemo(() => buildStats({ leads, visits, products, now }), [leads, visits, products, now]);

  const ring = useCallback(() => {
    audioRef.current ||= new AudioContext();
    audioRef.current.resume().then(() => chime(audioRef.current)).catch(() => undefined);
  }, []);

  // Açılış: tam ekran, ekran uyumasın.
  useEffect(() => {
    rootRef.current.focus();
    document.documentElement.requestFullscreen?.().catch(() => undefined);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Tam ekrandayken Esc önce tarayıcı tam ekranından çıkarır, ikinci Esc kapatır.
    const onKey = (event) => {
      if (event.key === "Escape" && !document.fullscreenElement && !document.querySelector("dialog[open]")) closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    const awake = async () => {
      if (document.visibilityState !== "visible") return;
      wakeRef.current = await navigator.wakeLock?.request("screen").catch(() => null);
    };
    awake();
    document.addEventListener("visibilitychange", awake);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      document.removeEventListener("visibilitychange", awake);
      wakeRef.current?.release?.().catch(() => undefined);
      audioRef.current?.close().catch(() => undefined);
      audioRef.current = null;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setTurn((value) => value + 1), SHOW_MS);
    return () => clearInterval(timer);
  }, []);

  // Yeni talep duyurusu.
  useEffect(() => {
    const before = known.current;
    known.current = new Set([...(before || []), ...leads.map((lead) => lead.id)]);
    const fresh = before && leads.find((lead) => !before.has(lead.id) && statusOf(lead) === "new");
    if (!fresh) return;
    queueMicrotask(() => setNews(fresh));
    if (soundRef.current) ring();
  }, [leads, ring]);

  useEffect(() => {
    if (!news) return undefined;
    const timer = setTimeout(() => setNews(null), ANNOUNCE_MS);
    return () => clearTimeout(timer);
  }, [news]);

  const combos = settings.colorCombos?.length ? settings.colorCombos : SITE_FALLBACK.colorCombos;
  const combo = combos[turn % combos.length];
  const look = useMemo(() => (news ? leadLook(news, settings) : { ...combo, texture: "leather", bodyTexture: "leather", label: combo.name }), [news, combo, settings]);

  const hours = stats.hours.slice(8, 21);
  const maxHour = Math.max(1, ...hours);
  const thisHour = new Date(now).getHours();
  const upcoming = stats.appointments.slice(0, 4);
  const lastLead = leads[0];
  const ticker = [
    settings.businessName || "AKC Oto Kılıf",
    `Bu ay ${stats.monthLeads} talep`,
    stats.vehicles[0] && `En çok sorulan araç: ${stats.vehicles[0][0]}`,
    stats.materials[0] && `En çok seçilen malzeme: ${stats.materials[0][0]}`,
    stats.pages[0] && `En çok bakılan sayfa: ${stats.pages[0][0]}`,
    lastLead && `Son talep: ${shortName(lastLead.name)}${lastLead.vehicle ? `, ${lastLead.vehicle}` : ""}`,
    settings.workingHours,
    settings.phone,
  ].filter(Boolean);

  function changeGoal(step) {
    const next = Math.max(5, goal + step);
    setGoal(next);
    write(GOAL_KEY, next);
  }

  function toggleSound() {
    const next = !sound;
    setSound(next);
    soundRef.current = next;
    write(SOUND_KEY, next ? 1 : 0);
    if (next) ring();
  }

  return (
    <div ref={rootRef} className={`adm-live ${news ? "has-news" : ""}`} role="dialog" aria-modal="true" aria-label="Canlı ekran" tabIndex={-1}>
      <header className="live-top">
        <div className="live-time">
          <Clock seconds />
          <p>{new Date(now).toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" })}</p>
        </div>
        <div className="live-tools">
          <button type="button" onClick={toggleSound} aria-pressed={sound}>
            <AdminIcon name={sound ? "sound" : "mute"} /> {sound ? "Ses açık" : "Ses kapalı"}
          </button>
          <button type="button" onClick={() => (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined)}>
            <AdminIcon name="screen" /> {full ? "Küçült" : "Tam ekran"}
          </button>
          <button type="button" onClick={onClose}>
            <AdminIcon name="close" /> Kapat
          </button>
        </div>
      </header>

      <section className="live-side">
        <div className="live-today">
          <h2>Bugün gelen talep</h2>
          <strong>
            <Count value={stats.today.leads} />
          </strong>
          <p>dün {stats.yesterday.leads}</p>
        </div>
        <div className="live-goal">
          <Ring value={stats.monthLeads / goal} size="100%" stroke={7}>
            <strong>
              <Count value={stats.monthLeads} />
            </strong>
          </Ring>
          <div>
            <h2>Bu ayın hedefi</h2>
            <p className="live-goal-set">
              <button type="button" onClick={() => changeGoal(-5)} aria-label="Hedefi azalt">
                −
              </button>
              <b>{goal} talep</b>
              <button type="button" onClick={() => changeGoal(5)} aria-label="Hedefi artır">
                +
              </button>
            </p>
          </div>
        </div>
        <ol className="live-stages">
          {stats.stages.slice(0, 4).map((item) => (
            <li key={item.status}>
              <span>{LEAD_STATUS[item.status].label}</span>
              <strong>
                <Count value={item.count} />
              </strong>
            </li>
          ))}
        </ol>
      </section>

      <section className="live-stage">
        <SeatStage look={look} play={news ? news.id : turn} />
        {news ? (
          <div className="live-news" role="status" key={news.id}>
            <span>Yeni talep</span>
            <strong>{shortName(news.name)}</strong>
            {news.vehicle ? <p>{news.vehicle}</p> : null}
          </div>
        ) : null}
        <p className="live-look" key={look.label}>
          <i style={{ background: look.body }} />
          <i style={{ background: look.insert }} />
          <i style={{ background: look.stitch }} />
          {look.label}
        </p>
      </section>

      <section className="live-side">
        <div className="live-list">
          <h2>Sıradaki randevular</h2>
          {upcoming.length ? (
            <ul>
              {upcoming.map(({ lead, date }) => (
                <li key={lead.id}>
                  <time>
                    {formatTime(date)}
                    <small>{date.toLocaleDateString("tr-TR", { day: "numeric", month: "short" })}</small>
                  </time>
                  <span>
                    <strong>{shortName(lead.name)}</strong>
                    <small>{lead.vehicle || "Araç belirtilmedi"}</small>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p>Bekleyen randevu yok.</p>
          )}
        </div>
        <div className="live-list live-feed">
          <h2>Az önce</h2>
          {stats.feed.length ? (
            <ul>
              {stats.feed.slice(0, 5).map((item) => (
                <li key={item.id} className={`is-${item.type}`}>
                  <AdminIcon name={item.type === "lead" ? "inbox" : "eye"} />
                  <span>
                    <strong>{item.type === "lead" ? shortName(item.lead.name) : item.page}</strong>
                    <small>{item.type === "lead" ? item.lead.vehicle || "Teklif istedi" : "görüntülendi"}</small>
                  </span>
                  <time>{waitText(item.date)}</time>
                </li>
              ))}
            </ul>
          ) : (
            <p>Talep geldikçe ve site gezildikçe burada akar.</p>
          )}
        </div>
        {visitAccess === "ready" ? (
          <div className="live-hours">
            <h2>
              Bugünkü ziyaret{" "}
              <b>
                <Count value={stats.today.visits} />
              </b>
            </h2>
            <div>
              {hours.map((value, index) => (
                <i key={index} className={index + 8 === thisHour ? "is-now" : ""} style={{ height: `${4 + (value / maxHour) * 96}%` }} />
              ))}
            </div>
            <footer>
              <span>08</span>
              <span>14</span>
              <span>20</span>
            </footer>
          </div>
        ) : null}
      </section>

      <footer className="live-ticker" aria-hidden="true">
        <div style={{ "--n": ticker.length }}>
          {[0, 1].map((copy) => (
            <p key={copy}>
              {[...ticker, ...ticker].map((item, index) => (
                <span key={index}>{item}</span>
              ))}
            </p>
          ))}
        </div>
      </footer>
    </div>
  );
}
