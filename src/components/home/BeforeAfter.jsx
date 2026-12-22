"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import Icon from "@/components/Icon";

/** Önce/sonra karşılaştırması. Yalnız panelde iki fotoğrafı da yüklenmiş işler gösterilir. */
export default function BeforeAfter({ items }) {
  const [index, setIndex] = useState(0);
  const [split, setSplit] = useState(50);
  if (!items.length) return null;
  const item = items[Math.min(index, items.length - 1)];

  return (
    <section id="once-sonra" className="section">
      <div className="container">
        <header className="section-head section-head--row" data-reveal>
          <h2>Önceki hali, sonraki hali.</h2>
          <p>Çizgiyi sürükleyin; aynı koltuğun kılıftan önceki ve sonraki halini görün.</p>
        </header>
        <div className="compare" style={{ "--split": `${split}%` }}>
          <img src={item.imageUrl} alt={`${item.title}, sonra`} loading="lazy" width={1400} height={875} />
          <img className="compare-before" src={item.beforeUrl} alt={`${item.title}, önce`} loading="lazy" width={1400} height={875} />
          <span className="compare-tag compare-tag--before">Önce</span>
          <span className="compare-tag compare-tag--after">Sonra</span>
          <i className="compare-line" aria-hidden="true">
            <Icon name="drag" size={22} />
          </i>
          <input
            type="range"
            min="0"
            max="100"
            value={split}
            onChange={(event) => setSplit(Number(event.target.value))}
            aria-label="Önce ve sonra arasında kaydırın"
          />
        </div>
        <div className="compare-foot">
          <p>{item.title}</p>
          {items.length > 1 ? (
            <div className="compare-picks">
              {items.map((entry, i) => (
                <button
                  key={entry.id}
                  type="button"
                  className={i === index ? "is-active" : ""}
                  aria-label={`${entry.title} işini göster`}
                  aria-pressed={i === index}
                  onClick={() => {
                    setIndex(i);
                    setSplit(50);
                  }}
                >
                  <img src={entry.imageUrl} alt="" loading="lazy" width={96} height={64} />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
