// Emülatöre deneme yöneticisi ekler: node tools/emu/tohum.mjs
const AUTH = "http://127.0.0.1:9995/identitytoolkit.googleapis.com/v1/accounts";
const body = JSON.stringify({ email: "admin@test.local", password: "Test12345!", returnSecureToken: true });
const call = (action) => fetch(`${AUTH}:${action}?key=x`, { method: "POST", headers: { "content-type": "application/json" }, body }).then((r) => r.json());
const user = (await call("signUp")).localId || (await call("signInWithPassword")).localId;
const response = await fetch(`http://127.0.0.1:8980/v1/projects/demo-akc/databases/(default)/documents/admins/${user}`, {
  method: "PATCH",
  headers: { authorization: "Bearer owner", "content-type": "application/json" },
  body: JSON.stringify({ fields: { role: { stringValue: "owner" }, isActive: { booleanValue: true } } }),
});
console.log(response.ok ? "Yönetici hazır: admin@test.local / Test12345!" : `Hata ${response.status}`);
