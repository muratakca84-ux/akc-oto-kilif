import { CATEGORIES, COLUMNS, MATERIALS } from "./columns.js";

const READY_ROWS = 300;
const SAMPLES = [
  {
    no: "1", images: "1, 1a, 1b", title: "Fiat Egea Deri Görünümlü Koltuk Kılıfı", category: "Binek Araç", material: "Deri görünümlü",
    vehicleBrand: "Fiat", vehicleModel: "Egea", vehicleYears: "2015-2024", color: "Siyah, kırmızı dikiş", priceAmount: 5000, discountPriceAmount: 4500, priceText: "Montaj dahil",
    description: "Fiat Egea'nın koltuk formuna göre hazırlanan deri görünümlü kılıf. Yüzeyi nemli bezle silinir, dikişleri koltuk hattını takip eder. Montajı Karatay'daki atölyemizde yapılır.",
    features: "Araca özel kalıp | Nemli bezle silinir | Montaj dahil", sku: "EGEA-DERI-01", isActive: "Evet", isFeatured: "Evet",
  },
  {
    no: "2", images: "", title: "Taksi Tipi Dayanıklı Koltuk Kılıfı", category: "Taksi", material: "Filo tipi dayanıklı",
    color: "Siyah - gri", description: "Gün boyu inip binilen taksiler için sürtünmeye dayanıklı kumaştan dikilir. Kiri az gösterir, leke çıkarmak kolaydır. Fiyat araca göre belirlenir.",
    features: "Sürtünmeye dayanıklı | Kiri az gösterir", isActive: "Evet",
  },
];

const GUIDE = [
  ["1. Ürünleri yazın", "“Ürünler” sayfasında her satır bir üründür. Zorunlu tek sütun Ürün Adı'dır; ne kadar çok doldurursanız ürün Google'da o kadar iyi görünür."],
  ["2. Fotoğrafları adlandırın", "1 numaralı ürünün fotoğrafları: 1.jpg, 1a.jpg, 1b.jpg… 2 numaralı ürünün: 2.jpg, 2a.jpg… Büyük/küçük harf fark etmez (1A = 1a)."],
  ["3. Görseller sütununu doldurun", "1, 1a, 1b yazın. İlk yazdığınız kapak fotoğrafı olur. Boş bırakırsanız numarası aynı olan fotoğraflar kendiliğinden yerleşir."],
  ["4. Birlikte yükleyin", "Panel › Toplu Yükleme bölümüne Excel'i ve fotoğraf klasörünü (ya da hepsini içeren ZIP'i) bırakın. Önizlemeyi kontrol edip onaylayın."],
  ["Fotoğraf önerisi", "JPG, PNG veya WebP. iPhone fotoğrafları HEIC ise önce JPG'ye çevirin. Yatay çekim ve en az 1200 piksel genişlik iyi görünür; küçültmeyi panel yapar."],
  ["Güncelleme", "Mevcut ürünleri değiştirmek için panelden “Ürünleri Excel'e aktar” deyin, değiştirip geri yükleyin. Boş bıraktığınız hücre eski bilgiyi silmez."],
  ["Dokunmayın", "“Sistem Kimliği” sütununu değiştirmeyin ve sütun başlıklarını silmeyin. Sütunların yerini değiştirebilirsiniz."],
  ["Boş hücreleri yapay zekâ dolduracaksa", "Yalnız boş açıklama, özellik ve Google alanlarını doldursun. Fiyat, yıl, malzeme, garanti ya da ölçü uydurmasın; Ürün No, Görseller ve Sistem Kimliği'ni değiştirmesin."],
];

const HEAD_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FF14110F" } };
const REQUIRED_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFB06C2E" } };
const LOCK_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE7E3DD" } };

function setupSheet(sheet, brandCount, rowCount) {
  sheet.columns = COLUMNS.map((column) => ({ key: column.key, width: column.width }));
  const head = sheet.getRow(1);
  head.height = 34;
  COLUMNS.forEach((column, index) => {
    const cell = head.getCell(index + 1);
    cell.value = column.required ? `${column.header} *` : column.header;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = column.required ? REQUIRED_FILL : HEAD_FILL;
    cell.alignment = { vertical: "middle", wrapText: true };
    cell.note = column.note;
  });
  sheet.views = [{ state: "frozen", xSplit: 3, ySplit: 1 }];
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: COLUMNS.length } };

  const lists = { categories: `Listeler!$A$2:$A$${CATEGORIES.length + 1}`, materials: `Listeler!$B$2:$B$${MATERIALS.length + 1}`, brands: `Listeler!$C$2:$C$${brandCount + 1}` };
  for (let rowNumber = 2; rowNumber <= rowCount + 1; rowNumber += 1) {
    const row = sheet.getRow(rowNumber);
    COLUMNS.forEach((column, index) => {
      const cell = row.getCell(index + 1);
      cell.alignment = { vertical: "top", wrapText: Boolean(column.wrap) };
      // Metin biçimi: Excel "1,2" yazımını ondalık sayıya, "1-2"yi tarihe çevirmesin.
      cell.numFmt = column.price ? "#,##0.##" : column.key === "sortOrder" ? "0" : "@";
      if (column.locked) cell.fill = LOCK_FILL;
      if (column.list) cell.dataValidation = { type: "list", allowBlank: true, formulae: [lists[column.list]], showErrorMessage: column.list === "categories", errorTitle: "Kategori", error: "Lütfen listeden seçin." };
      if (column.bool) cell.dataValidation = { type: "list", allowBlank: true, formulae: ['"Evet,Hayır"'], showErrorMessage: true, errorTitle: column.header, error: "Evet ya da Hayır yazın." };
    });
  }
}

/** Boş şablon ya da (products verilirse) mevcut ürünlerin düzenlenebilir listesi. */
export function buildWorkbook(ExcelJS, { brands = [], products = null } = {}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "AKC Oto Kılıf";

  const main = workbook.addWorksheet("Ürünler");
  setupSheet(main, brands.length, products ? products.length + 50 : READY_ROWS);
  if (products) {
    products.forEach((product, index) => {
      const row = main.getRow(index + 2);
      COLUMNS.forEach((column, columnIndex) => {
        let value = product[column.key];
        if (column.key === "no") value = String(index + 1);
        if (column.key === "images") value = "";
        if (column.key === "features") value = Array.isArray(value) ? value.join(" | ") : "";
        if (column.key === "isActive") value = value === false ? "Hayır" : "Evet";
        if (column.key === "isFeatured") value = value ? "Evet" : "Hayır";
        if (column.price) value = value === null || value === undefined || value === "" ? null : Number(value);
        row.getCell(columnIndex + 1).value = value === undefined || value === "" ? null : value;
      });
    });
  } else {
    for (let index = 0; index < READY_ROWS; index += 1) main.getRow(index + 2).getCell(1).value = String(index + 1);
  }

  const sample = workbook.addWorksheet("Örnek", { properties: { tabColor: { argb: "FFC8874A" } } });
  setupSheet(sample, brands.length, SAMPLES.length);
  SAMPLES.forEach((item, index) => {
    COLUMNS.forEach((column, columnIndex) => {
      if (item[column.key]) sample.getRow(index + 2).getCell(columnIndex + 1).value = item[column.key];
    });
  });

  const guide = workbook.addWorksheet("Nasıl doldurulur");
  guide.columns = [{ width: 34 }, { width: 100 }];
  GUIDE.forEach(([title, text], index) => {
    const row = guide.getRow(index + 1);
    row.getCell(1).value = title;
    row.getCell(2).value = text;
    row.getCell(1).font = { bold: true };
    row.getCell(1).alignment = { vertical: "top" };
    row.getCell(2).alignment = { vertical: "top", wrapText: true };
    row.height = 36;
  });

  const lists = workbook.addWorksheet("Listeler");
  lists.columns = [{ width: 20 }, { width: 26 }, { width: 20 }];
  lists.getRow(1).values = ["Kategoriler", "Malzemeler", "Araç markaları"];
  lists.getRow(1).font = { bold: true };
  CATEGORIES.forEach((value, index) => (lists.getRow(index + 2).getCell(1).value = value));
  MATERIALS.forEach((value, index) => (lists.getRow(index + 2).getCell(2).value = value));
  brands.forEach((value, index) => (lists.getRow(index + 2).getCell(3).value = value));

  return workbook;
}
