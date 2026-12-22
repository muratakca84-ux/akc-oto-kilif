#!/usr/bin/env node
/**
 * Toplu ürün paketini denetler ve panele tek dosya olarak yüklenecek ZIP'i hazırlar.
 * Hiçbir şeyi siteye yazmaz.
 *
 *   node tools/toplu-urun.mjs <klasör>            denetle + <klasör>/yuklemeye-hazir.zip
 *   node tools/toplu-urun.mjs <klasör> --denetle  yalnız denetle
 *   node tools/toplu-urun.mjs --sablon <dosya>    boş şablonu yaz
 *
 * Klasörde bir .xlsx ve fotoğraflar (alt klasörler dahil) bulunmalı. HEIC, macOS'ta JPG'ye çevrilir.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import ExcelJS from "exceljs";
import JSZip from "jszip";
import { placeImages, readProductRows } from "../src/lib/bulk/parse.js";
import { buildWorkbook } from "../src/lib/bulk/template.js";
import { VEHICLE_BRANDS } from "../src/lib/vehicle-brands.js";

const args = process.argv.slice(2);
const OUTPUT = "yuklemeye-hazir.zip";
const fail = (text) => {
  console.error(text);
  process.exit(1);
};

if (args[0] === "--sablon") {
  if (!args[1]) fail("Dosya adı verin: --sablon sablon.xlsx");
  await buildWorkbook(ExcelJS, { brands: VEHICLE_BRANDS }).xlsx.writeFile(args[1]);
  console.log(`Şablon yazıldı: ${args[1]}`);
  process.exit(0);
}

const folder = args.find((item) => !item.startsWith("--"));
if (!folder || !fs.existsSync(folder)) fail("Kullanım: node tools/toplu-urun.mjs <klasör> [--denetle]");

const entries = fs
  .readdirSync(folder, { recursive: true, withFileTypes: true })
  .filter((item) => item.isFile() && !/^(\.|~\$)/.test(item.name) && !item.parentPath.includes("__MACOSX"))
  .map((item) => path.join(item.parentPath, item.name));
const sheets = entries.filter((file) => /\.xlsx$/i.test(file));
if (sheets.length !== 1) fail(`Klasörde tam bir .xlsx olmalı, ${sheets.length} tane var.`);

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "akc-toplu-"));
const photos = entries
  .filter((file) => /\.(jpe?g|png|webp|heic|heif)$/i.test(file))
  .map((file) => {
    if (!/\.hei[cf]$/i.test(file)) return { name: path.basename(file), path: file };
    const name = path.basename(file).replace(/\.hei[cf]$/i, ".jpg");
    const target = path.join(temp, name);
    execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "90", file, "--out", target], { stdio: "ignore" });
    return { name, path: target };
  });

const workbook = new ExcelJS.Workbook();
await workbook.xlsx.readFile(sheets[0]);
const parsed = readProductRows(workbook);
if (parsed.error) fail(parsed.error);
const { rows, unused, duplicates } = placeImages(parsed.rows, photos);

for (const row of rows) {
  const photosText = row.images.map((item) => item.file?.name || "bağlantı").join(", ") || "FOTOĞRAF YOK";
  console.log(`${row.errors.length ? "✗" : "✓"} satır ${row.rowNumber} · ${row.no || "-"} · ${row.data.title || "(adsız)"} → ${photosText}`);
  row.errors.forEach((text) => console.log(`    HATA: ${text}`));
  row.missing.forEach((name) => console.log(`    Eksik fotoğraf: ${name}`));
  row.warnings.forEach((text) => console.log(`    Not: ${text}`));
}
if (unused.length) console.log(`\nHiçbir ürüne girmeyen fotoğraf: ${unused.map((file) => file.name).join(", ")}`);
if (duplicates.length) console.log(`Aynı adlı ikinci fotoğraf (kullanılmadı): ${duplicates.map((file) => file.name).join(", ")}`);

const bad = rows.filter((row) => row.errors.length || row.missing.length).length;
console.log(`\n${rows.length} ürün, ${photos.length} fotoğraf, ${bad} satırda düzeltme gerekiyor.`);

if (!args.includes("--denetle")) {
  const zip = new JSZip();
  zip.file("urunler.xlsx", fs.readFileSync(sheets[0]));
  const skipped = new Set([...unused, ...duplicates]);
  photos.filter((file) => !skipped.has(file)).forEach((file) => zip.file(file.name, fs.readFileSync(file.path)));
  const target = path.join(folder, OUTPUT);
  fs.writeFileSync(target, await zip.generateAsync({ type: "nodebuffer" }));
  console.log(`Paket hazır: ${target}`);
}
fs.rmSync(temp, { recursive: true, force: true });
