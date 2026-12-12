import { Fragment, type ReactNode } from "react";

/**
 * Safe renderer for a small Markdown subset — produces React elements only (never
 * innerHTML), so stored content cannot inject scripts.
 * Supported: "## " / "### " headings, "- " lists, "> " quotes, blank-line paragraphs,
 * **bold**, *italic*, [text](https://…) links (https and site-relative only).
 */
function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0, m: RegExpExecArray | null, i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={key + i++}>{m[1]}</strong>);
    else if (m[2]) out.push(<em key={key + i++}>{m[2]}</em>);
    else {
      const href = m[4];
      const safe = /^https:\/\//.test(href) || /^\/(?!\/)/.test(href);
      out.push(safe
        ? <a key={key + i++} href={href} className="link" {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{m[3]}</a>
        : <Fragment key={key + i++}>{m[3]}</Fragment>);
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function RichText({ source, className, lang }: { source: string; className?: string; lang?: string }) {
  const blocks = source.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div lang={lang} className={className ?? "space-y-5 text-body-lg leading-relaxed text-ink"}>
      {blocks.map((b, i) => {
        const k = "b" + i;
        if (b.startsWith("### ")) return <h3 key={k} className="pt-2 text-h3">{inline(b.slice(4), k)}</h3>;
        if (b.startsWith("## ")) return <h2 key={k} className="pt-4 text-h2">{inline(b.slice(3), k)}</h2>;
        const lines = b.split("\n");
        if (lines.every((l) => /^[-*] /.test(l))) return <ul key={k} className="list-disc space-y-1 pl-6">{lines.map((l, j) => <li key={j}>{inline(l.slice(2), k + j)}</li>)}</ul>;
        if (lines.every((l) => l.startsWith("> "))) return <blockquote key={k} className="border-l-2 border-leaf pl-5 text-ink-secondary">{inline(lines.map((l) => l.slice(2)).join(" "), k)}</blockquote>;
        return <p key={k}>{lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l, k + j)}</Fragment>)}</p>;
      })}
    </div>
  );
}
