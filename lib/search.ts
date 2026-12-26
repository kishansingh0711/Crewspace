// Case-insensitive text match on Postgres (SQLite is already case-insensitive for plain letters).
export const ci: object = process.env.DATABASE_URL?.startsWith("postgres") ? { mode: "insensitive" } : {};
