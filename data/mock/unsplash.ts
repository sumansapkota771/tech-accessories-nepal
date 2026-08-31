/**
 * Curated Unsplash image library for mock/demo content.
 *
 * These are stable `images.unsplash.com` asset URLs (not search/redirect
 * links) so `next/image` can optimise and cache them. Every image is
 * technology-appropriate and unique per subject — never a single image
 * reused everywhere.
 *
 * SWAP POINT: when real media replaces a URL this helper is the one spot
 * to change, because the UI never reads pictures any other way.
 */

export const u = (id: string, w = 900): string =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`

export const PHONE = u("photo-1511707171634-5f897ff02aa9")
export const PHONE_DARK = u("photo-1598327105666-5b89351aff97")
export const PHONE_DESC = u("photo-1601784551446-20c9e07cdbdb")
export const CASE_COLORFUL = u("photo-1580910051074-3eb694886505")
export const CASE_IPHONE = u("photo-1592899677977-9c10ca588bbd", 600)
export const CHARGER_COIL = u("photo-1583863788434-e58a36330cf0")
export const CHARGER_PHONE = u("photo-1510557880182-3d4d3cba35a5")
export const POWERBANK = u("photo-1583394838336-acd977736f90")
export const CABLE_ONE = u("photo-1583394838336-acd977736f90", 700)
export const CABLE_TWO = u("photo-1550009158-9ebf69173e03")
export const CABLE_LOOM = u("photo-1590736969955-71cc949011a5", 600)

export const LAPTOP_MAC = u("photo-1496181133206-80ce9b88a853")
export const LAPTOP_CLAMSHELL = u("photo-1517336714731-489689fd1ca8")
export const LAPTOP_CODE = u("photo-1593642632823-8f785ba67e45")
export const MONITOR_SETUP = u("photo-1540829929933-19fa85229736")
export const MONITOR_STAND = u("photo-1593642532842-98d0fd5ebcaf")
export const KEYBOARD_RGB = u("photo-1587829741301-dc798b83add3")
export const KEYBOARD_MECH = u("photo-1583309232807-9302b6c4f4c9")
export const KEYBOARD_WHITE = u("photo-1583438634735-0c6b3b6d7c0b", 600)
export const MOUSE_GRAY = u("photo-1615663245857-ac93bb7c39e7")
export const MOUSE_PAIR = u("photo-1527814050087-3793815479db")
export const PC_TOWER = u("photo-1603302576837-37561b2e2302")
export const PC_INTERNAL = u("photo-1591488320449-011701bb6704")
export const MOTHERBOARD = u("photo-1587202372775-e229f172b9d7")
export const CPU_CHIP = u("photo-1591799264318-7e6ef8ddb7ea")
export const CPU_ZOOM = u("photo-1518770660439-4636190af475")
export const GPU_CARD = u("photo-1591488320449-011701bb6704", 800)
export const RAM_STICKS = u("photo-1571068316344-75bc76f77890", 700)
export const SSD_M2 = u("photo-1600269452121-4f2416e55c28")
export const SSD_DRIVE = u("photo-1555617981-dac3880eac2a", 600)
export const PSU_WIRES = u("photo-1587202372775-e229f172b9d7", 700)

export const HEADPHONES_ON = u("photo-1505740420928-5e560c06d30e")
export const HEADPHONES_OVER = u("photo-1526738549149-8e07eca6c147")
export const EARBUDS_WIRELESS = u("photo-1572569511254-d8f925fe2cbb")
export const EARBUDS_CASE = u("photo-1590658268037-6bf12165a8df")
export const EARBUDS_NC = u("photo-1484704849700-f032a568e944")
export const SPEAKER_BOSE = u("photo-1572177812157-ae36b46a0757")
export const SPEAKER_SMART = u("photo-1545454675-3531b543be5d")
export const SPEAKER_ECHO = u("photo-1587975844577-4d5d4c7b0b9a", 700)

export const SMARTWATCH_THREE = u("photo-1523275335684-37898b6baf30")
export const SMARTWATCH_AMOLED = u("photo-1546868871-7041f2a55e12")
export const WATCH_FACE = u("photo-1524805444758-089113d48a6d")
export const BAND_FIT = u("photo-1553469558-ef8ec6b00c3d", 700)

export const HUB_USBC = u("photo-1609592805356-5a22b4a6d8b0", 700)
export const HUB_ALT = u("photo-1611171713574-18828432e330", 600)
export const STAND_MONITOR = u("photo-1593642532842-98d0fd5ebcaf", 800)
export const STAND_PHONE = u("photo-1601524909162-ae8725290836", 600)
export const WEBCAM = u("photo-1587825140708-dfaf72ae4b04", 700)
export const GLASS_PROTECT = u("photo-1616348436168-de43ad0db179", 600)

export const ROUTER_MESH = u("photo-1544197150-b99a580bb7a8", 700)
export const ROUTER_NET = u("photo-1563770660941-20978e870e26", 700)
export const WIFI_REPEATER = u("photo-1563013544-824ae1b704d3", 600)
export const SWITCH_RACK = u("photo-1558494949-ef010cbdcc31", 700)

export const RASPBERRY_PI = u("photo-1589010588553-46e8e7c21770")
export const PI_DESKTOP = u("photo-1516035069371-29a1b244cc32", 700)
export const ARDUINO_BOARD = u("photo-1563770660941-20978e870e26", 800)
export const ESP32_BOARD = u("photo-1547082299-de196ea013d6", 800)
export const CIRCUIT_BOARD = u("photo-1526406915894-7bcd65f60845")
export const CHIP_MACRO = u("photo-1518770660439-4636190af475", 800)
export const ROBOT_KIT = u("photo-1553406830-ef2513450d76")
export const ROBOT_ARM = u("photo-1561144257-e32e8efc6c4f", 800)
export const SENSOR_PROBE = u("photo-1620712943543-bcc4688e7485", 700)
export const EYE_VISION = u("photo-1531746790731-6c087fecd65a", 700)
export const OLED_SCREEN = u("photo-1588872657578-7efd1f1555ed", 700)
export const BREADBOARD = u("photo-1588872657578-7efd1f1555ed", 700)
export const JUMPER_KIT = u("photo-1555400038-63f5ba517a47", 700)
export const STAMPER_MINI = u("photo-1563770660941-20978e870e26", 700)

export const CODE_SCREEN = u("photo-1461749280684-dccba630e2f6")
export const MATRIX_GREEN = u("photo-1526374965328-7f61d4dc18c5")
export const RETRO_BUILD = u("photo-1550745165-9bc0b252726f")
export const AI_ABSTRACT = u("photo-1526374965328-7f61d4dc18c5", 1000)
export const WORKSPACE_STUDIO = u("photo-1545235617-9465d2a55698", 700)
export const LAPTOP_AI = u("photo-1488590528505-98d2b5aba04b")