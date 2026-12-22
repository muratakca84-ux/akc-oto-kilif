import { initializeApp, getApp, getApps } from "firebase/app";
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { connectStorageEmulator, getStorage } from "firebase/storage";

// Yalnız yerel deneme (tools/emu): canlı veriye dokunmadan emülatörle çalışır.
const EMULATOR = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1";

const firebaseConfig = {
  apiKey: "AIzaSyDwp3mEUB1tlX0sBD5Wreq1GTmlvvC6Alc",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "akc-oto-kilif.firebaseapp.com",
  projectId: EMULATOR ? "demo-akc" : "akc-oto-kilif",
  storageBucket: "akc-oto-kilif.firebasestorage.app",
  messagingSenderId: "308242183206",
  appId: "1:308242183206:web:a83b8d4735b9b2808a62e7",
  measurementId: "G-WHQEYLEVQQ",
};

const isNew = !getApps().length;

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

if (EMULATOR && isNew) {
  connectAuthEmulator(auth, "http://127.0.0.1:9995", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8980);
  connectStorageEmulator(storage, "127.0.0.1", 9895);
}

export const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
  prompt: "select_account",
});