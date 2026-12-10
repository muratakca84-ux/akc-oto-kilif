import Icon from "@/components/Icon";
import { PHONE_HREF, BUSINESS } from "@/lib/seo";
import RichText from "./RichText";

/** Sayfada görünen SSS (FAQPage yapısal verisi yalnız bu içerikten üretilir). */
export default function FaqSection({ title = "Sık sorulan sorular", intro, faqs = [], alt = false }) {
  if (!faqs.length) return null;
  return (
    <section id="sss" className={`section ${alt ? "section-alt" : ""}`}>
      <div className="container faq-layout">
        <header className="section-head" data-reveal>
          <p className="eyebrow">SSS</p>
          <h2>{title}</h2>
          {intro ? <p>{intro}</p> : null}
          <a className="link-arrow" href={PHONE_HREF}>
            <Icon name="phone" size={16} /> {BUSINESS.phone}
          </a>
        </header>
        <div className="faq-list" data-reveal="stagger">
          {faqs.map((item) => (
            <details key={item.q}>
              <summary>
                {item.q}
                <Icon name="plus" size={18} />
              </summary>
              <p>
                <RichText text={item.a} />
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
