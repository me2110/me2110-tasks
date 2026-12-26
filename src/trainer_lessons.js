// ME2110 Mechatronics Trainer: Task 2, a sketch built one line at a time.
// The trainer firmware stays on the Teensy. The browser runs the sketch on the Logic Sandbox
// simulator and mirrors the real board: switches and sensors come in from the Teensy, motor and
// output commands go back out. Every typed line changes both boards at once.
//
// A step either asks for one line to be typed, or explains what just happened (no line).
// op: how the line enters the sketch
//   ['add', afterId, id, text]          a new line after afterId ('top' for the first line)
//   ['replace', id, text]               a new version of an existing line
// given: lines the Trainer adds without typing (closing braces, moving a line), same op form.
// The sketch compiles after every step, so the boards always run what is on screen.
// part: which kit parts the live board shows. show: firmware sensors to read [us, lidar].
// fade: the line to type is described, not shown. It appears as a hint after a wrong try.
'use strict';
(function () {
  const L = window.TrainerLessons = {};

  L.parts = {
    motor: { title: 'Part 1: Drive a motor', parts: ['motor'] },
    button: { title: 'Part 2: Respond to a switch', parts: ['motor', 'button4'] },
    safety: { title: 'Part 3: The track input', parts: ['motor', 'button4', 'plugs'] },
    sense: { title: 'Part 4: Distance sets speed', parts: ['motor', 'ultrasonic'], sens: [1, 0] },
    filter: { title: 'Part 4: Distance sets speed', parts: ['motor', 'ultrasonic'], sens: [1, 0] },
    timer: { title: 'Part 5: A timed output', parts: ['pot', 'do1'], track: true },
    enc: { title: 'Activity', parts: ['motor', 'encoder', 'do1', 'do2'] },
  };

  L.steps = [
    // ---------------------------------------------------------------- Part 1
    { part: 'motor', title: 'Include the library',
      body: ['The first line includes the me2110 library, which encodes how the driver board is wired.', 'Handling the messiness of physical inputs, such as switch bounce, and complying with the competition rules would normally take substantial code. The me2110 library implements both, and each takes a single line. Part 5 builds a timed output by hand, because Task 3 needs four of them.', 'The steps that follow cover the concepts behind a competition-ready robot. The trainer sketch stays on the Teensy: the sketch typed here runs in the browser and drives the physical board through it.'],
      op: ['add', 'top', 'inc', '#include <me2110.h>'] },
    { part: 'motor', title: 'Instantiate the robot object',
      body: ['This line creates `robot`, an instance of the `me2110` class. Every command to the board is a method call on it, such as `robot.moveMotor(...)`.'],
      op: ['add', 'inc', 'obj', 'me2110 robot;'] },
    { part: 'motor', title: 'setup() runs once',
      body: ['The body of `setup()` runs once, at power-up or reset; initialization belongs here. The closing brace is added automatically.'],
      op: ['add', 'obj', 'setup', 'void setup() {'], given: [['add', 'setup', 'setupEnd', '}']] },
    { part: 'motor', title: 'loop() runs continuously',
      body: ['After `setup()` returns, `loop()` executes repeatedly, typically thousands of times per second, for as long as the board has power.'],
      op: ['add', 'setupEnd', 'loop', 'void loop() {'], given: [['add', 'loop', 'loopEnd', '}']] },
    { part: 'motor', title: 'A minimal sketch', explain: true,
      body: ['This is a complete, valid sketch. It compiles and runs but does nothing yet. The simulator and the board are both running it now.'] },
    { part: 'motor', title: 'Run the motor', viz: ['pwm'],
      body: ['With the #3 Power Switch OFF, connect a motor to **M1**, then turn the #3 Power Switch ON.', 'Inside `loop()`, command motor 1 forward (direction 1) at speed 150 of 255. The driver uses pulse-width modulation (PWM): it switches the motor fully on and off at a fixed frequency, and the speed value sets the duty cycle, the fraction of each period the motor is on.'],
      op: ['add', 'loop', 'm1', '  robot.moveMotor(1, 1, 150);'], watch: 'The simulated motor and the bench motor both turn.' },
    { part: 'motor', title: 'Reverse direction', viz: ['pwm'],
      body: ['Direction 2 is reverse. Rewrite the line with 2 as the second argument.'],
      op: ['replace', 'm1', '  robot.moveMotor(1, 2, 150);'], watch: 'Motor 1 reverses, in the simulator and on the bench.' },
    { part: 'motor', title: 'Reduce the speed', viz: ['pwm'],
      body: ['The third argument sets speed, from 0 to 255. Try 60.'],
      op: ['replace', 'm1', '  robot.moveMotor(1, 2, 60);'], watch: 'The motor slows: a lower duty cycle means a lower average voltage, and with it less speed and torque. At low duty cycles the torque may not overcome static friction and load, and the motor stalls.' },
    { part: 'motor', title: 'Measure the stall threshold', viz: ['pwm'], explain: true, measure: 'stall',
      body: ['Every motor needs a minimum duty cycle to overcome static friction and start turning. Below it, current flows but the shaft does not move. This step measures that threshold on the motor in hand.', 'While this step is open, the slider controls motor 1 in the simulator and on the physical board.'] },

    // ---------------------------------------------------------------- Part 2
    { part: 'button', title: 'Read a switch on input 4', viz: ['path'],
      body: ['Turn the #3 Power Switch OFF. Wire the pushbutton between **SCK1** on #8 and **GND** on #7, then turn the #3 Power Switch ON.', 'This line samples the switch on every pass through `loop()` and stores the result: 1 when pressed, 0 when released.'],
      fig: 'switch47', op: ['add', 'loop', 'read', '  int pressed = robot.readButton(4);'], watch: 'Hold the button: the switch in the board drawing closes, which shows the sketch reading 1. The physical board has no indicator light for input 4, and nothing else changes yet, because the sketch stores the reading without using it. The next step puts it to use.' },
    { part: 'button', title: 'Run only while pressed', viz: ['path'],
      body: ['An `if` statement executes its block only when its condition is true. The motor command moves inside the block automatically.'],
      op: ['add', 'read', 'if', '  if (pressed == 1) {'], given: [['remove', 'm1'], ['add', 'if', 'm1', '    robot.moveMotor(1, 1, 150);'], ['add', 'm1', 'ifEnd', '  }']],
      watch: 'Executing lines are highlighted in the sketch. Press the button: the line inside the `if` lights and the motor runs. Release it: the motor keeps running, because nothing commands it to stop.' },
    { part: 'button', title: 'Stop on release', viz: ['path'],
      body: ['`else` executes when the condition is false. Convert the closing brace into an `else`.'],
      op: ['replace', 'ifEnd', '  } else {'], given: [['add', 'ifEnd', 'stop', '    robot.moveMotor(1, 1, 0);'], ['add', 'stop', 'elseEnd', '  }']],
      watch: 'Press and release: the highlight alternates between the `if` and `else` branches. The motor now runs only while the button is held.' },

    // ---------------------------------------------------------------- Part 3
    { part: 'safety', title: 'The track input gates every output', viz: ['path', 'gate'],
      body: ['During a match the track input (#1) closes for 40 s, then opens to stop every robot. Competition mode makes the library hold all outputs off while the input is open, regardless of what the sketch commands.', 'Connect the banana plugs to **#1**, or leave the pushbutton from Task 1 there.'],
      op: ['add', 'setup', 'comp', '  robot.competitionMode(true);'], watch: 'The motor stops even though the `moveMotor` lines still execute: the library is holding the output off. Short the plugs (or hold the button on #1) and it runs; release and it stops immediately.' },
    { part: 'safety', title: 'Debounce the inputs', viz: ['path', 'gate'],
      body: ['The 15 ms debounce window from Task 1, applied to every input.'],
      op: ['add', 'comp', 'deb', '  robot.debounceInputs(15);'] },

    // ---------------------------------------------------------------- Part 4
    { part: 'sense', title: 'Start a new loop()', explain: true,
      body: ['Part 4 builds the core of the Canvas Task 2 sketch: ultrasonic distance sets motor speed.', 'The switch logic has been cleared from `loop()`. With the #3 Power Switch OFF, wire the ultrasonic sensor to **#9**.'],
      fig: 'ultrasonic', given: [['remove', 'read'], ['remove', 'if'], ['remove', 'm1'], ['remove', 'ifEnd'], ['remove', 'stop'], ['remove', 'elseEnd']] },
    { part: 'sense', title: 'Read the distance', viz: ['trace'],
      body: ['`readUltrasonic()` returns the distance in centimeters, or -1 when no echo returns.'],
      op: ['add', 'loop', 'd', '  int d = robot.readUltrasonic();'], watch: 'Move a hand in front of the sensor; the trace follows it.' },
    { part: 'sense', title: 'Discard failed readings', viz: ['trace'],
      body: ['A -1 is an error code, not a distance. `return` ends the current pass through `loop()` early, and the next pass tries again.'],
      op: ['add', 'd', 'skip', '  if (d < 0) return;'] },
    { part: 'sense', title: 'Map distance to speed', viz: ['map', 'trace'],
      body: ['`constrain` clamps the distance to 15 to 100 cm, and `map` scales that range linearly onto speeds 255 to 50, so a closer target drives the motor faster.'],
      op: ['add', 'skip', 'speed', '  int speed = map(constrain(d, 15, 100), 100, 15, 50, 255);'] },
    { part: 'sense', title: 'Drive the motor', viz: ['map', 'trace'],
      body: ['Send the computed speed to motor 1, and close the track input to enable it.'],
      op: ['add', 'speed', 'drive', '  robot.moveMotor(1, 1, speed);'], watch: 'Move a hand closer and the motor speeds up. The dot on the graph marks the operating point on the mapping.' },
    { part: 'sense', title: 'One reading every 60 ms', viz: ['map', 'trace'],
      body: ['Each ping must decay before the next, so the library sends one about every 60 ms. A read in between returns the same value again. A delay at the end of `loop()` gives one new reading per pass, about 16 per second.'],
      op: ['add', 'drive', 'wait', '  delay(60);'], watch: 'Hold a hand still and watch the gray trace: the readings still fluctuate. That is sensor noise, and the motor speed follows it.' },
    { part: 'sense', title: 'Measure the noise', viz: ['trace'], explain: true, measure: 'noise',
      body: ['Hold a flat target, such as a book, still about 50 cm from the sensor, then record 100 readings (about 6 seconds).', 'With nothing moving, all variation between readings is noise.'] },
    { part: 'filter', title: 'Smooth it with a moving average', viz: ['ring', 'trace'], explain: true,
      body: ['A moving average suppresses the noise: keep the last 20 readings (1.2 seconds of data) in an array and drive the motor from their mean. The Trainer has added those lines. Nothing to type here: the Canvas Task 2 sketch already contains this code. It averages 5 readings instead of 20, for a faster response.', '`slot` cycles from 0 to 19 and wraps around, so each new reading overwrites the oldest. This structure is a ring buffer. `total` is updated incrementally, which avoids re-adding all 20 values on every pass.'],
      given: [['add', 'obj', 'n', 'const int N = 20;'], ['add', 'n', 'arr', 'int readings[N];'], ['add', 'arr', 'slot', 'int slot = 0;'], ['add', 'slot', 'total', 'long total = 0;'],
        ['add', 'skip', 'sub', '  total = total - readings[slot];'], ['add', 'sub', 'store', '  readings[slot] = d;'], ['add', 'store', 'add', '  total = total + d;'], ['add', 'add', 'wrap', '  slot = (slot + 1) % N;'], ['add', 'wrap', 'avg', '  int average = total / N;'],
        ['replace', 'speed', '  int speed = map(constrain(average, 15, 100), 100, 15, 50, 255);']],
      watch: 'Hold a hand still: the dark average trace stays flat while the gray readings fluctuate. Move it: the average follows with about half a second of lag. Lag is the cost of filtering.' },

    // ---------------------------------------------------------------- Part 5: one timed output, the building block of Task 3
    { part: 'timer', title: 'A new problem: one timed output', explain: true, viz: ['timer'],
      body: ['Task 3 turns on four outputs as the potentiometer turns, each for a limited time. Part 5 builds one of them. Everything Task 3 needs is in these lines: a threshold, an edge, and a timer that does not block.', 'The distance logic has been cleared from `loop()`. With the #3 Power Switch OFF, wire the potentiometer to **#12** and a solenoid to **DO1** on #6. Keep the banana plugs on **#1**.'],
      fig: 'pot', given: [['remove', 'n'], ['remove', 'arr'], ['remove', 'slot'], ['remove', 'total'], ['remove', 'd'], ['remove', 'skip'], ['remove', 'sub'], ['remove', 'store'], ['remove', 'add'], ['remove', 'wrap'], ['remove', 'avg'], ['remove', 'speed'], ['remove', 'drive'], ['remove', 'wait']] },
    { part: 'timer', title: 'Read the potentiometer', viz: ['timer'],
      body: ['`readPOT()` returns the knob position as a number from 0 to about 1023.'],
      op: ['add', 'loop', 'pot', '  int pot = robot.readPOT();'] },
    { part: 'timer', title: 'Compare it to a threshold', viz: ['timer'],
      body: ['A comparison evaluates to true or false. A `bool` variable stores that result: true while the knob is above 300.'],
      op: ['add', 'pot', 'above', '  bool above = pot > 300;'] },
    { part: 'timer', title: 'Drive the output from the level', viz: ['timer'],
      body: ['Send `above` straight to DO1. Close the track input, then turn the knob past the threshold and back.'],
      op: ['add', 'above', 'out', '  robot.digital(1, above);'], watch: 'DO1 follows the level: on for as long as the knob stays above 300. Task 3 needs something different: on at the moment of crossing, and off after a set time even if the knob stays up.' },
    { part: 'timer', title: 'Remember whether the output is on', viz: ['timer'],
      body: ['The output needs a state of its own, separate from the knob. Declare it above `setup()`, so it keeps its value between passes through `loop()`.'],
      op: ['add', 'obj', 'on', 'bool on = false;'] },
    { part: 'timer', title: 'Remember when it turned on', viz: ['timer'],
      body: ['`millis()` returns the number of milliseconds since power-up. Storing its value marks a moment in time. The type is `unsigned long`, because the count outgrows an `int` within about a minute.'],
      op: ['add', 'on', 'start', 'unsigned long startTime = 0;'] },
    { part: 'timer', title: 'Detect the rising edge', viz: ['timer'],
      body: ['Detecting a crossing takes two readings: this pass and the one before it. The Trainer has added `wasAbove` above `setup()` to hold the previous result.', 'A rising edge is the single pass where the comparison is true now and was false on the previous pass. `!` means not, and `&&` means and. The closing brace is added automatically.'],
      op: ['add', 'above', 'edge', '  if (above && !wasAbove) {'], given: [['add', 'start', 'was', 'bool wasAbove = false;'], ['add', 'edge', 'edgeEnd', '  }']] },
    { part: 'timer', title: 'On the edge, turn the output on', viz: ['timer'], fade: 'Inside the `if`, set `on` to true. The line is not shown this time: write it, then press Enter.',
      op: ['add', 'edge', 'setOn', '    on = true;'], alt: ['on = 1;'] },
    { part: 'timer', title: 'On the edge, record the time', viz: ['timer'], fade: 'On the next line, store the current time, `millis()`, in `startTime`.',
      op: ['add', 'setOn', 'stamp', '    startTime = millis();'] },
    { part: 'timer', title: 'Update the memory', viz: ['timer'],
      body: ['After the `if`, copy this pass\'s result into `wasAbove`, ready for the next pass. If this line came before the `if`, the two would always be equal and the edge would never be seen.'],
      op: ['add', 'edgeEnd', 'keep', '  wasAbove = above;'] },
    { part: 'timer', title: 'Drive the output from its state', viz: ['timer'], fade: 'Change the last line of `loop()` so DO1 follows `on` instead of `above`.',
      op: ['replace', 'out', '  robot.digital(1, on);'], watch: 'Turn the knob up: DO1 turns on at the crossing and now stays on, even with the knob turned back down. Nothing turns it off yet.' },
    { part: 'timer', title: 'Time out after 3 seconds', viz: ['timer'],
      body: ['Elapsed time is the current time minus the start time. When the output is on and 3000 ms have passed, it is time to turn it off. This check runs on every pass and never waits, so the rest of `loop()` keeps running. `delay(3000)` would freeze the whole sketch instead. Task 3 uses 10 s.'],
      op: ['add', 'edgeEnd', 'late', '  if (on && millis() - startTime >= 3000) {'], given: [['add', 'late', 'lateEnd', '  }']] },
    { part: 'timer', title: 'Turn the output off', viz: ['timer'], fade: 'Inside the new `if`, set `on` to false.',
      op: ['add', 'late', 'setOff', '    on = false;'], alt: ['on = 0;'],
      watch: 'Turn the knob up and leave it there: DO1 turns on for 3 seconds, then off, and stays off. It turns on again only after the knob goes back below 300 and crosses upward once more. Open the track input while DO1 is on: competition mode turns it off at once.' },
    { part: 'timer', title: 'This is one output of Task 3', viz: ['timer'], explain: true,
      body: ['Task 3 is four copies of this pattern running side by side in `loop()`, one per output. Each copy has its own threshold, its own `on`, its own `startTime` and its own `wasAbove`. The copies never need to know about each other.', 'Three ideas carry over to every controller in this course: act on **edges**, not levels. Keep **state** in variables that outlive one pass. Measure time with **millis()**, never `delay()`.', 'Next: the encoder activity, starting from the distance-to-speed sketch from Part 4.'] },
  ];

  // The encoder activity: free editing, judged by the simulator check and the live board.
  L.activity = {
    title: 'Activity: encoder control of a motor',
    viz: ['quad'],
    body: ['Change the distance-to-speed sketch from Part 4 so the encoder controls the motor. The sketch runs in the simulator and on the physical board as it is edited. This is the Canvas Task 2 activity: the full Canvas ultrasonic sketch can be loaded as the starting point instead.'],
    requirements: [
      'Clockwise rotation drives the motor forward, with speed proportional to the count; counterclockwise drives it in reverse.',
      'A deadband around zero (the home position) stops the motor.',
      'DO1 is on while driving forward and DO2 while in reverse.',
      'Control is smooth and proportional across the range.',
    ],
    hints: [
      'Remove the ultrasonic lines: the `readUltrasonic()` read, the -1 check and `delay(60)`. The encoder count is exact and never times out, and the check does not allow `delay()`.',
      'Add the encoder setup. Above `setup()`: `void encHandler() { robot.doEncoder(); }`. Inside `setup()`: `attachInterrupt(digitalPinToInterrupt(2), encHandler, CHANGE);` and the same line for pin 3.',
      'In `loop()`, read the position: `long count = robot.encoderCount();`. Positive is clockwise, negative is counterclockwise.',
      'Three cases cover everything, like the `if` and `else` from Part 2: `count` above the deadband (forward), below the negative deadband (reverse), otherwise stop. `else if (...)` adds the middle case.',
      'Speed from distance used `map(constrain(d, 15, 100), 100, 15, 50, 255)`. Speed from count is the same idea: constrain the size of the count, then map it onto a speed range. `abs(count)` gives the size without the sign.',
      'Counts are not centimeters. Choose the deadband (for example 5 counts) and the count that gives full speed (for example 100).',
      'Set DO1 and DO2 in each of the three cases, so neither is left on from an earlier case.',
      'Starting from the Canvas sketch instead: remove the whole moving-average system (numReadings, usReadings[], readIndex, usTotal, usAverage, the seeding loop in setup() and the ring-buffer update in loop()) and the no-echo timeout handling first.',
    ],
  };
})();
