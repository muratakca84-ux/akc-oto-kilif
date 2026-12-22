import { cache } from "react";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import FloatingContactButtons from "@/components/FloatingContactButtons";
import ProductDetail from "@/components/ProductDetail";
import { getProductPricing } from "@/lib/pricing";
import { getProductById, listPublicProducts } from "@/lib/products";
import { listItem } from "@/lib/product-gallery";
import { similarProducts, vehiclePagesOf } from "@/lib/product-match";
import { PRODUCT_CATEGORY_PAGES } from "@/lib/seo-content/kategoriler";
import ProductSection from "@/components/ProductSection";
import LinkGrid from "@/components/seo/LinkGrid";
import { absoluteUrl, isThinProduct, safeJsonLd } from "@/lib/seo";

// Firestore ve Servis Hazır ürünleri 5 dakikada bir tazelenir.
export const revalidate = 300;

// Ürün sayfaları ilk ziyarette üretilir ve 5 dakika önbellekte tutulur (ISR).
export async function generateStaticParams() {
  return [];
}

const loadProduct = cache(async (id) => getProductById(decodeURIComponent(id)));

const FALLBACK_IMAGE = "/images/hero-premium-seat-covers.jpg";

const categoryPage = (product) => PRODUCT_CATEGORY_PAGES.find((item) => item.name === product.category);

function titleOf(product) {
  if (product.seoTitle) return product.seoTitle;
  const long = `${product.title} | AKC Oto Kılıf Konya`;
  return long.length <= 65 ? long : `${product.title} | AKC`;
}

function describe(product) {
  const text = product.seoDescription || product.description || `${product.title}: araca özel ölçü ve Konya'da profesyonel montaj.`;
  return text.length > 158 ? `${text.slice(0, 155).trimEnd()}…` : text;
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const result = await loadProduct(id);
  const path = `/urunler/${id}`;

  if (!result.product) {
    return {
      title: { absolute: "Ürün | AKC Oto Kılıf" },
      alternates: { canonical: path },
      ...(result.notFound ? { robots: { index: false, follow: true } } : {}),
    };
  }

  const { product } = result;
  const image = product.imageUrl || FALLBACK_IMAGE;
  const title = titleOf(product);
  const description = describe(product);
  return {
    // urunler/layout başlık şablonu tanımlamadığı için tam başlık verilir.
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    ...(isThinProduct(product) ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title,
      description,
      url: path,
      type: "website",
      images: [{ url: image, alt: product.title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

function productJsonLd(product, id) {
  const url = absoluteUrl(`/urunler/${id}`);
  const price = getProductPricing(product);
  const amount = Number(
    price.hasRealPrice
      ? Number(product.discountPriceAmount) > 0 && Number(product.discountPriceAmount) < Number(product.priceAmount || Infinity)
        ? product.discountPriceAmount
        : product.priceAmount || product.discountPriceAmount
      : 0
  );
  const images = product.images.length ? product.images.map((photo) => photo.url) : [FALLBACK_IMAGE];
  const category = categoryPage(product);
  const vehicle = [product.vehicleBrand, product.vehicleModel, product.vehicleYears].filter(Boolean).join(" ");
  const properties = [...(vehicle ? [["Uyumlu araç", vehicle]] : []), ...product.features.map((value) => ["Özellik", value])];

  const item = {
    "@type": "Product",
    "@id": `${url}#product`,
    name: product.title,
    description: describe(product),
    image: images.map((image) => (/^https?:\/\//i.test(image) ? image : absoluteUrl(image))),
    url,
    ...(product.category ? { category: product.category } : {}),
    ...(product.material ? { material: product.material } : {}),
    ...(product.color ? { color: product.color } : {}),
    ...(product.sku ? { sku: product.sku } : {}),
    ...(properties.length ? { additionalProperty: properties.map(([name, value]) => ({ "@type": "PropertyValue", name, value })) } : {}),
    brand: { "@type": "Brand", name: product.brand || "AKC Oto Kılıf" },
  };

  // Fiyat yoksa offers eklenmez (Google'a sahte fiyat verilmez).
  if (price.hasRealPrice && Number.isFinite(amount) && amount > 0) {
    item.offers = {
      "@type": "Offer",
      url,
      price: amount,
      priceCurrency: product.currency || "TRY",
      seller: { "@id": `${absoluteUrl("/")}#business` },
      ...(product.source === "servishazir"
        ? { availability: product.inStock ? "https://schema.org/InStock" : "https://schema.org/BackOrder" }
        : // Kılıflar siparişle, araca göre dikilir.
          { availability: "https://schema.org/MadeToOrder", itemCondition: "https://schema.org/NewCondition" }),
    };
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      item,
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Ürünler", item: absoluteUrl("/urunler") },
          ...(category ? [{ "@type": "ListItem", position: 3, name: category.name, item: absoluteUrl(`/urunler/kategori/${category.slug}`) }] : []),
          { "@type": "ListItem", position: category ? 4 : 3, name: product.title, item: url },
        ],
      },
    ],
  };
}

export default async function ProductPage({ params }) {
  const { id } = await params;
  const result = await loadProduct(id);
  if (result.notFound) notFound();

  const productId = decodeURIComponent(id);
  const product = result.product;
  const similar = product ? similarProducts((await listPublicProducts()).filter((item) => !isThinProduct(item)), product).map(listItem) : [];
  const category = product && categoryPage(product);
  const vehicles = product ? vehiclePagesOf(product).map((model) => ({ href: `/arac/${model.brand}/${model.slug}`, name: model.fullName })) : [];

  return (
    <>
      <SiteHeader />
      <FloatingContactButtons />
      {result.product ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(productJsonLd(result.product, id)) }}
        />
      ) : null}
      <main>
        <ProductDetail
          productId={productId}
          initialProduct={product || null}
          vehicles={vehicles}
          category={category ? { href: `/urunler/kategori/${category.slug}`, name: category.name } : null}
        />
        <ProductSection
          title="Benzer ürünler"
          products={similar}
          href={category ? `/urunler/kategori/${category.slug}` : "/urunler"}
          cta={category ? `Tüm ${category.name.toLocaleLowerCase("tr").replace("suv", "SUV")} ürünleri` : "Tüm ürünler"}
        />
        <LinkGrid
          eyebrow="Montaj ve hizmetler"
          title="Ürünü aracınıza uyguluyoruz"
          items={[
            {
              href: "/hizmetler/araca-ozel-oto-kilif",
              title: "Araca özel oto kılıf",
              text: "Model uyumlu ölçü, malzeme seçimi ve Karatay'daki atölyede montaj.",
            },
            {
              href: "/hizmetler/ticari-arac-koltuk-kilifi",
              title: "Ticari araç koltuk kılıfı",
              text: "Taksi, servis ve filo araçları için dayanıklı malzemeler.",
            },
            {
              href: "/araclar",
              title: "Aracınızın sayfasını bulun",
              text: "Marka ve modele göre koltuk yapısı notları ve sık sorulanlar.",
            },
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}
