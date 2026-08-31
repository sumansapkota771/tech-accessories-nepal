/**
 * Mock data store (DATA_SOURCE=mock).
 *
 * Everything the helper layer needs from the demo catalogue lives here.
 * The store is intentionally function-based so a fresh, realistic dataset is
 * produced on each render — IDs are stable strings, so navigation, homepage
 * sections and articles can reference products by ID safely.
 */

export { buildMockCategories } from "./categories"
export { buildMockBrands } from "./brands"
export { buildMockProducts } from "./products"
export { buildMockReviews } from "./reviews"
export { buildMockArticles, getMockBlogCategories, getMockBlogAuthors } from "./articles"
export { buildMockProjects } from "./projects"
export { buildMockNav } from "./navigation"
export { buildMockHomepageSections } from "./homepage"

import { buildMockProducts } from "./products"
import { buildMockProjects } from "./projects"
import { buildMockReviews } from "./reviews"

export interface StoreSnapshot {
  products: ReturnType<typeof buildMockProducts>
  reviews: ReturnType<typeof buildMockReviews>
  projects: ReturnType<typeof buildMockProjects>
}

/** One consistent snapshot of demo records, rebuilt per request. */
export function createMockSnapshot(): StoreSnapshot {
  return {
    products: buildMockProducts(),
    reviews: buildMockReviews(),
    projects: buildMockProjects(),
  }
}

export type MockSnapshot = StoreSnapshot