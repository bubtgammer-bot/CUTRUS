// Deliberately tiny and text-only: no raw HTML is ever injected.
export function Markdown({ text }: { text: string }) {
  return <>{text.split(/\n{2,}|\n(?=## )|(?<=^## .*)\n/m).map((block, i) => {
    const b = block.trim();
    if (!b) return null;
    if (b.startsWith("## ")) return <h2 key={i}>{b.slice(3)}</h2>;
    if (b.startsWith("- ")) return <ul key={i}>{b.split("\n").map((l, j) => <li key={j}>{l.replace(/^- /, "")}</li>)}</ul>;
    return <p key={i}>{b}</p>;
  })}</>;
}
