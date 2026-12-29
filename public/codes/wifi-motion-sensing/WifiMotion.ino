// WiFi motion detector: no camera, no sensor, no wiring
// ESP32-C3 SuperMini + your home WiFi router (2.4GHz)
// Arduino IDE: Tools > USB CDC On Boot: Enabled
#include <WiFi.h>
#include <esp_wifi.h>
#include <ping/ping_sock.h>

const char *WIFI_NAME = "YOUR_WIFI";
const char *WIFI_PASS = "YOUR_PASSWORD";

#define LED_PIN 8          // blue LED on the SuperMini (LOW = on)
#define SENSITIVITY 1.6    // smaller = more sensitive

const uint32_t LEAVE_MS = 10000;  // time to leave the room
const uint32_t LEARN_MS = 15000;  // time to learn the empty room

uint8_t routerMac[6];
float usual[64];
volatile float motion = 0;
volatile uint32_t packets = 0;

// Runs for every WiFi packet that comes from the router
void onCsi(void *ctx, wifi_csi_info_t *info) {
  if (!info || !info->buf || info->len < 128) return;
  if (memcmp(info->mac, routerMac, 6) != 0) return;

  float level[64], sum = 0;
  int used = 0;
  for (int i = 2; i < 64; i++) {
    if (i > 26 && i < 38) continue;  // unused parts of the signal
    float a = info->buf[i * 2], b = info->buf[i * 2 + 1];
    level[i] = sqrtf(a * a + b * b);
    sum += level[i];
    used++;
  }
  if (sum < 1) return;

  float change = 0;
  for (int i = 2; i < 64; i++) {
    if (i > 26 && i < 38) continue;
    float x = level[i] * used / sum;  // ignore overall signal strength
    if (packets == 0) usual[i] = x;
    change += fabsf(x - usual[i]);
    usual[i] += 0.05f * (x - usual[i]);
  }
  motion = motion + 0.05f * (100 * change / used - motion);
  packets = packets + 1;
}

void startCsi() {
  wifi_csi_config_t cfg = {};
  cfg.lltf_en = true;
  cfg.ltf_merge_en = true;
  cfg.channel_filter_en = true;
  esp_wifi_set_csi_config(&cfg);
  esp_wifi_set_csi_rx_cb(onCsi, NULL);
  esp_wifi_set_csi(true);
}

// Ask the router for 50 small replies every second
void startPing() {
  esp_ping_config_t cfg = ESP_PING_DEFAULT_CONFIG();
  cfg.count = 0;
  cfg.interval_ms = 20;
  cfg.data_size = 1;
  cfg.task_stack_size = 3072;
  cfg.target_addr.type = ESP_IPADDR_TYPE_V4;
  cfg.target_addr.u_addr.ip4.addr = (uint32_t)WiFi.gatewayIP();
  esp_ping_callbacks_t cbs = {};
  esp_ping_handle_t ping;
  esp_ping_new_session(&cfg, &cbs, &ping);
  esp_ping_start(ping);
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, HIGH);
  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false);
  WiFi.begin(WIFI_NAME, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) delay(200);
  memcpy(routerMac, WiFi.BSSID(), 6);
  startCsi();
  startPing();
}

void loop() {
  static uint32_t start = millis(), lastMove = 0;
  static float quiet = 0;
  uint32_t t = millis() - start;

  if (t < LEAVE_MS + LEARN_MS) {      // LED blinks: stay out of the room
    if (t > LEAVE_MS && motion > quiet) quiet = motion;
    digitalWrite(LED_PIN, (t / 250) % 2);
    delay(50);
    return;
  }

  if (packets == 0) {                 // the router did not answer
    Serial.println("No replies from the router");
    delay(1000);
    return;
  }

  float limit = quiet * SENSITIVITY;
  if (motion > limit) lastMove = millis();
  bool moving = lastMove && millis() - lastMove < 1500;
  digitalWrite(LED_PIN, moving ? LOW : HIGH);
  Serial.printf("motion:%.2f,limit:%.2f\n", (float)motion, limit);  // Serial Plotter
  delay(50);
}
