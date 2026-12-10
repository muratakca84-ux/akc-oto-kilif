import Link from "next/link";
import Icon from "@/components/Icon";

/** Açıklayıcı bağlantı kartları (iç linkleme). items: [{ href, title, text, cta }] */
export default function LinkGrid({ eyebrow, title, items = [], alt = false }) {
  if (!items.length) return null;
  return (
    <section className={`section ${alt ? "section-alt" : ""}`}>
      <div className="container">
        <header className="section-head" data-reveal>
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h2>{title}</h2>
        </header>
        <div className="related-grid" data-reveal="stagger">
          {items.map((item) => (
            <Link key={item.href} className="related-card" href={item.href}>
              <strong>{item.title}</strong>
              {item.text ? <span>{item.text}</span> : null}
              <span className="link-arrow">
                {item.cta || "İncele"} <Icon name="arrow" size={16} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
