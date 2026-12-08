"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import Icon from "@/components/Icon";
import { getContact, logoSrc } from "@/lib/site-config";
import { SERVICE_PAGES } from "@/lib/seo";
import { NAV_BRANDS, NAV_DISTRICTS, NAV_GUIDES } from "@/lib/seo-content/nav";
import { useSiteSettings } from "@/lib/use-site-settings";

export default function SiteFooter() {
  const settings = useSiteSettings();
  const contact = getContact(settings);
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container footer-cta">
        <div>
          <h2>Aracınız için net fiyat alın.</h2>
          <p>Marka, model ve yıl bilgisini paylaşın; en kısa sürede dönüş yapalım.</p>
        </div>
        <div className="footer-cta-actions">
          <a className="btn btn-primary" href={contact.whatsappHref()} target="_blank" rel="noreferrer">
            <Icon name="whatsapp" size={18} /> WhatsApp
          </a>
          <a className="btn btn-on-dark" href={contact.phoneHref}>
            <Icon name="phone" size={18} /> {contact.phoneDisplay}
          </a>
        </div>
      </div>

      <div className="container footer-grid">
        <div className="footer-brand">
          <Link className="brand brand--footer" href="/">
            <img className="brand-logo" src={logoSrc(settings.brandLogoUrl)} alt="" width={44} height={44} loading="lazy" />
            <span className="brand-text">
              <strong>{settings.footerTitle || settings.businessName}</strong>
              <small>{settings.brandSubtitle}</small>
            </span>
          </Link>
          <p>{settings.footerDescription}</p>
          {contact.instagram ? (
            <a className="footer-social" href={contact.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
              <Icon name="instagram" size={18} /> Instagram
            </a>
          ) : null}
        </div>

        <div className="footer-col">
          <h3>Kurumsal</h3>
          <Link href="/">Ana Sayfa</Link>
          <Link href="/urunler">Ürünler</Link>
          <Link href="/#malzeme">Malzeme ve Renk</Link>
          <Link href="/#surec">Çalışma Süreci</Link>
          <Link href="/#galeri">Uygulamalar</Link>
          <Link href="/#sss">Sık Sorulanlar</Link>
        </div>

        <div className="footer-col">
          <h3>Hizmetler</h3>
          {SERVICE_PAGES.map((service) => (
            <Link key={service.slug} href={`/hizmetler/${service.slug}`}>
              {service.title}
            </Link>
          ))}
        </div>

        <div className="footer-col footer-contact">
          <h3>İletişim</h3>
          <a href={contact.phoneHref}>
            <Icon name="phone" size={16} /> {contact.phoneDisplay}
          </a>
          <a href={contact.emailHref}>
            <Icon name="mail" size={16} /> {contact.email}
          </a>
          <a href={contact.directionsUrl} target="_blank" rel="noreferrer">
            <Icon name="pin" size={16} /> {contact.address}
          </a>
          <span>
            <Icon name="clock" size={16} /> {contact.workingHours}
          </span>
        </div>
      </div>

      <div className="container footer-grid footer-grid--links">
        <div className="footer-col">
          <h3>Araç markaları</h3>
          {NAV_BRANDS.slice(0, 7).map((brand) => (
            <Link key={brand.slug} href={`/arac/${brand.slug}`}>
              {brand.name} koltuk kılıfı
            </Link>
          ))}
          <Link href="/araclar">Tüm marka ve modeller</Link>
        </div>

        <div className="footer-col">
          <h3>Konya bölgeleri</h3>
          {NAV_DISTRICTS.map((district) => (
            <Link key={district.slug} href={`/konya/${district.slug}`}>
              {district.name} oto kılıf
            </Link>
          ))}
          <Link href="/konya">Tüm Konya bölgeleri</Link>
        </div>

        <div className="footer-col">
          <h3>Rehber</h3>
          {NAV_GUIDES.slice(0, 5).map((guide) => (
            <Link key={guide.slug} href={`/rehber/${guide.slug}`}>
              {guide.title}
            </Link>
          ))}
          <Link href="/rehber">Tüm rehber yazıları</Link>
        </div>
      </div>

      <div className="container footer-mark" aria-hidden="true">
        {settings.businessName}
      </div>

      <div className="container footer-bottom">
        <span>
          {settings.footerCopy || `© ${year} ${settings.businessName}. Tüm hakları saklıdır.`}
          {" · "}
          <a href="https://yankaremedya.com.tr/web-tasarim" target="_blank" rel="noopener">Web tasarım: Yankare Medya</a>
        </span>
        <nav aria-label="Yasal bağlantılar">
          <Link href="/kvkk">KVKK Aydınlatma Metni</Link>
          <Link href="/gizlilik">Gizlilik ve Çerez Politikası</Link>
        </nav>
      </div>
    </footer>
  );
}
