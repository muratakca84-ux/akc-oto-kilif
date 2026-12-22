"use client";

import { useEffect, useRef, useState } from "react";
import { isReduced } from "./live-hooks";

const DRESS_MS = 5200;

/**
 * Sitedeki 3D koltuğun panel sahnesi: sağa sola yavaşça döner, "play" değişince baştan giyinir.
 * WebGL yoksa alan boş kalır; üstündeki bilgiler yine okunur.
 */
export default function SeatStage({ look, play = 0, className = "" }) {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const seatRef = useRef(null);
  const lookRef = useRef(look);
  const playRef = useRef(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    lookRef.current = look;
    seatRef.current?.setLook(look);
  }, [look]);

  useEffect(() => {
    playRef.current = performance.now();
  }, [play]);

  useEffect(() => {
    const box = boxRef.current;
    let seat = null;
    let raf = 0;
    let last = 0;
    let turned = 0;
    let cancelled = false;
    let visible = true;
    const still = isReduced();

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      // 30 kare yeterli; mağaza ekranında saatlerce açık kalır.
      if (now - last < 32 || !visible || document.hidden) return;
      last = now;
      const t = Math.min(1, (now - playRef.current) / DRESS_MS);
      seat.setProgress(0.3 + 0.7 * (1 - (1 - t) ** 2));
      // Tam tur yerine salınım: kılıfın ön yüzü hep görünsün.
      const angle = -0.45 + 0.6 * Math.sin(now / 4200);
      seat.spinBy(angle - turned);
      turned = angle;
    };

    import("@/components/home/atolye/seat3d")
      .then(({ createSeat }) => {
        if (cancelled) return;
        seat = createSeat(canvasRef.current);
        seatRef.current = seat;
        seat.setLook(lookRef.current);
        seat.resize(box.clientWidth, box.clientHeight);
        seat.setProgress(still ? 1 : 0.3, true);
        seat.setActive(true);
        setReady(true);
        playRef.current = performance.now();
        if (!still) raf = requestAnimationFrame(loop);
      })
      .catch(() => undefined);

    const sizes = new ResizeObserver(() => seat?.resize(box.clientWidth, box.clientHeight));
    sizes.observe(box);
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      seat?.setActive(visible);
    });
    watcher.observe(box);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      sizes.disconnect();
      watcher.disconnect();
      seat?.dispose();
      seatRef.current = null;
    };
  }, []);

  return (
    <div ref={boxRef} className={`adm-seat ${ready ? "is-ready" : ""} ${className}`} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
