// PrintPro3D: heart rate, oxygen and ECG monitor
// Board: ESP32-C3 SuperMini ("ESP32C3 Dev Module")
// Libraries: Adafruit SSD1306, Adafruit GFX
//
// For learning only. NOT a medical device.
// SAFETY: while the ECG pads are on a person, power it ONLY from a power bank that is not charging.
// Never from a wall charger or a computer. Do not use it with a pacemaker or other implant.
//
// Wiring (everything runs on 3.3V, never 5V)
//   MAX30102  VIN -> 3.3   GND -> G   SDA -> 6   SCL -> 7
//   OLED      VCC -> 3.3   GND -> G   SDA -> 6   SCL -> 7
//   AD8232    3.3V -> 3.3  GND -> G   OUTPUT -> 3   LO+ -> 4   LO- -> 5   (SDN not used)

#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const int ECG_PIN = 3, LO_PLUS = 4, LO_MINUS = 5, SDA_PIN = 6, SCL_PIN = 7;
const uint8_t MAX_ADDR = 0x57;
const float FINGER = 50000;  // infrared level that means a finger is on the sensor

Adafruit_SSD1306 oled(128, 64, &Wire, -1);

// Finds beats by looking for fast changes in the signal
struct Beat {
  float win[32] = {0}, sum = 0, level = 0, top = 0;
  int n, pos = 0, count = 0;
  bool high = false;
  uint32_t last = 0, rr[5] = {0};
  Beat(int size) : n(size) {}
  void reset() { *this = Beat(n); }
  void feed(float move, uint32_t now) {
    sum += move - win[pos];
    win[pos] = move;
    pos = (pos + 1) % n;
    level *= 0.9992;  // slowly forget old strong beats
    if (!high && sum > level * 0.5 && now - last > 300) {
      high = true;
      top = 0;
      uint32_t gap = now - last;
      if (gap < 2000) rr[count++ % 5] = gap; else count = 0;
      last = now;
    }
    if (high) {
      top = max(top, sum);
      if (sum < top * 0.4) { high = false; level = level ? level * 0.7 + top * 0.3 : top; }
    }
  }
  int bpm(uint32_t now) {
    if (count < 5 || now - last > 2500) return 0;  // needs 5 good beats
    uint32_t s[5];
    memcpy(s, rr, sizeof(s));
    for (int i = 0; i < 4; i++) for (int j = i + 1; j < 5; j++) if (s[j] < s[i]) { uint32_t t = s[i]; s[i] = s[j]; s[j] = t; }
    return 60000 / s[2];  // middle value
  }
};

Beat ecgBeat(25), pulseBeat(16);
volatile float ecgWave[128], pulseWave[128];
volatile int ecgPos = 0, pulsePos = 0, ecgBpm = 0;
volatile bool padsOn = false;
bool sensorOk = false, finger = false, is100 = false;
int pulseBpm = 0, oxygen = 0;

// ECG: read exactly 250 times a second
void ecgTask(void *) {
  float h[5] = {0}, old[5] = {0}, pick = 0, base = 0;
  int i = 0, k = 0;
  uint32_t onAt = 0;
  TickType_t t = xTaskGetTickCount();
  for (;;) {
    vTaskDelayUntil(&t, pdMS_TO_TICKS(4));
    uint32_t now = millis();
    if (digitalRead(LO_PLUS) || digitalRead(LO_MINUS)) { padsOn = false; ecgBpm = 0; onAt = now; continue; }
    h[i] = analogReadMilliVolts(ECG_PIN);
    float v = (h[0] + h[1] + h[2] + h[3] + h[4]) / 5;  // 5 readings = 20 ms, removes 50 Hz mains hum
    float move = fabsf(v - old[i]);
    old[i] = v;
    i = (i + 1) % 5;
    if (now - onAt < 1500) { base = v; ecgBeat.reset(); continue; }  // let the signal settle
    padsOn = true;
    base += (v - base) * 0.004;
    ecgBeat.feed(move, now);
    ecgBpm = ecgBeat.bpm(now);
    if (fabsf(v - base) >= fabsf(pick)) pick = v - base;
    if (++k == 5) { k = 0; ecgWave[ecgPos] = pick; ecgPos = (ecgPos + 1) % 128; pick = 0; }
  }
}

// MAX30102 or MAX30100 finger sensor
void put(uint8_t reg, uint8_t val) {
  Wire.beginTransmission(MAX_ADDR);
  Wire.write(reg);
  Wire.write(val);
  Wire.endTransmission();
}
uint8_t get(uint8_t reg) {
  Wire.beginTransmission(MAX_ADDR);
  Wire.write(reg);
  if (Wire.endTransmission(false) || !Wire.requestFrom(MAX_ADDR, (uint8_t)1)) return 0;
  return Wire.read();
}
bool startSensor() {
  uint8_t id = get(0xFF);
  if (id != 0x15 && id != 0x11) return false;
  is100 = id == 0x11;  // the older MAX30100 works too
  put(is100 ? 0x06 : 0x09, 0x40); delay(50);  // reset
  if (is100) { put(0x07, 0x47); put(0x09, 0x44); put(0x06, 0x03); return true; }
  put(0x08, 0x50);                   // average 4 readings
  put(0x0A, 0x2F);                   // 400 readings a second, 18 bit
  put(0x0C, 0x24); put(0x0D, 0x24);  // red and infrared LED about 7 mA
  put(0x09, 0x03);                   // red + infrared
  return true;
}

void pulseSample(float red, float ir, uint32_t now) {
  static float dcR, dcI, sumR, sumI, smooth, prev;
  static int n, k;
  if (ir < FINGER) { finger = false; pulseBpm = oxygen = 0; return; }
  if (!finger) { finger = true; dcR = red; dcI = ir; sumR = sumI = smooth = prev = 0; n = -200; k = 0; pulseBeat.reset(); }
  dcR += (red - dcR) * 0.02;
  dcI += (ir - dcI) * 0.02;
  float acR = red - dcR, acI = ir - dcI;
  smooth += (-acI - smooth) * 0.2;
  if (++n <= 0) { prev = smooth; return; }  // first 2 seconds settle
  pulseBeat.feed(max(0.0f, smooth - prev), now);
  prev = smooth;
  pulseBpm = pulseBeat.bpm(now);
  if (++k == 2) { k = 0; pulseWave[pulsePos] = smooth; pulsePos = (pulsePos + 1) % 128; }
  sumR += acR * acR;
  sumI += acI * acI;
  if (n == 400) {  // every 4 seconds
    float r = (sqrtf(sumR) / dcR) / (sqrtf(sumI) / dcI);
    float s = -45.06 * r * r + 30.354 * r + 94.845;  // Maxim's general formula, not calibrated
    oxygen = (pulseBpm && s >= 70) ? min(100, (int)(s + 0.5)) : 0;
    n = 1; sumR = sumI = 0;
  }
}

void readSensor() {
  int ready = is100 ? (get(0x02) - get(0x04)) & 15 : (get(0x04) - get(0x06)) & 31;
  int size = is100 ? 4 : 6;  // bytes in one reading
  uint32_t now = millis();
  while (ready > 0) {
    int c = min(ready, 16);
    Wire.beginTransmission(MAX_ADDR);
    Wire.write(is100 ? 0x05 : 0x07);
    if (Wire.endTransmission(false) || Wire.requestFrom(MAX_ADDR, (uint8_t)(c * size)) != c * size) return;
    for (int i = 0; i < c; i++) {
      uint32_t v[2] = {0, 0};
      for (int j = 0; j < size; j++) { uint32_t &x = v[j / (size / 2)]; x = x << 8 | Wire.read(); }
      ready--;
      // MAX30100 sends infrared first with 16 bits, MAX30102 sends red first with 18 bits
      if (is100) pulseSample(v[1] * 4, v[0] * 4, now - ready * 10);
      else pulseSample(v[0] & 0x3FFFF, v[1] & 0x3FFFF, now - ready * 10);
    }
  }
}

// screen
void drawWave(volatile float *w, int start) {
  float lo = 1e9, hi = -1e9;
  for (int i = 0; i < 128; i++) { lo = min(lo, (float)w[i]); hi = max(hi, (float)w[i]); }
  float span = max(hi - lo, 20.0f);
  int py = 0;
  for (int x = 0; x < 128; x++) {
    int y = 63 - (int)((w[(start + x) % 128] - lo) / span * 40);
    if (x) oled.drawLine(x - 1, py, x, y, SSD1306_WHITE);
    py = y;
  }
}

void draw() {
  bool ecg = padsOn;
  int bpm = ecg ? ecgBpm : pulseBpm;
  oled.clearDisplay();
  oled.setCursor(0, 0);
  oled.setTextSize(2);
  if (bpm) oled.print(bpm); else oled.print("--");
  oled.setTextSize(1);
  oled.print(" BPM");
  oled.setCursor(74, 0);
  oled.print("SpO2 ");
  if (oxygen) { oled.print(oxygen); oled.print("%"); } else oled.print("--");
  oled.setCursor(74, 10);
  oled.print(ecg ? "ECG" : finger ? "PULSE" : "");
  if (ecg) drawWave(ecgWave, ecgPos);
  else if (finger) drawWave(pulseWave, pulsePos);
  else { oled.setCursor(0, 36); oled.print(sensorOk ? "Put finger on sensor\nor connect ECG pads" : "Sensor not found\nCheck SDA 6, SCL 7"); }
  oled.display();
}

void setup() {
  Serial.begin(115200);
  pinMode(LO_PLUS, INPUT_PULLUP);
  pinMode(LO_MINUS, INPUT_PULLUP);
  Wire.begin(SDA_PIN, SCL_PIN);
  if (!oled.begin(SSD1306_SWITCHCAPVCC, 0x3C)) Serial.println("OLED not found, check SDA 6 and SCL 7");
  Wire.setClock(400000);
  oled.setTextColor(SSD1306_WHITE);
  sensorOk = startSensor();
  xTaskCreate(ecgTask, "ecg", 4096, NULL, 5, NULL);
}

void loop() {
  static uint32_t lastDraw = 0, lastTry = 0;
  uint32_t now = millis();
  if (sensorOk) readSensor();
  else if (now - lastTry > 2000) { lastTry = now; sensorOk = startSensor(); }
  if (now - lastDraw >= 70) { lastDraw = now; draw(); }
  delay(5);
}
