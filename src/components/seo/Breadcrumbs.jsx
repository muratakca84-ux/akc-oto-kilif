import { Fragment } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";

/** Görünür içerik yolu; aynı öğeler breadcrumbJsonLd ile yapısal veriye de yazılır. */
export default function Breadcrumbs({ items }) {
  return (
    <nav className="breadcrumb" aria-label="İçerik yolu">
      {items.map((item, index) => (
        <Fragment key={item.path || item.name}>
          {index > 0 ? <Icon name="chevron" size={14} /> : null}
          {index < items.length - 1 ? <Link href={item.path}>{item.name}</Link> : <span>{item.name}</span>}
        </Fragment>
      ))}
    </nav>
  );
}
