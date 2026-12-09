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
    body: ['Four tasks take the kit from loose parts to a verified controller for a competition robot.', 'Each screen covers one step. The Trainer reads the board directly and confirms each step as it completes.'],
    fig: 'board', cta: 'Begin' });
  add({ id: 'need', task: 0, title: 'What to have ready',
    list: ['The mechatronics kit and the driver board with its Teensy 4.1', 'The 12 V supply', 'A computer running Chrome or Edge, which the Trainer needs for USB serial (Web Serial)', 'About an hour for Task 0'], });
  add({ id: 'board', task: 0, title: 'The driver board',
    body: ['The Teensy 4.1 microcontroller sits at the center of the driver board. Every external connection lands on a numbered screw terminal: sensors on the left, MOSFET outputs and digital inputs on the right, motors and power along the top, and the track input at the bottom. The numbering matches the Mechatronics Manual, Fig. 2.'],
    fig: 'board' });
  add({ id: 'sw3', task: 0, title: 'The #3 Power Switch',
    body: ['The #3 Power Switch cuts both 12 V rails at once. Switch it **OFF** before connecting or disconnecting anything, including motors, solenoids and the USB cable.'],
    fig: 'pw3', warn: 'Changing wiring with the board powered can destroy the Teensy.' });
  add({ id: 'sw5', task: 0, title: 'Switch #5 is not used',
    body: ['Switch #5, next to the Teensy USB port, is disconnected on current boards, so its position has no effect.', 'The manual and older handouts still describe USB POWER and EXT POWER positions. Disregard them: the #3 Power Switch is the only power switch.'],
    fig: 'pw5' });
  add({ id: 'ide', task: 0, title: 'Install the Arduino IDE',
    body: ['Install the desktop Arduino IDE from **arduino.cc/en/software**. The Microsoft Store and Mac App Store versions cannot install the Teensy board package.'], ask: 'Is the Arduino IDE installed?' });
  add({ id: 'teensy', task: 0, title: 'Add Teensy support',
    body: ['The Teensy is not an Arduino-brand board, so the IDE needs the Teensyduino package. Open **File > Preferences** (macOS: **Arduino IDE > Settings**) and add this URL under **Additional boards manager URLs**:'],
    widget: { type: 'copy', text: 'https://www.pjrc.com/teensy/package_teensy_index.json' },
    after: ['Then open **Tools > Board > Boards Manager**, search for Teensy, and install **Teensy** by Paul Stoffregen.'],
    ask: 'Is Teensy listed under Tools > Board?' });
  add({ id: 'libs', task: 0, title: 'Install the two libraries',
    body: ['Download **me2110.zip** and **vl53l0x.zip** from the Canvas Mechatronics Task Prep page. me2110 drives the board, and VL53L0X is the LIDAR driver it depends on.', 'In the IDE, choose **Sketch > Include Library > Add .ZIP Library**, select me2110.zip, then repeat for vl53l0x.zip.'],
    ask: 'Do me2110 and VL53L0X both appear under Sketch > Include Library?',
    fail: ['On macOS, unzip both files, copy the two folders into Documents/Arduino/libraries, and restart the IDE.', 'A nested folder will not load: each folder in libraries must contain the .h and .cpp files directly.'] });
  add({ id: 'upload', task: 0, title: 'Upload the trainer sketch',
    body: ['The trainer sketch runs every check in Tasks 0 to 2 and takes commands from this page over USB. It only needs to be uploaded once.'],
    widget: { type: 'firmware' },
    after: ['Connect the Teensy, select **Tools > Board > Teensy 4.1** and the Teensy under **Tools > Port**, then click **Upload**.'],
    ask: 'Did the upload finish without errors?',
    fail: ['Verify succeeds but Upload fails: reselect the port under Tools > Port. The selection resets whenever the Teensy is unplugged.', 'An error naming me2110.h means the library is missing. Return to the previous step.'] });
  add({ id: 'connect', code: ['#include <me2110.h>', 'me2110 robot;', 'Serial.begin(115200);'],  task: 0, title: 'Connect the Trainer to the Teensy',
    body: ['Close the Arduino IDE Serial Monitor first. A serial port accepts one program at a time.'],
    widget: { type: 'connect' }, need: S => S.ready, manual: null });

  // a short wiring lesson before the first wiring diagram
  add({ id: 'wire1', task: 0, title: 'Pin functions',
    body: ['Pins are color-coded by function: red for power, black for ground, green for digital signals, purple for analog signals. Tap each pin to see its role.', 'The colors of the wires on the physical sensors are irrelevant. Always go by the label printed beside each pin. When in doubt about which wire is which, check the silkscreened label on the sensor PCB: swapping wires can damage the Teensy.'],
    warn: 'Never connect 3.3V to a green signal pin: it can destroy the Teensy. Before turning the #3 Power Switch ON, check every wire against the figure, pin by pin.',
    widget: { type: 'pins' }, need: () => false, manual: null });
  add({ id: 'wire2', task: 0, title: 'A switch completes a circuit',
    body: ['Current flows only around a closed loop, so a switch needs two connections: one to a signal pin (green in the figures) and one to GND. A pull-up resistor holds each digital input at 3.3 V; closing the switch pulls it to 0 V. Close and open the switch.'],
    widget: { type: 'loop' }, need: () => false, manual: null });
  add({ id: 'wire3', task: 0, title: 'Check',
    body: ['Four questions before wiring the first component.'],
    widget: { type: 'quiz', items: [
      { q: 'In the wiring figures, a black pin is...', opts: [['GND', true, 'Black marks ground, the 0 V reference and return path.'], ['3.3V', false, 'Power pins are red; black marks ground.'], ['A signal pin', false, 'Signal pins are green (digital) or purple (analog); black marks ground.']] },
      { q: 'A sensor arrives with a red lead. It connects to...', opts: [['The board pin whose label matches the sensor PCB label', true, 'Lead colors carry no meaning. Match the label silkscreened on the sensor PCB to the label beside the board pin.'], ['3.3V', false, 'Lead colors carry no meaning. Match the sensor PCB label to the board label.'], ['GND', false, 'Lead colors carry no meaning. Match the sensor PCB label to the board label.']] },
      { q: 'A two-terminal switch connects to...', opts: [['A signal pin and GND', true, 'Closing the switch pulls the signal pin from 3.3 V to 0 V, which the library reports as pressed.'], ['3.3V and GND', false, 'Closing it would short the supply directly to ground and can blow a fuse.'], ['3.3V and a signal pin', false, 'Never. 3.3 V applied to a signal pin can destroy the Teensy.']] },
      { q: 'The potentiometer wiper connects to A2, drawn purple. That pin...', opts: [['Reads any voltage from 0 to 3.3 V as a value from 0 to 1023', true, 'A2 feeds the analog-to-digital converter, so it resolves the full range rather than just high or low.'], ['Supplies power', false, 'Power pins are red.'], ['Reads only high or low', false, 'That describes a digital input, drawn green. Analog pins resolve the full 0 to 3.3 V range.']] },
    ] }, need: () => false, manual: null });
  add({ id: 'track', task: 0, title: 'Wire a switch to the track input', mode: 'KIT', deb: 15,
    body: ['Turn the #3 Power Switch OFF. Connect the pushbutton to **#1**: one terminal to **D37**, the other to **GND**.', 'On the competition track this input starts and stops the match. Every robot reads it with `robot.readButton(1)`.'],
    fig: 'track' });
  add({ id: 'track2', code: ['robot.debounceInputs(15);', { t: 'int track = robot.readButton(1);', v: S => S.in[1] ? 1 : 0, on: S => !!S.in[1] }],  task: 0, title: 'Press the button', mode: 'KIT', deb: 15,
    body: ['Press and release it.'], widget: { type: 'inputs', list: [1] }, need: S => both(S, 1), log: 'Input 1 (track)' });
  add({ id: 'in23', code: [btn(2), btn(3)],  task: 0, title: 'Inputs 2 and 3', mode: 'KIT', deb: 15,
    body: ['Inputs 2 and 3 share the encoder connector, **#7**. With the #3 Power Switch OFF, move the switch to ENCA and GND and press it, then to ENCB and GND and press it again.'],
    fig: 'switch23', widget: { type: 'inputs', list: [2, 3] }, need: S => both(S, 2) && both(S, 3), log: 'Inputs 2 and 3' });
  add({ id: 'in47', code: [btn(4), btn(5), btn(6), btn(7)],  task: 0, title: 'Inputs 4 to 7', mode: 'KIT', deb: 15,
    body: ['The SPI connector, **#8**, provides four more digital inputs. It has no ground pin of its own, so the switch returns to GND on #7. Test the switch on each pin.'],
    fig: 'switch47', widget: { type: 'inputs', list: [4, 5, 6, 7] }, need: S => [4, 5, 6, 7].every(n => both(S, n)), log: 'Inputs 4 to 7' });
  add({ id: 'in89', code: [btn(8), btn(9)],  task: 0, title: 'Inputs 8 and 9', mode: 'KIT', deb: 15,
    body: ['On the analog connector, **#11**, A0 and A1 also serve as digital inputs 8 and 9.'],
    fig: 'switch89', widget: { type: 'inputs', list: [8, 9] }, need: S => both(S, 8) && both(S, 9), log: 'Inputs 8 and 9' });
  add({ id: 'sw3types', code: [{ t: S => `int pressed = robot.readButton(${S.lastIn});`, v: S => S.in[S.lastIn] ? 1 : 0, on: S => !!S.in[S.lastIn] }],  task: 0, title: 'All three switches', mode: 'KIT', deb: 15,
    body: ['The kit includes three switch types: a pushbutton, a roller limit switch and a long-arm limit switch. Wire the limit switches on **COM** and **NO** (normally open) so they read 1 when actuated.', 'Wire each to any input and actuate it.'],
    fig: 'switches3', widget: { type: 'inputs', list: [1, 2, 3, 4, 5, 6, 7, 8, 9], compact: true }, ask: 'Did all three switches register?', log: 'Three switch types' });

  add({ id: 'lidar', code: [{ t: 'int mm = robot.readLIDAR();', v: S => S.lidar, on: S => S.lidar != null && S.lidar >= 0 && S.lidar < 8190 }],  task: 0, title: 'LIDAR', mode: 'KIT', sens: [0, 1],
    body: ['Turn the #3 Power Switch OFF and wire the VL53L0X LIDAR to **#13**. Turn the #3 Power Switch ON, then press the Teensy reset button so the sensor initializes with power applied.', 'The sensor measures the time of flight of reflected infrared light. Move a hand from close range out to about half a meter.'],
    fig: 'lidar', widget: { type: 'distance', key: 'lidar', unit: 'mm', near: 120, far: 400, none: 8190 }, need: S => S.lidarNear && S.lidarFar, log: 'LIDAR',
    fail: ['Always -1: SDA and SCL are swapped, or the #3 Power Switch was OFF when the Teensy booted. Turn the #3 Power Switch ON and press reset.', '8190 means no target in range, which is expected with nothing in front of the sensor.'] });
  add({ id: 'us', code: [{ t: 'int cm = robot.readUltrasonic();', v: S => S.us, on: S => S.us != null && S.us > 0 }],  task: 0, title: 'Ultrasonic sensor', mode: 'KIT', sens: [1, 0],
    body: ['Turn the #3 Power Switch OFF and wire the ultrasonic sensor to **#9**, pin for pin. Turn the #3 Power Switch ON.', 'The sensor times the echo of an ultrasonic ping. Aim it at a wall, then move a hand from close range out past half a meter.'],
    fig: 'ultrasonic', widget: { type: 'distance', key: 'us', unit: 'cm', near: 15, far: 50 }, need: S => S.usNear && S.usFar, log: 'Ultrasonic',
    fail: ['Always -1: TRIG and ECHO are swapped, or the #3 Power Switch is OFF.', 'Soft or angled surfaces sometimes return no echo. Use a flat, hard target.'] });
  add({ id: 'enc', code: ['void encHandler() {', '  robot.doEncoder();', '}', 'attachInterrupt(digitalPinToInterrupt(2), encHandler, CHANGE);', 'attachInterrupt(digitalPinToInterrupt(3), encHandler, CHANGE);', { t: 'long count = robot.encoderCount();', v: S => S.enc }],  task: 0, title: 'Encoder', mode: 'KIT',
    body: ['Turn the #3 Power Switch OFF, clear any switches from **#7**, and wire the encoder with GND at the top. Turn the shaft in one direction, then the other.', 'Channels A and B switch a quarter cycle out of phase; the order in which they change gives the direction of rotation.'],
    fig: 'encoder', widget: { type: 'encoder' }, need: S => S.encUp && S.encDown, log: 'Encoder' });
  add({ id: 'enc2', code: [{ t: 'long count = robot.encoderCount();', v: S => S.enc }],  task: 0, title: 'Counts per revolution', mode: 'KIT',
    body: ['Mark the shaft, press **Zero**, rotate exactly one revolution, and enter the count. Converting encoder counts to distance or angle requires this number.'],
    widget: { type: 'turn' }, need: (S, P) => +P.notes.cpt > 0, log: 'Counts per turn', result: (S, P) => P.notes.cpt });
  add({ id: 'pot', code: [{ t: 'int pot = robot.readPOT();', v: S => S.pot }],  task: 0, title: 'Potentiometer', mode: 'KIT',
    body: ['Turn the #3 Power Switch OFF and wire the potentiometer to **#12**: GND, wiper to A2, 3.3 V. As a voltage divider, its wiper sweeps from 0 to 3.3 V. Turn it fully in one direction, then fully back.'],
    fig: 'pot', widget: { type: 'pot' }, need: S => S.potLo && S.potHi, log: 'Potentiometer', result: S => `${S.potMin} to ${S.potMax}` });

  add({ id: 'm1', code: [mot(1)],  task: 0, title: 'Motor output M1', mode: 'KIT',
    body: ['Turn the #3 Power Switch OFF and connect a motor to **M1** on #4. Secure it so it cannot move, then turn the #3 Power Switch ON.', 'Hold each button to drive the motor; releasing it stops the motor.'],
    fig: 'motor', widget: { type: 'hold', items: [['Forward', 'M 1 1 180', 'M 1 1 0'], ['Reverse', 'M 1 2 180', 'M 1 2 0']] },
    ask: 'Did the motor turn both ways?', log: 'Motor output M1',
    fail: ['No motion: confirm the #3 Power Switch is ON with 12 V at #2, then check fuses F2 and F5 (M1).', 'One direction only: a loose lead at M1. Check both screw terminals.'] });
  add({ id: 'm2', code: [mot(2)],  task: 0, title: 'Motor output M2', mode: 'KIT',
    body: ['Turn the #3 Power Switch OFF, move the motor to **M2**, then turn the #3 Power Switch ON.'],
    fig: 'motor2', widget: { type: 'hold', items: [['Forward', 'M 2 1 180', 'M 2 1 0'], ['Reverse', 'M 2 2 180', 'M 2 2 0']] },
    ask: 'Did the motor turn both ways on M2?', log: 'Motor output M2', fail: ['Check fuse F6 (M2) and both screw terminals.'] });
  add({ id: 'motor2', code: [mot(2)],  task: 0, title: 'Second motor', mode: 'KIT',
    body: ['Swap in the second motor from the kit and run it in both directions.'],
    widget: { type: 'hold', items: [['Forward', 'M 2 1 180', 'M 2 1 0'], ['Reverse', 'M 2 2 180', 'M 2 2 0']] },
    ask: 'Does the second motor turn both ways?', log: 'Second motor' });
  add({ id: 'sol', code: [dig(1)],  task: 0, title: 'Solenoids', mode: 'KIT',
    body: ['Turn the #3 Power Switch OFF and connect a solenoid to **DO1** on #6. DO1 to DO4 are MOSFET switches that apply 12 V across a load. Turn the #3 Power Switch ON and hold the button, then repeat with the second solenoid.'],
    fig: 'solenoid', widget: { type: 'hold', items: [['Pull', 'D 1 1', 'D 1 0']] },
    ask: 'Did both solenoids pull and release?', log: 'Solenoids', fail: ['No pull: check fuse F8, which protects the 5 V supply for the MOSFET gates.'] });
  add({ id: 'out', code: [dig(1), dig(2), dig(3), dig(4)],  task: 0, title: 'Verify 12 V on all four outputs', mode: 'KIT',
    body: ['Switch each output on and measure it with a voltmeter, + to -. A solenoid can still pull at reduced voltage, so only the meter confirms the full 12 V.'],
    fig: 'outputs', widget: { type: 'toggles', items: [1, 2, 3, 4] },
    ask: 'Did DO1 to DO4 each read about 12 V?', log: '12 V on DO1 to DO4' });
  add({ id: 'pneu', code: [dig(1), dig(2)],  task: 0, title: 'Pneumatics', mode: 'KIT',
    body: ['With the #3 Power Switch OFF, connect the two valves to **DO1** and **DO2**. Plumb the pump, tank, valves and cylinders with the 6 mm tubing and the tee, then pressurize.'],
    fig: ['pneumatic', 'valves'], warn: 'Wear safety glasses. Secure the cylinders, pointed away from hands and faces, before pressurizing.',
    widget: { type: 'cycle' }, ask: 'Do both valves hold pressure, and do the cylinders extend and retract?', log: 'Pneumatics' });
  add({ id: 'leds', task: 0, title: 'Status lights', mode: 'IDLE',
    body: ['With the #3 Power Switch ON, every status LED should light. A dark LED indicates a blown fuse; the Mechatronics Manual section Power and Status LEDs maps each LED to its fuse.'],
    fig: 'leds', ask: 'Are all the status LEDs lit?', log: 'Status LEDs' });
  add({ id: 't0done', task: 0, title: 'Task 0 complete', mode: 'IDLE', widget: { type: 'summary', task: 0 }, cta: 'Start Task 1' });

  // ================================================================== Task 1: switch bounce
  add({ id: 't1hello', task: 1, title: 'Does one press register as one count?', mode: 'IDLE',
    body: ['Software counts a press as a transition from open to closed. Task 1 tests whether a mechanical switch actually produces one clean transition per press.'] });
  add({ id: 't1wire', task: 1, title: 'Switch on the track input', mode: 'IDLE',
    body: ['Leave the pushbutton on **#1** (D37 and GND). Optionally, a solenoid on DO1 toggles with each counted press.'], fig: 'track' });
  add({ id: 'a1', code: counting(0), codeLabel: 'The counting code on the Teensy',  task: 1, title: 'Count 10 presses', mode: 'COUNT', deb: 0, zero: true,
    body: ['Press slowly, one press at a time. The Teensy counts every open-to-closed transition, with no filtering.'],
    widget: { type: 'counter', target: 10 }, need: (S, P) => P.notes.a1 != null, log: 'Activity 1, no debouncing', result: (S, P) => `${P.notes.a1} counted for 10 presses` });
  add({ id: 'a1why', task: 1, title: 'Contact bounce', mode: 'IDLE',
    body: ['When the contacts of a mechanical switch close, they rebound, making and breaking contact several times over a few milliseconds before settling. The Teensy samples the input far faster than that, so each rebound registers as a separate press.'],
    widget: { type: 'bouncefig' } });
  add({ id: 'measure', code: ['int r = robot.readButton(1);', 'if (r != last) {', { t: '  flips++;', v: S => { const b = S.bounces[S.bounces.length - 1]; return b ? b.flips + ' flips, ' + (b.us / 1000).toFixed(2) + ' ms' : null; } }, '  lastFlip = micros();', '  last = r;', '}'], codeLabel: 'The timing code on the Teensy',  task: 1, title: 'Measure the bounce', mode: 'BOUNCE',
    body: ['Press and release the button 10 more times. The Teensy timestamps every transition with `micros()` and reports how long each event took to settle.'],
    widget: { type: 'bounce' }, need: S => S.bounces.filter(b => b.kind !== 'GLITCH').length >= 10, log: 'Bounce measured',
    result: S => { const u = S.bounces.filter(b => b.kind !== 'GLITCH').map(b => b.us); return u.length ? `longest ${(Math.max(...u) / 1000).toFixed(2)} ms over ${u.length} changes` : ''; } });
  add({ id: 'deb', task: 1, title: 'Enable debouncing', mode: 'IDLE',
    body: ['One line in `setup()` filters every input: a new reading is accepted only after it holds steady for 15 ms.'],
    code: ['void setup() {', '  robot.debounceInputs(15);', '}'], codeLabel: 'In setup()',
    after: ['A 15 ms window exceeds the bounce just measured, yet adds no perceptible delay to a press.'] });
  add({ id: 'a2', code: counting(15), codeLabel: 'The counting code on the Teensy',  task: 1, title: 'Count 10 presses again', mode: 'COUNT', deb: 15, zero: true,
    body: ['Same switch, now with the 15 ms filter.'],
    widget: { type: 'counter', target: 10, expectExact: true }, need: (S, P) => P.notes.a2 === 10, log: 'Activity 2, 15 ms debounce', result: (S, P) => `${P.notes.a2} counted for 10 presses` });
  add({ id: 'a2how', task: 1, title: 'How the filter works', mode: 'IDLE', widget: { type: 'debanim' },
    list: ['Any change in the raw reading restarts a timer.', 'The library keeps sampling rather than blocking: it times with `millis()`, not `delay()`, so the rest of `loop()` keeps running.', 'Only a reading that holds for the full 15 ms becomes the new state.', 'The count increments only on a confirmed open-to-closed transition.'] });
  add({ id: 't1log', task: 1, title: 'Mechatronics Log entry', mode: 'IDLE',
    body: ['Explain the discrepancy between the two counts: the observed symptom and its root cause.'],
    widget: { type: 'note', key: 'rca', placeholder: 'Root cause analysis' }, need: (S, P) => (P.notes.rca || '').trim().length > 30, log: 'Root cause analysis', result: (S, P) => P.notes.rca });
  add({ id: 't1done', task: 1, title: 'Task 1 complete', mode: 'IDLE', widget: { type: 'summary', task: 1 }, cta: 'Start Task 2' });
})();
