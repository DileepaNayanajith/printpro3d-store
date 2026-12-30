// ESP-NOW sender: button on GPIO4
#include <WiFi.h>
#include <esp_now.h>

#define BUTTON_PIN 4
// Paste your receiver's MAC here
uint8_t receiverMac[] = {0xAA, 0xBB, 0xCC,
                         0x11, 0x22, 0x33};
struct Message { bool on; };
bool last = false;

void setup() {
  Serial.begin(115200);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  WiFi.mode(WIFI_STA);
  WiFi.setChannel(1);
  if (esp_now_init() != ESP_OK)
    Serial.println("ESP-NOW error");
  esp_now_register_send_cb([](const auto *info, esp_now_send_status_t status) {
    Serial.println(status == ESP_NOW_SEND_SUCCESS ? "Delivered" : "Failed");
  });
  esp_now_peer_info_t peer = {};
  memcpy(peer.peer_addr, receiverMac, 6);
  peer.channel = 1;
  peer.encrypt = false;
  esp_now_add_peer(&peer);
}

void loop() {
  bool pressed = digitalRead(BUTTON_PIN) == LOW;
  if (pressed != last) {
    last = pressed;
    Message msg = {pressed};
    esp_now_send(receiverMac,
                 (uint8_t *)&msg, sizeof(msg));
    delay(30);  // debounce
  }
}
