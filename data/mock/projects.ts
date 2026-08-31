import type { MakerProject } from "@/lib/types"
import { ROBOT_KIT, ESP32_BOARD } from "./unsplash"

const now = Date.now()
const daysAgo = (d: number) => new Date(now - d * 86400000).toISOString()

export function buildMockProjects(): MakerProject[] {
  return [
    {
      id: "project-line-follower",
      title: "Build a Line Following Robot",
      slug: "line-following-robot",
      subtitle: "Your first tracked robot that races a black line across the classroom floor.",
      description:
        "A complete beginner robot build: an IR sensor reads the floor, a motor driver turns two geared wheels, and an Arduino Uno makes the decisions. Finished in an afternoon, raced for years.",
      hero_image: ROBOT_KIT,
      difficulty: "Beginner",
      steps: [
        { heading: "Assemble the chassis", body: "Fit the two DC gear motors onto the 2WD acrylic chassis and mount the wheels. Fix the Arduino Uno and breadboard on top with double-sided tape or standoffs." },
        { heading: "Add the line sensors", body: "Mount the two-channel IR line follower so its LEDs sit a few millimetres above the floor. Wire the sensor outputs to Arduino pins D2 and D3 and power to 5V." },
        { heading: "Wire the motor driver", body: "Connect each motor to the L298N-style driver outputs, then the driver's IN1-IN4 to pins D4-D7. Power the driver directly from the battery cradle." },
        { heading: "Upload and tune", body: "Flash the sample line-follower sketch, set the speed, and use the on-board trimmer to adjust sensor sensitivity until the bot tracks a crisp black tape line." },
      ],
      component_product_ids: [
        "dfrobot-line-follower",
        "arduino-uno-r3",
        "chassis-2wd",
        "dc-motor-wheel",
        "hc-sr04-ultrasonic",
        "breadboard-830",
        "jumper-120-kit",
      ],
      skill_tags: ["Robotics", "Arduino", "Sensors"],
      meta_title: "Build a Line Following Robot in Nepal",
      meta_description: "Step-by-step line-following robot build with a full parts list available in Nepal.",
      is_active: true,
      sort_order: 1,
      created_at: daysAgo(40),
      updated_at: daysAgo(8),
    },
    {
      id: "project-iot-monitor",
      title: "Smart Home IoT Monitor",
      slug: "smart-home-iot-monitor",
      subtitle: "Temperature, humidity and power-cut alerts on your phone for under Rs. 2,000.",
      description:
        "An ESP32 reads a DHT22 and RTC every 30 seconds, shows the room state on an OLED, and pushes a notification to your phone whenever your thresholds trip — or power drops mid-night.",
      hero_image: ESP32_BOARD,
      difficulty: "Intermediate",
      steps: [
        { heading: "Wire the sensors", body: "DHT22 data to GPIO4 with a 10k pull-up; OLED and DS3231 on I2C (SDA to GPIO21, SCL to GPIO22). Power everything from the 3V3 rail." },
        { heading: "Flash the firmware", body: "In the Arduino IDE, enable ESP32 board support and flash the demo sketch: sample both sensors, log timestamps from the RTC, render the OLED dashboard." },
        { heading: "Add phone alerts", body: "Post a webhook on free endpoints like IFTTT, then trigger a notification any time temperature or humidity exceeds your thresholds." },
        { heading: "Wire in the relay", body: "Optional: add the 2-channel relay so the same sketch can switch a fan, heater or a mains appliance through a safe relay enclosure." },
      ],
      component_product_ids: [
        "esp32-devkit-v1",
        "esp32-c3-supermini",
        "dht22-sensor",
        "oled-096",
        "ds3231-rtc",
        "relay-2ch",
        "jumper-120-kit",
      ],
      skill_tags: ["IoT", "ESP32", "Home automation"],
      meta_title: "Build a Smart Home IoT Monitor",
      meta_description: "ESP32-based home monitor build with notifications — complete parts list under Rs. 2,000.",
      is_active: true,
      sort_order: 2,
      created_at: daysAgo(30),
      updated_at: daysAgo(6),
    },
  ]
}