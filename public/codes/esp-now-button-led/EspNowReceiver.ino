// ESP-NOW receiver: LED on GPIO5
#include <WiFi.h>
#include <esp_now.h>

#define LED_PIN 5
struct Message { bool on; };

void onReceive(const esp_now_recv_info_t *info,
               const uint8_t *data, int len) {
  if (len != sizeof(Message)) return;
  Message msg;
  memcpy(&msg, data, sizeof(msg));
  digitalWrite(LED_PIN, msg.on);
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  WiFi.mode(WIFI_STA);
  WiFi.setChannel(1);
  if (esp_now_init() != ESP_OK)
    Serial.println("ESP-NOW error");
  esp_now_register_recv_cb(onReceive);
}

void loop() {
  Serial.println("Receiver MAC: " + WiFi.macAddress());
  delay(3000);
}
