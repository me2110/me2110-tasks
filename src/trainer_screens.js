// ME2110 Mechatronics Trainer: the onboarding screens for Tasks 0 and 1.
// One thing per screen. Each screen may set a firmware mode on entry, show one figure, and hold
// one widget. Continue unlocks when the screen's need is met: something the Teensy reported, a
// yes to its question, or a by-hand confirmation.
//
// Fields: id, task, title, body (paragraphs; `code`, **bold**), fig (figure key or list), warn,
//   mode ('KIT' | 'COUNT' | 'BOUNCE' | 'IDLE'), sens [ultrasonic, lidar], deb (debounce ms),
//   widget { type, ... }, need (S, P) => bool, ask (a yes or no question), manual (by-hand label),
//   result (S, P) => text for the log, fail (troubleshooting shown after a No).
'use strict';
(function () {
  const SC = window.TrainerScreens = [];
  const add = s => SC.push(s);
  const both = (S, n) => !!(S.seen[n] && S.seen[n].released);

  // ================================================================== Task 0: board familiarization
  // Live code: the lines of the trainer sketch behind each screen, in the builder's look.
  const btn = n => ({ t: `int in${n} = robot.readButton(${n});`, v: S => S.in[n] ? 1 : 0, on: S => !!S.in[n] });
  const mot = m => ({ t: S => `robot.moveMotor(${m}, ${S.cmd.M[m][0]}, ${S.cmd.M[m][1]});`, on: S => S.cmd.M[m][1] > 0 });
  const dig = n => ({ t: S => `robot.digital(${n}, ${S.cmd.D[n]});`, on: S => !!S.cmd.D[n] });
  const counting = ms => [`robot.debounceInputs(${ms});`, 'int reading = robot.readButton(1);', 'if (reading == 1 && lastReading == 0) {',
    { t: '  counter++;', v: S => S.count, on: S => Date.now() - S.countAt < 300 }, '}', 'lastReading = reading;'];
  add({ id: 'hello', task: 0, title: 'Mechatronics training',
    body: ['Four short tasks take the kit from a box of parts to a controller that runs a competition robot.', 'One thing at a time. The Trainer watches the board and tells you when each step works.'],
    fig: 'board', cta: 'Begin' });
  add({ id: 'need', task: 0, title: 'What to have ready',
    list: ['The mechatronics kit and the driver board with its Teensy 4.1', 'The 12 V power supply', 'A computer with Chrome or Edge', 'About an hour for Task 0'], });
  add({ id: 'board', task: 0, title: 'The driver board',
    body: ['The Teensy 4.1 sits in the middle. Every wire goes into a numbered screw terminal around the edge: sensors on the left, outputs and switches on the right, motors and power at the top, the track input at the bottom.'],
    fig: 'board' });
  add({ id: 'sw3', task: 0, title: 'The #3 Power Switch',
    body: ['Turn the #3 Power Switch **OFF** before connecting or disconnecting any wire, every time. That includes motors, solenoids and the USB cable.'],
    fig: 'pw3', warn: 'A wire moved with power on can destroy the Teensy.' });
  add({ id: 'sw5', task: 0, title: 'Switch #5 is not used',
    body: ['Switch #5, beside the Teensy USB port, is disconnected on these boards. It does nothing, so its position does not matter.', 'The manual and older handouts still describe USB POWER and EXT POWER positions. Ignore them: the #3 Power Switch is the only power switch.'],
    fig: 'pw5' });
  add({ id: 'ide', task: 0, title: 'Install the Arduino IDE',
    body: ['Download it from **arduino.cc/en/software** and install it.'], ask: 'Is the Arduino IDE installed?' });
  add({ id: 'teensy', task: 0, title: 'Add Teensy support',
    body: ['In the Arduino IDE, open **File > Preferences** (on a Mac, **Arduino IDE > Settings**). Paste this into **Additional boards manager URLs**:'],
    widget: { type: 'copy', text: 'https://www.pjrc.com/teensy/package_teensy_index.json' },
    after: ['Then open **Tools > Board > Boards Manager**, search for Teensy, and install **Teensy** by Paul Stoffregen.'],
    ask: 'Is Teensy listed under Tools > Board?' });
  add({ id: 'libs', task: 0, title: 'Install the two libraries',
    body: ['Download **me2110.zip** and **vl53l0x.zip** from the Canvas Mechatronics Task Prep page.', 'In the Arduino IDE, choose **Sketch > Include Library > Add .ZIP Library** and pick me2110.zip. Repeat for vl53l0x.zip.'],
    ask: 'Do me2110 and VL53L0X both appear under Sketch > Include Library?',
    fail: ['On a Mac, unzip both files and copy the two folders into Documents/Arduino/libraries, then restart the IDE.', 'A folder inside a folder will not load. The folder in libraries must hold the .h and .cpp files directly.'] });
  add({ id: 'upload', task: 0, title: 'Upload the trainer sketch',
    body: ['This one sketch runs every part of Tasks 0 to 2. Upload it once.'],
    widget: { type: 'firmware' },
    after: ['Plug in the Teensy. Choose **Tools > Board > Teensy 4.1** and the Teensy under **Tools > Port**, then press **Upload**.'],
    ask: 'Did the upload finish without errors?',
    fail: ['Verify works but Upload fails: choose the port again under Tools > Port. It must be chosen again every time the Teensy is unplugged.', 'An error about me2110.h: the library is not installed. Go back one step.'] });
  add({ id: 'connect', code: ['#include <me2110.h>', 'me2110 robot;', 'Serial.begin(115200);'],  task: 0, title: 'Connect the Trainer to the Teensy',
    body: ['Close the Arduino IDE Serial Monitor first. Only one program can use the Teensy at a time.'],
    widget: { type: 'connect' }, need: S => S.ready, manual: null });

  // a short wiring lesson before the first wiring diagram
  add({ id: 'wire1', task: 0, title: 'What the colors mean',
    body: ['In the wiring figures, every pin on the board has a short colored line. The color tells what that pin does. Tap each pin.', 'The colors belong to the pins in the figures, not to the wires. Kit wires come in any color, and wire color means nothing: always go by the label printed beside each pin.'],
    warn: 'Never connect 3.3V to a green signal pin: it can destroy the Teensy. Before turning the #3 Power Switch ON, check every wire against the figure, pin by pin.',
    widget: { type: 'pins' }, need: () => false, manual: null });
  add({ id: 'wire2', task: 0, title: 'A switch closes a loop',
    body: ['Electricity only flows around a complete loop. A switch needs two wires: one to a signal pin (green in the figures), one to GND. Close it and open it.'],
    widget: { type: 'loop' }, need: () => false, manual: null });
  add({ id: 'wire3', task: 0, title: 'Quick check',
    body: ['Four questions before wiring the first part.'],
    widget: { type: 'quiz', items: [
      { q: 'In the figures, a pin drawn black is...', opts: [['GND', true, 'Black pins are ground, the 0 V return path.'], ['3.3V', false, 'Power pins are drawn red. Black pins are ground.'], ['A signal pin', false, 'Signal pins are drawn green or purple. Black pins are ground.']] },
      { q: 'A red wire from the kit should go to...', opts: [['Whatever pin the figure shows: wire color means nothing', true, 'Kit wires come in any color. Follow the pin labels on the board, not the color of the wire.'], ['A 3.3V pin', false, 'Wire color means nothing. Only the pin colors in the figures carry meaning, and only the label on the board decides where a wire goes.'], ['A GND pin', false, 'Wire color means nothing. Follow the pin labels on the board.']] },
      { q: 'A switch has two wires. They go to...', opts: [['A green signal pin and GND', true, 'Closing the switch pulls the signal pin to 0 V, and the Teensy reads it as pressed.'], ['3.3V and GND', false, 'Pressing it would join power straight to ground: a short circuit that can blow a fuse.'], ['3.3V and a green signal pin', false, 'Never. 3.3 V on a signal pin can destroy the Teensy.']] },
      { q: 'The potentiometer\'s middle wire goes to A2, drawn purple. Purple means...', opts: [['An analog input, read as 0 to 1023', true, 'Analog pins read any voltage from 0 to 3.3 V, not just on or off.'], ['Power', false, 'Power is red.'], ['A digital on and off signal', false, 'Digital signals are green. Purple pins read the whole range from 0 to 3.3 V.']] },
    ] }, need: () => false, manual: null });
  add({ id: 'track', task: 0, title: 'Wire a button to the track input', mode: 'KIT', deb: 15,
    body: ['Turn the #3 Power Switch OFF. Connect the pushbutton to **#1**: one lead to **D37**, the other to **GND**.', 'On the competition track this input starts the match and stops it. Every robot reads it with `robot.readButton(1)`.'],
    fig: 'track' });
  add({ id: 'track2', code: ['robot.debounceInputs(15);', { t: 'int track = robot.readButton(1);', v: S => S.in[1] ? 1 : 0, on: S => !!S.in[1] }],  task: 0, title: 'Press the button', mode: 'KIT', deb: 15,
    body: ['Press it and let go.'], widget: { type: 'inputs', list: [1] }, need: S => both(S, 1), log: 'Input 1 (track)' });
  add({ id: 'in23', code: [btn(2), btn(3)],  task: 0, title: 'Inputs 2 and 3', mode: 'KIT', deb: 15,
    body: ['These share the encoder port, **#7**. Move the button to ENCA and GND, press it, then to ENCB and GND and press it again. Turn the #3 Power Switch OFF while moving wires.'],
    fig: 'switch23', widget: { type: 'inputs', list: [2, 3] }, need: S => both(S, 2) && both(S, 3), log: 'Inputs 2 and 3' });
  add({ id: 'in47', code: [btn(4), btn(5), btn(6), btn(7)],  task: 0, title: 'Inputs 4 to 7', mode: 'KIT', deb: 15,
    body: ['The SPI port, **#8**, takes four switches that return to GND on #7. Try the button on each pin.'],
    fig: 'switch47', widget: { type: 'inputs', list: [4, 5, 6, 7] }, need: S => [4, 5, 6, 7].every(n => both(S, n)), log: 'Inputs 4 to 7' });
  add({ id: 'in89', code: [btn(8), btn(9)],  task: 0, title: 'Inputs 8 and 9', mode: 'KIT', deb: 15,
    body: ['The analog port, **#11**: A0 is input 8, A1 is input 9.'],
    fig: 'switch89', widget: { type: 'inputs', list: [8, 9] }, need: S => both(S, 8) && both(S, 9), log: 'Inputs 8 and 9' });
  add({ id: 'sw3types', code: [{ t: S => `int pressed = robot.readButton(${S.lastIn});`, v: S => S.in[S.lastIn] ? 1 : 0, on: S => !!S.in[S.lastIn] }],  task: 0, title: 'All three switches', mode: 'KIT', deb: 15,
    body: ['The kit has a pushbutton, a roller switch and a long arm switch. The two limit switches are wired on **COM** and **NO**, so they read 1 when pressed.', 'Wire each to any input and press it.'],
    fig: 'switches3', widget: { type: 'inputs', list: [1, 2, 3, 4, 5, 6, 7, 8, 9], compact: true }, ask: 'Did all three switches register?', log: 'Three switch types' });

  add({ id: 'lidar', code: [{ t: 'int mm = robot.readLIDAR();', v: S => S.lidar, on: S => S.lidar != null && S.lidar >= 0 && S.lidar < 8190 }],  task: 0, title: 'LIDAR', mode: 'KIT', sens: [0, 1],
    body: ['Turn the #3 Power Switch OFF and wire the LIDAR to **#13**. Turn the #3 Power Switch ON, then press the Teensy reset button so the sensor starts with power on.', 'Move a hand from close to the sensor out to about half a meter.'],
    fig: 'lidar', widget: { type: 'distance', key: 'lidar', unit: 'mm', near: 120, far: 400, none: 8190 }, need: S => S.lidarNear && S.lidarFar, log: 'LIDAR',
    fail: ['Always -1: SDA and SCL are swapped, or the #3 Power Switch was off when the Teensy started. Turn the #3 Power Switch ON and press reset.', '8190 means nothing is in range, which is normal with nothing in front of it.'] });
  add({ id: 'us', code: [{ t: 'int cm = robot.readUltrasonic();', v: S => S.us, on: S => S.us != null && S.us > 0 }],  task: 0, title: 'Ultrasonic sensor', mode: 'KIT', sens: [1, 0],
    body: ['Turn the #3 Power Switch OFF and wire the sensor to **#9**, straight across. Turn the #3 Power Switch ON.', 'Point it at a wall, then move a hand from close in to more than half a meter away.'],
    fig: 'ultrasonic', widget: { type: 'distance', key: 'us', unit: 'cm', near: 15, far: 50 }, need: S => S.usNear && S.usFar, log: 'Ultrasonic',
    fail: ['Always -1: TRIG and ECHO are swapped, or the #3 Power Switch is OFF.', 'Soft or angled targets return -1 sometimes. Use a flat, hard surface.'] });
  add({ id: 'enc', code: ['void encHandler() {', '  robot.doEncoder();', '}', 'attachInterrupt(digitalPinToInterrupt(2), encHandler, CHANGE);', 'attachInterrupt(digitalPinToInterrupt(3), encHandler, CHANGE);', { t: 'long count = robot.encoderCount();', v: S => S.enc }],  task: 0, title: 'Encoder', mode: 'KIT',
    body: ['Turn the #3 Power Switch OFF. Remove any switches from **#7** and wire the encoder, GND at the top. Turn the shaft one way, then the other.'],
    fig: 'encoder', widget: { type: 'encoder' }, need: S => S.encUp && S.encDown, log: 'Encoder' });
  add({ id: 'enc2', code: [{ t: 'long count = robot.encoderCount();', v: S => S.enc }],  task: 0, title: 'Counts per turn', mode: 'KIT',
    body: ['Mark the shaft. Press **Zero**, turn exactly one full turn, and enter the count. A robot that measures distance with the encoder needs this number.'],
    widget: { type: 'turn' }, need: (S, P) => +P.notes.cpt > 0, log: 'Counts per turn', result: (S, P) => P.notes.cpt });
  add({ id: 'pot', code: [{ t: 'int pot = robot.readPOT();', v: S => S.pot }],  task: 0, title: 'Potentiometer', mode: 'KIT',
    body: ['Turn the #3 Power Switch OFF and wire the potentiometer to **#12**: GND, wiper to A2, 3.3 V. Turn the knob all the way one way, then all the way back.'],
    fig: 'pot', widget: { type: 'pot' }, need: S => S.potLo && S.potHi, log: 'Potentiometer', result: S => `${S.potMin} to ${S.potMax}` });

  add({ id: 'm1', code: [mot(1)],  task: 0, title: 'Motor output M1', mode: 'KIT',
    body: ['Turn the #3 Power Switch OFF and connect a motor to **M1** on #4. Hold it so it cannot roll away, then turn the #3 Power Switch ON.', 'Hold each button to run it.'],
    fig: 'motor', widget: { type: 'hold', items: [['Forward', 'M 1 1 180', 'M 1 1 0'], ['Reverse', 'M 1 2 180', 'M 1 2 0']] },
    ask: 'Did the motor turn both ways?', log: 'Motor output M1',
    fail: ['Nothing at all: is the #3 Power Switch ON with 12 V at #2? Check fuse F2, then F5 (M1).', 'One way only: a loose wire at M1. Check both screw terminals.'] });
  add({ id: 'm2', code: [mot(2)],  task: 0, title: 'Motor output M2', mode: 'KIT',
    body: ['Turn the #3 Power Switch OFF, move the motor to **M2**, then turn the #3 Power Switch ON.'],
    fig: 'motor2', widget: { type: 'hold', items: [['Forward', 'M 2 1 180', 'M 2 1 0'], ['Reverse', 'M 2 2 180', 'M 2 2 0']] },
    ask: 'Did the motor turn both ways on M2?', log: 'Motor output M2', fail: ['Check fuse F6 (M2) and both screw terminals.'] });
  add({ id: 'motor2', code: [mot(2)],  task: 0, title: 'The second motor', mode: 'KIT',
    body: ['Swap in the other motor from the kit and run it once.'],
    widget: { type: 'hold', items: [['Forward', 'M 2 1 180', 'M 2 1 0'], ['Reverse', 'M 2 2 180', 'M 2 2 0']] },
    ask: 'Does the second motor turn both ways?', log: 'Second motor' });
  add({ id: 'sol', code: [dig(1)],  task: 0, title: 'Solenoids', mode: 'KIT',
    body: ['Turn the #3 Power Switch OFF and connect a solenoid to **DO1** on #6. Turn the #3 Power Switch ON and hold the button. Then try the second solenoid.'],
    fig: 'solenoid', widget: { type: 'hold', items: [['Pull', 'D 1 1', 'D 1 0']] },
    ask: 'Did both solenoids pull and release?', log: 'Solenoids', fail: ['No pull: check fuse F8, the 5 V supply for the MOSFET gates.'] });
  add({ id: 'out', code: [dig(1), dig(2), dig(3), dig(4)],  task: 0, title: 'All four outputs deliver 12 V', mode: 'KIT',
    body: ['Turn each output on and measure it with a voltmeter, + to -. A solenoid also pulls below 12 V, so only the meter proves it.'],
    fig: 'outputs', widget: { type: 'toggles', items: [1, 2, 3, 4] },
    ask: 'Did DO1 to DO4 each read about 12 V?', log: '12 V on DO1 to DO4' });
  add({ id: 'pneu', code: [dig(1), dig(2)],  task: 0, title: 'Pneumatics', mode: 'KIT',
    body: ['With the #3 Power Switch OFF, connect the two valves to **DO1** and **DO2**. Connect pump, tank, valves and cylinders with the 6 mm tubing and the tee, then pressurize.'],
    fig: ['pneumatic', 'valves'], warn: 'Wear safety glasses. Clamp the cylinders away from hands and faces before pressurizing.',
    widget: { type: 'cycle' }, ask: 'Do both valves hold pressure, and do the cylinders extend and retract?', log: 'Pneumatics' });
  add({ id: 'leds', task: 0, title: 'Status lights', mode: 'IDLE',
    body: ['With the #3 Power Switch ON, every status LED should be lit. A dark one points to a blown fuse. The Mechatronics Manual, Power and Status LEDs, maps each LED to its fuse.'],
    fig: 'leds', ask: 'Are all the status LEDs lit?', log: 'Status LEDs' });
  add({ id: 't0done', task: 0, title: 'Task 0 complete', mode: 'IDLE', widget: { type: 'summary', task: 0 }, cta: 'Start Task 1' });

  // ================================================================== Task 1: switch bounce
  add({ id: 't1hello', task: 1, title: 'Does one press read as one press?', mode: 'IDLE',
    body: ['A program counts a button press when the input changes from open to closed. Task 1 tests whether that is as simple as it sounds.'] });
  add({ id: 't1wire', task: 1, title: 'The button on the track input', mode: 'IDLE',
    body: ['Keep the pushbutton on **#1**: D37 and GND. A solenoid on DO1 will toggle with each counted press, if you want to see it.'], fig: 'track' });
  add({ id: 'a1', code: counting(0), codeLabel: 'The counting code on the Teensy',  task: 1, title: 'Press the button 10 times', mode: 'COUNT', deb: 0, zero: true,
    body: ['Slowly, one press at a time. The Teensy counts every change from open to closed.'],
    widget: { type: 'counter', target: 10 }, need: (S, P) => P.notes.a1 != null, log: 'Activity 1, no debouncing', result: (S, P) => `${P.notes.a1} counted for 10 presses` });
  add({ id: 'a1why', task: 1, title: 'Contacts bounce', mode: 'IDLE',
    body: ['A switch is two pieces of metal. When they meet, they bounce apart and together several times in a few milliseconds before they settle. The Teensy reads millions of times a second, so it sees each bounce as a new press.'],
    widget: { type: 'bouncefig' } });
  add({ id: 'measure', code: ['int r = robot.readButton(1);', 'if (r != last) {', { t: '  flips++;', v: S => { const b = S.bounces[S.bounces.length - 1]; return b ? b.flips + ' flips, ' + (b.us / 1000).toFixed(2) + ' ms' : null; } }, '  lastFlip = micros();', '  last = r;', '}'], codeLabel: 'The timing code on the Teensy',  task: 1, title: 'Measure the bounce', mode: 'BOUNCE',
    body: ['Press and release the button 10 more times. The Teensy times how long the contacts bounce each time.'],
    widget: { type: 'bounce' }, need: S => S.bounces.filter(b => b.kind !== 'GLITCH').length >= 10, log: 'Bounce measured',
    result: S => { const u = S.bounces.filter(b => b.kind !== 'GLITCH').map(b => b.us); return u.length ? `longest ${(Math.max(...u) / 1000).toFixed(2)} ms over ${u.length} changes` : ''; } });
  add({ id: 'deb', task: 1, title: 'Turn on debouncing', mode: 'IDLE',
    body: ['One line in `setup()` filters every input. A new reading only counts after it holds steady for 15 ms.'],
    code: ['void setup() {', '  robot.debounceInputs(15);', '}'], codeLabel: 'In setup()',
    after: ['15 ms is longer than the bounce just measured, and still short enough that a press feels instant.'] });
  add({ id: 'a2', code: counting(15), codeLabel: 'The counting code on the Teensy',  task: 1, title: 'Press the button 10 times again', mode: 'COUNT', deb: 15, zero: true,
    body: ['Same button, now with the 15 ms filter.'],
    widget: { type: 'counter', target: 10, expectExact: true }, need: (S, P) => P.notes.a2 === 10, log: 'Activity 2, 15 ms debounce', result: (S, P) => `${P.notes.a2} counted for 10 presses` });
  add({ id: 'a2how', task: 1, title: 'How the filter works', mode: 'IDLE',
    list: ['Any change in the raw reading restarts a timer.', 'The library keeps watching instead of acting. It times with millis(), never delay(), so the rest of loop() keeps running.', 'Only a reading that holds for the full 15 ms becomes the new state.', 'The count goes up only on a confirmed change from open to closed.'] });
  add({ id: 't1log', task: 1, title: 'For the Mechatronics Log', mode: 'IDLE',
    body: ['Explain the difference between the two counts: what went wrong, and what caused it.'],
    widget: { type: 'note', key: 'rca', placeholder: 'Root cause analysis' }, need: (S, P) => (P.notes.rca || '').trim().length > 30, log: 'Root cause analysis', result: (S, P) => P.notes.rca });
  add({ id: 't1done', task: 1, title: 'Task 1 complete', mode: 'IDLE', widget: { type: 'summary', task: 1 }, cta: 'Start Task 2' });
})();
