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
    motor: { title: 'Part 1: Make something move', parts: ['motor'] },
    button: { title: 'Part 2: React to a switch', parts: ['motor', 'button4'] },
    safety: { title: 'Part 3: The track input', parts: ['motor', 'button4', 'plugs'] },
    sense: { title: 'Part 4: Distance controls speed', parts: ['motor', 'ultrasonic'], sens: [1, 0] },
    filter: { title: 'Part 5: Smooth the reading', parts: ['motor', 'ultrasonic'], sens: [1, 0] },
    enc: { title: 'Activity', parts: ['motor', 'encoder', 'do1', 'do2'] },
  };

  L.steps = [
    // ---------------------------------------------------------------- Part 1
    { part: 'motor', title: 'Every sketch starts with the library',
      body: ['The first line brings in the me2110 library, the code that knows how the driver board is wired.', 'Normally a lot of code goes into the messiness of physical inputs, like switch bounce, and into following the competition rules. The me2110 library already has that code working, and each of those jobs takes a single line. Smoothing a noisy sensor is built by hand in Part 5, so the idea behind it is clear.', 'The next steps walk through the key concepts behind a competition-ready robot. The trainer sketch stays on the Teensy: the sketch typed below runs in the browser and drives the real board through it.'],
      op: ['add', 'top', 'inc', '#include <me2110.h>'] },
    { part: 'motor', title: 'Create the robot',
      body: ['This line makes an object named `robot`. Every command to the board goes through it, as in `robot.moveMotor(...)`.'],
      op: ['add', 'inc', 'obj', 'me2110 robot;'] },
    { part: 'motor', title: 'setup() runs once',
      body: ['Everything between the braces of `setup()` runs once, when the Teensy powers on. The closing brace is added for you.'],
      op: ['add', 'obj', 'setup', 'void setup() {'], given: [['add', 'setup', 'setupEnd', '}']] },
    { part: 'motor', title: 'loop() runs forever',
      body: ['After `setup()`, the Teensy runs `loop()` over and over, thousands of times a second, for as long as it has power.'],
      op: ['add', 'setupEnd', 'loop', 'void loop() {'], given: [['add', 'loop', 'loopEnd', '}']] },
    { part: 'motor', title: 'A complete sketch', explain: true,
      body: ['That is a complete sketch. It compiles and runs, and it does nothing yet. Both boards are running it now.'] },
    { part: 'motor', title: 'Run the motor', viz: ['pwm'],
      body: ['Connect a motor to **M1** with the #3 Power Switch OFF, then turn the #3 Power Switch ON.', 'Inside `loop()`, tell motor 1 to run forward (direction 1) at speed 150 out of 255. The board switches the motor fully on and off many times a second, and the speed sets how much of each cycle it is on.'],
      op: ['add', 'loop', 'm1', '  robot.moveMotor(1, 1, 150);'], watch: 'The motor on the screen and the motor on the bench both turn.' },
    { part: 'motor', title: 'Reverse it', viz: ['pwm'],
      body: ['Direction 2 is reverse. Retype the line with a 2 as the second number.'],
      op: ['replace', 'm1', '  robot.moveMotor(1, 2, 150);'], watch: 'Both motors turn the other way.' },
    { part: 'motor', title: 'Slow it down', viz: ['pwm'],
      body: ['Speed is the third number, from 0 to 255. Try 60.'],
      op: ['replace', 'm1', '  robot.moveMotor(1, 2, 60);'], watch: 'Slower: the motor is now on for a smaller share of each cycle, so its average voltage and torque drop. At low speeds that may not be enough to overcome friction and load, and the motor stalls.' },
    { part: 'motor', title: 'Find your motor\'s stall speed', viz: ['pwm'], explain: true, measure: 'stall',
      body: ['Every motor needs a minimum speed before it overcomes friction and turns. Below it, the motor gets power but does not move. This measures it on your own motor.', 'The slider takes over motor 1 on both boards while this step is open.'] },

    // ---------------------------------------------------------------- Part 2
    { part: 'button', title: 'Add a switch on input 4', viz: ['path'],
      body: ['Turn the #3 Power Switch OFF and wire the pushbutton to **SCK1** on #8, and its other lead to **GND** on #7. Turn the #3 Power Switch ON.', 'This line reads the switch on every pass through `loop()` and keeps the answer: 1 for pressed, 0 for released.'],
      fig: 'switch47', op: ['add', 'loop', 'read', '  int pressed = robot.readButton(4);'], watch: 'Input 4 lights on both boards while the button is held.' },
    { part: 'button', title: 'Run only while pressed', viz: ['path'],
      body: ['An `if` runs its block only when its condition is true. The motor line moves inside it for you.'],
      op: ['add', 'read', 'if', '  if (pressed == 1) {'], given: [['remove', 'm1'], ['add', 'if', 'm1', '    robot.moveMotor(1, 1, 150);'], ['add', 'm1', 'ifEnd', '  }']],
      watch: 'The lines that are running light up in the sketch. Press the button: the line inside the `if` lights and the motor runs. Release it: the motor keeps running. Nothing told it to stop.' },
    { part: 'button', title: 'Stop when released', viz: ['path'],
      body: ['`else` runs when the condition is false. Turn the closing brace into an else.'],
      op: ['replace', 'ifEnd', '  } else {'], given: [['add', 'ifEnd', 'stop', '    robot.moveMotor(1, 1, 0);'], ['add', 'stop', 'elseEnd', '  }']],
      watch: 'Press and release: the light moves between the `if` line and the `else` line. The motor runs only while the button is held.' },
    { part: 'button', title: 'Reverse instead of stopping', viz: ['path'],
      body: ['Change the else line to run the motor in reverse.'],
      op: ['replace', 'stop', '    robot.moveMotor(1, 2, 150);'], watch: 'Held: forward. Released: reverse.' },

    // ---------------------------------------------------------------- Part 3
    { part: 'safety', title: 'The track decides when anything moves', viz: ['path', 'gate'],
      body: ['On the competition track, the track input (#1) closes for the 40 s match and opens to stop every robot. Competition mode makes the library hold every output off while it is open, whatever the sketch says.', 'Connect the banana plugs to **#1** (or keep the button from Task 1 there).'],
      op: ['add', 'setup', 'comp', '  robot.competitionMode(true);'], watch: 'The motor stops, though the `moveMotor` lines still run. The library holds the motor off while the track is open. Touch the plugs together (or hold the button on #1): it runs again. Let go: it stops at once.' },
    { part: 'safety', title: 'Filter the switches', viz: ['path', 'gate'],
      body: ['The same 15 ms debounce from Task 1, for every input.'],
      op: ['add', 'comp', 'deb', '  robot.debounceInputs(15);'] },

    // ---------------------------------------------------------------- Part 4
    { part: 'sense', title: 'Start a new loop()', explain: true,
      body: ['Part 4 builds the start of the Canvas Task 2 sketch: distance from the ultrasonic sensor sets the motor speed.', 'The switch logic is cleared out of `loop()` for you. Wire the ultrasonic sensor to **#9** with the #3 Power Switch OFF.'],
      fig: 'ultrasonic', given: [['remove', 'read'], ['remove', 'if'], ['remove', 'm1'], ['remove', 'ifEnd'], ['remove', 'stop'], ['remove', 'elseEnd']] },
    { part: 'sense', title: 'Read the distance', viz: ['trace'],
      body: ['`readUltrasonic()` returns centimeters, or -1 when no echo comes back.'],
      op: ['add', 'loop', 'd', '  int d = robot.readUltrasonic();'], watch: 'Move a hand in front of the sensor. The reading on the screen follows it.' },
    { part: 'sense', title: 'Skip failed readings', viz: ['trace'],
      body: ['A -1 is not a distance. `return` ends this pass through `loop()` early, and the next pass tries again.'],
      op: ['add', 'd', 'skip', '  if (d < 0) return;'] },
    { part: 'sense', title: 'Closer means faster', viz: ['map', 'trace'],
      body: ['`constrain` keeps the distance between 15 and 100 cm. `map` then turns 100 cm into speed 50 and 15 cm into speed 255.'],
      op: ['add', 'skip', 'speed', '  int speed = map(constrain(d, 15, 100), 100, 15, 50, 255);'] },
    { part: 'sense', title: 'Drive it', viz: ['map', 'trace'],
      body: ['Send the speed to motor 1. Close the track input to let it run.'],
      op: ['add', 'speed', 'drive', '  robot.moveMotor(1, 1, speed);'], watch: 'Bring a hand closer: the motor speeds up. The dot on the graph shows where the reading lands on the line.' },
    { part: 'sense', title: 'One ping every 50 ms', viz: ['map', 'trace'],
      body: ['Each ping has to die out before the next one, so the sensor needs about 50 ms between readings. A pause at the end of `loop()` sets that pace: 20 readings a second.'],
      op: ['add', 'drive', 'wait', '  delay(50);'], watch: 'Hold a hand still and watch the gray trace: the readings still jump around. That is sensor noise, and the motor speed jumps with it.' },
    { part: 'sense', title: 'Measure the noise', viz: ['trace'], explain: true, measure: 'noise',
      body: ['Hold a flat target, like a book, still at about 50 cm from the sensor. Then record 100 readings, about 5 seconds.', 'Nothing moves, so every difference between readings is noise.'] },

    // ---------------------------------------------------------------- Part 5
    { part: 'filter', title: 'Keep the last 20 readings', viz: ['ring', 'trace'],
      body: ['The fix for the noise is a moving average: keep the last 20 readings, one second of them, and use their mean. These lines go above `setup()`, so they last between passes.'],
      op: ['add', 'obj', 'n', 'const int N = 20;'] },
    { part: 'filter', title: 'An array to hold them', viz: ['ring', 'trace'],
      body: ['An array is a row of numbered boxes. `readings[0]` is the first, `readings[19]` the last.'],
      op: ['add', 'n', 'arr', 'int readings[N];'] },
    { part: 'filter', title: 'Where the next reading goes', viz: ['ring', 'trace'], body: ['`slot` counts 0 to 19 and starts over. Each new reading replaces the oldest one: a ring buffer.'],
      op: ['add', 'arr', 'slot', 'int slot = 0;'] },
    { part: 'filter', title: 'A running total', viz: ['ring', 'trace'], body: ['Keeping the sum saves adding up 20 numbers on every pass.'],
      op: ['add', 'slot', 'total', 'long total = 0;'] },
    { part: 'filter', title: 'Take out the oldest', viz: ['ring', 'trace'], body: ['Inside `loop()`, after the -1 check.'],
      op: ['add', 'skip', 'sub', '  total = total - readings[slot];'] },
    { part: 'filter', title: 'Put in the newest', viz: ['ring', 'trace'],
      op: ['add', 'sub', 'store', '  readings[slot] = d;'] },
    { part: 'filter', title: 'Add it to the total', viz: ['ring', 'trace'],
      op: ['add', 'store', 'add', '  total = total + d;'] },
    { part: 'filter', title: 'Move to the next slot', viz: ['ring', 'trace'], body: ['`%` is the remainder: when slot reaches 20 it wraps back to 0.'],
      op: ['add', 'add', 'wrap', '  slot = (slot + 1) % N;'] },
    { part: 'filter', title: 'The average', viz: ['ring', 'trace'],
      op: ['add', 'wrap', 'avg', '  int average = total / N;'] },
    { part: 'filter', title: 'Use the average', viz: ['map', 'trace'],
      body: ['Change the speed line to use `average` instead of `d`.'],
      op: ['replace', 'speed', '  int speed = map(constrain(average, 15, 100), 100, 15, 50, 255);'], watch: 'Hold a hand still: the dark average line stays flat while the gray readings jump. Move it: the average follows about half a second behind. That lag is the price of smoothing.' },
    { part: 'filter', title: 'This is the core of the Canvas sketch', viz: ['ring', 'trace'], explain: true,
      body: ['The Canvas Task 2 sketch is this sketch with three additions: trend detection (forward when the target moves away, reverse when it approaches), a too-close stop with hysteresis, and tolerance for a few missed echoes.', 'Next: run the full Canvas sketch on both boards, then rework it so the encoder drives the motor.'] },
  ];

  // The encoder activity: free editing, judged by the simulator check and the live board.
  L.activity = {
    title: 'Activity: encoder control of a motor',
    viz: ['quad'],
    body: ['Rework the Canvas ultrasonic sketch so the encoder drives the motor. It runs on both boards as you edit.'],
    requirements: [
      'Clockwise rotation drives the motor forward, with speed growing as the count grows. Counterclockwise drives it in reverse.',
      'A home position, a count near zero, stops the motor.',
      'DO1 lights while moving forward and DO2 while in reverse.',
      'Smooth, proportional control as the encoder turns.',
    ],
    hints: [
      'Remove the whole moving-average system: numReadings, usReadings[], readIndex, usTotal, usAverage, the seeding loop in setup() and the ring-buffer update in loop(). The encoder count is already exact.',
      'Remove the no-echo timeout handling. The encoder never times out.',
      'Add the encoder setup: an encHandler() function that calls robot.doEncoder(), and attachInterrupt() for pins 2 and 3 in setup().',
      'Read robot.encoderCount() where the sketch read the ultrasonic sensor.',
      'Re-tune the thresholds. Counts are not centimeters: choose the home band and the count for full speed.',
    ],
  };
})();
