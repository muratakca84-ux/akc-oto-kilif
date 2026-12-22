"use client";

import { slugify } from "@/lib/slug";
import AdminIcon from "./AdminIcon";
import { Card, Field } from "./AdminUI";

const TEXTURES = [
  ["leather", "Deri"],
  ["fabric", "Kumaş"],
  ["suede", "Süet"],
];
const COLORS = [
  ["body", "Dış"],
  ["insert", "Orta"],
  ["stitch", "Dikiş"],
];
const newId = (name) => `${slugify(name) || "secenek"}-${Date.now().toString(36)}`;

function RowActions({ list, index, onChange, name }) {
  const swap = (step) => {
    const next = [...list];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    onChange(next);
  };
  return (
    <div className="adm-row adm-row--tight">
      <button type="button" className="adm-icon-btn is-up" disabled={index === 0} onClick={() => swap(-1)} aria-label={`${name}: yukarı taşı`}>
        <AdminIcon name="arrow" />
      </button>
      <button type="button" className="adm-icon-btn is-down" disabled={index === list.length - 1} onClick={() => swap(1)} aria-label={`${name}: aşağı taşı`}>
        <AdminIcon name="arrow" />
      </button>
      <button
        type="button"
        className="adm-icon-btn adm-icon-btn--danger"
        disabled={list.length === 1}
        onClick={() => onChange(list.filter((_, i) => i !== index))}
        aria-label={`${name}: kaldır`}
      >
        <AdminIcon name="trash" />
      </button>
    </div>
  );
}

/** 3D koltukta denenen malzemeler ve renk kombinasyonları. İlk sıradaki, sayfa açılınca görünen seçimdir. */
export default function MaterialsEditor({ fabrics, combos, setFabrics, setCombos }) {
  const patch = (list, index, values) => list.map((item, i) => (i === index ? { ...item, ...values } : item));

  return (
    <>
      <Card
        title="Renk kombinasyonları"
        description="3D koltuk ilk sıradaki renkle açılır."
        actions={
          <button
            type="button"
            className="adm-btn adm-btn--secondary adm-btn--sm"
            onClick={() => setCombos([...combos, { id: newId("renk"), name: "Yeni renk", body: "#1a1a1a", insert: "#7a7a7a", stitch: "#d0d0d0" }])}
          >
            <AdminIcon name="plus" size={16} /> Renk ekle
          </button>
        }
      >
        <ul className="adm-options">
          {combos.map((combo, index) => (
            <li key={combo.id} className="adm-combo">
              <input className="adm-input" value={combo.name} aria-label="Renk adı" onChange={(event) => setCombos(patch(combos, index, { name: event.target.value }))} />
              {COLORS.map(([key, label]) => (
                <label key={key}>
                  <input type="color" value={combo[key]} onChange={(event) => setCombos(patch(combos, index, { [key]: event.target.value }))} />
                  <span>{label}</span>
                </label>
              ))}
              <RowActions list={combos} index={index} onChange={setCombos} name={combo.name} />
            </li>
          ))}
        </ul>
      </Card>

      <Card
        title="Malzemeler"
        actions={
          <button
            type="button"
            className="adm-btn adm-btn--secondary adm-btn--sm"
            onClick={() => setFabrics([...fabrics, { id: newId("malzeme"), name: "Yeni malzeme", texture: "leather", text: "", traits: [] }])}
          >
            <AdminIcon name="plus" size={16} /> Malzeme ekle
          </button>
        }
      >
        <ul className="adm-options">
          {fabrics.map((fabric, index) => (
            <li key={fabric.id}>
              <div className="adm-option-head">
                <strong>{fabric.name || "Adsız"}</strong>
                <RowActions list={fabrics} index={index} onChange={setFabrics} name={fabric.name} />
              </div>
              <div className="adm-form">
                <Field label="Ad">
                  <input className="adm-input" value={fabric.name} onChange={(event) => setFabrics(patch(fabrics, index, { name: event.target.value }))} />
                </Field>
                <Field label="Orta bölgenin dokusu">
                  <select className="adm-input" value={fabric.texture || "leather"} onChange={(event) => setFabrics(patch(fabrics, index, { texture: event.target.value }))}>
                    {TEXTURES.map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Açıklama" wide>
                  <textarea className="adm-input" rows={2} value={fabric.text || ""} onChange={(event) => setFabrics(patch(fabrics, index, { text: event.target.value }))} />
                </Field>
                <Field label="Özellikler" hint="Virgülle ayırın" wide>
                  <input
                    className="adm-input"
                    defaultValue={(fabric.traits || []).join(", ")}
                    onChange={(event) =>
                      setFabrics(
                        patch(fabrics, index, {
                          traits: event.target.value
                            .split(",")
                            .map((item) => item.trim())
                            .filter(Boolean),
                        })
                      )
                    }
                  />
                </Field>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
