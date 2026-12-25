// ME2110 Mechatronics Trainer firmware
// Upload once. The Mechatronics Trainer in the browser switches this sketch between modes over
// USB serial and reads what it reports. Needs the me2110 library (v1.1.0 or later).
//
// Modes
//   IDLE    outputs off, nothing streamed
//   KIT     Task 0 kit check: every input change is reported at once, sensors every 100 ms,
//           outputs follow the browser's commands
//   COUNT   Task 1: counts presses on Input 1 (track input, D37) and toggles DO1 on each one,
//           with the debounce window the browser sets (0 = none)
//   BOUNCE  Task 1: times the contact bounce on Input 1 in microseconds
//   BRIDGE  Task 2: the browser runs the student's code; this sketch streams the raw inputs
//           (50 times a second) and drives the outputs the browser sends
//
// Safety: any output the browser turned on goes off if the browser goes quiet for 600 ms
// (a closed tab, a pulled cable, a crashed page).
//
// Protocol: one command per line from the browser, one report per line back.
//   ?                     -> HELLO ME2110-TRAINER 1
//   MODE IDLE|KIT|COUNT|BOUNCE|BRIDGE   -> OK MODE <name>
//   DEB <ms>              debounce window for COUNT (and KIT inputs)
//   M <motor> <dir> <spd> motor 1 or 2, dir 1 forward or 2 reverse, speed 0 to 255
//   D <n> <0|1>           MOSFET output DO1 to DO4
//   SENS <us 0|1> <lidar 0|1>   read the ultrasonic and LIDAR (the first read can take up to 30 ms;
//                         every 100 ms in KIT, every 50 ms in BRIDGE)
//   ZERO                  reset the COUNT counter
//   RESTART               outputs off, then restart the Teensy (a fresh start for the LIDAR)
//   HB                    heartbeat, keeps outputs alive
// Reports:
//   E <n> <0|1>           input n changed (1 = closed)
//   S <pot> <enc> <us> <lidar>   sensor line (KIT, every 100 ms; - when not read)
//   F <b1..b9> <pot> <enc> <us> <lidar> <ms>   BRIDGE frame
//   C <count>             COUNT mode count
//   B <CLOSE|OPEN|GLITCH> <flips> <us>   BOUNCE mode measurement
//   WD                    the watchdog turned the outputs off

#include <me2110.h>
me2110 robot(1);

void encHandler() {
  robot.doEncoder();
}

enum Mode { MODE_IDLE, MODE_KIT, MODE_COUNT, MODE_BOUNCE, MODE_BRIDGE };
Mode mode = MODE_IDLE;

char line[64];
int lineLen = 0;

unsigned long lastCmd = 0;     // millis() of the last command from the browser
bool outputsLive = false;      // true while any output is on by browser command
bool toggleState = false;
int motorDir[3] = {1, 1, 1};
int motorSpd[3] = {0, 0, 0};
int dout[5] = {0, 0, 0, 0, 0};

bool usOn = false, lidarOn = false;
int lastUs = -1, lastLidar = -1;
unsigned long lastFrame = 0, lastSlow = 0;
int lastBtn[10];

int debounceMs = 0;
int counter = 0;
int lastCountReading = 0;
int settled = 0;

void hello() {
  Serial.println("HELLO ME2110-TRAINER 1");
}

void applyOutputs() {
  robot.moveMotor(1, motorDir[1], motorSpd[1]);
  robot.moveMotor(2, motorDir[2], motorSpd[2]);
  for (int i = 1; i <= 4; i++) robot.digital(i, dout[i]);
  outputsLive = motorSpd[1] || motorSpd[2] || dout[1] || dout[2] || dout[3] || dout[4];
}

void allOff() {
  motorSpd[1] = 0; motorSpd[2] = 0;
  for (int i = 1; i <= 4; i++) dout[i] = 0;
  toggleState = false;   // COUNT mode: DO1 is off, so the next press turns it on
  applyOutputs();
}

void setMode(Mode m) {
  allOff();
  mode = m;
  counter = 0; toggleState = false;
  robot.debounceInputs(m == MODE_COUNT || m == MODE_KIT ? debounceMs : 0);
  for (int n = 1; n <= 9; n++) lastBtn[n] = -1;
  lastCountReading = robot.readButton(1);
  settled = robot.readButton(1);
}

void command(char *s) {
  lastCmd = millis();
  if (s[0] == '?') { hello(); return; }
  if (strncmp(s, "HB", 2) == 0) return;
  if (strncmp(s, "MODE ", 5) == 0) {
    const char *m = s + 5;
    if (strcmp(m, "KIT") == 0) setMode(MODE_KIT);
    else if (strcmp(m, "COUNT") == 0) setMode(MODE_COUNT);
    else if (strcmp(m, "BOUNCE") == 0) setMode(MODE_BOUNCE);
    else if (strcmp(m, "BRIDGE") == 0) setMode(MODE_BRIDGE);
    else setMode(MODE_IDLE);
    Serial.print("OK MODE ");
    Serial.println(m);
    return;
  }
  if (strncmp(s, "DEB ", 4) == 0) {
    debounceMs = constrain(atoi(s + 4), 0, 200);
    if (mode == MODE_COUNT || mode == MODE_KIT) robot.debounceInputs(debounceMs);
    Serial.print("OK DEB ");
    Serial.println(debounceMs);
    return;
  }
  if (strcmp(s, "RESTART") == 0) {
    allOff();
    Serial.flush();
    delay(50);
    SCB_AIRCR = 0x05FA0004;   // Teensy 4.x software reset
    while (1) { }
  }
  if (strcmp(s, "ZERO") == 0) { counter = 0; Serial.println("C 0"); return; }
  if (s[0] == 'M' && s[1] == ' ') {
    int m = 0, d = 1, v = 0;
    if (sscanf(s + 2, "%d %d %d", &m, &d, &v) == 3 && (m == 1 || m == 2)) {
      motorDir[m] = d == 2 ? 2 : 1;
      motorSpd[m] = constrain(v, 0, 255);
      applyOutputs();
    }
    return;
  }
  if (s[0] == 'D' && s[1] == ' ') {
    int n = 0, v = 0;
    if (sscanf(s + 2, "%d %d", &n, &v) == 2 && n >= 1 && n <= 4) {
      dout[n] = v ? 1 : 0;
      applyOutputs();
    }
    return;
  }
  if (strncmp(s, "SENS ", 5) == 0) {
    int u = 0, l = 0;
    if (sscanf(s + 5, "%d %d", &u, &l) == 2) { usOn = u != 0; lidarOn = l != 0; }
    return;
  }
}

void readSerial() {
  while (Serial.available() > 0) {
    char c = Serial.read();
    if (c == '\n' || c == '\r') {
      if (lineLen > 0) { line[lineLen] = 0; command(line); lineLen = 0; }
    } else if (lineLen < 63) {
      line[lineLen++] = c;
    }
  }
}

void readSlowSensors() {
  // BRIDGE runs the student's sketch, which reads every 50 ms, so read at that rate. With library
  // v1.3.0 a read returns the latest measurement, so some reads repeat the one before. KIT only displays the value, so 100 ms is enough.
  if (millis() - lastSlow < (mode == MODE_BRIDGE ? 50UL : 100UL)) return;
  lastSlow = millis();
  if (usOn) lastUs = robot.readUltrasonic();
  if (lidarOn) lastLidar = robot.readLIDAR();
}

void reportEdges() {
  for (int n = 1; n <= 9; n++) {
    int b = robot.readButton(n);
    if (b != lastBtn[n]) {
      lastBtn[n] = b;
      Serial.print("E ");
      Serial.print(n);
      Serial.print(' ');
      Serial.println(b);
    }
  }
}

void printSensor(bool on, int v) {
  Serial.print(' ');
  if (on) Serial.print(v); else Serial.print('-');
}

void setup() {
  attachInterrupt(digitalPinToInterrupt(2), encHandler, CHANGE);
  attachInterrupt(digitalPinToInterrupt(3), encHandler, CHANGE);
  Serial.begin(115200);
  setMode(MODE_IDLE);
  hello();
}

void loop() {
  readSerial();

  // watchdog: the browser went quiet, so nothing it turned on keeps running
  if (outputsLive && millis() - lastCmd > 600) {
    allOff();
    Serial.println("WD");
  }

  if (mode == MODE_KIT) {
    reportEdges();
    readSlowSensors();
    if (millis() - lastFrame >= 100) {
      lastFrame = millis();
      Serial.print("S ");
      Serial.print(robot.readPOT());
      Serial.print(' ');
      Serial.print(robot.encoderCount());
      printSensor(usOn, lastUs);
      printSensor(lidarOn, lastLidar);
      Serial.println();
    }
  } else if (mode == MODE_COUNT) {
    // Activity 1 and 2: count rising edges of Input 1 and toggle DO1
    int reading = robot.readButton(1);
    if (reading == 1 && lastCountReading == 0) {
      counter++;
      toggleState = !toggleState;
      dout[1] = toggleState ? 1 : 0;
      robot.digital(1, dout[1]);
      outputsLive = toggleState;   // the watchdog also covers DO1
      Serial.print("C ");
      Serial.println(counter);
    }
    lastCountReading = reading;
  } else if (mode == MODE_BOUNCE) {
    int r = robot.readButton(1);
    if (r != settled) {
      unsigned long start = micros(), lastFlip = start;
      int flips = 1, last = r;
      // until 20 ms pass with no flip, or half a second in all (an input that never settles)
      while (micros() - lastFlip < 20000 && micros() - start < 500000) {
        int x = robot.readButton(1);
        if (x != last) { last = x; flips++; lastFlip = micros(); }
      }
      Serial.print("B ");
      if (last == settled) Serial.print("GLITCH");
      else if (last == 1) Serial.print("CLOSE");
      else Serial.print("OPEN");
      Serial.print(' ');
      Serial.print(flips);
      Serial.print(' ');
      Serial.println(lastFlip - start);
      settled = last;
    }
  } else if (mode == MODE_BRIDGE) {
    reportEdges();
    readSlowSensors();
    if (millis() - lastFrame >= 20) {
      lastFrame = millis();
      Serial.print("F ");
      for (int n = 1; n <= 9; n++) Serial.print(robot.readButton(n));
      Serial.print(' ');
      Serial.print(robot.readPOT());
      Serial.print(' ');
      Serial.print(robot.encoderCount());
      printSensor(usOn, lastUs);
      printSensor(lidarOn, lastLidar);
      Serial.print(' ');
      Serial.println(millis());
    }
  }
}
