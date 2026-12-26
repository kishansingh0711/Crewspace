// SQLite has no list columns, so small lists are stored as comma-separated text.
export const toList = (s: string | null | undefined): string[] => (s ? s.split(",").filter(Boolean) : []);
export const fromList = (a: string[]): string => a.join(",");
