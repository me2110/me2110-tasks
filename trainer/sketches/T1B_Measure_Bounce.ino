// ME2110 Mechatronics Task 1: measure contact bounce on Input 1 (#1, D37)
// A measurement tool. When the reading changes, it times every flip until
// the contacts stay still for 20 ms, then prints how long they bounced.
// The while loop below blocks on purpose. Robot code must never do this.

#include "me2110.h"

me2110 robot;

int settled = 0;   // the last settled reading of Input 1

void setup() {
  robot.debounceInputs(0);   // raw readings: bounce included
  Serial.begin(9600);
  Serial.println("TASK1 BOUNCE");
  settled = robot.readButton(1);
}

void loop() {
  int r = robot.readButton(1);
  if (r == settled) return;           // nothing moved

  unsigned long start = micros();     // first flip
  unsigned long lastFlip = start;     // most recent flip
  int flips = 1;
  int last = r;
  while (micros() - lastFlip < 20000) {   // until 20 ms pass with no flip
    int x = robot.readButton(1);
    if (x != last) {
      last = x;
      flips = flips + 1;
      lastFlip = micros();
    }
  }

  if (last == settled) {
    Serial.print("BOUNCE GLITCH");    // it moved, then went back
  } else if (last == 1) {
    Serial.print("BOUNCE CLOSE");
  } else {
    Serial.print("BOUNCE OPEN");
  }
  settled = last;
  Serial.print(" flips=");
  Serial.print(flips);
  Serial.print(" us=");
  Serial.println(lastFlip - start);   // bounce time in microseconds
}
