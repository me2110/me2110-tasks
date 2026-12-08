#include "me2110.h"

me2110 robot;

bool buttonState = false;
bool lastButtonState = false;
bool toggleState = false;
int  counter = 0;

void setup() {
  robot.debounceInputs(15);   // a reading must hold steady 15 ms before it counts
  Serial.begin(9600);
  Serial.println("Button Toggle Exercise - DEBOUNCED 15 ms");
  Serial.println("Press the button to toggle the state");
  Serial.println("------------------------------------");
  Serial.println("State: OFF | Counter: 0");
}

void loop() {
  buttonState = (robot.readButton(1) == 1);

  // Detect rising edge: button just became pressed
  if (buttonState && !lastButtonState) {
    toggleState = !toggleState;
    robot.digital(1, toggleState ? 1 : 0);   // drives MOSFET output #1

    counter++;
    Serial.print("State: ");
    Serial.print(toggleState ? "ON " : "OFF");
    Serial.print(" | Counter: ");
    Serial.println(counter);
  }

  lastButtonState = buttonState;
}
