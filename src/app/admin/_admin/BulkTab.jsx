"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useRef, useState } from "react";
import { collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { createPayload, placeImages, planRows, readProductRows } from "@/lib/bulk/parse";
import { buildWorkbook } from "@/lib/bulk/template";
import { downloadBuffer, droppedFiles, embeddedPhotos, loadExcel, sortFiles } from "@/lib/bulk/files";
import { imageFields } from "@/lib/product-gallery";
import { uploadProductImage } from "@/lib/product-images";
import { refreshCatalog } from "@/lib/refresh-catalog";
import { uniqueSlug } from "@/lib/slug";
import { VEHICLE_BRANDS } from "@/lib/vehicle-brands";
import AdminIcon from "./AdminIcon";
import { Card, Empty, PageHead, Stat, Toggle } from "./AdminUI";
import { formatDate, formatPrice } from "./admin.helpers";

const PARALLEL = 3;
const PAGE = 25;

const photoUrls = new WeakMap();
function photoSrc(item) {
  if (item.url) return item.url;
  if (!photoUrls.has(item.file)) photoUrls.set(item.file, URL.createObjectURL(item.file));
  return photoUrls.get(item.file);
}

async function withRetry(task, tries = 3) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await task();
    } catch (error) {
      if (attempt >= tries || /permission|unauthorized|açılamadı|büyük/i.test(`${error?.code} ${error?.message}`)) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 1200));
    }
  }
}

function errorText(error) {
  if (/permission|unauthorized/i.test(error?.code || "")) return "Firebase kuralları bu kaydı reddetti. Oturumu kapatıp yeniden girin; sürerse kural güncellenmeli.";
  return error?.message || "Kaydedilemedi.";
}

export default function BulkTab({ products, showToast, setActiveTab }) {
  const [sheet, setSheet] = useState(null); // { name, rows }
  const [photos, setPhotos] = useState([]);
  const [edits, setEdits] = useState({}); // satır no → { images, skip }
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");
  const [dragging, setDragging] = useState(false);
  const [filter, setFilter] = useState("all");
  const [visible, setVisible] = useState(PAGE);
  const [publish, setPublish] = useState(true);
  const [results, setResults] = useState({}); // satır no → { state, text, id }
  const [running, setRunning] = useState(false);
  const cancelRef = useRef(false);

  const plan = useMemo(() => {
    if (!sheet) return { rows: [], unused: [], duplicates: [] };
    const placed = placeImages(sheet.rows, photos);
    const rows = planRows(placed.rows, products).map((row) => {
      const embedded = row.images.length ? [] : (sheet.embedded.get(row.rowNumber) || []).map((file) => ({ file }));
      const edit = edits[row.rowNumber] || {};
      return { ...row, images: edit.images || (embedded.length ? embedded : row.images), skip: Boolean(edit.skip) };
    });
    const assigned = new Set(rows.flatMap((row) => row.images.map((item) => item.file)));
    const removed = photos.filter((file) => !assigned.has(file) && !placed.duplicates.includes(file));
    return { rows, unused: removed, duplicates: placed.duplicates };
  }, [sheet, photos, products, edits]);

  // Yükleme başlayınca ürün listesi canlı değişir; karar anındaki plan kullanılır.
  const [frozen, setFrozen] = useState(null);
  const { rows, unused, duplicates } = frozen || plan;
  const finished = Boolean(frozen) && !running;

  const count = (test) => rows.filter(test).length;
  const ready = rows.filter((row) => !row.errors.length && !row.skip);
  const doneCount = Object.values(results).filter((item) => item.state === "done").length;
  const failedRows = rows.filter((row) => results[row.rowNumber]?.state === "error");
  const settled = doneCount + failedRows.length;

  const FILTERS = [
    ["all", "Tümü", () => true],
    ["error", "Hatalı", (row) => row.errors.length > 0],
    ["photo", "Fotoğrafı eksik", (row) => (!row.images.length && !row.existing?.imageUrl) || row.missing.length > 0],
    ["create", "Yeni", (row) => row.action === "create" && !row.errors.length],
    ["update", "Güncellenecek", (row) => row.action === "update" && !row.errors.length],
  ];
  const shown = rows.filter(FILTERS.find(([key]) => key === filter)[2]);

  const batches = useMemo(() => {
    const map = new Map();
    for (const product of products) {
      if (!product.importBatch) continue;
      const batch = map.get(product.importBatch) || { id: product.importBatch, name: product.importName, date: product.createdAt, items: [] };
      batch.items.push(product);
      map.set(product.importBatch, batch);
    }
    return [...map.values()].sort((a, b) => String(b.id).localeCompare(String(a.id))).slice(0, 10);
  }, [products]);

  useEffect(() => {
    if (!running) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [running]);

  function reset() {
    setSheet(null);
    setPhotos([]);
    setEdits({});
    setResults({});
    setFrozen(null);
    setProblem("");
    setFilter("all");
    setVisible(PAGE);
  }

  async function takeFiles(input) {
    if (!input.length || running) return;
    if (frozen) reset();
    setProblem("");
    setBusy("Dosyalar okunuyor…");
    try {
      const sorted = await sortFiles(input);
      if (sorted.sheets.length > 1) throw new Error("Birden fazla Excel dosyası var. Tek Excel bırakın.");
      if (!sorted.sheets.length && !sorted.photos.length) {
        throw new Error("Excel (.xlsx) ya da fotoğraf bulunamadı. Eski .xls dosyasını Excel'de “.xlsx” olarak kaydedin.");
      }
      if (sorted.sheets.length) {
        const ExcelJS = await loadExcel();
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(await sorted.sheets[0].arrayBuffer());
        const parsed = readProductRows(workbook);
        if (parsed.error) throw new Error(parsed.error);
        setSheet({ name: sorted.sheets[0].name, rows: parsed.rows, embedded: embeddedPhotos(workbook, parsed.sheetName) });
        setEdits({});
        setFilter("all");
        setVisible(PAGE);
      }
      if (sorted.photos.length) {
        setPhotos((current) => {
          // Aynı adla yeniden seçilen fotoğraf eskisinin yerine geçer.
          const names = new Set(sorted.photos.map((file) => file.name));
          return [...current.filter((file) => !names.has(file.name)), ...sorted.photos];
        });
      }
    } catch (error) {
      setProblem(/zip|central directory/i.test(error?.message || "") ? "Dosya açılamadı; bozuk ya da şifreli olabilir." : error.message);
    } finally {
      setBusy("");
    }
  }

  async function download(withProducts) {
    setBusy(withProducts ? "Ürünler hazırlanıyor…" : "Şablon hazırlanıyor…");
    try {
      const ExcelJS = await loadExcel();
      const workbook = buildWorkbook(ExcelJS, { brands: VEHICLE_BRANDS, products: withProducts ? products : null });
      const date = new Date().toISOString().slice(0, 10);
      downloadBuffer(await workbook.xlsx.writeBuffer(), withProducts ? `akc-urunler-${date}.xlsx` : "akc-toplu-urun-sablonu.xlsx");
    } catch (error) {
      showToast(error?.message || "Dosya hazırlanamadı.", "error");
    } finally {
      setBusy("");
    }
  }

  function editRow(row, patch) {
    setEdits((current) => ({ ...current, [row.rowNumber]: { ...current[row.rowNumber], ...patch } }));
  }

  function assignPhoto(file, rowNumber) {
    const row = rows.find((item) => String(item.rowNumber) === rowNumber);
    if (row) editRow(row, { images: [...row.images, { file }] });
  }

  async function run(list) {
    // Yeniden denemeler aynı yükleme grubunda kalır.
    const snapshot = frozen || { ...plan, batch: String(Date.now()) };
    const { batch } = snapshot;
    setFrozen(snapshot);
    setRunning(true);
    cancelRef.current = false;
    setResults((current) => {
      const next = { ...current };
      list.forEach((row) => delete next[row.rowNumber]);
      return next;
    });

    const mark = (row, value) => setResults((current) => ({ ...current, [row.rowNumber]: value }));
    const uploads = new Map();
    let taken;
    try {
      // Kimlik çakışması mevcut ürünü ezer; listeyi sunucudan tazele.
      taken = new Set((await getDocs(collection(db, "products"))).docs.map((item) => item.id));
    } catch (error) {
      setRunning(false);
      setFrozen(null);
      setProblem(errorText(error));
      return;
    }

    async function saveRow(row) {
      mark(row, { state: "working", text: row.images.length ? "Fotoğraflar yükleniyor…" : "Kaydediliyor…" });
      const images = [];
      for (const item of row.images) {
        if (item.url) {
          images.push({ url: item.url, thumb: item.url });
          continue;
        }
        if (!uploads.has(item.file)) uploads.set(item.file, withRetry(() => uploadProductImage(item.file, row.data.title)));
        try {
          images.push(await uploads.get(item.file));
        } catch (error) {
          uploads.delete(item.file);
          throw error;
        }
      }
      const pictures = images.length ? imageFields(images) : {};
      if (row.existing) {
        await withRetry(() => updateDoc(doc(db, "products", row.existing.id), { ...row.data, ...pictures, updatedAt: serverTimestamp() }));
        return row.existing.id;
      }
      const payload = createPayload({ ...row.data, ...pictures });
      if (!publish) payload.isActive = false;
      const id = uniqueSlug(payload.title, taken);
      await withRetry(() =>
        setDoc(doc(db, "products", id), {
          ...payload,
          importBatch: batch,
          importName: sheet?.name || "",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      return id;
    }

    const queue = [...list];
    let saved = 0;
    let failed = 0;
    await Promise.all(
      Array.from({ length: PARALLEL }, async () => {
        while (queue.length && !cancelRef.current) {
          const row = queue.shift();
          try {
            const id = await saveRow(row);
            saved += 1;
            mark(row, { state: "done", text: row.existing ? "Güncellendi" : "Eklendi", id });
          } catch (error) {
            failed += 1;
            mark(row, { state: "error", text: errorText(error) });
          }
        }
      })
    );

    if (saved) await refreshCatalog();
    setRunning(false);
    if (cancelRef.current) showToast(`Durduruldu. ${saved} ürün kaydedildi, ${queue.length} ürün bekliyor.`, "error");
    else if (failed) showToast(`${saved} ürün kaydedildi, ${failed} üründe hata var.`, "error");
    else showToast(`${saved} ürün kaydedildi.`);
  }

  async function changeBatch(batch, action) {
    if (action === "delete" && !window.confirm(`${batch.items.length} ürün kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`)) return;
    setBusy("Yükleme güncelleniyor…");
    try {
      for (let index = 0; index < batch.items.length; index += 20) {
        await Promise.all(
          batch.items.slice(index, index + 20).map((item) => {
            const target = doc(db, "products", item.id);
            return action === "delete" ? deleteDoc(target) : updateDoc(target, { isActive: action === "publish", updatedAt: serverTimestamp() });
          })
        );
      }
      await refreshCatalog();
      showToast(action === "delete" ? "Yükleme geri alındı." : action === "publish" ? "Ürünler yayına alındı." : "Ürünler yayından kaldırıldı.");
    } catch (error) {
      showToast(errorText(error), "error");
    } finally {
      setBusy("");
    }
  }

  const waiting = ready.filter((row) => !results[row.rowNumber]);

  return (
    <>
      <PageHead
        title="Toplu ürün yükleme"
        description="Excel şablonunu doldurun, fotoğrafları numarasıyla adlandırın, hepsini birlikte bırakın. Fotoğraflar doğru ürüne kendiliğinden yerleşir."
        actions={
          <>
            <button className="adm-btn adm-btn--secondary" type="button" onClick={() => download(true)} disabled={Boolean(busy) || !products.length}>
              Ürünleri Excel&apos;e aktar
            </button>
            <button className="adm-btn adm-btn--primary" type="button" onClick={() => download(false)} disabled={Boolean(busy)}>
              <AdminIcon name="download" size={16} /> Şablonu indir
            </button>
          </>
        }
      />

      {!frozen ? (
        <Card>
          <div
            className={`adm-drop ${dragging ? "is-over" : ""}`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={async (event) => {
              event.preventDefault();
              setDragging(false);
              takeFiles(await droppedFiles(event.dataTransfer));
            }}
          >
            <AdminIcon name="upload" size={28} />
            <strong>{busy || "Excel'i ve fotoğrafları buraya bırakın"}</strong>
            <p>Fotoğraf klasörü ya da hepsini içeren tek ZIP de olur. Kaydetmeden önce önizleme görürsünüz.</p>
            <div className="adm-row">
              <label className="adm-btn adm-btn--secondary">
                Dosya seç
                <input className="adm-visually-hidden" type="file" multiple accept=".xlsx,.zip,image/*,.heic,.heif" onChange={(event) => { takeFiles([...event.target.files]); event.target.value = ""; }} />
              </label>
              <label className="adm-btn adm-btn--secondary">
                Klasör seç
                <input className="adm-visually-hidden" type="file" webkitdirectory="" multiple onChange={(event) => { takeFiles([...event.target.files]); event.target.value = ""; }} />
              </label>
              {sheet || photos.length ? (
                <button className="adm-btn adm-btn--ghost" type="button" onClick={reset}>
                  Temizle
                </button>
              ) : null}
            </div>
            {sheet || photos.length ? (
              <small className="adm-hint">
                {sheet ? `${sheet.name} · ${sheet.rows.length} ürün` : "Excel bekleniyor"} · {photos.length} fotoğraf
              </small>
            ) : null}
          </div>
          {problem ? (
            <p className="adm-bulk-problem" role="alert">
              <AdminIcon name="alert" size={18} /> {problem}
            </p>
          ) : null}

          {!sheet ? (
            <div className="adm-naming">
              <table>
                <caption>Fotoğraf adları nasıl olmalı?</caption>
                <thead>
                  <tr><th>Ürün No</th><th>Fotoğraf dosyaları</th><th>Görseller sütunu</th></tr>
                </thead>
                <tbody>
                  <tr><td>1</td><td>1.jpg, 1a.jpg, 1b.jpg</td><td>1, 1a, 1b</td></tr>
                  <tr><td>2</td><td>2.jpg, 2a.jpg</td><td>2, 2a</td></tr>
                </tbody>
              </table>
              <p>İlk yazılan fotoğraf kapak olur. Sütunu boş bırakırsanız numarası tutan fotoğraflar sırayla yerleşir.</p>
            </div>
          ) : null}
        </Card>
      ) : null}

      {rows.length ? (
        <>
          <div className="adm-stats">
            <Stat label="Yeni ürün" value={count((row) => row.action === "create" && !row.errors.length)} />
            <Stat label="Güncellenecek" value={count((row) => row.action === "update" && !row.errors.length)} />
            <Stat label="Yerleşen fotoğraf" value={rows.reduce((total, row) => total + row.images.length, 0)} note={unused.length ? `${unused.length} fotoğraf boşta` : ""} />
            <Stat label="Hatalı satır" value={count((row) => row.errors.length)} note={count((row) => row.errors.length) ? "Bu satırlar yüklenmez" : ""} />
          </div>

          {frozen ? (
            <Card>
              <div className="adm-progress-head" role="status">
                <strong>{running ? `Yükleniyor: ${settled} / ${ready.length}` : `${doneCount} ürün kaydedildi${failedRows.length ? `, ${failedRows.length} üründe hata var` : ""}`}</strong>
                <div className="adm-row">
                  {running ? (
                    <button className="adm-btn adm-btn--secondary" type="button" onClick={() => { cancelRef.current = true; }}>
                      Durdur
                    </button>
                  ) : (
                    <>
                      {failedRows.length + waiting.length ? (
                        <button className="adm-btn adm-btn--primary" type="button" onClick={() => run([...failedRows, ...waiting])}>
                          Kalan {failedRows.length + waiting.length} ürünü yeniden dene
                        </button>
                      ) : null}
                      <button className="adm-btn adm-btn--secondary" type="button" onClick={() => setActiveTab("products")}>
                        Ürünlere git
                      </button>
                      <button className="adm-btn adm-btn--secondary" type="button" onClick={reset}>
                        Yeni yükleme
                      </button>
                    </>
                  )}
                </div>
              </div>
              <progress className="adm-progress" value={settled} max={ready.length || 1} aria-label="Yükleme ilerlemesi" />
            </Card>
          ) : null}

          {!frozen && (unused.length || duplicates.length) ? (
            <Card title="Boşta kalan fotoğraflar" description="Adı hiçbir ürünle eşleşmedi. Buradan ürüne ekleyebilir ya da öyle bırakabilirsiniz.">
              <div className="adm-unused">
                {unused.slice(0, 40).map((file) => (
                  <figure key={file.name}>
                    <img src={photoSrc({ file })} alt="" loading="lazy" />
                    <figcaption title={file.name}>{file.name}</figcaption>
                    <select className="adm-input adm-input--sm" value="" onChange={(event) => assignPhoto(file, event.target.value)} aria-label={`${file.name} hangi ürüne eklensin`}>
                      <option value="">Ürüne ekle…</option>
                      {rows.map((row) => (
                        <option key={row.rowNumber} value={row.rowNumber}>{`${row.no || row.rowNumber} · ${row.data.title || "Adsız"}`}</option>
                      ))}
                    </select>
                  </figure>
                ))}
              </div>
              {unused.length > 40 ? <p className="adm-hint">ve {unused.length - 40} fotoğraf daha</p> : null}
              {duplicates.length ? <p className="adm-hint">Aynı adlı ikinci dosyalar kullanılmadı: {duplicates.map((file) => file.name).join(", ")}</p> : null}
            </Card>
          ) : null}

          <Card flush>
            <div className="adm-toolbar">
              <div className="adm-segment adm-segment--scroll" role="tablist">
                {FILTERS.map(([key, label, test]) => (
                  <button key={key} type="button" role="tab" aria-selected={filter === key} className={filter === key ? "is-active" : ""} onClick={() => { setFilter(key); setVisible(PAGE); }}>
                    {label} ({count(test)})
                  </button>
                ))}
              </div>
            </div>
            {shown.length ? (
              <ul className="adm-bulk-list">
                {shown.slice(0, visible).map((row) => (
                  <BulkRow key={row.rowNumber} row={row} result={results[row.rowNumber]} locked={Boolean(frozen)} onEdit={(patch) => editRow(row, patch)} />
                ))}
              </ul>
            ) : (
              <Empty title="Bu grupta satır yok" />
            )}
            {shown.length > visible ? (
              <div className="adm-more">
                <button className="adm-btn adm-btn--secondary" type="button" onClick={() => setVisible((value) => value + PAGE)}>
                  {shown.length - visible} satır daha göster
                </button>
              </div>
            ) : null}
          </Card>

          {!frozen ? (
            <div className="adm-savebar is-dirty">
              <Toggle checked={publish} onChange={setPublish} label="Yeni ürünleri hemen yayınla" hint="Kapalıysa pasif eklenir" />
              <button className="adm-btn adm-btn--primary" type="button" disabled={!ready.length || Boolean(busy)} onClick={() => run(ready)}>
                {ready.length} ürünü yükle
              </button>
            </div>
          ) : null}
        </>
      ) : null}

      {batches.length && !running && (!rows.length || finished) ? (
        <Card title="Son yüklemeler" description="Toplu eklenen ürünleri tek seferde yayından kaldırabilir ya da silebilirsiniz.">
          <ul className="adm-batches">
            {batches.map((batch) => (
              <li key={batch.id}>
                <div>
                  <strong>{batch.items.length} ürün</strong>
                  <small>{formatDate(batch.date)} · {batch.name || "Excel"} · {batch.items.filter((item) => item.isActive !== false).length} yayında</small>
                </div>
                <div className="adm-row adm-row--tight">
                  <button className="adm-btn adm-btn--secondary adm-btn--sm" type="button" disabled={Boolean(busy)} onClick={() => changeBatch(batch, "publish")}>Yayınla</button>
                  <button className="adm-btn adm-btn--secondary adm-btn--sm" type="button" disabled={Boolean(busy)} onClick={() => changeBatch(batch, "hide")}>Yayından kaldır</button>
                  <button className="adm-btn adm-btn--ghost adm-btn--sm" type="button" disabled={Boolean(busy)} onClick={() => changeBatch(batch, "delete")}>Sil</button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </>
  );
}

function BulkRow({ row, result, locked, onEdit }) {
  const { data } = row;
  const price = data.discountPriceAmount ?? data.priceAmount;
  const facts = [data.category, data.material, [data.vehicleBrand, data.vehicleModel, data.vehicleYears].filter(Boolean).join(" "), data.color].filter(Boolean);
  const tone = result?.state === "done" ? "success" : result?.state === "error" || row.errors.length ? "danger" : row.action === "update" ? "info" : "neutral";
  const status = result?.text || (row.errors.length ? "Hatalı" : row.skip ? "Atlanacak" : row.action === "update" ? "Güncellenecek" : "Yeni");

  function move(index) {
    const images = [...row.images];
    images.unshift(...images.splice(index, 1));
    onEdit({ images });
  }

  return (
    <li className={row.skip ? "is-skipped" : ""}>
      <span className="adm-bulk-no">{row.no || row.rowNumber}</span>
      <div className="adm-bulk-main">
        <strong>{data.title || "Adsız satır"}</strong>
        <small>
          {facts.join(" · ")}
          {price ? `${facts.length ? " · " : ""}${formatPrice(price)}` : ""}
        </small>
        {row.images.length ? (
          <div className="adm-bulk-photos">
            {row.images.map((item, index) => (
              <span key={item.file?.name || item.url}>
                <button type="button" disabled={locked || index === 0} onClick={() => move(index)} title={index === 0 ? "Kapak fotoğrafı" : "Kapak yap"} aria-label={index === 0 ? "Kapak fotoğrafı" : `${item.file?.name || "Fotoğraf"} kapak olsun`}>
                  <img src={photoSrc(item)} alt="" loading="lazy" />
                </button>
                <em>{index === 0 ? "Kapak" : item.file?.name.replace(/\.[^.]+$/, "") || "Bağlantı"}</em>
                {!locked ? (
                  <button type="button" className="adm-bulk-remove" onClick={() => onEdit({ images: row.images.filter((_, position) => position !== index) })} aria-label="Fotoğrafı çıkar">
                    <AdminIcon name="close" size={12} />
                  </button>
                ) : null}
              </span>
            ))}
          </div>
        ) : null}
        {row.errors.map((text) => <p key={text} className="is-error">Satır {row.rowNumber}: {text}</p>)}
        {result?.state === "error" ? <p className="is-error">{result.text}</p> : null}
        {row.missing.length ? <p className="is-warning">Bulunamayan fotoğraf: {row.missing.join(", ")}</p> : null}
        {!row.images.length && !row.missing.length && !row.existing?.imageUrl ? <p className="is-warning">Fotoğraf yok; sitede örnek görsel görünür.</p> : null}
        {row.overflow ? <p className="is-warning">Bir üründe en çok 12 fotoğraf olur; {row.overflow} tanesi alınmadı.</p> : null}
        {row.warnings.map((text) => <p key={text}>{text}</p>)}
      </div>
      <div className="adm-bulk-side">
        <span className={`adm-badge adm-badge--${tone}`}>{result?.state === "error" ? "Kaydedilemedi" : status}</span>
        {!locked && !row.errors.length ? (
          <button className="adm-btn adm-btn--ghost adm-btn--sm" type="button" onClick={() => onEdit({ skip: !row.skip })}>
            {row.skip ? "Dahil et" : "Atla"}
          </button>
        ) : null}
        {result?.state === "done" && result.id ? (
          <a className="adm-btn adm-btn--ghost adm-btn--sm" href={`/urunler/${encodeURIComponent(result.id)}`} target="_blank" rel="noreferrer">Gör</a>
        ) : null}
      </div>
    </li>
  );
}
