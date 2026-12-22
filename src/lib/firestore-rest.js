/** Sunucunun Firestore REST adresi. Yerel denemede emülatöre gider (tools/emu). */
const EMULATOR = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1";
const PROJECT_ID = EMULATOR ? "demo-akc" : "akc-oto-kilif";

export const DOCS_URL = `${EMULATOR ? "http://127.0.0.1:8980" : "https://firestore.googleapis.com"}/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
