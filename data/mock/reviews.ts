import type { Profile, Review } from "@/lib/types"

const now = Date.now()
const daysAgo = (d: number) => new Date(now - d * 86400000).toISOString()

const makeProfile = (id: string, name: string): Profile => ({
  id,
  email: `${id}@example.com`,
  full_name: name,
  phone: null,
  address: null,
  role: "user",
  created_at: daysAgo(400),
  updated_at: daysAgo(20),
})

interface MockReviewSeed {
  product_id: string
  rating: number
  comment: string
  name: string
  daysAgo: number
  image?: string
}

const SEEDS: MockReviewSeed[] = [
  { product_id: "apple-iphone-15", rating: 5, name: "Ramesh Shrestha", daysAgo: 6, comment: "Genuine sealed unit with Nepali warranty card. The Dynamic Island feels great coming from an older iPhone." },
  { product_id: "apple-iphone-15", rating: 4, name: "Sita Gurung", daysAgo: 12, comment: "Battery easily lasts a full day. Only wish the charger were included in the box." },
  { product_id: "apple-iphone-15", rating: 5, name: "Anil Thapa", daysAgo: 20, comment: "Fast delivery to Biratnagar, sealed and with VAT bill. Exactly as advertised." },
  { product_id: "anker-65w-gan", rating: 5, name: "Priya Karki", daysAgo: 4, comment: "Charges my MacBook and phone at the same time without getting hot. Genuine Anker, no doubt." },
  { product_id: "anker-65w-gan", rating: 4, name: "Kamal Maharjan", daysAgo: 9, comment: "Solid build. The prongs could sit a touch tighter but performance is excellent." },
  { product_id: "anker-powercore-20000", rating: 5, name: "Bikash Rai", daysAgo: 7, comment: "Two full iPhone charges and still nearly half left. Comes in handy during load-shedding." },
  { product_id: "ugreen-100w-usbc", rating: 5, name: "Namrata Joshi", daysAgo: 3, comment: "Thick braided cable that feels like it will outlive my laptop. Fast PD charging works flawlessly.", image: "cable" },
  { product_id: "rpi5-4gb", rating: 5, name: "Suman Adhikari", daysAgo: 5, comment: "Bought for a home media server. The Pi 5 is genuinely fast and shipped the same week.", image: "pi" },
  { product_id: "esp32-devkit-v1", rating: 5, name: "Roshan K.C.", daysAgo: 2, comment: "Soldered cleanly, connects to Wi-Fi on first boot. Best value IoT board in Nepal right now." },
  { product_id: "arduino-starter-kit", rating: 4, name: "University Lab", daysAgo: 10, comment: "Ordered ten for our electronics lab. Consistent quality, and delivery was on time." },
  { product_id: "arduino-uno-r3", rating: 5, name: "Milan Basnet", daysAgo: 8, comment: "Official board with clear markings — no clone guessing games. Well packed." },
  { product_id: "jbl-tune-buds", rating: 4, name: "Sapana Dhakal", daysAgo: 11, comment: "ANC is surprisingly good at this price. Bass is punchy; call quality is decent." },
  { product_id: "logitech-mx-master-3s", rating: 5, name: "Dipesh Lama", daysAgo: 6, comment: "The scroll wheel alone is worth it. Silent clicks make late-night work pleasant.", image: "mouse" },
  { product_id: "samsung-galaxy-watch6", rating: 5, name: "Iswoor Acharya", daysAgo: 9, comment: "Screen is gorgeous and sleep tracking is accurate. Genuine international unit." },
  { product_id: "ugreen-8in1-hub", rating: 4, name: "Pratik Dongol", daysAgo: 15, comment: "Fixes every missing port on my ultrabook. HDMI 4K@60 works over USB-C as promised." },
]

export function buildMockReviews(): Review[] {
  return SEEDS.map((s, i) => ({
    id: `review-${i + 1}`,
    product_id: s.product_id,
    user_id: `mock-user-${i + 1}`,
    rating: s.rating,
    comment: s.comment,
    images: s.image ? [s.image] : null,
    is_flagged: false,
    is_hidden: false,
    edited_at: null,
    created_at: daysAgo(s.daysAgo),
    updated_at: daysAgo(s.daysAgo),
    profiles: makeProfile(`mock-user-${i + 1}`, s.name),
  }))
}