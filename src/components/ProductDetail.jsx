"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import Icon from "@/components/Icon";
import ProductGallery from "@/components/ProductGallery";
import { vehicleText } from "@/components/ProductGrid";
import { productImages } from "@/lib/product-gallery";
import { trackEvent } from "@/lib/analytics";
import { getProductPricing } from "@/lib/pricing";
import { absoluteUrl } from "@/lib/seo";
import { getContact } from "@/lib/site-config";
import { useSiteSettings } from "@/lib/use-site-settings";

const FALLBACK_IMAGE = "/images/hero-premium-seat-covers.jpg";

/**
 * Ürün detayı. Sunucu ürünü okuyabildiyse hemen gösterilir; okuyamadıysa
 * (ör. ağ hatası) tarayıcıdan Firestore ile yeniden denenir.
 */
export default function ProductDetail({ productId, initialProduct, vehicles = [], category = null }) {
  const contact = getContact(useSiteSettings());
  const [product, setProduct] = useState(initialProduct);
  const [state, setState] = useState(
    initialProduct ? "ready" : productId.startsWith("servishazir-") ? "missing" : "loading"
  );
  const [shareNote, setShareNote] = useState("");

  useEffect(() => {
    if (initialProduct || productId.startsWith("servishazir-")) return undefined;
    let alive = true;
    getDoc(doc(db, "products", productId))
      .then((snapshot) => {
        if (!alive) return;
        const data = snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
        if (data && data.isActive !== false && data.title) {
          setProduct(data);
          setState("ready");
        } else {
          setState("missing");
        }
      })
      .catch(() => alive && setState("missing"));
    return () => {
      alive = false;
    };
  }, [productId, initialProduct]);

  if (state !== "ready" || !product) {
    return (
      <section className="status-page">
        <div className="container container--narrow">
          <h1>{state === "loading" ? "Ürün yükleniyor…" : "Bu ürün şu anda yayında değil."}</h1>
          {state === "missing" ? (
            <>
              <p className="lead">Ürün kaldırılmış veya adı değişmiş olabilir. Katalogdan benzer seçeneklere bakabilirsiniz.</p>
              <div className="actions">
                <Link className="btn btn-primary" href="/urunler">Ürünlere dön</Link>
                <a className="btn btn-outline" href={contact.whatsappHref()} target="_blank" rel="noreferrer">
                  <Icon name="whatsapp" size={18} /> WhatsApp ile sorun
                </a>
              </div>
            </>
          ) : null}
        </div>
      </section>
    );
  }

  const price = getProductPricing(product);
  const photos = productImages(product);
  const images = photos.length ? photos : [{ url: FALLBACK_IMAGE, thumb: FALLBACK_IMAGE }];
  const features = Array.isArray(product.features) ? product.features : [];
  const isServis = product.source === "servishazir";

  const whatsappText = [
    `Merhaba, "${product.title}" hakkında bilgi ve teklif almak istiyorum.`,
    product.category ? `Kategori: ${product.category}` : "",
    product.material ? `Malzeme: ${product.material}` : "",
    price.hasRealPrice ? `Listelenen fiyat: ${price.finalText}` : "",
    `Ürün: ${absoluteUrl(`/urunler/${encodeURIComponent(productId)}`)}`,
    "Aracım (marka / model / yıl): ",
  ]
    .filter(Boolean)
    .join("\n");

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.title, text: `${product.title} | AKC Oto Kılıf`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareNote("Bağlantı kopyalandı.");
    } catch (error) {
      if (error?.name !== "AbortError") setShareNote("Bağlantı kopyalanamadı; adres çubuğundan paylaşabilirsiniz.");
    }
    window.setTimeout(() => setShareNote(""), 3200);
  }

  const specs = [
    ["Uyumlu araç", vehicleText(product)],
    ["Kategori", product.category],
    ["Malzeme", product.material],
    ["Renk", product.color],
    ["Marka", product.brand],
    ["Ürün kodu", product.sku],
    isServis ? ["Stok", product.inStock ? "Stokta" : "Stok durumunu sorun"] : null,
  ].filter((item) => item && item[1]);

  return (
    <>
      <section className="product-detail">
        <div className="container product-detail-grid">
          <ProductGallery key={productId} images={images} title={product.title} />

          <div className="product-detail-copy">
            <nav className="breadcrumb" aria-label="İçerik yolu">
              <Link href="/">Ana Sayfa</Link>
              <Icon name="chevron" size={14} />
              <Link href="/urunler">Ürünler</Link>
              <Icon name="chevron" size={14} />
              {category ? (
                <>
                  <Link href={category.href}>{category.name}</Link>
                  <Icon name="chevron" size={14} />
                </>
              ) : null}
              <span>{product.title}</span>
            </nav>

            <h1>{product.title}</h1>

            <div className="product-detail-price">
              {price.oldText ? <del>{price.oldText}</del> : null}
              <strong>{price.finalText}</strong>
              {price.note ? <small>{price.note}</small> : null}
            </div>

            {product.description ? <p className="lead product-detail-text">{product.description}</p> : null}

            {features.length ? (
              <ul className="check-list product-detail-features">
                {features.map((item) => (
                  <li key={item}>
                    <Icon name="check" size={18} />
                    {item}
                  </li>
                ))}
              </ul>
            ) : null}

            {specs.length ? (
              <dl className="definition-list product-detail-specs">
                {specs.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            <div className="actions">
              <a
                className="btn btn-primary btn-lg"
                href={contact.whatsappHref(whatsappText)}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackEvent("product_inquiry", { product_title: product.title, page_path: "product_detail" })}
              >
                <Icon name="whatsapp" size={18} /> WhatsApp ile bilgi al
              </a>
              <button className="btn btn-outline btn-lg" type="button" onClick={share}>
                <Icon name="share" size={18} /> Paylaş
              </button>
            </div>
            <p className="product-detail-note" role="status" aria-live="polite">
              {shareNote || "Fiyat ve süre, aracınızın marka, model ve yılına göre netleşir. Montaj Karatay'daki atölyemizde yapılır."}
            </p>
          </div>
        </div>
      </section>

      <section className="section section--tight section-alt">
        <div className="container product-detail-more">
          <h2>Aracınıza uyacak mı?</h2>
          <p>
            Telefonla arayın ya da teklif formuna marka, model ve yılı yazın; uygun malzeme ve renk seçeneklerini
            birlikte netleştirelim.
            {vehicles.length ? " Araca özel notlar: " : null}
            {vehicles.map((item, index) => (
              <span key={item.href}>
                {index ? ", " : null}
                <Link href={item.href}>{item.name} koltuk kılıfı</Link>
              </span>
            ))}
          </p>
          <div className="actions">
            <a className="btn btn-outline" href={contact.phoneHref}>
              <Icon name="phone" size={18} /> {contact.phoneDisplay}
            </a>
            <Link className="btn btn-ghost" href="/urunler">
              Tüm ürünler <Icon name="arrow" size={18} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
