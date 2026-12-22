import Link from "next/link";
import Icon from "@/components/Icon";
import ProductGrid from "@/components/ProductGrid";

/** Başlıklı ürün bölümü; ürün yoksa hiç görünmez. */
export default function ProductSection({ title, text, products, href = "/urunler", cta = "Tüm ürünler", alt = false }) {
  if (!products.length) return null;
  return (
    <section className={`section ${alt ? "section-alt" : ""}`}>
      <div className="container">
        <header className="section-head section-head--row" data-reveal>
          <h2>{title}</h2>
          <div>
            {text ? <p>{text}</p> : null}
            <Link className="link-arrow" href={href}>
              {cta} <Icon name="arrow" size={16} />
            </Link>
          </div>
        </header>
        <ProductGrid products={products} />
      </div>
    </section>
  );
}
