import assert from "node:assert/strict";
import test from "node:test";
import ExcelJS from "exceljs";
import { createPayload, imageKey, parsePrice, placeImages, planRows, readProductRows } from "../src/lib/bulk/parse.js";
import { buildWorkbook } from "../src/lib/bulk/template.js";
import { COLUMNS } from "../src/lib/bulk/columns.js";
import { slugify, uniqueSlug } from "../src/lib/slug.js";

const files = (...names) => names.map((name) => ({ name }));
const names = (row) => row.images.map((item) => item.file?.name || item.url);

async function sheetWith(items, options) {
  const workbook = buildWorkbook(ExcelJS, { brands: ["Fiat"], ...options });
  items.forEach((item, index) =>
    COLUMNS.forEach((column, columnIndex) => {
      if (column.key in item) workbook.getWorksheet("Ürünler").getRow(index + 2).getCell(columnIndex + 1).value = item[column.key];
    })
  );
  const loaded = new ExcelJS.Workbook();
  await loaded.xlsx.load(await workbook.xlsx.writeBuffer());
  return loaded;
}

test("fotoğraf adı anahtarı", () => {
  for (const name of ["1a.jpg", "1A.JPG", "01-a.jpeg", "1 a.png", "foto/1_a.webp", "1a"]) assert.equal(imageKey(name), "1a", name);
  assert.equal(imageKey("10.jpg"), "10");
  assert.notEqual(imageKey("1-2.jpg"), imageKey("12.jpg"));
  assert.equal(imageKey("1I.jpg"), imageKey("1i.jpg"));
});

test("fiyat okuma", () => {
  for (const [text, value] of [["1250", 1250], ["1.250", 1250], ["1.250,50", 1250.5], ["₺4.500 TL", 4500], ["1,250.75", 1250.75], ["99,9", 99.9], ["", null]]) assert.equal(parsePrice(text), value, text);
  assert.ok(Number.isNaN(parsePrice("sorunuz")));
});

test("boş şablon ürün sayılmaz", async () => {
  const result = readProductRows(await sheetWith([]));
  assert.equal(result.rows.length, 0);
  assert.match(result.error, /doldurulmuş ürün/);
});

test("fotoğraflar doğru ürüne yerleşir", async () => {
  const { rows } = readProductRows(
    await sheetWith([
      { no: "1", images: "1b, 1, 1a", title: "A" },
      { no: "2", title: "B" },
      { no: "3", images: "3", title: "C" },
      { no: "4", images: "4, 4a", title: "D" },
      { no: 10, images: 10, title: "E" },
    ])
  );
  const result = placeImages(rows, files("1.jpg", "1A.JPG", "1b.png", "2.jpg", "2a.jpg", "3.jpg", "3b.jpg", "3a.jpg", "4.jpg", "10.jpg", "10a.jpg", "fazla.jpg", "4.png"));
  assert.deepEqual(result.rows.map(names), [["1b.png", "1.jpg", "1A.JPG"], ["2.jpg", "2a.jpg"], ["3.jpg", "3a.jpg", "3b.jpg"], ["4.jpg"], ["10.jpg", "10a.jpg"]]);
  assert.deepEqual(result.rows[3].missing, ["4a"]);
  assert.deepEqual(result.unused.map((file) => file.name), ["fazla.jpg"]);
  assert.deepEqual(result.duplicates.map((file) => file.name), ["4.png"]);
});

test("başka satırda yazılan fotoğraf kendiliğinden alınmaz", async () => {
  const { rows } = readProductRows(await sheetWith([{ no: "1", title: "A" }, { no: "2", images: "1a", title: "B" }]));
  assert.deepEqual(placeImages(rows, files("1.jpg", "1a.jpg")).rows.map(names), [["1.jpg"], ["1a.jpg"]]);
});

test("hatalı satırlar yakalanır", async () => {
  const { rows } = readProductRows(
    await sheetWith([
      { no: "1", title: "A", priceAmount: 100, discountPriceAmount: 200 },
      { no: "1", title: "B", category: "Uçak" },
      { no: "3", description: "adı yok" },
      { no: "4", title: "D", priceAmount: "sorunuz", isActive: "belki" },
    ])
  );
  assert.match(rows[0].errors.join(), /düşük olmalı/);
  assert.match(rows[1].errors.join(), /listede yok.*2\. satırda/s);
  assert.match(rows[2].errors.join(), /adı boş/);
  assert.equal(rows[3].errors.length, 2);
});

test("aynı ürün ikinci kez eklenmez, boş hücre eski bilgiyi silmez", async () => {
  const products = [{ id: "x1", title: "Egea Kılıf", sku: "E-1", priceAmount: 500 }, { id: "x2", title: "Clio Kılıf" }];
  const { rows } = readProductRows(await sheetWith([{ no: "1", title: "Yeni ad", sku: "e-1" }, { no: "2", title: "clio kılıf" }, { no: "3", title: "Yepyeni" }, { no: "4", title: "Y", id: "yok" }]));
  const plan = planRows(rows, products);
  assert.deepEqual(plan.map((row) => row.action), ["update", "update", "create", "create"]);
  assert.equal("priceAmount" in plan[0].data, false);
  assert.match(plan[3].errors.join(), /eşleşmiyor/);
});

test("dışa aktarılan liste aynı ürünlere geri döner", async () => {
  const products = [
    createPayload({ id: "egea", title: "Egea", features: ["a", "b"], priceAmount: 1250.5, isActive: false, vehicleYears: "2015-2020" }),
    createPayload({ id: "clio", title: "Clio", material: "Özel karışım" }),
  ];
  const { rows } = readProductRows(await sheetWith([], { products }));
  const plan = planRows(rows, products);
  assert.deepEqual(plan.map((row) => [row.action, row.existing.id, row.errors.length]), [["update", "egea", 0], ["update", "clio", 0]]);
  assert.deepEqual(plan[0].data.features, ["a", "b"]);
  assert.equal(plan[0].data.priceAmount, 1250.5);
  assert.equal(plan[0].data.isActive, false);
  assert.equal(plan[0].data.vehicleYears, "2015-2020");
  assert.equal(plan[1].data.material, "Özel karışım");
});

test("adres üretimi", () => {
  assert.equal(slugify("Fiat Egea Deri Görünümlü Kılıf (ÇİFT) İç"), "fiat-egea-deri-gorunumlu-kilif-cift-ic");
  const taken = new Set(["a"]);
  assert.deepEqual([uniqueSlug("A", taken), uniqueSlug("a", taken), uniqueSlug("", taken)], ["a-2", "a-3", "urun"]);
});
