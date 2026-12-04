"use client";

import { useEffect } from "react";

/**
 * [data-reveal] öğelerini görünür alana girince yumuşakça gösterir (yalnız opacity/transform).
 * Betik çalışmazsa içerik zaten görünür kalır: gizleme yalnızca html.reveal-ready varken uygulanır.
 * Sonradan eklenen öğeler (Firestore'dan gelen galeri vb.) MutationObserver ile yakalanır.
 */
export default function RevealOnScroll() {
  useEffect(() => {
    const root = document.documentElement;
    if (!("IntersectionObserver" in window)) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    const watch = (scope) => {
      scope.querySelectorAll?.("[data-reveal]:not(.is-in)").forEach((node) => io.observe(node));
      if (scope.matches?.("[data-reveal]:not(.is-in)")) io.observe(scope);
    };

    watch(document);
    root.classList.add("reveal-ready");

    const mo = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => node.nodeType === 1 && watch(node)));
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      root.classList.remove("reveal-ready");
    };
  }, []);

  return null;
}
