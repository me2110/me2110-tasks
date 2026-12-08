// Reference solution for the Task 1 hand debounce. Used by the Trainer's
// automated tests only; it is not built into the app.

#include "me2110.h"

me2110 robot;

const unsigned long WINDOW = 15;

bool toggleState = false;
int  counter = 0;
int  stable = 0;
int  lastRaw = 0;
unsigned long changedAt = 0;

void setup() {
  robot.debounceInputs(0);
  Serial.begin(9600);
  Serial.println("Button Toggle Exercise - HAND DEBOUNCE");
}

void loop() {
  int raw = robot.readButton(1);
  if (raw != lastRaw) {
    lastRaw = raw;
    changedAt = millis();
  }
  if (millis() - changedAt > WINDOW && raw != stable) {
    stable = raw;
    if (stable == 1) {
      toggleState = !toggleState;
      robot.digital(1, toggleState ? 1 : 0);
      counter++;
      Serial.print("State: ");
      Serial.print(toggleState ? "ON " : "OFF");
      Serial.print(" | Counter: ");
      Serial.println(counter);
    }
  }
}
