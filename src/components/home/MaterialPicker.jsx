"use client";

import { useId, useState } from "react";
import Icon from "@/components/Icon";
import { trackEvent } from "@/lib/analytics";
import { SITE_FALLBACK } from "@/lib/site-config";

function validList(value, fallback, keys) {
  const list = Array.isArray(value) ? value.filter((item) => item && keys.every((key) => item[key])) : [];
  return list.length ? list : fallback;
}

/** Seçilen malzeme ve renklerle çizilen önden koltuk görünümü (temsili). */
function SeatPreview({ combo, texture }) {
  const uid = useId().replace(/:/g, "");
  const pattern = `tex-${uid}`;
  const backMask = `stitch-back-${uid}`;
  const seatMask = `stitch-seat-${uid}`;
  const showChannels = texture === "leather";
  const overlay =
    texture === "fabric" ? `url(#${pattern})` : texture === "suede" ? "rgba(255,255,255,0.05)" : "transparent";

  return (
    <svg className="seat-preview" viewBox="0 0 320 400" role="img" aria-label={`Koltuk önizlemesi: ${combo.name}`}>
      <defs>
        <pattern id={pattern} width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 6 6 0M-1 1 1-1M5 7 7 5" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
        </pattern>
        {/* Dikiş çizimi: maske yolu stroke-dashoffset ile ilerler (globals.css .stitch-draw); kesik dikiş aynen kalır. */}
        <mask id={backMask} maskUnits="userSpaceOnUse" x="0" y="0" width="320" height="400">
          <path className="stitch-draw" d="M112 112h96l6.5 152H105.5Z" pathLength="1" fill="none" stroke="#fff" strokeWidth="6" />
        </mask>
        <mask id={seatMask} maskUnits="userSpaceOnUse" x="0" y="0" width="320" height="400">
          <path className="stitch-draw" d="M100 282h120l9 88H91Z" pathLength="1" fill="none" stroke="#fff" strokeWidth="6" />
        </mask>
      </defs>

      {/* Başlık */}
      <rect className="seat-body" x="112" y="12" width="96" height="62" rx="22" fill={combo.body} />
      <rect x="126" y="24" width="68" height="38" rx="14" fill={combo.insert} />
      <rect x="126" y="24" width="68" height="38" rx="14" fill={overlay} />
      <rect x="132" y="74" width="8" height="22" rx="3" fill="#8b8f94" />
      <rect x="180" y="74" width="8" height="22" rx="3" fill="#8b8f94" />

      {/* Sırtlık */}
      <path className="seat-body" d="M78 104c0-10 8-16 18-16h128c10 0 18 6 18 16l10 166H68Z" fill={combo.body} />
      <path d="M116 112h88l6 150H110Z" fill={combo.insert} />
      <path d="M116 112h88l6 150H110Z" fill={overlay} />
      {showChannels
        ? [134, 152, 170, 188].map((x) => (
            <line key={x} x1={x} y1="116" x2={x + (x - 160) * 0.04} y2="258" stroke="rgba(0,0,0,0.28)" strokeWidth="2" />
          ))
        : null}
      <path
        d="M112 112h96l6.5 152H105.5Z"
        fill="none"
        stroke={combo.stitch}
        strokeWidth="1.6"
        strokeDasharray="5 4"
        className="seat-stitch"
        mask={`url(#${backMask})`}
      />

      {/* Oturak */}
      <path className="seat-body" d="M60 282c0-8 6-12 14-12h172c8 0 14 4 14 12l12 78c2 14-6 24-20 24H68c-14 0-22-10-20-24Z" fill={combo.body} />
      <path d="M104 284h112l8 82H96Z" fill={combo.insert} />
      <path d="M104 284h112l8 82H96Z" fill={overlay} />
      <path
        d="M100 282h120l9 88H91Z"
        fill="none"
        stroke={combo.stitch}
        strokeWidth="1.6"
        strokeDasharray="5 4"
        className="seat-stitch"
        mask={`url(#${seatMask})`}
      />
    </svg>
  );
}

/**
 * Malzeme ve renk seçici. Seçim, teklif formunun mesajına eklenir (onChoose).
 * Seçenekler settings/site → fabricOptions / colorCombos alanlarından gelir.
 */
export default function MaterialPicker({ settings, onChoose }) {
  const fabrics = validList(settings.fabricOptions, SITE_FALLBACK.fabricOptions, ["id", "name"]);
  const combos = validList(settings.colorCombos, SITE_FALLBACK.colorCombos, ["id", "name", "body", "insert", "stitch"]);
  const [fabricId, setFabricId] = useState(fabrics[0].id);
  const [comboId, setComboId] = useState(combos[0].id);

  const fabric = fabrics.find((item) => item.id === fabricId) || fabrics[0];
  const combo = combos.find((item) => item.id === comboId) || combos[0];

  function choose() {
    trackEvent("material_pick", { material: fabric.name, color: combo.name });
    onChoose?.(`Malzeme: ${fabric.name}\nRenk: ${combo.name}`);
  }

  return (
    <div className="picker">
      <div className="picker-stage" data-reveal>
        <SeatPreview combo={combo} texture={fabric.texture} />
        <p className="picker-caption">
          <strong>{fabric.name}</strong>
          <span>{combo.name}</span>
        </p>
      </div>

      <div className="picker-controls" data-reveal>
        <fieldset className="picker-group">
          <legend>Malzeme</legend>
          <div className="picker-fabrics">
            {fabrics.map((item) => (
              <label key={item.id} className={`picker-fabric ${item.id === fabric.id ? "is-active" : ""}`}>
                <input
                  type="radio"
                  name="fabric"
                  value={item.id}
                  checked={item.id === fabric.id}
                  onChange={() => setFabricId(item.id)}
                />
                <span>{item.name}</span>
              </label>
            ))}
          </div>
          <p className="picker-text">{fabric.text}</p>
          {Array.isArray(fabric.traits) && fabric.traits.length ? (
            <ul className="picker-traits">
              {fabric.traits.map((trait) => (
                <li key={trait}>
                  <Icon name="check" size={16} /> {trait}
                </li>
              ))}
            </ul>
          ) : null}
        </fieldset>

        <fieldset className="picker-group">
          <legend>Renk kombinasyonu</legend>
          <div className="picker-swatches">
            {combos.map((item) => (
              <label key={item.id} className={`swatch ${item.id === combo.id ? "is-active" : ""}`} title={item.name}>
                <input
                  type="radio"
                  name="color"
                  value={item.id}
                  checked={item.id === combo.id}
                  onChange={() => setComboId(item.id)}
                />
                <span className="swatch-chip" aria-hidden="true">
                  <span style={{ background: item.body }} />
                  <span style={{ background: item.insert }} />
                  <i style={{ borderColor: item.stitch }} />
                </span>
                <span className="swatch-name">{item.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="picker-actions">
          <a className="btn btn-primary" href="#iletisim" onClick={choose}>
            Bu seçimle teklif isteyin <Icon name="arrow" size={18} />
          </a>
          <p className="picker-note">{settings.fabricsNote || SITE_FALLBACK.fabricsNote}</p>
        </div>
      </div>
    </div>
  );
}
