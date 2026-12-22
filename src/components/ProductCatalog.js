"use client";

import { useEffect, useMemo, useState } from "react";
import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import ProductGrid from "@/components/ProductGrid";
import { getProductPricing } from "@/lib/pricing";
import { listItem } from "@/lib/product-gallery";

const PAGE = 24;

const FALLBACK_PRODUCTS = [
  {
    title: "Deri Görünümlü Araca Özel Kılıf",
    category: "Binek Araç",
    material: "Deri görünümlü",
    description: "Model uyumlu kesim, kolay temizlenen yüzey ve kontrast dikiş seçenekleriyle günlük kullanıma uygun kılıf.",
  },
  {
    title: "Kumaş + Deri Kombin Döşeme",
    category: "SUV",
    material: "Kumaş + deri",
    description: "Nefes alan kumaş orta bölge ve dayanıklı deri yanaklarla konforlu, uzun ömürlü döşeme.",
  },
  {
    title: "Filo Tipi Dayanıklı Kılıf",
    category: "Filo Araçları",
    material: "Dayanıklı kumaş",
    description: "Taksi, servis ve ticari araçlarda yoğun kullanıma dayanıklı, kolay bakımlı çözüm.",
  },
];

const SORTS = [
  ["default", "Önerilen sıra"],
  ["price-asc", "Fiyat: düşükten yükseğe"],
  ["price-desc", "Fiyat: yüksekten düşüğe"],
  ["name", "Ada göre (A-Z)"],
];

const lower = (value) => String(value || "").toLocaleLowerCase("tr");
const optionsOf = (list, key) => [...new Set(list.map((item) => item[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "tr"));

function amountOf(product) {
  if (!getProductPricing(product).hasRealPrice) return null;
  return Number(product.discountPriceAmount) || Number(product.priceAmount) || null;
}

/**
 * Ürün kataloğu. Ürünler sunucudan HTML içinde gelir; sunucu okuyamadıysa
 * (boş liste) tarayıcı Firestore'dan bir kez dener.
 */
export default function ProductCatalog({ products: serverProducts = [], showCategories = true }) {
  const [loaded, setLoaded] = useState(serverProducts.length ? serverProducts : null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [material, setMaterial] = useState("");
  const [sort, setSort] = useState("default");
  const [visible, setVisible] = useState(PAGE);

  useEffect(() => {
    if (serverProducts.length) return undefined;
    let alive = true;
    getDocs(query(collection(db, "products"), orderBy("sortOrder", "asc"), limit(100)))
      .then((snapshot) => alive && setLoaded(snapshot.docs.map((item) => listItem({ id: item.id, ...item.data() })).filter((item) => item.isActive !== false && item.title)))
      .catch(() => alive && setLoaded([]));
    return () => {
      alive = false;
    };
  }, [serverProducts]);

  const list = loaded?.length ? loaded : FALLBACK_PRODUCTS;
  const categories = useMemo(() => optionsOf(list, "category"), [list]);
  const brands = useMemo(() => optionsOf(list, "vehicleBrand"), [list]);
  const materials = useMemo(() => optionsOf(list, "material"), [list]);

  const filtered = useMemo(() => {
    const words = lower(search).split(/\s+/).filter(Boolean);
    const result = list.filter((product) => {
      if (category && product.category !== category) return false;
      if (brand && product.vehicleBrand !== brand) return false;
      if (material && product.material !== material) return false;
      if (!words.length) return true;
      const text = lower(
        [product.title, product.description, product.material, product.brand, product.category, product.vehicleBrand, product.vehicleModel, product.vehicleYears, product.color, product.sku].join(" ")
      );
      return words.every((word) => text.includes(word));
    });
    if (sort === "name") result.sort((a, b) => a.title.localeCompare(b.title, "tr"));
    if (sort.startsWith("price")) {
      const direction = sort === "price-asc" ? 1 : -1;
      // Fiyatı "teklif alınız" olanlar her iki sıralamada da sonda kalır.
      result.sort((a, b) => {
        const [x, y] = [amountOf(a), amountOf(b)];
        if (x === null || y === null) return (x === null) - (y === null);
        return (x - y) * direction;
      });
    }
    return result;
  }, [list, search, category, brand, material, sort]);

  const filtering = Boolean(search || category || brand || material);

  function change(setter) {
    return (value) => {
      setter(value);
      setVisible(PAGE);
    };
  }

  function clear() {
    [setSearch, setCategory, setBrand, setMaterial].forEach((setter) => setter(""));
    setVisible(PAGE);
  }

  return (
    <div className="catalog">
      <div className="catalog-toolbar">
        {showCategories && categories.length > 1 ? (
          <div className="chips" role="group" aria-label="Kategori">
            {["", ...categories].map((item) => (
              <button key={item || "all"} type="button" aria-pressed={category === item} className={`chip ${category === item ? "is-active" : ""}`} onClick={() => change(setCategory)(item)}>
                {item || "Tümü"}
              </button>
            ))}
          </div>
        ) : null}
        <div className="catalog-filters">
          <label className="search-field">
            <span className="sr-only">Ürün ara</span>
            <input type="search" value={search} onChange={(event) => change(setSearch)(event.target.value)} placeholder="Araç, malzeme veya renk ara" />
          </label>
          {brands.length > 1 ? <Select label="Araç markası" all="Tüm markalar" value={brand} options={brands} onChange={change(setBrand)} /> : null}
          {materials.length > 1 ? <Select label="Malzeme" all="Tüm malzemeler" value={material} options={materials} onChange={change(setMaterial)} /> : null}
          {list.length > 3 ? (
            <label className="catalog-select">
              <span className="sr-only">Sıralama</span>
              <select value={sort} onChange={(event) => change(setSort)(event.target.value)}>
                {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          ) : null}
        </div>
        <p className="catalog-count" role="status">
          {loaded === null ? "" : `${filtered.length} ürün`}
          {filtering ? <button type="button" onClick={clear}>Filtreleri temizle</button> : null}
        </p>
      </div>

      {loaded === null ? (
        <p className="catalog-empty">Ürünler yükleniyor…</p>
      ) : filtered.length === 0 ? (
        <p className="catalog-empty">Aramanıza uygun ürün bulunamadı. Aracınıza özel dikim için bize yazabilirsiniz.</p>
      ) : (
        <>
          <ProductGrid products={filtered.slice(0, visible)} />
          {filtered.length > visible ? (
            <div className="catalog-more">
              <button className="btn btn-outline" type="button" onClick={() => setVisible((value) => value + PAGE)}>
                {Math.min(PAGE, filtered.length - visible)} ürün daha göster
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function Select({ label, all, value, options, onChange }) {
  return (
    <label className="catalog-select">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{all}</option>
        {options.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
    </label>
  );
}
