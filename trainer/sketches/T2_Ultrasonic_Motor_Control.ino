#include <me2110.h>

// Initialize robot
me2110 robot;

// Ultrasonic sensor configuration
const int numReadings = 5;        // Number of readings to average
int usReadings[numReadings];      // Ring buffer of recent readings (cm)
int readIndex = 0;                // Current position in array
long usTotal = 0;                 // Running sum of readings
int usAverage = 0;                // Moving average result

// Motor control thresholds (distance in cm)
// NOTE: With ultrasonic, BIGGER number = FARTHER away.
const int closeDistance = 15;     // Close proximity (cm)
const int farDistance = 100;      // Far away (cm)

// Safety thresholds
const int tooCloseDistance = 10;       // Stop if avg closer than this (cm)
const int safetyReleaseDistance = 15;  // Resume only when avg climbs above this (hysteresis)
const int noEchoValue = -1;            // readUltrasonic() returns -1 on timeout
const int maxConsecutiveTimeouts = 4;  // tolerate this many missed echoes in a row

// Trend detection
const int trendDeadband = 2;      // cm; ignore changes smaller than this
const int trendLookback = 5;      // compare against avg from N loops ago
int trendBuffer[trendLookback];   // ring buffer of recent averages
int trendIndex = 0;

// State variables
int consecutiveTimeouts = 0;
bool safetyLatched = false;       // true while we're stopped for too-close
bool wasMovingCloser = false;     // latched direction (survives across loop iterations)

// Motor parameters
const int motorNumber = 1;        // Motor 1
const int dirForward = 1;         // Forward direction
const int dirBackward = 2;        // Backward direction

// Direction indicator outputs (MOSFET digital outputs)
const int forwardOut = 1;         // Digital output 1 indicates forward motion
const int backwardOut = 2;        // Digital output 2 indicates backward motion

// Serial print throttling
unsigned long lastPrintMs = 0;
const unsigned long printIntervalMs = 100;  // print at most every 100 ms

void setup() {
  Serial.begin(9600);
  Serial.println("Ultrasonic Moving Average & Motor Control");
  Serial.println("-----------------------------------------");
  Serial.println("Output 1 = Forward motion");
  Serial.println("Output 2 = Backward motion");
  Serial.println("Motors OFF if avg < 10 cm or sustained no echo");

  // Turn off both indicator outputs initially
  robot.digital(forwardOut, 0);
  robot.digital(backwardOut, 0);

  // Initialize moving average array with initial readings.
  // Ignore timeouts during seeding so the average isn't poisoned by -1.
  int seeded = 0;
  while (seeded < numReadings) {
    if (!robot.ultrasonicReady()) continue;  // wait for the next new reading
    int r = robot.readUltrasonic();
    if (r != noEchoValue) {
      usReadings[seeded] = r;
      usTotal += r;
      seeded++;
    }
  }

  usAverage = usTotal / numReadings;

  // Seed the trend buffer so early comparisons aren't against zeros.
  for (int i = 0; i < trendLookback; i++) {
    trendBuffer[i] = usAverage;
  }

  Serial.println("Initial ultrasonic average: " + String(usAverage) + " cm");
}

void loop() {
  // The sensor finishes a new reading about every 60 ms. Between readings there
  // is nothing new to average, and a missed echo must be counted only once.
  if (!robot.ultrasonicReady()) return;
  int newReading = robot.readUltrasonic();

  // Tolerate occasional timeouts — they're normal, not a panic event.
  if (newReading == noEchoValue) {
    consecutiveTimeouts++;
    if (consecutiveTimeouts >= maxConsecutiveTimeouts) {
      robot.moveMotor(motorNumber, dirForward, 0);
      robot.digital(forwardOut, 0);
      robot.digital(backwardOut, 0);
      if (millis() - lastPrintMs >= printIntervalMs) {
        Serial.println("SAFETY STOP | sustained NO ECHO");
        lastPrintMs = millis();
      }
    }
    // Otherwise: hold previous motor state, don't touch anything.
    return;
  }
  consecutiveTimeouts = 0;

  // Update the moving-average ring buffer.
  usTotal -= usReadings[readIndex];
  usReadings[readIndex] = newReading;
  usTotal += newReading;
  readIndex = (readIndex + 1) % numReadings;
  usAverage = usTotal / numReadings;

  // Hysteresis around the too-close threshold.
  if (!safetyLatched && usAverage < tooCloseDistance) {
    safetyLatched = true;
  } else if (safetyLatched && usAverage > safetyReleaseDistance) {
    safetyLatched = false;
  }

  if (safetyLatched) {
    robot.moveMotor(motorNumber, dirForward, 0);

    // Blink both indicator outputs to signal safety stop
    if (millis() % 1000 < 500) {
      robot.digital(forwardOut, 1);
      robot.digital(backwardOut, 1);
    } else {
      robot.digital(forwardOut, 0);
      robot.digital(backwardOut, 0);
    }

    if (millis() - lastPrintMs >= printIntervalMs) {
      Serial.println("SAFETY STOP | Avg: " + String(usAverage) + " cm | TOO CLOSE");
      lastPrintMs = millis();
    }
    return;
  }

  // Trend detection with deadband + longer lookback.
  int olderAverage = trendBuffer[trendIndex];
  trendBuffer[trendIndex] = usAverage;
  trendIndex = (trendIndex + 1) % trendLookback;
  int delta = usAverage - olderAverage;  // negative => closer, positive => farther

  // Hold direction unless the change exceeds the deadband.
  if (delta < -trendDeadband)      wasMovingCloser = true;
  else if (delta > trendDeadband)  wasMovingCloser = false;
  // else: keep previous direction (this is what kills the twitching)

  // Map distance to motor speed (50-255).
  // Closer object = faster response; clamp to [closeDistance, farDistance].
  int motorSpeed = map(constrain(usAverage, closeDistance, farDistance),
                       farDistance, closeDistance,
                       50, 255);

  if (wasMovingCloser) {
    // Object is getting closer - move backward
    robot.moveMotor(motorNumber, dirBackward, motorSpeed);
    robot.digital(forwardOut, 0);
    robot.digital(backwardOut, 1);
  } else {
    // Object is getting farther (or steady) - move forward
    robot.moveMotor(motorNumber, dirForward, motorSpeed);
    robot.digital(forwardOut, 1);
    robot.digital(backwardOut, 0);
  }

  if (millis() - lastPrintMs >= printIntervalMs) {
    Serial.print(wasMovingCloser ? "BACKWARD | " : "FORWARD  | ");
    Serial.print("Reading: " + String(newReading) + " cm");
    Serial.print(" | Average: " + String(usAverage) + " cm");
    Serial.print(" | Delta: " + String(delta));
    Serial.print(" | Speed: " + String(motorSpeed));
    Serial.println(" | Trend: " + String(wasMovingCloser ? "Closer" : "Farther"));
    lastPrintMs = millis();
  }
}
