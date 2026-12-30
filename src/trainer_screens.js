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
    body: ['Tasks 0 to 4 take the kit from loose parts to a verified controller for a competition robot.', 'Each screen covers one step. The Trainer reads the board directly and confirms each step as it completes.'],
    fig: 'board', cta: 'Begin', progress: true });
  add({ id: 'need', task: 0, title: 'Required equipment',
    list: ['The mechatronics kit and the driver board with its Teensy 4.1', 'The 12 V supply', 'For the pneumatics: safety glasses, PTFE tape, 13, 14 and 17 mm wrenches, a tube cutter and soapy water', 'A computer running Chrome or Edge, which the Trainer needs for USB serial (Web Serial)', 'About 90 minutes for Task 0, including a 12 minute leak test'], });
  add({ id: 'board', task: 0, title: 'The driver board',
    body: ['The Teensy 4.1 microcontroller sits at the center of the driver board. Every external connection lands on a numbered screw terminal: sensors on the left, MOSFET outputs and digital inputs on the right, motors and power along the top, and the track input at the bottom. The numbering matches the Mechatronics Manual, Fig. 2.'],
    fig: 'board' });
  add({ id: 'sw3', task: 0, title: 'The #3 Power Switch',
    body: ['The #3 Power Switch disconnects both 12 V supplies at once. Turn it **OFF** before connecting or disconnecting any wire or component, including motors, solenoids and the USB cable.'],
    fig: 'pw3', warn: 'Changing wiring with the board powered can destroy the Teensy.' });
  add({ id: 'sw5', task: 0, title: 'Switch #5',
    body: ['Switch #5, next to the Teensy USB port, is disconnected on current boards, so its position has no effect.', 'The manual and older handouts still describe USB POWER and EXT POWER positions. Disregard them: the #3 Power Switch is the only power switch.'],
    fig: 'pw5' });
  add({ id: 'ide', task: 0, title: 'Install the Arduino IDE',
    body: ['Install the desktop Arduino IDE from **arduino.cc/en/software**. The Microsoft Store and Mac App Store versions cannot install the Teensy board package.'], ask: 'Is the Arduino IDE installed?' });
  add({ id: 'teensy', task: 0, title: 'Add Teensy support',
    body: ['The Teensy is not an Arduino-brand board, so the IDE needs the Teensyduino package. Open **File > Preferences** (macOS: **Arduino IDE > Settings**) and add this URL under **Additional boards manager URLs**:'],
    widget: { type: 'copy', text: 'https://www.pjrc.com/teensy/package_teensy_index.json' },
    after: ['Then open **Tools > Board > Boards Manager**, search for Teensy, and install **Teensy** by Paul Stoffregen.'],
    shot: { key: 'boards_manager_win', alt: 'The Arduino IDE Boards Manager panel with teens typed in the search box. The Teensy package by Paul Stoffregen shows as installed, and the board menu at the top reads Teensy 4.1.', cap: 'Boards Manager with the Teensy package installed (Windows shown; the macOS panel is the same). Mechatronics Manual, Fig. 3.' },
    ask: 'Is Teensy listed under Tools > Board?' });
  add({ id: 'libs', task: 0, title: 'Install the two libraries',
    body: ['Download **me2110.zip** and **vl53l0x.zip** from the Canvas Mechatronics Task Prep page. me2110 drives the board, and VL53L0X is the LIDAR driver it depends on.', 'In the IDE, choose **Sketch > Include Library > Add .ZIP Library**, select me2110.zip, then repeat for vl53l0x.zip.'],
    shot: { key: 'include_library_win', alt: 'The Arduino IDE Sketch menu open at Include Library. Under Contributed libraries, the list shows me2110 and VL53L0X.', cap: 'Sketch > Include Library, with me2110 and VL53L0X under Contributed libraries (Windows shown). Mechatronics Manual, Fig. 6.' },
    ask: 'Do me2110 and VL53L0X both appear under Sketch > Include Library?',
    fail: ['On macOS, unzip both files, copy the two folders into Documents/Arduino/libraries, and restart the IDE.', 'The IDE does not load a nested folder: each folder in libraries must contain the .h and .cpp files directly.'] });
  add({ id: 'upload', task: 0, title: 'Upload the trainer sketch',
    body: ['The trainer sketch runs every check in Tasks 0 to 2 and takes commands from this page over USB. It only needs to be uploaded once.'],
    widget: { type: 'firmware' },
    after: ['Connect the Teensy, select **Tools > Board > Teensy 4.1** and the Teensy under **Tools > Port**, then click **Upload**.'],
    ask: 'Did the upload finish without errors?',
    fail: ['Verify succeeds but Upload fails: reselect the port under Tools > Port. The selection resets whenever the Teensy is unplugged.', 'An error that names me2110.h indicates that the library is missing. Return to the previous step.'] });
  add({ id: 'connect', code: ['#include <me2110.h>', 'me2110 robot;', 'Serial.begin(115200);'],  task: 0, title: 'Connect the Trainer to the Teensy',
    body: ['Close the Arduino IDE Serial Monitor first. A serial port accepts one program at a time.'],
    widget: { type: 'connect' }, need: S => S.ready, manual: null });

  // a short wiring lesson before the first wiring diagram
  add({ id: 'wire1', task: 0, title: 'Pin functions: ultrasonic sensor',
    body: ['Pins are color-coded by function: red for power, black for ground, green for digital signals, purple for analog signals. Select each pin of connector #9 to see its role.', 'The colors of the wires on the physical sensors are irrelevant. Identify each wire by the label printed beside its pin on the sensor PCB. Exchanged wires can damage the Teensy.', 'Power and signals use separate pins. Current flows continuously through 3.3V and GND. The signal pins carry data only during a measurement. Send a ping to compare them.'],
    warn: 'Never connect 3.3V to a green signal pin: it can destroy the Teensy. Before turning the #3 Power Switch ON, check every wire against the figure, pin by pin.',
    widget: { type: 'pins', con: '#9' }, need: () => false, manual: null });
  add({ id: 'wire1b', task: 0, title: 'Pin functions: potentiometer',
    body: ['The potentiometer on connector #12 uses the same 3.3 V supply and GND, but carries no digital signal. Its signal pin, A2, is an analog input. Select each pin, then turn the knob.', 'Current flows through the potentiometer continuously, whether or not the sketch reads it. The Teensy determines the knob position by measuring the wiper voltage.'],
    warn: 'Never connect 3.3V to a signal pin: it can destroy the Teensy. Before turning the #3 Power Switch ON, check every wire against the figure, pin by pin.',
    widget: { type: 'pins', con: '#12' }, need: () => false, manual: null });
  add({ id: 'wire2', task: 0, title: 'Switch circuits',
    body: ['Current flows only around a closed loop, so a switch needs two connections: one to a signal pin (green in the figures) and one to GND. A pull-up resistor holds each digital input at 3.3 V; closing the switch pulls it to 0 V. Close and open the switch.'],
    widget: { type: 'loop' }, need: () => false, manual: null });
  add({ id: 'wire3', task: 0, title: 'Check',
    body: ['Four questions before wiring the first component.'],
    widget: { type: 'quiz', items: [
      { q: 'In the wiring figures, a black pin is...', opts: [['GND', true, 'Black marks ground, the 0 V reference and return path.'], ['3.3V', false, 'Power pins are red; black marks ground.'], ['A signal pin', false, 'Signal pins are green (digital) or purple (analog); black marks ground.']] },
      { q: 'A sensor arrives with a red lead. It connects to...', opts: [['The board pin whose label matches the sensor PCB label', true, 'Lead colors carry no meaning. Match the label silkscreened on the sensor PCB to the label beside the board pin.'], ['3.3V', false, 'Lead colors carry no meaning. Match the sensor PCB label to the board label.'], ['GND', false, 'Lead colors carry no meaning. Match the sensor PCB label to the board label.']] },
      { q: 'A two-terminal switch connects to...', opts: [['A signal pin and GND', true, 'Closing the switch pulls the signal pin from 3.3 V to 0 V, which the library reports as pressed.'], ['3.3V and GND', false, 'Closing it shorts the supply directly to GND and can open a fuse.'], ['3.3V and a signal pin', false, 'Never. 3.3 V applied to a signal pin can destroy the Teensy.']] },
      { q: 'The potentiometer wiper connects to A2, drawn purple. That pin...', opts: [['Reads any voltage from 0 to 3.3 V as a value from 0 to 1023', true, 'A2 feeds the analog-to-digital converter, so it resolves the full range, not only high or low.'], ['Supplies power', false, 'Power pins are red.'], ['Reads only high or low', false, 'That describes a digital input, drawn green. Analog pins resolve the full 0 to 3.3 V range.']] },
    ] }, need: () => false, manual: null });
  const ev1 = S => (S.ev1 || []).filter(x => x[0] >= (S.enter || 0));
  const CLS = { momentary: 'momentary', latching: 'latching', no: 'NO only', nc: 'NC only', both: 'NO and NC' };
  add({ id: 'track', task: 0, title: 'Wire a switch to the track input', mode: 'KIT', deb: 15,
    body: ['Turn the #3 Power Switch OFF. The pushbutton has three lugs: **COM** (common, in the center), **NO** (normally open) and **NC** (normally closed). COM connects to NO while the switch is pressed and to NC while it is released.', 'Wire COM to **GND** on #1 and NO to **D37**. On the competition track this input starts and stops the match, and every robot reads it with `robot.readButton(1)`.'],
    fig: 'track' });
  add({ id: 'track2', code: ['robot.debounceInputs(15);', { t: 'int track = robot.readButton(1);', v: S => S.in[1] ? 1 : 0, on: S => !!S.in[1] }], task: 0, title: 'Read the switch', mode: 'KIT', deb: 15,
    body: ['Turn the #3 Power Switch ON. Press the button once and release it while watching the trace.', 'A momentary switch returns to its rest state on release. A latching switch holds its new state until it is pressed again.'],
    widget: { type: 'sw1' }, need: (S, P) => ev1(S).length >= 2 && !!(P.cls && P.cls.sw1), log: 'Pushbutton on the track input (NO)', result: (S, P) => P.cls && P.cls.sw1 ? CLS[P.cls.sw1] : '' });
  add({ id: 'tracknc', code: [{ t: 'int track = robot.readButton(1);', v: S => S.in[1] ? 1 : 0, on: S => !!S.in[1] }], task: 0, title: 'Normally open and normally closed', mode: 'KIT', deb: 15,
    body: ['Turn the #3 Power Switch OFF and move the D37 wire from the NO lug to the **NC** lug. Leave COM on GND. Turn the #3 Power Switch ON.', 'The NC contact is closed at rest, so the input now reads 1 until the switch is pressed. Press and release the button: the trace inverts.'],
    fig: 'tracknc', widget: { type: 'wave1' }, need: S => ev1(S).length >= 2 && !!S.in[1], log: 'Pushbutton on the track input (NC)' });
  add({ id: 'failsafe', task: 0, title: 'Fail-safe switch wiring', mode: 'KIT', deb: 15,
    code: ['if (robot.readButton(1) == 0) {', '  robot.moveMotor(1, 1, 0);   // pressed, or an open circuit: stop', '}'], codeLabel: 'Stop whenever the circuit opens',
    body: ['Wired to NC, a switch carries current while it is released. A reading of 1 therefore verifies that the switch and its wiring are intact.', 'Any fault, whether a cut wire, a loose screw terminal or a broken switch, opens the circuit and reads 0, the same as a pressed switch. A sketch that stops on 0 stops the robot. Wired to NO, the same fault reads 0, the same as a released switch, and the robot continues to drive into the object that the limit switch was meant to detect. Use NC wiring for limit switches that stop motion.'],
    widget: { type: 'failsafe' } });
  add({ id: 'bumper', task: 0, title: 'Protect limit switches from impact', mode: 'KIT', deb: 15,
    body: ['A limit switch is a sensor, not a bumper. Never mount one so that a target drives directly into it. The arm travels only a few millimeters, and a robot coasts farther than that after its motors stop, so the switch takes the impact. NC wiring does not cover this failure: crushed contacts can stay closed and read 1. The robot then keeps driving and can tangle in rotating parts of the track.', 'Let a rigid bumper meet the target, and mount the switch beside the path of the bumper so that a flag slides past the arm. Make the flag long enough to hold the arm down through the full stroke, and add a hard stop that ends the stroke before anything reaches the switch body.'],
    widget: { type: 'bumper' } });
  add({ id: 'failcheck', task: 0, title: 'Check', mode: 'KIT', deb: 15,
    body: ['One question on fail-safe wiring.'],
    widget: { type: 'quiz', items: [
      { q: 'A limit switch wired to NC (normally closed, which means the input is grounded when the switch is not being depressed) has its signal wire cut mid-run. `readButton()` returns...', opts: [['0, the same as pressed, so a sketch that stops on 0 stops the robot', true, 'The pull-up resistor holds the open input at 3.3 V, which reads 0, so the fault gives the same reading as a pressed switch and fails safe.'], ['1, so the robot keeps moving', false, 'A cut wire opens the circuit. Only a closed circuit reads 1.'], ['A random value, because the input floats', false, 'The pull-up resistor holds an open input at 3.3 V, so it reads a steady 0, not noise.']] },
    ] }, need: () => false, manual: null });
  add({ id: 'plugs', task: 0, title: 'Track input circuit', mode: 'KIT', deb: 15,
    body: ['Turn the #3 Power Switch OFF, remove the switch from #1, and connect the banana plugs: one to D37, one to GND. Turn the #3 Power Switch ON, touch the plug tips together, then separate them.', 'The plugs perform the same function as the switch. The competition track supplies no power and no data. It only closes the circuit between D37 and GND for the duration of the match.'],
    fig: 'plugs', widget: { type: 'wave1' }, need: S => ev1(S).length >= 2, log: 'Banana plugs on the track input' });
  add({ id: 'sw3types', task: 0, title: 'Classify the three switches', mode: 'KIT', deb: 15,
    body: ['The kit includes a pushbutton, a roller limit switch and a long-arm limit switch. Test each one on #1, COM to GND, first with D37 on NO and then on NC.', 'For each switch, record whether it is momentary or latching, and which contacts it has.'],
    fig: 'switches3', widget: { type: 'swtypes' },
    need: (S, P) => ev1(S).length >= 2 && ['push', 'roller', 'arm'].every(k => P.cls && P.cls[k + 'Act'] && P.cls[k + 'Con']), log: 'Three switch types',
    result: (S, P) => ['push', 'roller', 'arm'].map((k, i) => `${['pushbutton', 'roller', 'long arm'][i]} ${CLS[(P.cls || {})[k + 'Act']] || '?'}, ${CLS[(P.cls || {})[k + 'Con']] || '?'}`).join('; ') });

  add({ id: 'lidar', code: [{ t: 'int mm = robot.readLIDAR();', v: S => S.lidar, on: S => S.lidar != null && S.lidar >= 0 && S.lidar < 8190 }],  task: 0, title: 'LIDAR', mode: 'KIT', sens: [0, 1],
    body: ['Turn the #3 Power Switch OFF and wire the VL53L0X LIDAR to **#13**. Turn the #3 Power Switch ON, then press **Restart the Teensy** below. The library starts the sensor once, at the first reading after a restart, so the sensor must have power at that moment.', 'The sensor measures the time of flight of reflected infrared light. Move a hand from close range out to about half a meter.'],
    fig: 'lidar', widget: { type: 'distance', key: 'lidar', unit: 'mm', near: 120, far: 400, none: 8190 }, need: S => S.lidarNear && S.lidarFar, log: 'LIDAR',
    fail: ['Always -1: SDA and SCL are reversed, or the sensor had no power when the Teensy started. With the #3 Power Switch ON, press **Restart the Teensy**. If the reading is still -1, unplug the USB cable, wait 5 s, and plug it in again. The Teensy has no reset button.', '8190 means no target in range, which is expected with nothing in front of the sensor.'] });
  add({ id: 'us', code: [{ t: 'int cm = robot.readUltrasonic();', v: S => S.us, on: S => S.us != null && S.us > 0 }],  task: 0, title: 'Ultrasonic sensor', mode: 'KIT', sens: [1, 0],
    body: ['Turn the #3 Power Switch OFF and wire the ultrasonic sensor to **#9**, pin for pin. Turn the #3 Power Switch ON.', 'The sensor times the echo of an ultrasonic ping. Aim it at a wall, then move a hand from close range out past half a meter.'],
    fig: 'ultrasonic', widget: { type: 'distance', key: 'us', unit: 'cm', near: 15, far: 50 }, need: S => S.usNear && S.usFar, log: 'Ultrasonic',
    fail: ['Always -1: TRIG and ECHO are reversed, or the #3 Power Switch is OFF.', 'Soft or angled surfaces sometimes return no echo. Use a flat, hard target.'] });
  add({ id: 'enc', code: ['void encHandler() {', '  robot.doEncoder();', '}', 'attachInterrupt(digitalPinToInterrupt(2), encHandler, CHANGE);', 'attachInterrupt(digitalPinToInterrupt(3), encHandler, CHANGE);', { t: 'long count = robot.encoderCount();', v: S => S.enc }],  task: 0, title: 'Encoder', mode: 'KIT',
    body: ['Turn the #3 Power Switch OFF, clear any switches from **#7**, and wire the encoder with GND at the top. Turn the shaft in one direction, then the other.', 'Channels A and B switch a quarter cycle out of phase; the order in which they change gives the direction of rotation.'],
    fig: 'encoder', widget: { type: 'encoder' }, need: S => S.encUp && S.encDown, log: 'Encoder' });
  add({ id: 'enc2', code: [{ t: 'long count = robot.encoderCount();', v: S => S.enc }],  task: 0, title: 'Counts per revolution', mode: 'KIT',
    body: ['Mark the shaft, press **Zero**, rotate exactly one revolution, and enter the count. Converting encoder counts to distance or angle requires this number.'],
    widget: { type: 'turn' }, need: (S, P) => +P.notes.cpt > 0, log: 'Counts per turn', result: (S, P) => P.notes.cpt });
  add({ id: 'pot', code: [{ t: 'int pot = robot.readPOT();', v: S => S.pot }],  task: 0, title: 'Potentiometer', mode: 'KIT',
    body: ['Turn the #3 Power Switch OFF and wire the potentiometer to **#12**: GND, wiper to A2, 3.3 V. As a voltage divider, its wiper ideally sweeps from 0 to 3.3 V. Turn it fully in one direction, then fully back.', 'Real potentiometers rarely span the full 0 to 1023. Some kits top out near 600. Record the measured endpoints: any calibration from reading to angle uses this range, not the ideal one.'],
    fig: 'pot', widget: { type: 'pot' }, need: S => S.potLo && S.potHi, log: 'Potentiometer range',
    keep: (S, P) => { if (S.potMax >= S.potMin) P.notes.pot = [S.potMin, S.potMax]; }, result: (S, P) => P.notes.pot ? `${P.notes.pot[0]} to ${P.notes.pot[1]}` : '',
    fail: ['Stuck at 0 or 1023: the wiper is not on A2. The center lug is the wiper.', 'Maximum reading below 500: check the 3.3V pin of #12 with a multimeter, with the potentiometer connected, and note the reading for the instructor.'] });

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
    body: ['Replace the motor with the second motor from the kit and run it in both directions.'],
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
  // pneumatics: parts, seals, condition check, assembly, leak check, then the valves under power
  add({ id: 'pnparts', task: 0, title: 'The pneumatic circuit', mode: 'IDLE',
    body: ['Air is stored in the tank, split by the tee and switched by two valves, one for each cylinder. Turn the model to follow the air, then open **Every part** and lay out the kit against the exploded view.', 'Account for every sealing ring. A missing ring is a leak.'],
    widget: { type: 'pneu3d', views: ['circuit', 'exploded'] } });
  add({ id: 'pnseal', task: 0, title: 'Ring or tape?', mode: 'IDLE',
    body: ['The kit uses two kinds of thread. **G threads** are parallel and seal on a ring, with no tape. **NPT threads** are tapered and seal on taped threads. Tape on a G thread holds the ring off its face and causes a leak.'],
    widget: { type: 'pneu3d', views: ['seal'] } });
  add({ id: 'pncheck', task: 0, title: 'Condition check', mode: 'IDLE',
    body: ['Six parts from a used kit. Decide what each one needs before it goes into the circuit, then inspect the real parts the same way.'],
    widget: { type: 'pneu3d', views: ['check'], pass: true }, need: () => false, manual: null, log: 'Pneumatic condition check' });
  add({ id: 'pnbuild', task: 0, title: 'Assemble the circuit', mode: 'IDLE',
    body: ['Work through the tabs in order and assemble each joint on the kit as it is shown. Start every thread by hand, and tighten only after it turns freely.'],
    warn: 'Keep the #3 Power Switch OFF and the tank empty during assembly.',
    widget: { type: 'pneu3d', views: ['gauge', 'outlet', 'cylinder', 'valve', 'tube'] },
    ask: 'Is every ring closed, both valve ports taped, and every tube pushed in 17 mm?', log: 'Pneumatic assembly',
    fail: ['A gap under a hex on a G thread: take the joint apart and look for old tape or a crossed thread.', 'A part is missing or worn: get a replacement from a TA. Tape does not replace a ring.'] });
  add({ id: 'pnleak', task: 0, title: 'Leak check', mode: 'IDLE',
    body: ['Test the tank side now, with both valves off. The hold test takes 12 minutes, so set a timer and continue with the notes in the Mechatronics Log. **Check past the valves** needs power and comes on the next screen.'],
    warn: 'Wear safety glasses. Secure the cylinders, pointed away from hands and faces, before pressurizing.',
    widget: { type: 'pneu3d', views: ['leak'] }, ask: 'Did the gauge drop less than 5 psi in the 10 minutes?', log: 'Tank side holds pressure',
    fail: ['Brush soapy water on one joint at a time, from the tank toward the valves, and watch for bubbles.', 'Release the pressure before opening or tightening any joint.', 'Bubbles at a G thread: check for old tape, then the ring. Bubbles at a valve port: remove the old tape and wrap 2 to 3 new turns.', 'Bubbles at a tube: cut the end square and push it in 17 mm.'] });
  add({ id: 'pneu', code: [dig(1), dig(2)],  task: 0, title: 'Pneumatic valves', mode: 'KIT',
    body: ['With the #3 Power Switch OFF, connect the two valves to **DO1** and **DO2**. Fill the tank to 100 psi, pull out the pump tube, then turn the #3 Power Switch ON.', 'The course sets no tank pressure limit. Above 100 psi, the team accepts a risk that a fitting fails, although no such failure is known in the course.', 'Hold each output on and check port A and the cylinder fitting for leaks. Then cycle both valves.', 'A needle valve slows a cylinder, but it is risky: it vents air to create the proportional drop in pressure, so the tank empties sooner.'],
    fig: ['pneumatic', 'valves'], warn: 'Wear safety glasses. Secure the cylinders, pointed away from hands and faces, before pressurizing.',
    widget: { type: 'cycle' }, ask: 'Do both cylinders extend and retract, with no leak at port A or the cylinder?', log: 'Pneumatic valves and cylinders',
    fail: ['No click: check the valve wires at DO1 and DO2, then fuse F8.', 'A click but no motion: P and A may be swapped, or the pressure is below about 25 psi.', 'The rod stays out: port R is blocked. Leave it open.', 'Air at port R with the valve off: the valve leaks inside. Swap it with a TA.'] });
  add({ id: 'leds', task: 0, title: 'Status LEDs', mode: 'IDLE',
    body: ['With the #3 Power Switch ON, every status LED is on. An LED that is off indicates an open fuse; the Mechatronics Manual section Power and Status LEDs maps each LED to its fuse.'],
    fig: 'leds', ask: 'Are all status LEDs on?', log: 'Status LEDs' });
  add({ id: 't0done', task: 0, title: 'Task 0 complete', mode: 'IDLE', widget: { type: 'summary', task: 0 }, cta: 'Start Task 1' });

  // ================================================================== Task 1: switch bounce
  add({ id: 't1hello', task: 1, title: 'Mechatronics is messy: does one press register as one count?', mode: 'IDLE',
    body: ['Software counts a press as a transition from open to closed. Task 1 measures how many transitions a mechanical switch produces per press.'] });
  add({ id: 't1wire', task: 1, title: 'Switch on the track input', mode: 'IDLE',
    body: ['Put the pushbutton back on **#1**: COM to GND, NO to D37. Optionally, a solenoid on DO1 toggles with each counted press.'], fig: 'track' });
  add({ id: 'a1', code: counting(0), codeLabel: 'The counting code on the Teensy',  task: 1, title: 'Count 10 presses', mode: 'COUNT', deb: 0, zero: true,
    body: ['Press slowly, one press at a time. The Teensy counts every open-to-closed transition, with no filtering.'],
    widget: { type: 'counter', target: 10 }, need: (S, P) => P.notes.a1 != null, log: 'Activity 1, no debouncing', result: (S, P) => `${P.notes.a1} counted for 10 presses` });
  add({ id: 'a1why', task: 1, title: 'Contact bounce', mode: 'IDLE',
    body: ['When the contacts of a mechanical switch close, they rebound, closing and opening several times over a few milliseconds before settling. The Teensy samples the input in about a microsecond, so each rebound registers as a separate press.'],
    widget: { type: 'bouncefig' } });
  add({ id: 'measure', code: ['int r = robot.readButton(1);', 'if (r != last) {', { t: '  flips++;', v: S => { const b = S.bounces[S.bounces.length - 1]; return b ? b.flips + ' flips, ' + (b.us / 1000).toFixed(2) + ' ms' : null; } }, '  lastFlip = micros();', '  last = r;', '}'], codeLabel: 'The timing code on the Teensy',  task: 1, title: 'Measure the bounce', mode: 'BOUNCE',
    body: ['Press and release the button 10 more times. The Teensy timestamps every transition with `micros()` and reports how long each event took to settle.'],
    widget: { type: 'bounce' }, need: S => S.bounces.filter(b => b.kind === 'CLOSE').length >= 10, log: 'Bounce measured',
    keep: (S, P) => { const g = S.bounces.filter(b => b.kind !== 'GLITCH'); if (g.length) P.notes.bounce = { n: g.length, longest: Math.max(...g.map(b => b.us)), flips: Math.max(...g.map(b => b.flips)) }; },
    result: (S, P) => { const b = P.notes.bounce; return b ? `longest ${(b.longest / 1000).toFixed(2)} ms over ${b.n} changes, up to ${b.flips} transitions in one change` : ''; } });
  add({ id: 'deb', task: 1, title: 'Enable debouncing', mode: 'IDLE',
    body: ['One line in `setup()` filters every input: a new reading is accepted only after it holds steady for 15 ms.'],
    code: ['void setup() {', '  robot.debounceInputs(15);', '}'], codeLabel: 'In setup()',
    after: [(S, P) => { const b = P.notes.bounce, ms = b ? (b.longest / 1000).toFixed(1) : null;
      return !b ? 'A 15 ms window exceeds the bounce of a typical switch, yet adds no perceptible delay to a press.'
        : b.longest < 15000 ? `The longest bounce just measured was ${ms} ms. A 15 ms window covers it, yet adds no perceptible delay to a press.`
        : `The longest bounce just measured was ${ms} ms, longer than the 15 ms window. Some bounce may still be counted in the next step. The window must exceed the longest bounce: record this in the Mechatronics Log.`; }] });
  add({ id: 'a2', code: counting(15), codeLabel: 'The counting code on the Teensy',  task: 1, title: 'Count 10 presses again', mode: 'COUNT', deb: 15, zero: true,
    body: ['The same switch, with the 15 ms filter on.'],
    widget: { type: 'counter', target: 10, expectExact: true }, need: (S, P) => P.notes.a2 === 10 || P.res.a2 === true, log: 'Activity 2, 15 ms debounce', result: (S, P) => `${P.notes.a2} counted for 10 presses` });
  add({ id: 'a2how', task: 1, title: 'Debounce filter operation', mode: 'IDLE', widget: { type: 'debanim' },
    list: ['Any change in the raw reading restarts a timer.', 'The library samples without blocking: it times with `millis()`, not `delay()`, so the rest of `loop()` keeps running.', 'Only a reading that holds for the full 15 ms becomes the new state.', 'The count increments only on a confirmed open-to-closed transition.'] });
  add({ id: 't1log', task: 1, title: 'Mechatronics Log entry', mode: 'IDLE',
    body: ['Explain the discrepancy between the two counts: the observed symptom and its root cause.'],
    widget: { type: 'note', key: 'rca', placeholder: 'Root cause analysis' }, need: (S, P) => (P.notes.rca || '').trim().length > 30, log: 'Root cause analysis', result: (S, P) => P.notes.rca });
  add({ id: 't1done', task: 1, title: 'Task 1 complete', mode: 'IDLE', widget: { type: 'summary', task: 1 }, cta: 'Start Task 2' });
})();
