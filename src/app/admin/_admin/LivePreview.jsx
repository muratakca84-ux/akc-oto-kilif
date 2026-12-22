"use client";

import { useEffect, useRef, useState } from "react";
import { PREVIEW_MESSAGE } from "@/lib/use-preview-settings";
import { draftToSettings } from "./admin.helpers";

const SIZES = { phone: [390, 780], desktop: [1280, 860] };

/** Sitenin kendisi çerçevede açılır; kaydedilmemiş taslak postMessage ile gönderilir. */
export default function LivePreview({ draft, anchor = "" }) {
  const frameRef = useRef(null);
  const boxRef = useRef(null);
  const [device, setDevice] = useState("phone");
  const [ready, setReady] = useState(false);
  const [width, setWidth] = useState(0);
  const [w, h] = SIZES[device];
  const scale = width ? Math.min(1, width / w) : 1;

  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin === window.location.origin && event.source === frameRef.current?.contentWindow && event.data?.type === PREVIEW_MESSAGE) setReady(true);
    };
    window.addEventListener("message", onMessage);
    const sizes = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    sizes.observe(boxRef.current);
    return () => {
      window.removeEventListener("message", onMessage);
      sizes.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    const timer = setTimeout(() => {
      const settings = JSON.parse(JSON.stringify(draftToSettings(draft)));
      frameRef.current?.contentWindow?.postMessage({ type: PREVIEW_MESSAGE, settings }, window.location.origin);
    }, 150);
    return () => clearTimeout(timer);
  }, [draft, ready]);

  useEffect(() => {
    if (!ready || !anchor) return undefined;
    const timer = setTimeout(() => frameRef.current?.contentWindow?.postMessage({ type: PREVIEW_MESSAGE, section: anchor }, window.location.origin), 260);
    return () => clearTimeout(timer);
  }, [anchor, ready, device]);

  return (
    <aside className="adm-preview">
      <header>
        <strong>Canlı önizleme</strong>
        <div className="adm-segment" role="group" aria-label="Önizleme boyutu">
          {[
            ["phone", "Telefon"],
            ["desktop", "Bilgisayar"],
          ].map(([key, label]) => (
            <button key={key} type="button" aria-pressed={device === key} className={device === key ? "is-active" : ""} onClick={() => setDevice(key)}>
              {label}
            </button>
          ))}
        </div>
      </header>
      <div className="adm-preview-box" ref={boxRef} style={{ height: h * scale }}>
        <iframe ref={frameRef} src="/?onizleme=1" title="Ana sayfa önizlemesi" style={{ width: w, height: h, transform: `scale(${scale})`, left: `max(0px, calc((100% - ${w * scale}px) / 2))` }} />
      </div>
      <p className="adm-hint">Kaydetmeden önce yalnız siz görürsünüz.</p>
    </aside>
  );
}
