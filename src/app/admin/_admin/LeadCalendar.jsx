"use client";

import { useMemo, useState } from "react";
import AdminIcon from "./AdminIcon";
import { dayKey, formatDay, formatTime, LEAD_STATUS, statusOf, toDate } from "./lead-model";

const WEEK = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

/** Ay görünümü ve seçili günün randevuları. */
export default function LeadCalendar({ leads, openLead }) {
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(() => dayKey(today));

  const byDay = useMemo(() => {
    const map = new Map();
    leads
      .map((lead) => ({ lead, date: toDate(lead.appointmentAt) }))
      .filter((item) => item.date && statusOf(item.lead) !== "lost")
      .sort((a, b) => a.date - b.date)
      .forEach((item) => {
        const key = dayKey(item.date);
        map.set(key, [...(map.get(key) || []), item]);
      });
    return map;
  }, [leads]);

  const offset = (month.getDay() + 6) % 7;
  const total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((offset + total) / 7) * 7 }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index - offset + 1));
  const move = (step) => setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1));
  const agenda = byDay.get(selected) || [];

  return (
    <div className="adm-calendar">
      <div>
        <div className="adm-calendar-head">
          <h3>{month.toLocaleDateString("tr-TR", { month: "long", year: "numeric" })}</h3>
          <div className="adm-row adm-row--tight">
            <button type="button" className="adm-icon-btn is-flip" onClick={() => move(-1)} aria-label="Önceki ay">
              <AdminIcon name="arrow" />
            </button>
            <button
              type="button"
              className="adm-btn adm-btn--ghost adm-btn--sm"
              onClick={() => {
                setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                setSelected(dayKey(today));
              }}
            >
              Bugün
            </button>
            <button type="button" className="adm-icon-btn" onClick={() => move(1)} aria-label="Sonraki ay">
              <AdminIcon name="arrow" />
            </button>
          </div>
        </div>
        <div className="adm-calendar-grid">
          {WEEK.map((name) => (
            <span key={name} className="adm-calendar-name">
              {name}
            </span>
          ))}
          {cells.map((date) => {
            const key = dayKey(date);
            const items = byDay.get(key) || [];
            return (
              <button
                key={key}
                type="button"
                className={[
                  "adm-day",
                  date.getMonth() !== month.getMonth() && "is-out",
                  key === dayKey(today) && "is-today",
                  key === selected && "is-active",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-pressed={key === selected}
                aria-label={`${formatDay(date)}, ${items.length} randevu`}
                onClick={() => setSelected(key)}
              >
                <b>{date.getDate()}</b>
                {items.slice(0, 2).map(({ lead, date: at }) => (
                  <span key={lead.id}>
                    {formatTime(at)} {lead.name}
                  </span>
                ))}
                {items.length > 2 ? <em>+{items.length - 2}</em> : null}
              </button>
            );
          })}
        </div>
      </div>
      <aside className="adm-agenda">
        <h3>{formatDay(new Date(`${selected}T12:00`))}</h3>
        {agenda.length === 0 ? (
          <p className="adm-muted">Randevu yok. Bir talebi açıp randevu tarihi girince burada görünür.</p>
        ) : (
          <ul>
            {agenda.map(({ lead, date }) => (
              <li key={lead.id}>
                <button type="button" onClick={() => openLead(lead.id)}>
                  <time>{formatTime(date)}</time>
                  <span>
                    <strong>{lead.name || "İsimsiz"}</strong>
                    <small>{lead.vehicle || "Araç belirtilmedi"}</small>
                  </span>
                  <span className={`adm-badge adm-badge--${LEAD_STATUS[statusOf(lead)].tone}`}>{LEAD_STATUS[statusOf(lead)].label}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
