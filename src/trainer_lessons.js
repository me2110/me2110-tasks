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
'use strict';
(function () {
  const L = window.TrainerLessons = {};

  L.parts = {
    motor: { title: 'Part 1: Drive a motor', parts: ['motor'] },
    button: { title: 'Part 2: Respond to a switch', parts: ['motor', 'button4'] },
    safety: { title: 'Part 3: The track input', parts: ['motor', 'button4', 'plugs'] },
    sense: { title: 'Part 4: Distance sets speed', parts: ['motor', 'ultrasonic'], sens: [1, 0] },
    filter: { title: 'Part 5: Filter the sensor', parts: ['motor', 'ultrasonic'], sens: [1, 0] },
    enc: { title: 'Activity', parts: ['motor', 'encoder', 'do1', 'do2'] },
  };

  L.steps = [
    // ---------------------------------------------------------------- Part 1
    { part: 'motor', title: 'Include the library',
      body: ['The first line includes the me2110 library, which encodes how the driver board is wired.', 'Handling the messiness of physical inputs, such as switch bounce, and complying with the competition rules would normally take substantial code. The me2110 library implements both, and each takes a single line. Sensor smoothing is built by hand in Part 5 so the method is clear.', 'The steps that follow cover the concepts behind a competition-ready robot. The trainer sketch stays on the Teensy: the sketch typed here runs in the browser and drives the physical board through it.'],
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
      fig: 'switch47', op: ['add', 'loop', 'read', '  int pressed = robot.readButton(4);'], watch: 'Input 4 lights in the simulator and on the physical board while the button is held.' },
    { part: 'button', title: 'Run only while pressed', viz: ['path'],
      body: ['An `if` statement executes its block only when its condition is true. The motor command moves inside the block automatically.'],
      op: ['add', 'read', 'if', '  if (pressed == 1) {'], given: [['remove', 'm1'], ['add', 'if', 'm1', '    robot.moveMotor(1, 1, 150);'], ['add', 'm1', 'ifEnd', '  }']],
      watch: 'Executing lines are highlighted in the sketch. Press the button: the line inside the `if` lights and the motor runs. Release it: the motor keeps running, because nothing commands it to stop.' },
    { part: 'button', title: 'Stop on release', viz: ['path'],
      body: ['`else` executes when the condition is false. Convert the closing brace into an `else`.'],
      op: ['replace', 'ifEnd', '  } else {'], given: [['add', 'ifEnd', 'stop', '    robot.moveMotor(1, 1, 0);'], ['add', 'stop', 'elseEnd', '  }']],
      watch: 'Press and release: the highlight alternates between the `if` and `else` branches. The motor now runs only while the button is held.' },
    { part: 'button', title: 'Reverse instead of stopping', viz: ['path'],
      body: ['Change the `else` branch to drive the motor in reverse.'],
      op: ['replace', 'stop', '    robot.moveMotor(1, 2, 150);'], watch: 'Held: forward. Released: reverse.' },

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
    { part: 'sense', title: 'One ping every 50 ms', viz: ['map', 'trace'],
      body: ['Each ping must decay before the next, so the sensor needs roughly 50 ms between readings. A delay at the end of `loop()` sets that rate: 20 readings per second.'],
      op: ['add', 'drive', 'wait', '  delay(50);'], watch: 'Hold a hand still and watch the gray trace: the readings still fluctuate. That is sensor noise, and the motor speed follows it.' },
    { part: 'sense', title: 'Measure the noise', viz: ['trace'], explain: true, measure: 'noise',
      body: ['Hold a flat target, such as a book, still about 50 cm from the sensor, then record 100 readings (about 5 seconds).', 'With nothing moving, all variation between readings is noise.'] },

    // ---------------------------------------------------------------- Part 5
    { part: 'filter', title: 'Store the last 20 readings', viz: ['ring', 'trace'],
      body: ['A moving average suppresses the noise: keep the last 20 readings (one second of data) and use their mean. These declarations go above `setup()` so they persist between passes.'],
      op: ['add', 'obj', 'n', 'const int N = 20;'] },
    { part: 'filter', title: 'An array to hold them', viz: ['ring', 'trace'],
      body: ['An array is an indexed block of variables, `readings[0]` through `readings[19]`.'],
      op: ['add', 'n', 'arr', 'int readings[N];'] },
    { part: 'filter', title: 'Track the write position', viz: ['ring', 'trace'], body: ['`slot` cycles from 0 to 19 and wraps around, so each new reading overwrites the oldest. This structure is a ring buffer.'],
      op: ['add', 'arr', 'slot', 'int slot = 0;'] },
    { part: 'filter', title: 'Maintain a running total', viz: ['ring', 'trace'], body: ['Updating the sum incrementally avoids re-adding all 20 values on every pass.'],
      op: ['add', 'slot', 'total', 'long total = 0;'] },
    { part: 'filter', title: 'Subtract the oldest reading', viz: ['ring', 'trace'], body: ['Inside `loop()`, after the -1 check.'],
      op: ['add', 'skip', 'sub', '  total = total - readings[slot];'] },
    { part: 'filter', title: 'Store the newest reading', viz: ['ring', 'trace'],
      op: ['add', 'sub', 'store', '  readings[slot] = d;'] },
    { part: 'filter', title: 'Add it to the total', viz: ['ring', 'trace'],
      op: ['add', 'store', 'add', '  total = total + d;'] },
    { part: 'filter', title: 'Advance the slot', viz: ['ring', 'trace'], body: ['`%` is the modulo operator: when `slot` reaches 20 it wraps to 0.'],
      op: ['add', 'add', 'wrap', '  slot = (slot + 1) % N;'] },
    { part: 'filter', title: 'Compute the average', viz: ['ring', 'trace'],
      op: ['add', 'wrap', 'avg', '  int average = total / N;'] },
    { part: 'filter', title: 'Use the average', viz: ['map', 'trace'],
      body: ['Change the speed calculation to use `average` instead of `d`.'],
      op: ['replace', 'speed', '  int speed = map(constrain(average, 15, 100), 100, 15, 50, 255);'], watch: 'Hold a hand still: the dark average trace stays flat while the gray readings fluctuate. Move it: the average follows with about half a second of lag. Lag is the cost of filtering.' },
    { part: 'filter', title: 'This is the core of the Canvas sketch', viz: ['ring', 'trace'], explain: true,
      body: ['The full Canvas Task 2 sketch adds three features to this one: trend detection (forward as the target recedes, reverse as it approaches), a minimum-distance stop with hysteresis, and tolerance for occasional missed echoes.', 'Next, run the full Canvas sketch in the simulator and on the physical board, then adapt it so the encoder drives the motor.'] },
  ];

  // The encoder activity: free editing, judged by the simulator check and the live board.
  L.activity = {
    title: 'Activity: encoder control of a motor',
    viz: ['quad'],
    body: ['Adapt the Canvas ultrasonic sketch so the encoder controls the motor. The sketch runs in the simulator and on the physical board as it is edited.'],
    requirements: [
      'Clockwise rotation drives the motor forward, with speed proportional to the count; counterclockwise drives it in reverse.',
      'A deadband around zero (the home position) stops the motor.',
      'DO1 is on while driving forward and DO2 while in reverse.',
      'Control is smooth and proportional across the range.',
    ],
    hints: [
      'Remove the whole moving-average system: numReadings, usReadings[], readIndex, usTotal, usAverage, the seeding loop in setup() and the ring-buffer update in loop(). The encoder count is already exact.',
      'Remove the no-echo timeout handling. The encoder never times out.',
      'Add the encoder setup: an encHandler() function that calls robot.doEncoder(), and attachInterrupt() for pins 2 and 3 in setup().',
      'Read robot.encoderCount() where the sketch read the ultrasonic sensor.',
      'Retune the thresholds: counts are not centimeters. Choose the home deadband and the count that maps to full speed.',
    ],
  };
})();
