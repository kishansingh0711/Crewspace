export function normalizeIN(raw: string) {
  const m = /^(?:\+91|91|0)?([6-9]\d{9})$/.exec(raw.replace(/[\s\-()]/g, ""));
  return m ? `+91${m[1]}` : null;
}
