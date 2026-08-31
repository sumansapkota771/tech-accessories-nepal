import type { Category } from "@/lib/types"
import {
  PHONE_DESC, CASE_COLORFUL, CHARGER_PHONE, POWERBANK, CABLE_TWO,
  LAPTOP_MAC, MONITOR_SETUP, KEYBOARD_MECH, MOUSE_GRAY, GPU_CARD, CPU_CHIP, RAM_STICKS, SSD_M2, PSU_WIRES,
  EARBUDS_WIRELESS, HEADPHONES_OVER, SPEAKER_BOSE,
  SMARTWATCH_AMOLED, BAND_FIT,
  HUB_USBC, STAND_MONITOR, WEBCAM, GLASS_PROTECT,
  ROUTER_MESH, WIFI_REPEATER,
  RASPBERRY_PI, PI_DESKTOP, ARDUINO_BOARD, ESP32_BOARD, ROBOT_KIT, ROBOT_ARM, SENSOR_PROBE, EYE_VISION, AI_ABSTRACT, CIRCUIT_BOARD, BREADBOARD, JUMPER_KIT, STAMPER_MINI, OLED_SCREEN,
} from "./unsplash"

const now = Date.now()
const ISO = (daysAgo: number) => new Date(now - daysAgo * 86400000).toISOString()

let sortCounter = 0
const order = () => (sortCounter += 1)

interface MockCategoryRecord {
  id: string
  name: string
  parent_id: string | null
  description: string
  image_url: string
  is_maker?: boolean
  maker_group?: string | null
  meta_title: string
  meta_description: string
}

const RECORDS: MockCategoryRecord[] = [
  // ── Mobile & Accessories ────────────────────────────────────────────────
  { id: "mob", name: "Mobile & Accessories", parent_id: null, description: "Phones, cases, chargers, power banks and every cable in between.", image_url: PHONE_DESC, meta_title: "Mobile & Accessories - Tech Accessories Nepal", meta_description: "Phones, cases, chargers, power banks and cables with nationwide delivery." },
  { id: "mob-phones", name: "Mobile Phones", parent_id: "mob", description: "Smartphones from trusted brands, built for Nepali networks.", image_url: PHONE_DESC, meta_title: "Mobile Phones - Tech Accessories Nepal", meta_description: "Buy smartphones online with cash on delivery across Nepal." },
  { id: "mob-cases", name: "Phone Cases & Covers", parent_id: "mob", description: "Shockproof cases, clear covers and premium sleeves for every phone.", image_url: CASE_COLORFUL, meta_title: "Phone Cases & Covers - Tech Accessories Nepal", meta_description: "Protect your phone with our range of cases and covers." },
  { id: "mob-chargers", name: "Chargers", parent_id: "mob", description: "Type-C, Lightning and wireless chargers, tested for Nepali voltage.", image_url: CHARGER_PHONE, meta_title: "Chargers & Charging Bricks - Tech Accessories Nepal", meta_description: "Fast chargers and charging bricks for all phones and laptops." },
  { id: "mob-powerbanks", name: "Power Banks", parent_id: "mob", description: "High-capacity power banks to keep you charged through load-shedding.", image_url: POWERBANK, meta_title: "Power Banks - Tech Accessories Nepal", meta_description: "Portable power banks from 10,000mAh to 30,000mAh." },
  { id: "mob-cables", name: "Cables", parent_id: "mob", description: "Braided Type-C, Lightning and USB cables engineered to last.", image_url: CABLE_TWO, meta_title: "Cables - Tech Accessories Nepal", meta_description: "Braided charging and data cables for every device." },

  // ── Computing ───────────────────────────────────────────────────────────
  { id: "cmp", name: "Computing", parent_id: null, description: "Laptops, desktop parts, monitors and the peripherals that tie it together.", image_url: LAPTOP_MAC, meta_title: "Computing - Tech Accessories Nepal", meta_description: "Laptops, PCs, monitors and PC components in Nepal." },
  { id: "cmp-laptops", name: "Laptops", parent_id: "cmp", description: "Ultrabooks, workhorses and gaming laptops from top brands.", image_url: LAPTOP_MAC, meta_title: "Laptops - Tech Accessories Nepal", meta_description: "Buy laptops online in Nepal with official warranty." },
  { id: "cmp-monitors", name: "Monitors", parent_id: "cmp", description: "Office, design and gaming monitors from 24 to 34 inches.", image_url: MONITOR_SETUP, meta_title: "Monitors - Tech Accessories Nepal", meta_description: "Monitors for work and play, from 1080p to 4K." },
  { id: "cmp-keyboards", name: "Keyboards", parent_id: "cmp", description: "Mechanical, membrane and wireless keyboards for every desk.", image_url: KEYBOARD_MECH, meta_title: "Keyboards - Tech Accessories Nepal", meta_description: "Mechanical and wireless keyboards with NR switch options." },
  { id: "cmp-mice", name: "Mice", parent_id: "cmp", description: "Precision wired and wireless mice for work and esports.", image_url: MOUSE_GRAY, meta_title: "Mice - Tech Accessories Nepal", meta_description: "Gaming and office mice, wired and wireless." },
  { id: "cmp-parts", name: "PC Components", parent_id: "cmp", description: "Graphics cards, processors, RAM, storage and power supplies.", image_url: GPU_CARD, meta_title: "PC Components - Tech Accessories Nepal", meta_description: "GPU, CPU, RAM, SSD and PSU for your build." },
  { id: "cmp-gpus", name: "Graphics Cards", parent_id: "cmp-parts", description: "GPUs for gaming, rendering and AI workloads.", image_url: GPU_CARD, meta_title: "Graphics Cards - Tech Accessories Nepal", meta_description: "Buy graphics cards online in Nepal." },
  { id: "cmp-cpus", name: "Processors", parent_id: "cmp-parts", description: "Desktop and workstation CPUs from Intel and AMD.", image_url: CPU_CHIP, meta_title: "Processors - Tech Accessories Nepal", meta_description: "Intel and AMD processors with warranty." },
  { id: "cmp-ram", name: "RAM", parent_id: "cmp-parts", description: "DDR4 and DDR5 memory kits for desktops and laptops.", image_url: RAM_STICKS, meta_title: "RAM - Tech Accessories Nepal", meta_description: "RAM modules from 8GB to 64GB kits." },
  { id: "cmp-ssds", name: "SSDs & Storage", parent_id: "cmp-parts", description: "NVMe and SATA SSDs plus external drives.", image_url: SSD_M2, meta_title: "SSDs & Storage - Tech Accessories Nepal", meta_description: "NVMe SSDs and storage upgrades." },
  { id: "cmp-psus", name: "Power Supplies", parent_id: "cmp-parts", description: "80+ rated PSUs to power your build safely.", image_url: PSU_WIRES, meta_title: "Power Supplies - Tech Accessories Nepal", meta_description: "Power supply units for every build." },

  // ── Audio ───────────────────────────────────────────────────────────────
  { id: "aud", name: "Audio", parent_id: null, description: "Earbuds, headphones and speakers tuned for daily listening.", image_url: HEADPHONES_OVER, meta_title: "Audio - Tech Accessories Nepal", meta_description: "Earbuds, headphones and speakers online in Nepal." },
  { id: "aud-earbuds", name: "True Wireless Earbuds", parent_id: "aud", description: "Compact earbuds with ANC, bass and all-day battery.", image_url: EARBUDS_WIRELESS, meta_title: "True Wireless Earbuds - Tech Accessories Nepal", meta_description: "TWS earbuds with ANC and long battery life." },
  { id: "aud-headphones", name: "Headphones", parent_id: "aud", description: "Over-ear and on-ear headphones for music and calls.", image_url: HEADPHONES_OVER, meta_title: "Headphones - Tech Accessories Nepal", meta_description: "Over-ear and on-ear headphones online." },
  { id: "aud-speakers", name: "Speakers", parent_id: "aud", description: "Portable Bluetooth and smart speakers for any room.", image_url: SPEAKER_BOSE, meta_title: "Speakers - Tech Accessories Nepal", meta_description: "Portable Bluetooth speakers in Nepal." },

  // ── Wearables ───────────────────────────────────────────────────────────
  { id: "wear", name: "Wearables", parent_id: null, description: "Smartwatches and fitness bands to track your whole day.", image_url: SMARTWATCH_AMOLED, meta_title: "Wearables - Tech Accessories Nepal", meta_description: "Smartwatches and fitness bands online." },
  { id: "wear-smartwatches", name: "Smartwatches", parent_id: "wear", description: "Health, notifications and GPS in a wrist-worn hub.", image_url: SMARTWATCH_AMOLED, meta_title: "Smartwatches - Tech Accessories Nepal", meta_description: "Smartwatches with health tracking and GPS." },
  { id: "wear-fitness", name: "Fitness Bands", parent_id: "wear", description: "Lightweight activity and sleep trackers.", image_url: BAND_FIT, meta_title: "Fitness Bands - Tech Accessories Nepal", meta_description: "Fitness bands for tracking steps, sleep and workouts." },

  // ── Accessories ─────────────────────────────────────────────────────────
  { id: "acc", name: "Accessories", parent_id: null, description: "Docks, stands, webcams and screen protection for a tidy desk.", image_url: HUB_USBC, meta_title: "Accessories - Tech Accessories Nepal", meta_description: "Hubs, stands, webcams and screen protectors." },
  { id: "acc-hubs", name: "Hubs & Docks", parent_id: "acc", description: "USB-C hubs and docking stations that add ports back.", image_url: HUB_USBC, meta_title: "Hubs & Docks - Tech Accessories Nepal", meta_description: "USB-C hubs and laptop docks online." },
  { id: "acc-stands", name: "Stands & Mounts", parent_id: "acc", description: "Laptop, monitor and phone stands for better posture.", image_url: STAND_MONITOR, meta_title: "Stands & Mounts - Tech Accessories Nepal", meta_description: "Monitor, laptop and phone stands." },
  { id: "acc-webcams", name: "Webcams & Streaming", parent_id: "acc", description: "1080p and 4K webcams for meetings and streaming.", image_url: WEBCAM, meta_title: "Webcams - Tech Accessories Nepal", meta_description: "Webcams for calls, classes and streaming." },
  { id: "acc-protectors", name: "Screen Protectors", parent_id: "acc", description: "Tempered glass and film protection for every display.", image_url: GLASS_PROTECT, meta_title: "Screen Protectors - Tech Accessories Nepal", meta_description: "Tempered glass screen protectors." },

  // ── Networking ──────────────────────────────────────────────────────────
  { id: "net", name: "Networking", parent_id: null, description: "Routers, range extenders and mesh systems for full coverage.", image_url: ROUTER_MESH, meta_title: "Networking - Tech Accessories Nepal", meta_description: "Routers and Wi-Fi equipment online in Nepal." },
  { id: "net-routers", name: "Routers", parent_id: "net", description: "Wi-Fi 5, Wi-Fi 6 and mesh routers for every home size.", image_url: ROUTER_MESH, meta_title: "Routers - Tech Accessories Nepal", meta_description: "Wi-Fi 6 and mesh routers online." },
  { id: "net-wifi", name: "Wi-Fi Accessories", parent_id: "net", description: "Range extenders, access points and networking cables.", image_url: WIFI_REPEATER, meta_title: "Wi-Fi Accessories - Tech Accessories Nepal", meta_description: "Range extenders and access points." },

  // ── Student & Maker ─────────────────────────────────────────────────────
  { id: "sm", name: "Student & Maker", parent_id: null, description: "Electronics, robotics and STEM hardware for classrooms, labs and weekend builds.", image_url: RASPBERRY_PI, is_maker: true, maker_group: "maker", meta_title: "Student & Maker - Tech Accessories Nepal", meta_description: "Electronics, robotics and STEM kits for students and makers across Nepal." },
  { id: "sm-pi", name: "Raspberry Pi", parent_id: "sm", description: "Boards, cases, power and camera accessories for the world's favourite single-board computer.", image_url: RASPBERRY_PI, is_maker: true, maker_group: "raspberry-pi", meta_title: "Raspberry Pi - Tech Accessories Nepal", meta_description: "Raspberry Pi boards and accessories." },
  { id: "sm-pi-boards", name: "Raspberry Pi Boards", parent_id: "sm-pi", description: "Raspberry Pi 5, Pi 4 and Zero boards with official warranty.", image_url: RASPBERRY_PI, is_maker: true, maker_group: "raspberry-pi", meta_title: "Raspberry Pi Boards in Nepal", meta_description: "Buy Raspberry Pi boards online in Nepal." },
  { id: "sm-pi-accessories", name: "Pi Cases & Power", parent_id: "sm-pi", description: "Aluminium cases, official PSUs, HATs and camera modules.", image_url: PI_DESKTOP, is_maker: true, maker_group: "raspberry-pi", meta_title: "Raspberry Pi Accessories - Tech Accessories Nepal", meta_description: "Cases, power supplies and HATs for Raspberry Pi." },
  { id: "sm-arduino", name: "Arduino & Microcontrollers", parent_id: "sm", description: "Arduino, ESP32 and ESP8266 boards for every project.", image_url: ARDUINO_BOARD, is_maker: true, maker_group: "arduino", meta_title: "Arduino & Microcontrollers - Tech Accessories Nepal", meta_description: "Arduino and ESP32 boards online." },
  { id: "sm-arduino-boards", name: "Arduino Boards", parent_id: "sm-arduino", description: "Uno, Nano and Mega boards plus official clones with guarantee.", image_url: ARDUINO_BOARD, is_maker: true, maker_group: "arduino", meta_title: "Arduino Boards - Tech Accessories Nepal", meta_description: "Arduino Uno, Nano and Mega boards." },
  { id: "sm-esp32", name: "ESP32 & ESP8266", parent_id: "sm-arduino", description: "Wi-Fi and Bluetooth microcontrollers for IoT projects.", image_url: ESP32_BOARD, is_maker: true, maker_group: "arduino", meta_title: "ESP32 & ESP8266 - Tech Accessories Nepal", meta_description: "ESP32 and ESP8266 development boards." },
  { id: "sm-shields", name: "Shields & Modules", parent_id: "sm-arduino", description: "Relay, motor, RTC and display shields that snap onto your board.", image_url: OLED_SCREEN, is_maker: true, maker_group: "arduino", meta_title: "Arduino Shields & Modules - Tech Accessories Nepal", meta_description: "Relay, motor and display shields for Arduino." },
  { id: "sm-robotics", name: "Robotics", parent_id: "sm", description: "Kits, motors, drivers and chassis for building moving machines.", image_url: ROBOT_KIT, is_maker: true, maker_group: "robotics", meta_title: "Robotics - Tech Accessories Nepal", meta_description: "Robot kits, motors and chassis for students." },
  { id: "sm-robot-kits", name: "Robot Kits", parent_id: "sm-robotics", description: "Ready-to-build line followers, rovers and arms.", image_url: ROBOT_KIT, is_maker: true, maker_group: "robotics", meta_title: "Robot Kits - Tech Accessories Nepal", meta_description: "DIY robot kits for classrooms and makers." },
  { id: "sm-motors", name: "Motors & Drivers", parent_id: "sm-robotics", description: "DC motors, servos, steppers and their driver boards.", image_url: ROBOT_KIT, is_maker: true, maker_group: "robotics", meta_title: "Motors & Drivers - Tech Accessories Nepal", meta_description: "DC motors, servos and motor drivers." },
  { id: "sm-chassis", name: "Robot Chassis", parent_id: "sm-robotics", description: "Two- and four-wheel chassis with mount points.", image_url: ROBOT_ARM, is_maker: true, maker_group: "robotics", meta_title: "Robot Chassis - Tech Accessories Nepal", meta_description: "Robot chassis kits with wheels and motors." },
  { id: "sm-sensors", name: "Sensors & Modules", parent_id: "sm", description: "Environmental, motion and display modules that make projects feel alive.", image_url: SENSOR_PROBE, is_maker: true, maker_group: "starter-kit", meta_title: "Sensors & Modules - Tech Accessories Nepal", meta_description: "Temperature, motion and display sensors for projects." },
  { id: "sm-env-sensors", name: "Environmental Sensors", parent_id: "sm-sensors", description: "Temperature, humidity, gas and light sensors.", image_url: SENSOR_PROBE, is_maker: true, maker_group: "starter-kit", meta_title: "Environmental Sensors - Tech Accessories Nepal", meta_description: "DHT22, BMP280 and other environmental sensors." },
  { id: "sm-motion-sensors", name: "Motion & Proximity", parent_id: "sm-sensors", description: "IR, ultrasonic and PIR sensors for movement sensing.", image_url: SENSOR_PROBE, is_maker: true, maker_group: "starter-kit", meta_title: "Motion Sensors - Tech Accessories Nepal", meta_description: "IR, ultrasonic and PIR sensors." },
  { id: "sm-display", name: "Display Modules", parent_id: "sm-sensors", description: "OLED and LCD screens for live project feedback.", image_url: OLED_SCREEN, is_maker: true, maker_group: "starter-kit", meta_title: "Display Modules - Tech Accessories Nepal", meta_description: "OLED and LCD display modules." },
  { id: "sm-ai", name: "AI Hardware", parent_id: "sm", description: "Vision kits and accelerator boards for on-device AI.", image_url: AI_ABSTRACT, is_maker: true, maker_group: "ai", meta_title: "AI Hardware - Tech Accessories Nepal", meta_description: "AI accelerators and vision kits for makers." },
  { id: "sm-ai-vision", name: "AI & Vision Kits", parent_id: "sm-ai", description: "Cameras, NPU boards and inference kits.", image_url: EYE_VISION, is_maker: true, maker_group: "ai", meta_title: "AI & Vision Kits - Tech Accessories Nepal", meta_description: "Camera modules and AI vision kits." },
  { id: "sm-electronics", name: "Electronics Components", parent_id: "sm", description: "Breadboards, wires, resistors and the raw parts of every build.", image_url: CIRCUIT_BOARD, is_maker: true, maker_group: "starter-kit", meta_title: "Electronics Components - Tech Accessories Nepal", meta_description: "Breadboards, jumper wires and discrete components." },
  { id: "sm-breadboards", name: "Breadboards & Prototyping", parent_id: "sm-electronics", description: "Breadboards, proto boards and power rails.", image_url: BREADBOARD, is_maker: true, maker_group: "starter-kit", meta_title: "Breadboards - Tech Accessories Nepal", meta_description: "Breadboards for prototyping circuits." },
  { id: "sm-wires", name: "Jumper Wires & Connectors", parent_id: "sm-electronics", description: "Male-to-male, male-to-female and dupont cables.", image_url: JUMPER_KIT, is_maker: true, maker_group: "starter-kit", meta_title: "Jumper Wires - Tech Accessories Nepal", meta_description: "Dupont jumper wire kits." },
  { id: "sm-stem", name: "STEM Kits", parent_id: "sm", description: "Curated learning kits for classrooms and self-study.", image_url: STAMPER_MINI, is_maker: true, maker_group: "stem", meta_title: "STEM Kits - Tech Accessories Nepal", meta_description: "STEM learning kits for Nepali classrooms." },
  { id: "sm-stem-learn", name: "Electronics Learning Kits", parent_id: "sm-stem", description: "Kit-style experiments that teach circuits the fun way.", image_url: BREADBOARD, is_maker: true, maker_group: "stem", meta_title: "Electronics Learning Kits - Tech Accessories Nepal", meta_description: "Starter electronics kits for beginners." },
]

export function buildMockCategories(): Category[] {
  const active = new Set(["mob-powerbanks", "cmp-laptops", "sm-ai"])
  return RECORDS.map((r) => {
    const isActive = !active.has(r.id)
    return {
      id: r.id,
      name: r.name,
      slug: r.id,
      description: r.description,
      image_url: r.image_url,
      is_active: isActive,
      parent_id: r.parent_id,
      sort_order: order(),
      meta_title: r.meta_title,
      meta_description: r.meta_description,
      is_maker: r.is_maker ?? false,
      maker_group: r.maker_group ?? null,
      created_at: ISO(400),
      updated_at: ISO(30),
    }
  })
}