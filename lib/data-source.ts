export type DataSource = "mock" | "database"

/**
 * Where the storefront reads from.
 *
 *   DATA_SOURCE=mock      → realistic demo catalogue (data/mock/*)
 *   DATA_SOURCE=database  → live Supabase tables
 *
 * Components never know which source is active — they consume the same
 * helpers in lib/catalog.ts. Defaults to "mock" so the demo is complete out
 * of the box.
 */
export const DATA_SOURCE: DataSource =
  (process.env.DATA_SOURCE ?? "mock") === "database" ? "database" : "mock"

export const IS_MOCK = DATA_SOURCE === "mock"
export const IS_DATABASE = DATA_SOURCE === "database"