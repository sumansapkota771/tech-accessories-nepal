import type { Brand } from "@/lib/types"
import {
  PHONE_DESC, CHARGER_PHONE, POWERBANK, CABLE_TWO,
  LAPTOP_MAC, MONITOR_SETUP, MOUSE_GRAY,
  SPEAKER_BOSE, SMARTWATCH_AMOLED, HUB_USBC,
  RASPBERRY_PI, ARDUINO_BOARD, ESP32_BOARD,
  ROBOT_KIT, CIRCUIT_BOARD, WORKSPACE_STUDIO, RAM_STICKS, SSD_M2, CPU_CHIP, ROUTER_MESH,
} from "./unsplash"

const now = Date.now()
const ISO = (daysAgo: number) => new Date(now - daysAgo * 86400000).toISOString()

interface MockBrandRecord {
  name: string
  slug: string
  description: string
  logo_url: string
  meta_title: string
  meta_description: string
  sort_order: number
}

const RECORDS: MockBrandRecord[] = [
  { name: "Apple", slug: "apple", description: "iPhone, AirPods, Watch and ecosystem accessories.", logo_url: PHONE_DESC, meta_title: "Apple - Tech Accessories Nepal", meta_description: "Apple iPhone, AirPods and accessories in Nepal.", sort_order: 1 },
  { name: "Samsung", slug: "samsung", description: "Galaxy phones, wearables, displays and storage.", logo_url: SMARTWATCH_AMOLED, meta_title: "Samsung - Tech Accessories Nepal", meta_description: "Samsung Galaxy devices and accessories.", sort_order: 2 },
  { name: "Xiaomi", slug: "xiaomi", description: "Mi and Redmi phones, power banks and smart home.", logo_url: POWERBANK, meta_title: "Xiaomi - Tech Accessories Nepal", meta_description: "Xiaomi Mi and Redmi products in Nepal.", sort_order: 3 },
  { name: "Anker", slug: "anker", description: "Chargers, power banks and cables engineered for endurance.", logo_url: CHARGER_PHONE, meta_title: "Anker - Tech Accessories Nepal", meta_description: "Anker chargers and power banks in Nepal.", sort_order: 4 },
  { name: "Ugreen", slug: "ugreen", description: "Cables, hubs and docking stations you can build a desk around.", logo_url: HUB_USBC, meta_title: "Ugreen - Tech Accessories Nepal", meta_description: "Ugreen cables and hubs in Nepal.", sort_order: 5 },
  { name: "Baseus", slug: "baseus", description: "Value-first charging and audio accessories.", logo_url: CABLE_TWO, meta_title: "Baseus - Tech Accessories Nepal", meta_description: "Baseus charging and audio accessories.", sort_order: 6 },
  { name: "JBL", slug: "jbl", description: "Speakers and headphones tuned for loud, clean sound.", logo_url: SPEAKER_BOSE, meta_title: "JBL - Tech Accessories Nepal", meta_description: "JBL speakers and headphones in Nepal.", sort_order: 7 },
  { name: "Logitech", slug: "logitech", description: "Mice, keyboards and webcams trusted by professionals.", logo_url: MOUSE_GRAY, meta_title: "Logitech - Tech Accessories Nepal", meta_description: "Logitech mice, keyboards and webcams.", sort_order: 8 },
  { name: "ASUS", slug: "asus", description: "ROG and TUF gaming hardware plus creative laptops.", logo_url: LAPTOP_MAC, meta_title: "ASUS - Tech Accessories Nepal", meta_description: "ASUS laptops and ROG gaming hardware.", sort_order: 9 },
  { name: "Lenovo", slug: "lenovo", description: "ThinkPad and IdeaPad laptops built for work.", logo_url: LAPTOP_MAC, meta_title: "Lenovo - Tech Accessories Nepal", meta_description: "Lenovo ThinkPad and IdeaPad laptops.", sort_order: 10 },
  { name: "Acer", slug: "acer", description: "Everyday laptops and Aspire classics.", logo_url: MONITOR_SETUP, meta_title: "Acer - Tech Accessories Nepal", meta_description: "Acer laptops and monitors in Nepal.", sort_order: 11 },
  { name: "HP", slug: "hp", description: "Pavilion and Victus laptops for every student.", logo_url: WORKSPACE_STUDIO, meta_title: "HP - Tech Accessories Nepal", meta_description: "HP Pavilion and Victus laptops in Nepal.", sort_order: 12 },
  { name: "Raspberry Pi", slug: "raspberry-pi", description: "The £35 computer that teaches the world to code.", logo_url: RASPBERRY_PI, meta_title: "Raspberry Pi - Tech Accessories Nepal", meta_description: "Raspberry Pi boards and accessories in Nepal.", sort_order: 13 },
  { name: "Arduino", slug: "arduino", description: "Open-source microcontroller boards for every maker.", logo_url: ARDUINO_BOARD, meta_title: "Arduino - Tech Accessories Nepal", meta_description: "Arduino boards and shields in Nepal.", sort_order: 14 },
  { name: "Espressif", slug: "espressif", description: "ESP32 and ESP8266 — the Wi-Fi brains of the maker world.", logo_url: ESP32_BOARD, meta_title: "Espressif ESP32 - Tech Accessories Nepal", meta_description: "ESP32 and ESP8266 development boards.", sort_order: 15 },
  { name: "DFRobot", slug: "dfrobot", description: "Robotics kits and sensors for classrooms and workshops.", logo_url: ROBOT_KIT, meta_title: "DFRobot - Tech Accessories Nepal", meta_description: "DFRobot robotics and sensor kits.", sort_order: 16 },
  { name: "Bosc", slug: "bosc", description: "Hands-on electronics components for Nepali classrooms.", logo_url: CIRCUIT_BOARD, meta_title: "Bosc - Tech Accessories Nepal", meta_description: "Bosc electronics components and kits.", sort_order: 17 },
  { name: "Intel", slug: "intel", description: "Core processors powering Nepali work and gaming builds.", logo_url: CPU_CHIP, meta_title: "Intel - Tech Accessories Nepal", meta_description: "Intel Core processors in Nepal.", sort_order: 18 },
  { name: "AMD", slug: "amd", description: "Ryzen CPUs for creators, gamers and every PC in between.", logo_url: MONITOR_SETUP, meta_title: "AMD - Tech Accessories Nepal", meta_description: "AMD Ryzen processors in Nepal.", sort_order: 19 },
  { name: "Corsair", slug: "corsair", description: "Memory and power supplies trusted by serious PC builders.", logo_url: RAM_STICKS, meta_title: "Corsair - Tech Accessories Nepal", meta_description: "Corsair RAM and PSUs in Nepal.", sort_order: 20 },
  { name: "Kingston", slug: "kingston", description: "NVMe storage and memory at honest prices.", logo_url: SSD_M2, meta_title: "Kingston - Tech Accessories Nepal", meta_description: "Kingston SSDs in Nepal.", sort_order: 21 },
  { name: "TP-Link", slug: "tp-link", description: "Routers, extenders and access points for Nepali homes.", logo_url: ROUTER_MESH, meta_title: "TP-Link - Tech Accessories Nepal", meta_description: "TP-Link networking gear in Nepal.", sort_order: 22 },
]

export function buildMockBrands(): Brand[] {
  return RECORDS.map((r, i) => ({
    id: `brand-${r.slug}`,
    name: r.name,
    slug: r.slug,
    description: r.description,
    logo_url: r.logo_url,
    meta_title: r.meta_title,
    meta_description: r.meta_description,
    is_active: true,
    sort_order: r.sort_order,
    created_at: ISO(380 - i),
    updated_at: ISO(20),
  }))
}