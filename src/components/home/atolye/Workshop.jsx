"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import MaterialControls, { SeatPreview, useMaterialChoice } from "@/components/home/MaterialPicker";

const REDUCED = "(prefers-reduced-motion: reduce)";

function bodyTextureOf(fabric) {
  return /filo/i.test(`${fabric.id} ${fabric.name}`) ? "fabric" : "leather";
}

/**
 * Atölye sahnesi: sabit duran 3D koltuk, yanından geçen süreç adımlarıyla birlikte giyinir;
 * sonda aynı koltukta malzeme ve renk denenir. three.js yalnızca bölüme yaklaşınca yüklenir.
 * WebGL yoksa çizim (SVG) koltuk gösterilir; metinlerin tamamı sunucu HTML'indedir.
 */
export default function Workshop({ settings, steps, onChoose }) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const stepsRef = useRef(null);
  const labelRefs = useRef([]);
  const seatRef = useRef(null);
  const [mode, setMode] = useState("idle"); // idle | ready | flat
  const [active, setActive] = useState(0);
  const choice = useMaterialChoice(settings);
  const { fabric, combo } = choice;
  const lookRef = useRef(null);

  useEffect(() => {
    lookRef.current = { ...combo, texture: fabric.texture || "leather", bodyTexture: bodyTextureOf(fabric) };
    seatRef.current?.setLook(lookRef.current);
  }, [combo, fabric]);

  useEffect(() => {
    const stage = stageRef.current;
    const list = stepsRef.current;
    if (!stage || !list) return undefined;
    const reduced = window.matchMedia(REDUCED);
    let cancelled = false;
    let seat = null;
    let queued = 0;

    const measure = () => {
      queued = 0;
      const rect = list.getBoundingClientRect();
      const stageRect = stage.getBoundingClientRect();
      const stacked = stageRect.width > window.innerWidth * 0.8;
      // Okuma çizgisi: masaüstünde ekranın ortası, telefonda sahnenin altındaki alanın ortası.
      const line = stacked ? (stageRect.bottom + window.innerHeight) / 2 : window.innerHeight * 0.52;
      const progress = Math.min(1, Math.max(0, (line - rect.top) / rect.height));
      setActive(Math.min(list.children.length - 1, Math.floor(progress * list.children.length)));
      seat?.setProgress(reduced.matches ? 1 : progress, reduced.matches);
    };
    const onScroll = () => {
      if (!queued) queued = requestAnimationFrame(measure);
    };

    const start = async () => {
      try {
        const { createSeat } = await import("./seat3d");
        if (cancelled) return;
        seat = createSeat(canvasRef.current, {
          onLabels: (labels) =>
            labels.forEach((label, index) => {
              const node = labelRefs.current[index];
              if (!node) return;
              node.textContent = label.text;
              node.style.opacity = label.opacity;
              node.style.transform = `translate(${label.x.toFixed(1)}px, ${label.y.toFixed(1)}px) translate(-50%, -50%)`;
            }),
        });
        seatRef.current = seat;
        if (lookRef.current) seat.setLook(lookRef.current);
        seat.resize(stage.clientWidth, stage.clientHeight);
        measure();
        seat.setActive(true);
        setMode("ready");
      } catch {
        if (!cancelled) setMode("flat");
      }
    };

    const loader = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        loader.disconnect();
        start();
      },
      { rootMargin: "900px 0px" }
    );
    loader.observe(stage);
    const visibility = new IntersectionObserver(([entry]) => seat?.setActive(entry.isIntersecting), { rootMargin: "80px 0px" });
    visibility.observe(stage);
    const sizes = new ResizeObserver(() => {
      seat?.resize(stage.clientWidth, stage.clientHeight);
      onScroll();
    });
    sizes.observe(stage);
    window.addEventListener("scroll", onScroll, { passive: true });
    measure();

    return () => {
      cancelled = true;
      loader.disconnect();
      visibility.disconnect();
      sizes.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(queued);
      seat?.dispose();
      seatRef.current = null;
    };
  }, [steps.length]);

  // Sürükleyerek döndürme; dikey kaydırma sayfada kalır (touch-action: pan-y).
  const drag = useRef(null);
  const onPointerDown = (event) => {
    drag.current = event.clientX;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const onPointerMove = (event) => {
    if (drag.current === null) return;
    seatRef.current?.spinBy((event.clientX - drag.current) * 0.009);
    drag.current = event.clientX;
  };
  const onPointerEnd = () => {
    drag.current = null;
  };

  return (
    <section id="surec" className="workshop">
      <div className="container workshop-grid">
        <div
          className={`workshop-stage is-${mode}`}
          ref={stageRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
          {mode === "flat" ? (
            <SeatPreview combo={combo} texture={fabric.texture} />
          ) : (
            <canvas ref={canvasRef} role="img" aria-label={`3D koltuk: ${fabric.name}, ${combo.name}`} />
          )}
          <div className="workshop-labels" aria-hidden="true">
            {[0, 1, 2].map((index) => (
              <span
                key={index}
                ref={(node) => {
                  labelRefs.current[index] = node;
                }}
              />
            ))}
          </div>
          {mode === "ready" ? (
            <p className="workshop-hint">
              <Icon name="rotate" size={16} /> Sürükleyip döndürün
            </p>
          ) : null}
        </div>

        <div className="workshop-copy">
          <header className="workshop-head">
            <p className="eyebrow">{settings.processEyebrow}</p>
            <h2>{settings.processTitle}</h2>
            <p>{settings.processText}</p>
          </header>
          <ol className="workshop-steps" ref={stepsRef}>
            {steps.map((step, index) => (
              <li key={step} className={index === active ? "is-active" : ""}>
                <p>{step}</p>
              </li>
            ))}
          </ol>
          <div className="workshop-picker" id="malzeme">
            <header>
              <p className="eyebrow">{settings.fabricsEyebrow}</p>
              <h2>{settings.fabricsTitle}</h2>
              <p>{settings.fabricsText}</p>
            </header>
            <MaterialControls settings={settings} choice={choice} onChoose={onChoose} />
          </div>
        </div>
      </div>
    </section>
  );
}
