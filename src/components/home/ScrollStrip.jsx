"use client";

import { useEffect, useRef } from "react";

/**
 * Dikey kaydırmayla yatay ilerleyen şerit (geniş ekran, fare). Telefonda ve "hareketi azalt" açıkken
 * parmakla kaydırılan normal şerittir. İçerik ekrana sığıyorsa sabitleme yapılmaz.
 */
export default function ScrollStrip({ head, children, count }) {
  const outerRef = useRef(null);
  const trackRef = useRef(null);
  const barRef = useRef(null);

  useEffect(() => {
    const outer = outerRef.current;
    const track = trackRef.current;
    if (!outer || !track) return undefined;
    const wide = window.matchMedia("(min-width: 981px) and (prefers-reduced-motion: no-preference)");
    let distance = 0;
    let queued = 0;

    const move = () => {
      queued = 0;
      if (!distance) return;
      const progress = Math.min(1, Math.max(0, -outer.getBoundingClientRect().top / distance));
      track.style.transform = `translate3d(${-progress * distance}px, 0, 0)`;
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
    };
    const onScroll = () => {
      if (!queued) queued = requestAnimationFrame(move);
    };
    const layout = () => {
      track.style.transform = "";
      const overflow = track.scrollWidth - document.documentElement.clientWidth;
      distance = wide.matches && overflow > 80 ? overflow : 0;
      outer.classList.toggle("is-pinned", distance > 0);
      outer.style.height = distance ? `calc(100svh + ${distance}px)` : "";
      move();
    };
    // Klavyeyle gezinirken odaklanan görsel ekrana gelsin.
    const onFocus = (event) => {
      if (!distance) return;
      const item = event.target.closest("figure");
      if (!item) return;
      const wanted = Math.min(distance, Math.max(0, item.offsetLeft - (window.innerWidth - item.offsetWidth) / 2));
      outer.firstElementChild.scrollLeft = 0;
      window.scrollTo({ top: window.scrollY + outer.getBoundingClientRect().top + wanted });
    };

    layout();
    const sizes = new ResizeObserver(layout);
    sizes.observe(document.documentElement);
    sizes.observe(track.firstElementChild || track);
    wide.addEventListener("change", layout);
    window.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("focusin", onFocus);
    return () => {
      sizes.disconnect();
      wide.removeEventListener("change", layout);
      window.removeEventListener("scroll", onScroll);
      track.removeEventListener("focusin", onFocus);
      cancelAnimationFrame(queued);
    };
  }, [count]);

  return (
    <div className="strip" ref={outerRef}>
      <div className="strip-pin">
        <div className="container">{head}</div>
        <div className="strip-track" ref={trackRef}>
          {children}
        </div>
        <div className="container strip-bar" aria-hidden="true">
          <i ref={barRef} />
        </div>
      </div>
    </div>
  );
}
