"use client";

import { HOME_SECTIONS, resolveLayout } from "@/lib/home-layout";
import AdminIcon from "./AdminIcon";
import { Card } from "./AdminUI";

/** Ana sayfa bölümlerinin sırası ve görünürlüğü. */
export default function LayoutEditor({ value, onChange, onFocusSection }) {
  const list = resolveLayout(value);
  const info = new Map(HOME_SECTIONS.map((item) => [item.id, item]));

  function move(index, step) {
    const next = [...list];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    onChange(next);
    onFocusSection(next[index + step].id);
  }

  return (
    <Card
      title="Sayfa düzeni"
      description="Giriş alanı hep en üstte kalır. Altındaki bölümleri sıralayın, istemediğinizi kapatın."
      actions={
        <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => onChange([])}>
          Varsayılana dön
        </button>
      }
    >
      <ol className="adm-layout">
        {list.map((item, index) => {
          const { label, note, locked } = info.get(item.id);
          return (
            <li key={item.id} className={item.on ? "" : "is-off"}>
              <label className="adm-toggle">
                <input
                  type="checkbox"
                  checked={item.on}
                  disabled={locked}
                  onChange={(event) => onChange(list.map((entry) => (entry.id === item.id ? { ...entry, on: event.target.checked } : entry)))}
                />
                <span className="adm-toggle-track" aria-hidden="true" />
                <span className="adm-toggle-text">
                  <strong>{label}</strong>
                  <small>{note}</small>
                </span>
              </label>
              <button type="button" className="adm-icon-btn is-up" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`${label}: yukarı taşı`}>
                <AdminIcon name="arrow" />
              </button>
              <button type="button" className="adm-icon-btn is-down" disabled={index === list.length - 1} onClick={() => move(index, 1)} aria-label={`${label}: aşağı taşı`}>
                <AdminIcon name="arrow" />
              </button>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
