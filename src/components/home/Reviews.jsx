"use client";

import { useEffect, useState } from "react";
import { collection, limit, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import Icon from "@/components/Icon";

/**
 * Gerçek müşteri yorumları. Kaynak: Firestore "reviews" koleksiyonu
 * { name, text, rating (1-5), vehicle?, isPublished: true, sortOrder? }.
 * Kayıt yoksa (veya okunamazsa) ve googleReviewsUrl boşsa bölüm hiç görünmez.
 */
export default function Reviews({ settings }) {
  const [reviews, setReviews] = useState([]);
  const googleUrl = /^https:\/\//.test(settings.googleReviewsUrl || "") ? settings.googleReviewsUrl : "";

  useEffect(() => {
    return onSnapshot(
      query(collection(db, "reviews"), where("isPublished", "==", true), limit(12)),
      (snapshot) =>
        setReviews(
          snapshot.docs
            .map((item) => ({ id: item.id, ...item.data() }))
            .filter((item) => String(item.text || "").trim() && String(item.name || "").trim())
            .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0))
            .slice(0, 6)
        ),
      () => setReviews([])
    );
  }, []);

  if (!reviews.length && !googleUrl) return null;

  return (
    <section id="yorumlar" className="section" aria-labelledby="yorumlar-baslik">
      <div className="container">
        <header className="section-head section-head--row" data-reveal>
          <div>
            <p className="eyebrow">{settings.reviewsEyebrow}</p>
            <h2 id="yorumlar-baslik">{settings.reviewsTitle}</h2>
          </div>
          {googleUrl ? (
            <a className="btn btn-outline" href={googleUrl} target="_blank" rel="noreferrer">
              Google yorumlarını okuyun <Icon name="external" size={16} />
            </a>
          ) : null}
        </header>

        {reviews.length ? (
          <ul className="review-list" data-reveal="stagger">
            {reviews.map((review) => {
              const rating = Math.max(0, Math.min(5, Math.round(Number(review.rating) || 0)));
              return (
                <li key={review.id}>
                  <blockquote>
                    {rating ? (
                      <span className="review-stars" aria-label={`5 üzerinden ${rating} puan`}>
                        {Array.from({ length: rating }, (_, index) => (
                          <Icon key={index} name="star" size={16} />
                        ))}
                      </span>
                    ) : null}
                    <p>{review.text}</p>
                    <footer>
                      <strong>{review.name}</strong>
                      {review.vehicle ? <span>{review.vehicle}</span> : null}
                    </footer>
                  </blockquote>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
