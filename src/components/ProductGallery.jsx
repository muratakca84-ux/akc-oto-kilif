"use client";

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import { webpSrc } from "@/lib/static-webp";

/** Ürün fotoğrafları: kaydırılabilir sahne, küçük resimler ve tam ekran görüntüleyici. */
export default function ProductGallery({ images, title }) {
  const trackRef = useRef(null);
  const dialogRef = useRef(null);
  const [active, setActive] = useState(0);
  const many = images.length > 1;
  const altOf = (index) => (index === 0 ? title : `${title}, ${index + 1}. fotoğraf`);

  const go = useCallback((index, behavior = "smooth") => {
    const track = trackRef.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track?.scrollTo({ left: track.clientWidth * index, behavior: calm ? "auto" : behavior });
    setActive(index);
  }, []);

  const step = useCallback((delta) => go((active + delta + images.length) % images.length), [active, go, images.length]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    let timer = 0;
    // Kaydırma durunca etkin fotoğrafı belirle.
    const onScroll = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setActive(Math.round(track.scrollLeft / track.clientWidth)), 90);
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      track.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className="product-detail-media">
      <div className="pg-stage">
        <div className="pg-track" ref={trackRef}>
          {images.map((image, index) => (
            <button type="button" key={image.url} className="pg-slide" tabIndex={index === active ? 0 : -1} onClick={() => dialogRef.current?.showModal()} aria-label={`Büyüt: ${altOf(index)}`}>
              <img src={webpSrc(image.url)} alt={altOf(index)} width={1200} height={900} loading={index === 0 ? "eager" : "lazy"} fetchPriority={index === 0 ? "high" : "auto"} />
            </button>
          ))}
        </div>
        {many ? (
          <>
            <button type="button" className="pg-arrow pg-arrow--prev" onClick={() => step(-1)} aria-label="Önceki fotoğraf">
              <Icon name="chevronLeft" size={22} />
            </button>
            <button type="button" className="pg-arrow pg-arrow--next" onClick={() => step(1)} aria-label="Sonraki fotoğraf">
              <Icon name="chevron" size={22} />
            </button>
            <span className="pg-count" aria-live="polite">
              {active + 1} / {images.length}
            </span>
          </>
        ) : null}
      </div>

      {many ? (
        <div className="pg-thumbs">
          {images.map((image, index) => (
            <button type="button" key={image.url} className={index === active ? "is-active" : ""} aria-current={index === active} aria-label={`${index + 1}. fotoğrafı göster`} onClick={() => go(index)}>
              <img src={webpSrc(image.thumb)} alt="" loading="lazy" width={160} height={120} />
            </button>
          ))}
        </div>
      ) : null}

      <dialog
        ref={dialogRef}
        className="lightbox"
        aria-label={`${title} fotoğrafları`}
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        onKeyDown={(event) => {
          if (many && event.key === "ArrowRight") step(1);
          if (many && event.key === "ArrowLeft") step(-1);
        }}
      >
        <div className="lightbox-inner">
          <img src={webpSrc(images[active]?.url)} alt={altOf(active)} loading="lazy" />
          <div className="lightbox-bar">
            <p>
              {title}
              <span>{active + 1} / {images.length}</span>
            </p>
            <div className="lightbox-nav">
              {many ? (
                <>
                  <button type="button" onClick={() => step(-1)} aria-label="Önceki fotoğraf"><Icon name="chevronLeft" size={22} /></button>
                  <button type="button" onClick={() => step(1)} aria-label="Sonraki fotoğraf"><Icon name="chevron" size={22} /></button>
                </>
              ) : null}
              <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Kapat"><Icon name="close" size={22} /></button>
            </div>
          </div>
        </div>
      </dialog>
    </div>
  );
}
