import Link from "next/link";

const LINK = /\[([^\]]+)\]\((\/[^)\s]*)\)/g;

/** İçerik verisindeki [metin](/yol) iç bağlantılarını Link'e çevirir; geri kalan düz metindir. */
export default function RichText({ text = "" }) {
  const parts = [];
  let last = 0;
  for (const match of String(text).matchAll(LINK)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push(
      <Link key={`${match.index}-${match[2]}`} href={match[2]}>
        {match[1]}
      </Link>
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}
