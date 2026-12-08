// Reference solution for the Task 2 encoder activity. Used by the Trainer's
// automated tests only; it is not built into the app.

#include <me2110.h>
me2110 robot;

void encHandler() {
  robot.doEncoder();
}

const int homeBand = 6;        // counts either side of 0 that count as home
const int fullCount = 72;      // counts for full speed
const int forwardOut = 1;
const int backwardOut = 2;
unsigned long lastPrintMs = 0;

void setup() {
  attachInterrupt(digitalPinToInterrupt(2), encHandler, CHANGE);
  attachInterrupt(digitalPinToInterrupt(3), encHandler, CHANGE);
  Serial.begin(9600);
}

void loop() {
  int count = robot.encoderCount();
  int speed = 0;
  if (abs(count) > homeBand) {
    speed = map(constrain(abs(count), homeBand, fullCount), homeBand, fullCount, 50, 255);
  }
  if (speed == 0) {
    robot.moveMotor(1, 1, 0);
    robot.digital(forwardOut, 0);
    robot.digital(backwardOut, 0);
  } else if (count > 0) {
    robot.moveMotor(1, 1, speed);
    robot.digital(forwardOut, 1);
    robot.digital(backwardOut, 0);
  } else {
    robot.moveMotor(1, 2, speed);
    robot.digital(forwardOut, 0);
    robot.digital(backwardOut, 1);
  }
  if (millis() - lastPrintMs >= 100) {
    lastPrintMs = millis();
    Serial.print("COUNT ");
    Serial.print(count);
    Serial.print(" SPEED ");
    Serial.println(count < 0 ? -speed : speed);
  }
}
