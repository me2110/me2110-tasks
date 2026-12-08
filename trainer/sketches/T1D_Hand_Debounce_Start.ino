// ME2110 Mechatronics Task 1, going further: debounce by hand, without delay()
// The Activity 1 counter with the library filter off. Complete the three
// TODO blocks so each press of the button on Input 1 counts once.

#include "me2110.h"

me2110 robot;

const unsigned long WINDOW = 15;   // ms the reading must hold

bool toggleState = false;
int  counter = 0;
int  stable = 0;                   // the accepted (debounced) reading
int  lastRaw = 0;                  // the raw reading on the previous pass
unsigned long changedAt = 0;       // millis() when the raw reading last changed

void setup() {
  robot.debounceInputs(0);         // library filter off: this sketch filters by hand
  Serial.begin(9600);
  Serial.println("Button Toggle Exercise - HAND DEBOUNCE");
  Serial.println("State: OFF | Counter: 0");
}

void loop() {
  int raw = robot.readButton(1);

  // TODO 1: if raw differs from lastRaw, store raw in lastRaw and
  //         store millis() in changedAt (the reading moved: restart the timer)


  // TODO 2: if the reading has held for longer than WINDOW
  //         (millis() - changedAt > WINDOW) and raw differs from stable,
  //         accept it: stable = raw


  // TODO 3: inside TODO 2, when the accepted reading is 1 (a press),
  //         toggle toggleState, drive robot.digital(1, ...), add 1 to
  //         counter and print "State: ON  | Counter: " followed by counter

}
