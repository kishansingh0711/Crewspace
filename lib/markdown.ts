const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = (s: string) =>
  esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
export function renderMarkdown(src: string) {
  const out: string[] = [];
  let code = false, list = false;
  const close = () => { if (list) { out.push("</ul>"); list = false; } };
  for (const line of src.split("\n")) {
    if (line.startsWith("```")) { close(); out.push(code ? "</pre>" : "<pre>"); code = !code; continue; }
    if (code) { out.push(esc(line) + "\n"); continue; }
    const h = /^(#{1,3}) (.*)/.exec(line), li = /^[-*] (\[[ x]\] )?(.*)/.exec(line);
    if (li) { if (!list) { out.push("<ul>"); list = true; } out.push(`<li>${li[1] ? (li[1].includes("x") ? "☑ " : "☐ ") : ""}${inline(li[2])}</li>`); continue; }
    close();
    if (h) out.push(`<h${h[1].length + 1}>${inline(h[2])}</h${h[1].length + 1}>`);
    else if (line.trim()) out.push(`<p>${inline(line)}</p>`);
  }
  close();
  if (code) out.push("</pre>");
  return out.join("");
}
