"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import AdminIcon from "./AdminIcon";

const norm = (value) => String(value || "").toLocaleLowerCase("tr");

/** ⌘K / Ctrl+K: bölüm, talep, ürün ve ayar arama. items: [{ id, group, label, note, icon, run }] */
export default function CommandPalette({ items, onClose }) {
  const dialogRef = useRef(null);
  const [text, setText] = useState("");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const found = useMemo(() => {
    const words = norm(text).split(/\s+/).filter(Boolean);
    if (!words.length) return items.filter((item) => item.start).slice(0, 14);
    return items.filter((item) => words.every((word) => norm(`${item.label} ${item.note} ${item.group}`).includes(word))).slice(0, 14);
  }, [items, text]);
  const active = Math.min(index, found.length - 1);

  function run(item) {
    if (!item) return;
    onClose();
    item.run();
  }

  function onKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = (active + step + found.length) % (found.length || 1);
      setIndex(next);
      document.getElementById(`palet-${next}`)?.scrollIntoView({ block: "nearest" });
    }
    if (event.key === "Enter") {
      event.preventDefault();
      run(found[active]);
    }
  }

  return (
    <dialog ref={dialogRef} className="adm-palette" aria-label="Panelde ara" onClose={onClose} onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="adm-palette-search">
        <AdminIcon name="search" />
        <input
          autoFocus
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setIndex(0);
          }}
          onKeyDown={onKeyDown}
          placeholder="Müşteri, telefon, ürün veya ayar ara"
          role="combobox"
          aria-expanded="true"
          aria-controls="palet-liste"
          aria-activedescendant={found.length ? `palet-${active}` : undefined}
        />
        <kbd>esc</kbd>
      </div>
      <ul id="palet-liste" role="listbox">
        {found.map((item, i) => (
          <li
            key={item.id}
            id={`palet-${i}`}
            role="option"
            aria-selected={i === active}
            className={i === active ? "is-active" : ""}
            onMouseMove={() => i !== active && setIndex(i)}
            onClick={() => run(item)}
          >
            <AdminIcon name={item.icon} />
            <span>
              <strong>{item.label}</strong>
              {item.note ? <small>{item.note}</small> : null}
            </span>
            <em>{item.group}</em>
          </li>
        ))}
        {found.length === 0 ? <li className="is-empty">“{text}” için sonuç yok.</li> : null}
      </ul>
    </dialog>
  );
}
