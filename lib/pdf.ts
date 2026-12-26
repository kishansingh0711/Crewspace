/** Refuses PDFs that carry scripts, auto-run commands or hidden files. This is a basic check, not a virus scanner. */
export function riskyPdf(buf: Buffer) {
  return /\/(JavaScript|Launch|EmbeddedFile)\b|\/JS\s*[(<\d]/.test(buf.toString("latin1"));
}
