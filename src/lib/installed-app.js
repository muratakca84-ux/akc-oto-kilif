import { browserLocalPersistence, browserSessionPersistence } from "firebase/auth";

/** Sayfa ana ekrandan (uygulama gibi) mı açıldı? */
export function isInstalledApp() {
  if (typeof window === "undefined") return false;
  return window.navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
}

/** Tarayıcıda oturum pencereyle kapanır (ortak bilgisayar); ana ekran uygulamasında açık kalır. */
export const loginPersistence = () => (isInstalledApp() ? browserLocalPersistence : browserSessionPersistence);
