"use client";

import { useEffect } from "react";

const STEP_MS = 70; // sıralı belirmede iki öğe arası
const MAX_DELAY_MS = 350; // aynı anda giren uzun listelerde son öğe en çok bu kadar bekler

/**
 * [data-reveal] öğelerini görünür alana girince yumuşakça gösterir (yalnız opacity/transform/clip-path).
 * [data-reveal="stagger"] bir listedir: kapsayıcı değil, doğrudan çocukları tek tek izlenir; aynı anda
 * giren çocuklara sırayla gecikme (--d) verilir. Kapsayıcı, ilk çocuğu girince .is-in alır (dikiş çizgisi vb.).
 * Betik çalışmazsa içerik zaten görünür kalır: gizleme yalnızca html.reveal-ready varken uygulanır.
 * Kurulum anında zaten ekranda olan öğeler animasyonsuz gösterilir (hidrasyonda yanıp sönmesin).
 * Sonradan eklenen öğeler (Firestore'dan gelen galeri, süzülen ürünler vb.) MutationObserver ile yakalanır.
 */
export default function RevealOnScroll() {
  useEffect(() => {
    const root = document.documentElement;
    if (!("IntersectionObserver" in window)) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const show = (node, delay) => {
      if (delay) node.style.setProperty("--d", `${delay}ms`);
      node.classList.add("is-in");
      const parent = node.parentElement;
      if (parent?.matches('[data-reveal="stagger"]')) parent.classList.add("is-in");
    };

    const io = new IntersectionObserver(
      (entries) => {
        let order = 0;
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const staggered = entry.target.parentElement?.matches('[data-reveal="stagger"]');
          show(entry.target, staggered ? Math.min(order++ * STEP_MS, MAX_DELAY_MS) : 0);
          io.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    let initial = true;
    const track = (node) => {
      if (node.classList.contains("is-in")) return;
      if (initial) {
        const rect = node.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          node.classList.add("reveal-instant");
          show(node, 0);
          return;
        }
      }
      io.observe(node);
    };

    const targets = (scope) => {
      const list = [];
      const add = (node) => {
        if (node.matches('[data-reveal="stagger"]')) list.push(...node.children);
        else list.push(node);
      };
      if (scope.matches?.("[data-reveal]")) add(scope);
      if (scope.parentElement?.matches('[data-reveal="stagger"]')) list.push(scope);
      scope.querySelectorAll?.("[data-reveal]").forEach(add);
      return list;
    };

    const watch = (scope) => targets(scope).forEach(track);

    watch(document);
    initial = false;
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
