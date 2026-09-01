export type DataSource = "mock" | "database"

/**
 * Where the storefront reads from.
 *
 *   DATA_SOURCE=mock      → realistic demo catalogue (data/mock/*)
 *   DATA_SOURCE=database  → live Supabase tables
 *
 * Components never know which source is active — they consume the same
 * helpers in lib/catalog.ts. Defaults to "database" so wishlist, cart, and
 * checkout flows (which persist to Supabase) always work against real
 * product IDs. Set DATA_SOURCE=mock only when a live database is absent.
 */
export const DATA_SOURCE: DataSource =
  (process.env.DATA_SOURCE ?? "database") === "database" ? "database" : "mock"

export const IS_MOCK = DATA_SOURCE === "mock"
export const IS_DATABASE = DATA_SOURCE === "database"