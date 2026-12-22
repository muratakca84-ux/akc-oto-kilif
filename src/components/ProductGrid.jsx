"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import Icon from "@/components/Icon";
import { trackEvent } from "@/lib/analytics";
import { getProductPricing } from "@/lib/pricing";
import { getContact } from "@/lib/site-config";
import { useSiteSettings } from "@/lib/use-site-settings";

// Görselsiz ürünler için örnek fotoğraflar.
const FALLBACK_IMAGES = [
  "/images/hero-premium-seat-covers.webp",
  "/images/seat-stitch-detail.webp",
  "/images/suv-seat-cover-installation.webp",
];

export function vehicleText(product) {
  return [product.vehicleBrand, product.vehicleModel, product.vehicleYears].filter(Boolean).join(" ");
}

/** Ürün kartları (katalog, ana sayfa, araç ve kategori sayfaları). */
export default function ProductGrid({ products }) {
  const contact = getContact(useSiteSettings());

  function whatsappFor(product, price) {
    const lines = [
      `Merhaba, "${product.title || "ürün"}" hakkında bilgi ve teklif almak istiyorum.`,
      product.material ? `Malzeme: ${product.material}` : "",
      price.hasRealPrice ? `Listelenen fiyat: ${price.finalText}` : "",
      "Aracım: ",
    ];
    return contact.whatsappHref(lines.filter(Boolean).join("\n"));
  }

  return (
    <div className="product-grid" data-reveal="stagger">
      {products.map((product, index) => {
        const price = getProductPricing(product);
        const href = product.id ? `/urunler/${encodeURIComponent(product.id)}` : "";
        const facts = [
          ["Araç", vehicleText(product)],
          ["Malzeme", product.material],
          ["Renk", product.color],
          ["Marka", product.brand],
        ].filter(([, value]) => value);
        return (
          <article className={`product-card ${href ? "has-link" : ""}`} key={product.id || product.title}>
            <div className="product-media">
              <img
                src={product.thumbUrl || product.imageUrl || FALLBACK_IMAGES[index % FALLBACK_IMAGES.length]}
                alt={product.title || "Ürün görseli"}
                loading={index < 3 ? "eager" : "lazy"}
                decoding="async"
                width={800}
                height={600}
              />
              {product.isFeatured ? <span className="product-flag">Öne çıkan</span> : null}
              {product.source === "servishazir" && !product.inStock ? <span className="product-flag">Stok sorunuz</span> : null}
              {product.imageCount > 1 ? (
                <span className="product-count">
                  <Icon name="camera" size={14} /> {product.imageCount}
                </span>
              ) : null}
            </div>
            <div className="product-body">
              <span className="product-category">{product.category || "Özel üretim"}</span>
              <h3>
                {href ? (
                  <Link className="product-link" href={href} prefetch={false}>
                    {product.title}
                  </Link>
                ) : (
                  product.title
                )}
              </h3>
              {product.description ? <p>{product.description}</p> : null}
              {facts.length ? (
                <dl className="product-spec">
                  {facts.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              <div className="product-footer">
                <div className="product-price">
                  {price.oldText ? <del>{price.oldText}</del> : null}
                  <strong>{price.finalText}</strong>
                  {price.note ? <small>{price.note}</small> : null}
                </div>
                <a
                  className="btn btn-primary btn-sm"
                  href={whatsappFor(product, price)}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackEvent("product_inquiry", { product_title: product.title || "" })}
                >
                  <Icon name="whatsapp" size={16} /> Bilgi al
                </a>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
