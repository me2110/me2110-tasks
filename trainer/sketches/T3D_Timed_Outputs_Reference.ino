// ME2110 Mechatronics Task 3: timed outputs with a kill switch (reference, not shipped to students)
// Four independent outputs. Each turns on when the potentiometer crosses its threshold upward,
// stays on for at most 10 s, and re-arms only after the pot drops back below the threshold.
#include <me2110.h>
me2110 robot;

const int N = 4;
const int THRESHOLD[N] = {200, 400, 600, 800};
const unsigned long ON_TIME = 10000;

bool on[N] = {false, false, false, false};
bool wasAbove[N] = {false, false, false, false};
unsigned long startTime[N] = {0, 0, 0, 0};

void setup() {
  robot.competitionMode(true);
  robot.debounceInputs(15);
}

void loop() {
  int pot = robot.readPOT();
  bool track = robot.readButton(1);
  for (int i = 0; i < N; i++) {
    bool above = pot > THRESHOLD[i];
    if (!track) {
      on[i] = false;          // a safety event expires every timer
    } else if (above && !wasAbove[i]) {
      on[i] = true;
      startTime[i] = millis();
    }
    if (on[i] && millis() - startTime[i] >= ON_TIME) {
      on[i] = false;
    }
    wasAbove[i] = above;
    robot.digital(i + 1, on[i]);
  }
}
