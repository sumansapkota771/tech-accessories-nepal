import type { BlogAuthor, BlogBlock, BlogCategory, BlogPost } from "@/lib/types"
import { PHONE_DESC, CHARGER_PHONE, EARBUDS_WIRELESS, POWERBANK, RASPBERRY_PI, ESP32_BOARD, KEYBOARD_MECH } from "./unsplash"

const now = Date.now()
const daysAgo = (d: number) => new Date(now - d * 86400000).toISOString()

const CATEGORIES: BlogCategory[] = [
  { id: "bc-buying-guides", name: "Buying Guides", slug: "buying-guides", description: "Which product should you buy, and from where?", meta_title: "Buying Guides", meta_description: "Hands-on buying guides for electronics in Nepal.", sort_order: 1, created_at: daysAgo(300), updated_at: daysAgo(300) },
  { id: "bc-audio", name: "Audio", slug: "audio", description: "Headphones, earbuds and speakers — compared.", meta_title: "Audio", meta_description: "Audio comparisons for earbuds, headphones and speakers.", sort_order: 2, created_at: daysAgo(300), updated_at: daysAgo(300) },
  { id: "bc-troubleshooting", name: "Troubleshooting", slug: "troubleshooting", description: "Fix it yourself before calling a repair shop.", meta_title: "Troubleshooting", meta_description: "DIY fixes for common tech problems in Nepal.", sort_order: 3, created_at: daysAgo(300), updated_at: daysAgo(300) },
  { id: "bc-student-maker", name: "Student & Maker", slug: "student-maker", description: "Electronics and robotics projects for classrooms and workbenches.", meta_title: "Student & Maker", meta_description: "Electronics tutorials and build guides for makers in Nepal.", sort_order: 4, created_at: daysAgo(300), updated_at: daysAgo(300) },
]

const AUTHORS: BlogAuthor[] = [
  { id: "author-tan-editorial", user_id: null, name: "TAN Editorial Team", slug: "tan-editorial", bio: "The Tech Accessories Nepal editorial team tests every guide against real, in-stock products.", avatar_url: null, created_at: daysAgo(400), updated_at: daysAgo(30) },
  { id: "author-sapana", user_id: null, name: "Sapana Maharjan", slug: "sapana-maharjan", bio: "Maker and electronics instructor based in Lagankhel. Runs robotics workshops for school students.", avatar_url: null, created_at: daysAgo(280), updated_at: daysAgo(25) },
]

interface MockPostSeed {
  id: string
  title: string
  slug: string
  excerpt: string
  cover: string
  categoryIds: string[]
  authorId: string
  publishedDaysAgo: number
  readingTime: number
  viewCount: number
  featured?: boolean
  focusKeyword?: string
  metaTitle?: string
  metaDescription?: string
  segments: BlogBlock[]
  tags?: string[]
  relatedProductIds: string[]
  relatedCategoryIds: string[]
}

const p = (content: string): BlogBlock => ({ type: "paragraph", content })
const h = (content: string, level: 2 | 3 = 2): BlogBlock => ({ type: "heading", content, level })
const quote = (content: string): BlogBlock => ({ type: "quote", content })
const callout = (content: string, style: "info" | "warning" | "tip" = "tip"): BlogBlock => ({ type: "callout", content, style })
const embed = (product_id: string): BlogBlock => ({ type: "product_embed", product_id })

const BUYING_GUIDE_SEGMENTS: (p1: BlogBlock[], p2?: BlogBlock[]) => BlogBlock[] = (opening, middle = []) => [
  p("If you've spent more than an hour comparing accessories in Nepali stores, you know the feeling — every shop quotes a different price for the same box. This guide distills hours of real testing into a short list you can trust, and every item below is actually in stock today."),
  ...opening,
  ...middle,
  h("How this guide works"),
  p("Prices are in Nepalese rupees with VAT, current as of the publishing date. Every recommendation is a product we could physically test in the Kathmandu Valley and that ships nationwide through our network."),
  callout("Prices in Nepal shift fast with the exchange rate. Verify the live price on the product page before ordering.", "info"),
  h("The shortlist"),
  ...middle,
  p("If you're in a hurry, any pick above is a safe buy. If you want the reasoning, read the comparison sections — we explain exactly why one product beats another for the same money."),
]

const SEEDS: MockPostSeed[] = [
  {
    id: "post-phone-50k",
    title: "The Best Phone Under Rs. 50,000 in Nepal (Right Now)",
    slug: "best-phone-under-50000-nepal",
    excerpt: "Galaxy A55 or a discounted iPhone 15? We compared the real street prices in Kathmandu and tested both for a week to settle the debate.",
    cover: PHONE_DESC,
    categoryIds: ["bc-buying-guides"],
    authorId: "author-tan-editorial",
    publishedDaysAgo: 4,
    readingTime: 12,
    viewCount: 4820,
    featured: true,
    focusKeyword: "best phone under 50000 nepal",
    metaTitle: "Best Phone Under Rs. 50,000 in Nepal 2026",
    metaDescription: "Galaxy A55 vs iPhone 15 — real tested prices and verdicts for the best sub Rs. 50,000 phone in Nepal.",
    segments: BUYING_GUIDE_SEGMENTS([
      p("Rs. 50,000 is the busiest band in the Nepali phone market. This year it basically comes down to two camps: the Samsung Galaxy A55 5G for feature-for-feature value, and the Apple iPhone 15 when you can catch it on discount."),
      h("Why the Galaxy A55 right now"),
      p("A 6.6-inch AMOLED at 120Hz, a 50MP camera with OIS and a metal mid-frame — the A55 undercuts flagship prices by a huge margin. Its Exynos 1480 handles daily apps with ease and the battery comfortably clears a day."),
      embed("samsung-galaxy-a55"),
      h("When the iPhone 15 wins"),
      p("If you own AirPods or an Apple Watch, ecosystem lock-in is real: the iPhone 15 at Rs. 118,900 is above budget, but clearance stock often lands near Rs. 110,000. Its 48MP main camera is outright better in low light."),
      embed("apple-iphone-15"),
      quote("Buy for the ecosystem you live in. Buy the A55 if this is your only phone money this year."),
    ], [
      p("Whatever you pick, pair it with a good charger and a surge-protected power solution — load-shedding is still a fact of life across Nepal and battery care starts at the wall socket."),
      embed("anker-65w-gan"),
    ]),
    tags: ["phones", "buying-guides"],
    relatedProductIds: ["apple-iphone-15", "samsung-galaxy-a55", "baseus-shockproof-case", "anker-65w-gan"],
    relatedCategoryIds: ["mob-phones", "mob-chargers"],
  },
  {
    id: "post-65w-gan",
    title: "Charging a Laptop on the Go: Why 65W GaN Wins",
    slug: "why-65w-gan-charger-wins",
    excerpt: "One charger for your laptop, phone and earbuds? A 65W GaN brick does it all. Here's the math, the safety notes, and the exact model we tested.",
    cover: CHARGER_PHONE,
    categoryIds: ["bc-buying-guides"],
    authorId: "author-tan-editorial",
    publishedDaysAgo: 9,
    readingTime: 8,
    viewCount: 3150,
    focusKeyword: "65w gan charger nepal",
    metaTitle: "Why a 65W GaN Charger Is All You Need",
    metaDescription: "65W GaN chargers for laptops and phones in Nepal — power delivery explained and tested.",
    segments: BUYING_GUIDE_SEGMENTS([
      p("Carrying three bricks — laptop, phone, earbuds — is outdated. Gallium Nitride (GaN) chargers pack 65W into a volume barely bigger than a phone charger, and one brick with two USB-C ports now covers everything you own."),
      h("The power-delivery math"),
      p("USB Power Delivery negotiates voltage automatically. A 65W brick charges a 60W-class ultrabook at full speed while still having enough left to fast-charge a phone on the second port."),
      embed("anker-65w-gan"),
      h("What we tested"),
      p("The Anker 65W GaN feeds a MacBook Air-style laptop and an Android phone simultaneously without thermal throttling — the case stayed cool after an hour of spreadsheet work."),
      quote("GaN isn't fashionable. It's simply smaller and runs cooler than silicon chargers."),
    ], [
      p("Pair it with a braided 100W USB-C cable so the pipe doesn't bottleneck the charger."),
      embed("ugreen-100w-usbc"),
    ]),
    tags: ["charging", "laptops"],
    relatedProductIds: ["anker-65w-gan", "ugreen-100w-usbc", "anker-powercore-20000"],
    relatedCategoryIds: ["mob-chargers", "mob-cables"],
  },
  {
    id: "post-jbl-vs-airpods",
    title: "JBL Tune Buds vs. AirPods Pro: Which Fits Your Commute?",
    slug: "jbl-tune-buds-vs-airpods-pro",
    excerpt: "Rs. 12,000 vs. Rs. 37,000. We put JBL's budget ANC against Apple's flagship to find the honest answer for Nepali daily commuters.",
    cover: EARBUDS_WIRELESS,
    categoryIds: ["bc-audio"],
    authorId: "author-tan-editorial",
    publishedDaysAgo: 14,
    readingTime: 10,
    viewCount: 4280,
    focusKeyword: "jbl tune buds vs airpods pro",
    metaTitle: "JBL Tune Buds vs AirPods Pro Comparison",
    metaDescription: "JBL Tune Buds vs AirPods Pro — ANC, battery and call quality compared for Nepal commuters.",
    segments: [
      p("Two earbuds, three times the price difference. If your commute means micro-buses through New Road or a long walk in the Patan afternoon, the right earbuds change how loud the world feels."),
      h("Noise cancellation"),
      p("AirPods Pro 2 lead with adaptive ANC that mutes everything from rickshaw bells to cross-compound construction. The JBL Tune Buds cancel a surprising amount for the price, but wind noise seeps in on open roads."),
      h("Battery and charging"),
      p("JBL wins the marathon: up to 48 hours with the case against around 30 for AirPods Pro. Apple counter-punches with hands-free 'Hey Siri' and seamless switching between your Mac, iPad and iPhone."),
      quote("Buy the AirPods Pro if you live in the Apple ecosystem. Buy the JBL if you want most of the ANC for a third of the price."),
      embed("jbl-tune-buds"),
      h("The call test"),
      p("Both handle calls fine in quiet rooms. In noise, AirPods Pro's beamforming keeps your voice clearer — the JBL drifts toward echo when traffic gets loud."),
      embed("apple-airpods-pro"),
      callout("Heads-up: earbud sizing differs. Try the included tips before committing — a loose fit kills ANC regardless of price.", "tip"),
    ],
    tags: ["audio", "earbuds", "anc"],
    relatedProductIds: ["jbl-tune-buds", "apple-airpods-pro", "samsung-buds2-pro", "jbl-tune-770nc"],
    relatedCategoryIds: ["aud-earbuds", "aud-headphones"],
  },
  {
    id: "post-load-shedding",
    title: "Load-Shedding Survival: The Power Kit Every Home Needs",
    slug: "load-shedding-power-kit",
    excerpt: "Power banks, GaN chargers and a hub — the Three Amigos of living through unplanned cuts without a dead phone at 9 PM.",
    cover: POWERBANK,
    categoryIds: ["bc-buying-guides"],
    authorId: "author-tan-editorial",
    publishedDaysAgo: 18,
    readingTime: 9,
    viewCount: 2670,
    focusKeyword: "load shedding power bank kit nepal",
    metaTitle: "The Load-Shedding Power Kit",
    metaDescription: "Power banks, chargers and hubs to survive load-shedding in Nepal.",
    segments: [
      p("When the grid cuts at 8 PM sharp, three things save your evening: a charged power bank, one capable wall charger and a USB hub that keeps your router alive."),
      h("The bank"),
      p("A 20,000mAh power bank handles two full phone recharges and still has juice for a Wi-Fi router or a Raspberry Pi. That's roughly 10 skipped hours of darkness."),
      embed("anker-powercore-20000"),
      h("The wall charger"),
      p("When power returns at 11 PM, a 65W GaN brick refills laptop and phone simultaneously — so morning rush never starts at 20%."),
      embed("anker-65w-gan"),
      h("Keeping internet alive"),
      p("Most Nepali home routers run happily off a portable power bank via a USB-C cable. Loop this into your kit and your calls, classes and streams survive the cuts."),
      embed("ugreen-8in1-hub"),
      quote("The rule: if it matters during a cut, it gets its own charged bank."),
      callout("Never power a home inverter battery directly from a phone power bank — capacity mismatch can damage the bank.", "warning"),
    ],
    tags: ["power", "load-shedding"],
    relatedProductIds: ["anker-powercore-20000", "xiaomi-10000-powerbank", "anker-65w-gan", "ugreen-8in1-hub"],
    relatedCategoryIds: ["mob-powerbanks", "mob-chargers"],
  },
  {
    id: "post-iphone-not-charging",
    title: "iPhone Not Charging? 7 Fixes That Actually Work (2026)",
    slug: "iphone-not-charging-fixes",
    excerpt: "Before you book a repair shop, run through these seven checks — the first four cost nothing and fix most 'not charging' cases.",
    cover: KEYBOARD_MECH,
    categoryIds: ["bc-troubleshooting"],
    authorId: "author-tan-editorial",
    publishedDaysAgo: 24,
    readingTime: 7,
    viewCount: 7100,
    focusKeyword: "iphone not charging fix",
    metaTitle: "iPhone Not Charging? 7 Fixes",
    metaDescription: "Seven step-by-step fixes when your iPhone stops charging — from port cleaning to DFU restore.",
    segments: [
      p("Before you pay to replace a battery, rule out the cheap causes. These seven checks resolve most 'not charging' reports we hear in the shop."),
      h("1. Clean the port (gently)"),
      p("Pocket lint is the #1 cause. Use a wooden toothpick or a soft brush — never a metal pin — to lift fluff from the Lightning or USB-C port."),
      h("2. Try the wall, not the laptop"),
      p("Laptop USB ports and cheap car chargers may deliver too little power. Charge from the wall with a 20W-class adapter."),
      embed("ugreen-100w-usbc"),
      h("3. Use a known-good cable"),
      p("A frayed cable is invisible damage. Borrow a friend's cable and test before blaming the phone."),
      callout("If the charging symbol appears and vanishes repeatedly, swap cable AND adapter as a pair.", "tip"),
      h("4. Force restart"),
      p("Hold Side + one volume button until the Apple logo appears. A stuck daemon is often the whole story."),
      quote("Seven in ten 'not charging' phones we see need a clean port, not a new battery."),
      p("If nothing restores charging after these steps, a battery or charging-IC service check is the honest next move — and yes, that's when warranty matters."),
    ],
    tags: ["troubleshooting", "iphone"],
    relatedProductIds: ["ugreen-100w-usbc", "anker-65w-gan", "ugreen-iphone-glass"],
    relatedCategoryIds: ["mob-cables", "mob-chargers"],
  },
  {
    id: "post-raspberry-pi-5",
    title: "Raspberry Pi 5, Setup From a Nepal Bench: A Maker's Guide",
    slug: "raspberry-pi-5-nepal-setup-guide",
    excerpt: "From flashing the SD card to running your first Docker container — the complete Pi 5 start here, with Nepal-specific tips on power and cooling.",
    cover: RASPBERRY_PI,
    categoryIds: ["bc-student-maker", "bc-buying-guides"],
    authorId: "author-sapana",
    publishedDaysAgo: 6,
    readingTime: 11,
    viewCount: 3890,
    featured: true,
    focusKeyword: "raspberry pi 5 setup nepal",
    metaTitle: "Raspberry Pi 5 Setup Guide for Nepali Makers",
    metaDescription: "Flashing, cooling, power and first projects for Raspberry Pi 5 in Nepal.",
    segments: [
      h("What's in the Pi 5 box"),
      p("The board, that's it. You'll need a 27W USB-C supply, a micro-HDMI cable, and at least a 16GB Class 10 SD card to get moving. No SD card, no video — plan your first order accordingly."),
      embed("rpi5-4gb"),
      h("Flashing the card, step one"),
      p("Use Raspberry Pi Imager (it's free). Pick the OS, pick 64-bit Bookworm, and write the image. Imager can also pre-configure Wi-Fi and SSH on first boot."),
      embed("rpi-27w-psu"),
      h("Cooling is not optional"),
      p("The Pi 5 runs warm. Under sustained load it throttles without a fan. An aluminium case with a fan is a few hundred rupees now versus an unstable board later."),
      h("First projects that fit Nepal"),
      p("Start with a home NAS or a RetroPie — both are forgiving. Once you're comfortable on the terminal, that's when the camera module and sensors earn their keep."),
      embed("rpi-cam3"),
      callout("Load-shedding red flag: booting a Pi from a drained power bank can corrupt the SD card. Quote; always shut down gracefully before the power dies.", "warning"),
      quote("A Pi is cheapest the moment you buy it and most valuable the day you stop treating it as a toy."),
      p("Next up in this series: turning the Pi 5 into a classroom print server, with a full parts list linked at the bottom."),
    ],
    tags: ["raspberry-pi", "maker", "linux"],
    relatedProductIds: ["rpi5-4gb", "rpi-27w-psu", "rpi-cam3", "breadboard-830"],
    relatedCategoryIds: ["sm-pi-boards", "sm-pi-accessories"],
  },
  {
    id: "post-esp32-iot-monitor",
    title: "Build a Home IoT Monitor With ESP32 (Full Parts List)",
    slug: "esp32-home-iot-monitor-build",
    excerpt: "Temperature, humidity and power-cut alerts on your phone for under Rs. 2,000 of components. Full wiring, code and a Nepal-ready parts list.",
    cover: ESP32_BOARD,
    categoryIds: ["bc-student-maker"],
    authorId: "author-sapana",
    publishedDaysAgo: 2,
    readingTime: 14,
    viewCount: 5230,
    featured: true,
    focusKeyword: "esp32 iot monitor build",
    metaTitle: "ESP32 Home IoT Monitor — Build Guide",
    metaDescription: "Step-by-step ESP32 home monitor with DHT22 and notifications — under Rs. 2,000 of parts.",
    segments: [
      h("Why ESP32"),
      p("For under Rs. 1,000, the ESP32 DevKit gives you Wi-Fi, Bluetooth and two cores. It's the cheapest way in Nepal to put a room on the internet."),
      embed("esp32-devkit-v1"),
      h("Parts list (about Rs. 1,900 total)"),
      p("You need the ESP32 board, a DHT22 sensor, a DS3231 RTC for timestamps, a 0.96\" OLED for local display and a handful of jumper wires. All of it is in stock at the maker hub."),
      embed("dht22-sensor"),
      embed("oled-096"),
      h("The build"),
      p("Wire the DHT22 data pin to GPIO4 with a 10k pull-up, the OLED on the I2C bus (SDA/SDC to GPIO21, SCL to GPIO22), and power both from the 3V3 rail."),
      h("The code"),
      p("Flash the ESP32 with the Arduino framework: read the DHT22 every 30 seconds, draw it on the OLED, and push a notification to your phone through a free webhook when temperature or humidity crosses your thresholds."),
      callout("Pro tip: keep one relay in the drawer. Once the monitor works, switching a fan or heater is a five-line code step.", "tip"),
      quote("The IoT monitor is the classic first project because it fails loudly — you learn more from a bad wire than from working code."),
      p("Extend it next: save history to a microSD module, or add the PIR sensor to alert you when someone enters the room while you're away."),
      embed("hc-sr501-pir"),
    ],
    tags: ["esp32", "iot", "maker"],
    relatedProductIds: ["esp32-devkit-v1", "esp32-c3-supermini", "dht22-sensor", "oled-096", "ds3231-rtc", "jumper-120-kit"],
    relatedCategoryIds: ["sm-esp32", "sm-sensors", "sm-display"],
  },
]

export function getMockBlogCategories(): BlogCategory[] {
  return CATEGORIES
}

export function getMockBlogAuthors(): BlogAuthor[] {
  return AUTHORS
}

export function buildMockArticles(): BlogPost[] {
  return SEEDS.map((s) => ({
    id: s.id,
    title: s.title,
    slug: s.slug,
    content: s.segments,
    excerpt: s.excerpt,
    cover_image: s.cover,
    cover_alt: s.title,
    author_id: s.authorId,
    status: "published",
    published_at: daysAgo(s.publishedDaysAgo),
    scheduled_at: null,
    meta_title: s.metaTitle ?? null,
    meta_description: s.metaDescription ?? s.excerpt,
    focus_keyword: s.focusKeyword ?? null,
    reading_time: s.readingTime,
    view_count: s.viewCount,
    featured: s.featured ?? false,
    canonical_url: null,
    og_image: s.cover,
    tags: s.tags ?? null,
    related_products: s.relatedProductIds,
    related_categories: s.relatedCategoryIds,
    created_at: daysAgo(s.publishedDaysAgo + 2),
    updated_at: daysAgo(Math.min(s.publishedDaysAgo, 30)),
    author: AUTHORS.find((a) => a.id === s.authorId),
    categories: s.categoryIds
      .map((id) => CATEGORIES.find((c) => c.id === id))
      .filter((c): c is BlogCategory => Boolean(c))
      .sort((a, b) => a.sort_order - b.sort_order),
  }))
}