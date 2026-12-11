import Icon from "@/components/Icon";
import { BUSINESS, whatsappLink } from "@/lib/seo";

/** Koyu deri bantlı teklif çağrısı; WhatsApp mesajı sayfaya göre hazırlanır. */
export default function CtaBand({ title = "Aracınız için teklif alın.", text, message, button = "WhatsApp'tan yazın" }) {
  return (
    <section className="section section-leather">
      <div className="container cta-band">
        <div data-reveal>
          <p className="eyebrow eyebrow--light">Konya · Karatay atölye</p>
          <h2>{title}</h2>
          <p>
            {text ||
              `${BUSINESS.address}. Marka, model, yıl ve koltuk fotoğrafını WhatsApp'tan gönderin; malzeme seçenekleri ve fiyatı aracınıza göre paylaşalım.`}
          </p>
        </div>
        <a className="btn btn-light btn-lg" href={whatsappLink(message)} target="_blank" rel="noreferrer">
          <Icon name="whatsapp" size={18} /> {button}
        </a>
      </div>
    </section>
  );
}
