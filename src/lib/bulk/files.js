const PHOTO = /\.(jpe?g|png|webp|heic|heif)$/i;
const SHEET = /\.xlsx$/i;
const TYPES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", heif: "image/heif" };
const hidden = (name) => /(^|\/)(\.|~\$|__MACOSX)/.test(name);

export async function loadExcel() {
  const loaded = await import("exceljs/dist/exceljs.min.js");
  return loaded.default || loaded;
}

async function entryFiles(entry) {
  if (entry.isFile) return [await new Promise((resolve, reject) => entry.file(resolve, reject))];
  const reader = entry.createReader();
  const files = [];
  for (;;) {
    // readEntries tek seferde en çok 100 öğe verir.
    const batch = await new Promise((resolve, reject) => reader.readEntries(resolve, reject));
    if (!batch.length) return files;
    for (const child of batch) files.push(...(await entryFiles(child)));
  }
}

/** Sürüklenen dosya ve klasörleri düz listeye çevirir. */
export async function droppedFiles(dataTransfer) {
  const entries = [...dataTransfer.items].map((item) => item.webkitGetAsEntry?.()).filter(Boolean);
  if (!entries.length) return [...dataTransfer.files];
  return (await Promise.all(entries.map(entryFiles))).flat();
}

/** ZIP'leri açar; Excel ve fotoğrafları ayırır. */
export async function sortFiles(input) {
  const result = { sheets: [], photos: [], ignored: [] };
  const push = (file) => {
    if (hidden(file.name)) return;
    if (SHEET.test(file.name)) result.sheets.push(file);
    else if (PHOTO.test(file.name)) result.photos.push(file);
    else result.ignored.push(file.name);
  };
  for (const file of input) {
    if (!/\.zip$/i.test(file.name)) {
      push(file);
      continue;
    }
    const { default: JSZip } = await import("jszip");
    const zip = await JSZip.loadAsync(file);
    for (const entry of Object.values(zip.files)) {
      if (entry.dir || hidden(entry.name)) continue;
      const name = entry.name.split("/").pop();
      if (!SHEET.test(name) && !PHOTO.test(name)) continue;
      const blob = await entry.async("blob");
      push(new File([blob], name, { type: TYPES[name.split(".").pop().toLowerCase()] || "" }));
    }
  }
  return result;
}

/** Excel'e yapıştırılmış fotoğraflar: satır no → File[] */
export function embeddedPhotos(workbook, sheetName) {
  const sheet = workbook.getWorksheet(sheetName);
  const byRow = new Map();
  for (const image of sheet?.getImages?.() || []) {
    const media = workbook.getImage(image.imageId);
    const rowNumber = Math.floor(image.range?.tl?.nativeRow ?? -1) + 1;
    if (!media?.buffer || rowNumber < 2) continue;
    const extension = media.extension === "jpeg" ? "jpg" : media.extension;
    if (!TYPES[extension]) continue;
    const list = byRow.get(rowNumber) || [];
    list.push(new File([media.buffer], `excel-${rowNumber}-${list.length + 1}.${extension}`, { type: TYPES[extension] }));
    byRow.set(rowNumber, list);
  }
  return byRow;
}

export function downloadBuffer(buffer, name) {
  const url = URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

