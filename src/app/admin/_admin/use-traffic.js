"use client";

import { useEffect, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

async function load(search) {
  const token = await auth.currentUser?.getIdToken();
  const response = await fetch(`/api/analitik?${search}`, { headers: { authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`analitik ${response.status}`);
  return response.json();
}

/**
 * Ziyaret kayıtları, canlı. İlk istekte dönemi, sonra yalnız yenileri alır; sekme gizliyken sormaz.
 * status: loading | live | offline (son veriler duruyor, yeniden deneniyor) | direct (sunucu yok, Firestore'dan) | failed
 */
export function useTraffic({ days, every = 8000 }) {
  const [state, setState] = useState({ events: [], live: [], status: "loading", days: 0, truncated: false });

  useEffect(() => {
    let stopped = false;
    let timer = 0;
    let since = 0;
    let busy = false;
    let unsubscribe = null;

    function listenDirect() {
      const from = new Date();
      from.setHours(0, 0, 0, 0);
      from.setDate(from.getDate() - days);
      unsubscribe = onSnapshot(
        query(collection(db, "analyticsEvents"), where("createdAt", ">=", from), orderBy("createdAt", "desc"), limit(3000)),
        (snapshot) =>
          setState({
            events: snapshot.docs.map((item) => {
              const data = item.data({ serverTimestamps: "estimate" });
              return { ...data, id: item.id, createdAt: data.createdAt.toMillis() };
            }),
            live: [],
            status: "direct",
            days,
            truncated: snapshot.size === 3000,
          }),
        () => setState((current) => ({ ...current, status: "failed" }))
      );
    }

    async function tick() {
      if (busy || stopped) return;
      clearTimeout(timer);
      if (document.hidden && since) return;
      busy = true;
      let wait = every;
      try {
        const data = await load(since ? `sonra=${since}` : `gun=${days}`);
        if (stopped) return;
        const first = !since;
        // Saatler arası küçük farkta olay kaçmasın: üç saniye geriden sor, tekrarları kimlikle ele.
        since = data.now - 3000;
        setState((current) => {
          const known = first ? new Set() : new Set(current.events.map((item) => item.id));
          const fresh = data.events.filter((item) => !known.has(item.id));
          return {
            events: first ? data.events : fresh.length ? [...fresh, ...current.events].sort((a, b) => b.createdAt - a.createdAt) : current.events,
            live: data.live,
            status: "live",
            days: first ? days : current.days,
            truncated: first ? data.truncated : current.truncated,
          };
        });
      } catch {
        if (stopped) return;
        if (!since && navigator.onLine) {
          listenDirect();
          return;
        }
        wait = 15000;
        setState((current) => ({ ...current, live: [], status: current.days ? "offline" : "failed" }));
      } finally {
        busy = false;
      }
      if (!stopped) timer = setTimeout(tick, wait);
    }

    const wake = () => !document.hidden && !unsubscribe && tick();
    tick();
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    return () => {
      stopped = true;
      clearTimeout(timer);
      unsubscribe?.();
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
    };
  }, [days, every]);

  return state;
}
