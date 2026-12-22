"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useId, useMemo } from "react";
import { MAX_IMAGES } from "@/lib/bulk/columns";
import AdminIcon from "./AdminIcon";

/** Ürünün fotoğrafları: { url, thumb } kayıtlı, { file } yüklenmeyi bekliyor. İlki kapaktır. */
export default function ProductPhotos({ photos, onChange }) {
  const inputId = useId();
  const previews = useMemo(() => photos.map((item) => (item.file ? URL.createObjectURL(item.file) : item.thumb || item.url)), [photos]);

  useEffect(() => () => previews.forEach((url) => url.startsWith("blob:") && URL.revokeObjectURL(url)), [previews]);

  function add(files) {
    onChange([...photos, ...files.map((file) => ({ file }))].slice(0, MAX_IMAGES));
  }

  function makeCover(index) {
    const next = [...photos];
    next.unshift(...next.splice(index, 1));
    onChange(next);
  }

  return (
    <div className="adm-photos">
      <span className="adm-label">Fotoğraflar ({photos.length}/{MAX_IMAGES})</span>
      <div className="adm-photos-grid">
        {photos.map((item, index) => (
          <div className="adm-photo" key={previews[index]}>
            <img src={previews[index]} alt="" />
            {index === 0 ? <em>Kapak</em> : <button type="button" className="adm-photo-cover" onClick={() => makeCover(index)}>Kapak yap</button>}
            <button type="button" className="adm-photo-remove" onClick={() => onChange(photos.filter((_, position) => position !== index))} aria-label="Fotoğrafı kaldır">
              <AdminIcon name="close" size={14} />
            </button>
          </div>
        ))}
        {photos.length < MAX_IMAGES ? (
          <label className="adm-photo-add" htmlFor={inputId}>
            <AdminIcon name="plus" size={20} />
            Ekle
          </label>
        ) : null}
      </div>
      <input
        id={inputId}
        className="adm-visually-hidden"
        type="file"
        multiple
        accept="image/*,.heic,.heif"
        onChange={(event) => {
          add([...event.target.files]);
          event.target.value = "";
        }}
      />
      <small className="adm-hint">Birden fazla seçebilirsiniz. Yüklenirken küçültülür.</small>
    </div>
  );
}
