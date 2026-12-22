"use client";

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import { webpSrc } from "@/lib/static-webp";

function captionOf(item) {
  const text = String(item?.title || "").trim();
  return text.length > 2 ? text : "";
}

/**
 * Uygulama galerisi + erişilebilir büyük görüntüleyici.
 * Yerel <dialog>: Esc ile kapanır, odak içeride kalır; ←/→ ile gezilir,
 * kapanınca odak tıklanan görsele döner.
 */
export default function GalleryLightbox({ items, strip = false }) {
  const dialogRef = useRef(null);
  const triggerRefs = useRef([]);
  const [active, setActive] = useState(-1);
  const activeRef = useRef(-1);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  const open = (index) => {
    setActive(index);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  };

  const close = useCallback(() => {
    dialogRef.current?.close();
  }, []);

  const step = useCallback(
    (delta) => setActive((current) => (current < 0 ? current : (current + delta + items.length) % items.length)),
    [items.length]
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const onClose = () => {
      triggerRefs.current[activeRef.current]?.focus();
      setActive(-1);
    };
    const onKey = (event) => {
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };
    dialog.addEventListener("close", onClose);
    dialog.addEventListener("keydown", onKey);
    return () => {
      dialog.removeEventListener("close", onClose);
      dialog.removeEventListener("keydown", onKey);
    };
  }, [step]);

  const current = active >= 0 ? items[active] : null;

  return (
    <>
      <div className={strip ? "gallery-strip" : "gallery-grid"} data-reveal={strip ? undefined : "stagger"}>
        {items.map((item, index) => {
          const caption = captionOf(item);
          const alt = caption || `AKC Oto Kılıf uygulama örneği ${index + 1}`;
          return (
            <figure className="gallery-item" key={item.id || item.imageUrl}>
              <button
                type="button"
                className="gallery-open"
                ref={(node) => {
                  triggerRefs.current[index] = node;
                }}
                onClick={() => open(index)}
                aria-label={`Büyüt: ${alt}`}
              >
                <img src={webpSrc(item.imageUrl)} alt={alt} loading="lazy" decoding="async" width={900} height={675} />
                <span className="gallery-zoom" aria-hidden="true">
                  <Icon name="expand" size={18} />
                </span>
              </button>
              {caption ? (
                <figcaption>
                  {item.tag ? <span>{item.tag}</span> : null}
                  {caption}
                </figcaption>
              ) : null}
            </figure>
          );
        })}
      </div>

      <dialog
        ref={dialogRef}
        className="lightbox"
        aria-label="Uygulama fotoğrafı"
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        {current ? (
          <div className="lightbox-inner">
            <img src={webpSrc(current.imageUrl)} alt={captionOf(current) || `AKC Oto Kılıf uygulama örneği ${active + 1}`} />
            <div className="lightbox-bar">
              <p>
                {captionOf(current) || "Uygulama örneği"}
                <span>
                  {active + 1} / {items.length}
                </span>
              </p>
              <div className="lightbox-nav">
                {items.length > 1 ? (
                  <>
                    <button type="button" onClick={() => step(-1)} aria-label="Önceki fotoğraf">
                      <Icon name="chevronLeft" size={22} />
                    </button>
                    <button type="button" onClick={() => step(1)} aria-label="Sonraki fotoğraf">
                      <Icon name="chevron" size={22} />
                    </button>
                  </>
                ) : null}
                <button type="button" onClick={close} aria-label="Kapat" autoFocus>
                  <Icon name="close" size={22} />
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
