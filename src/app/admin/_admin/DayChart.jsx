"use client";

import { useMemo, useState } from "react";
import { dayKey, toDate } from "./lead-model";

/** Son günlerin sütun grafiği. Üzerine gelinen/odaklanılan günün değeri üstte yazar. */
export default function DayChart({ dates, days = 30, unit = "kayıt" }) {
  const [active, setActive] = useState(null);
  const data = useMemo(() => {
    const totals = new Map();
    dates.forEach((value) => {
      const date = toDate(value);
      if (date) totals.set(dayKey(date), (totals.get(dayKey(date)) || 0) + 1);
    });
    const today = new Date();
    return Array.from({ length: days }, (_, index) => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1 - index));
      return { key: dayKey(date), date, count: totals.get(dayKey(date)) || 0 };
    });
  }, [dates, days]);

  const total = data.reduce((sum, item) => sum + item.count, 0);
  const max = Math.max(1, ...data.map((item) => item.count));
  const short = (date) => date.toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
  const shown = active === null ? null : data[active];

  return (
    <figure className="adm-chart">
      <figcaption>
        <strong>{shown ? shown.count : total}</strong> {unit}, {shown ? short(shown.date) : `son ${days} gün`}
      </figcaption>
      <div className="adm-chart-plot" onMouseLeave={() => setActive(null)}>
        <span className="adm-chart-max">{max}</span>
        {data.map((item, index) => (
          <i key={item.key} className={index === active ? "is-active" : ""} onMouseEnter={() => setActive(index)} aria-label={`${short(item.date)}: ${item.count} ${unit}`} role="img">
            <b style={{ height: `${(item.count / max) * 100}%` }} />
          </i>
        ))}
      </div>
      <div className="adm-chart-axis" aria-hidden="true">
        <span>{short(data[0].date)}</span>
        <span>{short(data[Math.floor(days / 2)].date)}</span>
        <span>Bugün</span>
      </div>
    </figure>
  );
}
