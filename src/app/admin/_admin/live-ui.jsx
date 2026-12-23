"use client";

import { useEffect, useRef, useState } from "react";
import { isReduced, useSecond } from "./live-hooks";

const plain = (value) => Math.round(value).toLocaleString("tr-TR");

/** Değer değişince eskisinden yenisine sayar. */
export function Count({ value, format = plain }) {
  const ref = useRef(null);
  const from = useRef(0);
  useEffect(() => {
    const node = ref.current?.firstChild;
    const start = from.current;
    from.current = value;
    if (!node || start === value || isReduced()) return undefined;
    const begin = performance.now();
    let raf = 0;
    const step = (now) => {
      const t = Math.min(1, (now - begin) / 1000);
      node.nodeValue = format(start + (value - start) * (1 - (1 - t) ** 4));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    step(begin);
    return () => {
      cancelAnimationFrame(raf);
      node.nodeValue = format(value);
    };
  }, [value, format]);
  return <span ref={ref}>{format(value)}</span>;
}

export function Clock({ seconds = false }) {
  const now = useSecond();
  if (!now) return <time className="adm-clock">00:00</time>;
  const [hour, minute, second] = new Date(now).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).split(":");
  return (
    <time className="adm-clock">
      {hour}
      <i>:</i>
      {minute}
      {seconds ? <small>{second}</small> : null}
    </time>
  );
}

/** Dolan halka. value 0–1. */
export function Ring({ value, children, size = 132, stroke = 9 }) {
  const radius = 50 - stroke / 2;
  return (
    <div className="adm-ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} strokeWidth={stroke} />
        <circle className={`is-value ${value > 0 ? "" : "is-empty"}`} cx="50" cy="50" r={radius} strokeWidth={stroke} pathLength="100" strokeDasharray={`${Math.min(1, value) * 100} 100`} />
      </svg>
      <div>{children}</div>
    </div>
  );
}

const curve = (points) =>
  points.reduce((path, [x, y], index) => {
    if (!index) return `M${x},${y}`;
    const [px, py] = points[index - 1];
    const mid = (px + x) / 2;
    return `${path} C${mid},${py} ${mid},${y} ${x},${y}`;
  }, "");

const shortDay = (date) => date.toLocaleDateString("tr-TR", { day: "numeric", month: "short" });

/**
 * Yumuşak alan grafiği; üzerinde gezinince değer çıkar.
 * data: [{ key, date, value, before?, future? }]. before verilirse önceki dönem kesik çizgiyle görünür.
 */
export function AreaChart({ data, unit, height = 220, label = shortDay, endLabel = "Bugün", beforeLabel = "" }) {
  const [active, setActive] = useState(null);
  const now = data.filter((item) => !item.future);
  const max = Math.max(4, ...now.map((item) => item.value), ...(beforeLabel ? data.map((item) => item.before) : []));
  const at = (value, index) => [(index / (data.length - 1)) * 100, 96 - (value / max) * 88];
  const points = now.map((item, index) => at(item.value, index));
  const line = curve(points);
  const index = active === null ? null : Math.min(active, now.length - 1);
  const shown = index === null ? null : now[index];

  return (
    <div
      className="adm-area"
      style={{ height }}
      role="img"
      aria-label={now.map((item) => `${label(item.date)}: ${item.value} ${unit}`).join(", ")}
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        setActive(Math.min(data.length - 1, Math.max(0, Math.round(((event.clientX - box.left) / box.width) * (data.length - 1)))));
      }}
      onPointerLeave={() => setActive(null)}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="adm-area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--a-accent)" stopOpacity="0.28" />
            <stop offset="1" stopColor="var(--a-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[8, 52, 96].map((y) => (
          <line key={y} x1="0" x2="100" y1={y} y2={y} vectorEffect="non-scaling-stroke" />
        ))}
        <g key={`${unit}-${data.length}`} className="adm-area-draw">
          {beforeLabel ? <path d={curve(data.map((item, order) => at(item.before, order)))} className="is-before" vectorEffect="non-scaling-stroke" /> : null}
          <path d={`${line} L${points.at(-1)[0]},96 L0,96 Z`} fill="url(#adm-area-fill)" />
          <path d={line} className="is-line" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      <span className="adm-area-max">{max}</span>
      {shown ? (
        <div className={`adm-area-tip ${index > data.length / 2 ? "is-left" : ""}`} style={{ left: `${points[index][0]}%`, "--y": `${points[index][1]}%` }}>
          <b />
          <p>
            <strong>{shown.value}</strong> {unit}
            <small>
              {label(shown.date)}
              {beforeLabel ? `, ${beforeLabel.toLocaleLowerCase("tr")} ${shown.before}` : ""}
            </small>
          </p>
        </div>
      ) : null}
      <footer aria-hidden="true">
        <span>{label(data[0].date)}</span>
        <span>{label(data[Math.floor(data.length / 2)].date)}</span>
        <span>{endLabel}</span>
      </footer>
    </div>
  );
}

export function Bars({ items, empty }) {
  if (!items.length) return <p className="adm-muted">{empty}</p>;
  return (
    <ul className="adm-bars">
      {items.map(([label, count], index) => (
        <li key={label}>
          <span className="adm-truncate">{label}</span>
          <strong>{count}</strong>
          <i style={{ width: `${(count / items[0][1]) * 100}%`, "--n": index }} />
        </li>
      ))}
    </ul>
  );
}
