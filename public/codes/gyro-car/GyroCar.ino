// PrintPro3D gyro car: D1 Mini (ESP8266) + L298N + 4WD chassis
// Tilt your phone to drive. No app, no router.
//
// 1. Phone WiFi: PrintPro3D-Gyro   Password: 12345678
// 2. Open https://192.168.4.1
// 3. The phone says "not private". That is only because the car made its own
//    certificate. Android: Advanced > Proceed.  iPhone: Show Details > visit this website.
// 4. Tap START, hold the round button and tilt. Let go to stop.
//
// L298N IN1 -> D1    IN2 -> D2    (left motors on OUT1, OUT2)
// L298N IN3 -> D5    IN4 -> D6    (right motors on OUT3, OUT4)
// L298N 5V  -> D1 Mini 5V    L298N GND -> D1 Mini G and battery minus
// L298N 12V -> battery plus (7.4V)
// Keep the ENA, ENB and 5V jumpers on the L298N.
// Unplug the battery before you connect the USB cable.
//
// Board: "LOLIN(WEMOS) D1 R2 & mini"   Tools > CPU Frequency: 160 MHz
#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
#include <ESP8266WebServerSecure.h>

const char *WIFI_NAME = "PrintPro3D-Gyro";
const char *WIFI_PASS = "12345678";  // 8 letters or more

const int IN1 = D1, IN2 = D2, IN3 = D5, IN4 = D6;
const int MIN_SPEED = 90;                 // slowest speed that still turns the wheels
const unsigned long STOP_AFTER_MS = 500;  // stop if the phone goes quiet

// Phones only share the gyro with https pages, so the car needs a certificate.
// This key is public. Use it for toys only, never for anything private.
const char CERT[] PROGMEM = R"PEM(-----BEGIN CERTIFICATE-----
MIIBrDCCAVOgAwIBAgIUHBdgkfYEneFxRXT9467jfr64g/gwCgYIKoZIzj0EAwIw
GTEXMBUGA1UEAwwOUHJpbnRQcm8zRCBDYXIwHhcNMjYxMjMwMTAwMzE5WhcNMzYx
MjI3MTAwMzE5WjAZMRcwFQYDVQQDDA5QcmludFBybzNEIENhcjBZMBMGByqGSM49
AgEGCCqGSM49AwEHA0IABKb84Yh4dGs6eIVUU0ny+mXmuM6psaPoGiy6xdrFGGPv
rQ1OEPo72J8Yh9nrOH+aCymfiPX+STp3bN+NRF/J2vOjeTB3MB0GA1UdDgQWBBRM
UreEyifxmsR3PrppPjNVg5p99DAfBgNVHSMEGDAWgBRMUreEyifxmsR3PrppPjNV
g5p99DAPBgNVHRMBAf8EBTADAQH/MA8GA1UdEQQIMAaHBMCoBAEwEwYDVR0lBAww
CgYIKwYBBQUHAwEwCgYIKoZIzj0EAwIDRwAwRAIgDlEZsoI3Z46IjPppt0HucvwX
WCeaFnTtv1/ifyxY5xMCIGT0wfV+iYJZQKgvKzOKr0bd0SFHGzAuItjyTccUY9tj
-----END CERTIFICATE-----)PEM";
const char KEY[] PROGMEM = R"PEM(-----BEGIN PRIVATE KEY-----
MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgDF4bwnZvj7NeF005
4CQp5CM+2u8ie3t2Y/nCYHcT4MKhRANCAASm/OGIeHRrOniFVFNJ8vpl5rjOqbGj
6BosusXaxRhj760NThD6O9ifGIfZ6zh/mgspn4j1/kk6d2zfjURfydrz
-----END PRIVATE KEY-----)PEM";

BearSSL::X509List cert(CERT);
BearSSL::PrivateKey key(KEY);
BearSSL::ServerSessions sessions(4);
BearSSL::ESP8266WebServerSecure server(443);
ESP8266WebServer plain(80);  // sends http visitors to https
unsigned long lastCommand = 0;

const char PAGE[] PROGMEM = R"HTML(<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">
<link rel="icon" href="data:,"><title>PrintPro3D Gyro Car</title><style>
body{margin:0;height:100vh;background:#12062e;color:#fff;font-family:sans-serif;
text-align:center;touch-action:none;user-select:none;-webkit-user-select:none}
h2{margin:0;padding:22px}
#b{width:240px;height:240px;margin:20px auto;border-radius:50%;background:#5b2be0;
font-size:30px;font-weight:bold;display:flex;align-items:center;justify-content:center}
#b.on{background:#ffd628;color:#111}
#m{font-size:20px;padding:0 24px}
</style></head><body><h2>PrintPro3D Gyro Car</h2>
<div id="b">START</div><div id="m">Tap START</div>
<script>
let b=document.getElementById('b'),m=document.getElementById('m');
let now=null,zero=null,ready=false,busy=false;
addEventListener('deviceorientation',e=>{if(e.beta!=null)now=[e.beta,e.gamma]});
async function start(){
 let D=window.DeviceOrientationEvent;
 if(!D){m.textContent='Open https://192.168.4.1 (with the s)';return}
 if(D.requestPermission&&await D.requestPermission()!='granted'){m.textContent='Please allow motion';return}
 setTimeout(()=>{if(!now){m.textContent='This phone gives no tilt data';return}
  ready=true;b.textContent='HOLD';m.textContent='Hold and tilt. Let go to stop.'},600)}
function amount(d){let a=Math.min(1,Math.max(0,(Math.abs(d)-5)/25));return d<0?-a:a} // 5 to 30 degrees
async function send(){if(busy)return;busy=true;let l=0,r=0,held=!!zero;
 if(held){let a=screen.orientation?screen.orientation.angle:0,x=now[1]-zero[1],y=zero[0]-now[0];
  if(a==90)[x,y]=[-y,x];if(a==270)[x,y]=[y,-x];
  let f=amount(y),t=amount(x)*.8;l=Math.round(255*Math.max(-1,Math.min(1,f+t)));
  r=Math.round(255*Math.max(-1,Math.min(1,f-t)));m.textContent='Left '+l+'   Right '+r}
 try{await fetch('/go?l='+l+'&r='+r)}catch(e){}
 busy=false;if(held&&!zero)send()}
b.onpointerdown=e=>{if(!ready)return;b.setPointerCapture(e.pointerId);zero=now;b.className='on';send()};
b.onpointerup=b.onpointercancel=()=>{if(!ready){start();return}
 zero=null;b.className='';m.textContent='Hold and tilt. Let go to stop.';send()};
oncontextmenu=e=>e.preventDefault();
setInterval(()=>{if(zero)send()},80);
</script></body></html>)HTML";

// speed: -255 (back) to 255 (forward)
void motor(int a, int b, int speed) {
  int power = speed == 0 ? 0 : map(abs(speed), 0, 255, MIN_SPEED, 255);
  analogWrite(a, speed > 0 ? power : 0);
  analogWrite(b, speed < 0 ? power : 0);
}

void drive(int left, int right) {
  motor(IN1, IN2, left);
  motor(IN3, IN4, right);
}

void handleGo() {
  lastCommand = millis();
  drive(constrain(server.arg("l").toInt(), -255, 255),
        constrain(server.arg("r").toInt(), -255, 255));
  server.send(200, "text/plain", "ok");
}

void setup() {
  analogWriteRange(255);
  drive(0, 0);
  WiFi.mode(WIFI_AP);
  WiFi.softAP(WIFI_NAME, WIFI_PASS);
  server.getServer().setECCert(&cert, BR_KEYTYPE_EC, &key);
  server.getServer().setBufferSizes(4096, 1024);
  server.getServer().setCache(&sessions);
  server.on("/", []() { server.send_P(200, "text/html", PAGE); });
  server.on("/go", handleGo);
  server.begin();
  plain.onNotFound([]() {
    plain.sendHeader("Location", "https://192.168.4.1/");
    plain.send(302, "text/plain", "");
  });
  plain.begin();
}

void loop() {
  server.handleClient();
  plain.handleClient();
  if (lastCommand && millis() - lastCommand > STOP_AFTER_MS) {
    lastCommand = 0;
    drive(0, 0);
  }
}
