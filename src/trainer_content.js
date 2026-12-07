// ME2110 Mechatronics Trainer: the training tasks as data.
// Tasks 0 to 2 run step by step in the Trainer. Tasks 3 and 4 are assigned here and built in the
// Logic Sandbox pages. Scaffolding fades: Task 0 shows everything, Task 1 moves from given code to a
// guided edit to hand-written code, Task 2 ends with requirements only, and Tasks 3 and 4 are open.
//
// Inline markup in text: `code`, **bold**, [[learnId|link text]] opens a Learn entry.
// Step fields:
//   level      'guided' | 'coached' | 'independent'
//   fig        [{ key, cap, page }]  figures from the Teensy Mechatronics Manual (trainer/figures)
//   explain    paragraphs              demo: Learn entry id whose live demo is embedded
//   learn      Learn entry ids         do: numbered instructions     observe: what to notice
//   sketch     file in trainer/sketches (without .ino)                sketchNote: text under it
//   checks     [{ id, text, auto }]    auto: a monitor rule in trainer.js; without auto, ticked by hand
//   panel      special interactive panel: 'trials' | 'bounce' | 'smooth' | 'hold' | 'encoder' | 'simcheck'
//   record     [{ id, label, kind: 'text' | 'number' }] entries kept for the Mechatronics Log
//   hints      revealed one at a time  trouble: troubleshooting list (collapsed)
'use strict';
(function () {
  const TC = window.TrainerContent = {};

  TC.levels = {
    guided: { label: 'Guided', desc: 'Every step shown: wiring, code and what to look for.' },
    coached: { label: 'Coached', desc: 'The goal and a starting point. Hints on request.' },
    independent: { label: 'Independent', desc: 'Requirements and checks only.' },
  };

  TC.tasks = [
    // ================================================================== TASK 0
    {
      id: 't0', num: 0, title: 'Kit check', level: 'guided',
      sum: 'Wire each part of the mechatronics kit, watch it respond, and confirm it works before any robot code is written. A part that fails here is a hardware problem, not a code problem.',
      outcome: 'Every input reports, every output moves, and any faulty part is found and replaced before design work depends on it.',
      steps: [
        {
          id: 't0-board', title: 'Know the driver board', level: 'guided',
          goal: 'Identify every connector and switch on the driver board before wiring anything.',
          fig: [{ key: 'board', cap: 'Driver board connections. Inputs in green, outputs in orange, power in gray.', page: 3 }],
          explain: [
            'The Teensy 4.1 plugs into the center of the driver board. Screw terminals around the edge take the wires from switches, sensors, motors and solenoids. Each terminal block has a number, and the rest of this training refers to them by number.',
            '**Inputs** (left and right, green): #1 track circuit, #7 encoder, #8 SPI port (four extra switches), #9 ultrasonic, #11 analog (two extra switches), #12 potentiometer, #13 LIDAR.',
            '**Outputs** (orange): #4 motors M1 and M2, #6 MOSFET outputs DO1 to DO4 for solenoids and pneumatic valves.',
            '**Power**: #2 is the 12 V input, #3 the DPST main power switch, #5 the Teensy 5 V supply switch.',
          ],
          learn: ['robot'],
          do: [
            'Find connectors #1 to #13 on the real board. Match each one to the figure.',
            'Find the DPST main power switch (#3) and the 5 V supply switch (#5).',
            'Find the status LED groups near the power input. Step 13 uses them for troubleshooting.',
          ],
          checks: [
            { id: 'c1', text: 'Every connector on the board matched to the figure' },
            { id: 'c2', text: 'Main power switch (#3) and 5 V switch (#5) located' },
          ],
        },
        {
          id: 't0-power', title: 'Power and USB safety', level: 'guided',
          goal: 'Learn the switch positions that protect the Teensy, and follow them every time.',
          fig: [{ key: 'power', cap: 'Main power switch #3 and Teensy supply switch #5.', page: 9 }],
          warn: 'Turn the DPST main power switch (#3) OFF before connecting or disconnecting any wire, including the USB cable. Whenever USB is plugged in, the 5 V switch (#5) must be in USB POWER (PROGRAM). The EXT POWER position with USB connected back-feeds voltage into the Teensy and can destroy it.',
          explain: [
            'The Teensy takes power from USB while code uploads and while the computer watches it. The driver board takes power from one 6 A, 12 V supply. Switch #3 cuts both board supplies at once.',
            'Switch #5 picks where the Teensy gets 5 V: **USB POWER (PROGRAM)** while plugged into a computer, **EXT POWER (AUTONOMOUS RUN)** on the track with no USB cable.',
          ],
          do: [
            'Set #3 to OFF. Set #5 to USB POWER (PROGRAM).',
            'Connect the 12 V supply to #2. Leave #3 OFF for now.',
            'Plug the USB cable into the Teensy and the computer.',
          ],
          checks: [
            { id: 'c1', text: '#3 OFF before any wire or cable moves' },
            { id: 'c2', text: '#5 in USB POWER (PROGRAM) while USB is plugged in' },
            { id: 'c3', text: '12 V supply connected to #2' },
          ],
        },
        {
          id: 't0-upload', title: 'Upload the Kit Check sketch', level: 'guided',
          goal: 'Get the Kit Check sketch running on the Teensy and connect it to this Trainer.',
          explain: [
            'The Kit Check sketch reports every input the moment it changes and runs each output in turn. Outputs run only while the track circuit is closed, because the sketch turns on [[competitionMode|competition mode]]. The same rule protects every robot in competition.',
            'The Trainer reads what the sketch prints. Chrome or Edge on a computer can connect to the Teensy directly. In any other browser, copy the Arduino IDE Serial Monitor text and paste it into the Trainer instead.',
          ],
          learn: ['competitionMode', 'debounceInputs', 'telemetry', 'serial'],
          do: [
            'In the Arduino IDE, select **Tools > Board > Teensy > Teensy 4.1** and the Teensy port under **Tools > Port**.',
            'Copy the sketch below into a new sketch and press **Upload**.',
            'Close the Arduino IDE Serial Monitor. Only one program can hold the port.',
            'Press **Connect Teensy** at the top of the Trainer and pick the Teensy.',
          ],
          sketch: 'T0_Kit_Check',
          sketchNote: 'Upload once. The same sketch serves every check in Task 0.',
          observe: ['The Teensy panel shows `KIT CHECK v1`, then one line for each switch and a sensor line every 200 ms.'],
          checks: [
            { id: 'run', text: 'Kit Check sketch running (KIT CHECK v1 received)', auto: 'kit' },
          ],
          trouble: [
            'Upload fails but Verify works: select the Teensy port under **Tools > Port** again. It changes each time the Teensy is unplugged.',
            'An error about the library instance: create a new sketch, not a new tab in an open sketch.',
            '`me2110.h: No such file`: install the me2110 library (**Sketch > Include Library > Add .ZIP Library**).',
            'Connect Teensy lists nothing: use Chrome or Edge, close the Serial Monitor, and replug the USB cable.',
          ],
        },
        {
          id: 't0-track', title: 'Track circuit (#1)', level: 'guided',
          goal: 'Confirm the track circuit reads closed and open. It is the start signal and the kill switch.',
          fig: [{ key: 'board', cap: 'The track circuit is connector #1, bottom left: GND and D37.', page: 3 }],
          explain: [
            'On the competition track, banana plugs connect connector #1 to the track. The track closes this circuit for the 40 s match and opens it to stop every robot. In code, `robot.trackCircuit()` (the same as `readButton(1)`) reads 1 while closed.',
            'With competition mode on, the library holds every motor and MOSFET output off while the circuit is open, whatever the sketch commands.',
          ],
          demo: 'trackCircuit', learn: ['trackCircuit', 'competitionMode'],
          do: [
            'Turn #3 OFF. Connect the banana plug leads to #1.',
            'Turn #3 ON. Touch the two banana plugs together, hold for a second, then separate them.',
          ],
          observe: ['`SW1 CLOSED` when the plugs touch, `SW1 OPEN` when they separate.'],
          checks: [{ id: 'sw1', text: 'Track circuit seen closed, then open', auto: 'sw:1' }],
          trouble: ['No change: check both wires in #1 and that the screw terminals clamp bare wire, not insulation.'],
        },
        {
          id: 't0-sw23', title: 'Switches 2 and 3 (#7)', level: 'guided',
          goal: 'Confirm two limit switches on the encoder port.',
          fig: [{ key: 'switch23', cap: 'Two switches on the encoder port (#7): readButton(2) on ENCA, readButton(3) on ENCB, both to GND.', page: 29 }],
          explain: [
            'Each switch input idles HIGH through a pull-up resistor. A closed switch connects the pin to GND, and `robot.readButton(n)` returns 1. For the long-arm and roller switches, solder the leads to **COM** and **NO** so the switch reads 1 when pressed.',
            'Switches 2 and 3 share pins with the encoder. Use them only on a robot that has no encoder.',
          ],
          demo: 'readButton', learn: ['readButton'],
          do: [
            'Turn #3 OFF. Wire switch 2 between ENCA and GND, and switch 3 between ENCB and GND.',
            'Turn #3 ON. Press and release each switch, holding each press for about half a second.',
          ],
          observe: ['`SW2 CLOSED` and `SW2 OPEN`, then the same for SW3. The ENC count also moves, because these are the encoder pins.'],
          checks: [
            { id: 'sw2', text: 'Switch 2 seen closed, then open', auto: 'sw:2' },
            { id: 'sw3', text: 'Switch 3 seen closed, then open', auto: 'sw:3' },
          ],
          trouble: [
            'Reads CLOSED while untouched: the leads are on COM and NC. Move one to NO.',
            'Never changes: check the GND wire and that both leads are soldered.',
          ],
        },
        {
          id: 't0-sw47', title: 'Switches 4 to 7 (#8)', level: 'guided',
          goal: 'Confirm four switches on the SPI port.',
          fig: [{ key: 'switch47', cap: 'Four switches on the SPI port (#8), sharing GND from the encoder port: SCK1 is switch 4, MOSI1 switch 5, MISO1 switch 6, CS1 switch 7.', page: 29 }],
          explain: ['The SPI port takes four more switches. The encoder still works with these wired, so this is the usual place for limit switches. Task 1 uses switch 4.'],
          do: ['Turn #3 OFF. Wire switches 4 to 7 as in the figure.', 'Turn #3 ON. Press and release each switch.'],
          checks: [
            { id: 'sw4', text: 'Switch 4 seen closed, then open', auto: 'sw:4' },
            { id: 'sw5', text: 'Switch 5 seen closed, then open', auto: 'sw:5' },
            { id: 'sw6', text: 'Switch 6 seen closed, then open', auto: 'sw:6' },
            { id: 'sw7', text: 'Switch 7 seen closed, then open', auto: 'sw:7' },
          ],
        },
        {
          id: 't0-sw89', title: 'Switches 8 and 9 (#11)', level: 'guided',
          goal: 'Confirm the two switches on the analog port.',
          fig: [{ key: 'switch89', cap: 'Two switches on the analog port (#11): A0 is switch 8, A1 is switch 9.', page: 30 }],
          explain: ['Use the analog port for switches when both the encoder and the SPI port are already in use.'],
          do: ['Turn #3 OFF. Wire switches 8 and 9 as in the figure.', 'Turn #3 ON. Press and release each switch.'],
          checks: [
            { id: 'sw8', text: 'Switch 8 seen closed, then open', auto: 'sw:8' },
            { id: 'sw9', text: 'Switch 9 seen closed, then open', auto: 'sw:9' },
          ],
        },
        {
          id: 't0-pot', title: 'Potentiometer (#12)', level: 'guided',
          goal: 'Confirm the potentiometer reads across its full travel.',
          fig: [{ key: 'pot', cap: '5 kΩ rotary potentiometer on connector #12, straight across: GND to GND, wiper to A2, 3.3 V to 3.3 V.', page: 32 }],
          explain: ['The potentiometer divides 3.3 V according to the knob angle. `robot.readPOT()` returns 0 to 1023 across about 300° of travel. Record the reading at each end: a robot that measures an angle with it needs this calibration.'],
          demo: 'readPOT', learn: ['readPOT', 'map'],
          do: ['Turn #3 OFF. Wire the potentiometer as in the figure.', 'Turn #3 ON. Turn the knob slowly from one end to the other and back.'],
          observe: ['The POT value in each sensor line follows the knob, near 0 at one end and near 1023 at the other.'],
          checks: [
            { id: 'lo', text: 'Reading near 0 at one end (40 or less)', auto: 'pot:lo' },
            { id: 'hi', text: 'Reading near 1023 at the other end (980 or more)', auto: 'pot:hi' },
          ],
          record: [{ id: 'range', label: 'Readings at the two ends of travel', kind: 'text' }],
          trouble: ['Stuck near 0 or 1023: the wiper is not on A2. The middle pin of the potentiometer is the wiper.', 'Jumps around: a loose screw terminal.'],
        },
        {
          id: 't0-enc', title: 'Encoder (#7)', level: 'guided',
          goal: 'Confirm the encoder counts both ways, and measure counts per turn.',
          fig: [{ key: 'encoder', cap: 'Rotary encoder on connector #7: GND in the middle, ENCA and ENCB on either side.', page: 34 }],
          explain: [
            'The quadrature encoder turns shaft rotation into pulses on two channels. The library counts them in the background with interrupts on D2 and D3, which is why every encoder sketch attaches `encHandler` in `setup()`.',
            'Counts per turn vary between encoders. Measure it once now, since a robot that measures distance with the encoder needs it.',
          ],
          demo: 'encoderCount', learn: ['doEncoder', 'encoderCount', 'encoderDir'],
          do: [
            'Turn #3 OFF. Remove switches 2 and 3 from #7 and wire the encoder as in the figure.',
            'Turn #3 ON. Turn the shaft slowly one way, then the other.',
            'Mark the shaft, turn exactly one full turn, and note the change in ENC.',
          ],
          observe: ['ENC counts up one way and down the other.'],
          checks: [
            { id: 'up', text: 'Count rises by 24 or more', auto: 'enc:up' },
            { id: 'down', text: 'Count falls by 24 or more', auto: 'enc:down' },
          ],
          record: [{ id: 'cpt', label: 'Counts per full turn', kind: 'number' }],
          trouble: ['Counts only one way or jitters by 1: one channel is loose. Check ENCA and ENCB.'],
        },
        {
          id: 't0-us', title: 'Ultrasonic sensor (#9)', level: 'guided',
          goal: 'Confirm the ultrasonic sensor measures distance in centimeters.',
          fig: [{ key: 'ultrasonic', cap: 'RCWL-1601 ultrasonic sensor on connector #9. 3.3 V is usually labeled Vcc on the sensor.', page: 35 }],
          explain: ['The sensor sends a sound pulse and times the echo. `robot.readUltrasonic()` returns centimeters, about 2 to 400, or -1 when no echo returns. The sensor needs 12 V on the board: #3 must be ON.'],
          demo: 'readUltrasonic', learn: ['readUltrasonic'],
          do: ['Turn #3 OFF. Wire the sensor as in the figure.', 'Turn #3 ON. Point the sensor at a wall, then move a hand from about 5 cm to 60 cm away.'],
          observe: ['US follows the hand. Soft or angled targets sometimes return -1.'],
          checks: [
            { id: 'near', text: 'A reading under 15 cm', auto: 'us:near' },
            { id: 'far', text: 'A reading over 50 cm', auto: 'us:far' },
          ],
          trouble: ['Always -1: TRIG and ECHO swapped, or #3 OFF. Check LED group 2, position 3, and fuse F9 (Step 13).'],
        },
        {
          id: 't0-lidar', title: 'LIDAR (#13)', level: 'guided',
          goal: 'Confirm the VL53L0X LIDAR measures distance in millimeters.',
          fig: [{ key: 'lidar', cap: 'VL53L0X LIDAR on connector #13 (I²C): 3.3 V, SDA, SCL, and any GND.', page: 31 }],
          explain: ['The LIDAR times reflected infrared light. `robot.readLIDAR()` returns millimeters, about 30 to 1000. It returns **8190** when nothing reflects within range and **-1** when the sensor fails to start or a read times out.'],
          demo: 'readLIDAR', learn: ['readLIDAR'],
          do: ['Turn #3 OFF. Wire the LIDAR as in the figure.', 'Turn #3 ON, then press the Teensy reset button so the sensor starts with power on.', 'Move a hand from about 5 cm to 50 cm in front of the sensor.'],
          observe: ['LIDAR follows the hand in millimeters. With nothing in front, it reads 8190.'],
          checks: [
            { id: 'near', text: 'A reading under 120 mm', auto: 'lidar:near' },
            { id: 'far', text: 'A reading over 400 mm', auto: 'lidar:far' },
          ],
          trouble: ['Always -1: SDA and SCL swapped, or the board was off when the Teensy started. Turn #3 ON and press reset.'],
        },
        {
          id: 't0-motors', title: 'Motors (#4)', level: 'guided',
          goal: 'Confirm both motor outputs drive a motor forward and in reverse.',
          fig: [{ key: 'motors', cap: 'Large and small DC motors from the kit.', page: 36 }, { key: 'board', cap: 'Motor outputs M1 and M2 are connector #4, top left.', page: 3 }],
          explain: [
            '`robot.moveMotor(motor, direction, speed)` sets motor 1 or 2, direction 1 forward or 2 reverse, at a speed from 0 to 255. Swapping the two motor leads reverses the direction.',
            'The Kit Check sketch runs each output for 1.5 s in turn: M1 forward, M1 reverse, M2 forward, M2 reverse, then DO1 to DO4. Outputs run only while the track circuit is closed.',
          ],
          demo: 'moveMotor', learn: ['moveMotor', 'competitionMode'],
          do: [
            'Turn #3 OFF. Connect a motor to M1. Hold it or clamp it so it cannot roll away.',
            'Turn #3 ON. Close the track circuit: touch and hold the banana plugs together, or clip them with a jumper.',
            'Watch the cycle. Move the motor to M2 and repeat. Test the second motor on both outputs.',
            'Open the track circuit and confirm every output stops at once.',
          ],
          observe: ['`OUT M1 FWD`, `OUT M1 REV` and the rest appear in turn. With the track open, each line ends in `(held off: track open)`.', 'The motor activity LEDs next to the outputs light with each motor.'],
          checks: [
            { id: 'gate', text: 'Outputs commanded with the track closed', auto: 'out:run' },
            { id: 'm1', text: 'M1 drives a motor forward and in reverse' },
            { id: 'm2', text: 'M2 drives a motor forward and in reverse' },
            { id: 'both', text: 'Both motors run on both outputs' },
            { id: 'stop', text: 'Opening the track stops every output at once' },
          ],
          trouble: [
            'No motion: #3 ON and power at #2? LED group 1, position 2 shows motor power. Check fuse F2, then F5 for M1 or F6 for M2.',
            'Weak or slow: the 12 V supply is overloaded, or the motor is stalled against something.',
          ],
        },
        {
          id: 't0-dout', title: 'Solenoids and MOSFET outputs (#6)', level: 'guided',
          goal: 'Confirm all four MOSFET outputs switch 12 V to a solenoid.',
          fig: [{ key: 'solenoids', cap: 'Small and large solenoids.', page: 39 }, { key: 'board', cap: 'MOSFET outputs DO1 to DO4 are connector #6, right side, + and - for each.', page: 3 }],
          explain: ['`robot.digital(n, 1)` switches 12 V to DO n. Solenoids and pneumatic valves are on or off, nothing between. The large solenoid can pull more weakly than the small one unless the linkage starts the plunger less than halfway out.'],
          demo: 'digital', learn: ['digital'],
          do: ['Turn #3 OFF. Connect a solenoid to DO1 (+ and -).', 'Turn #3 ON and close the track circuit. The solenoid pulls during the DO1 phase.', 'Move the solenoid to DO2, DO3 and DO4 in turn. Repeat with the second solenoid.'],
          checks: [
            { id: 'd1', text: 'DO1 pulls a solenoid' }, { id: 'd2', text: 'DO2 pulls a solenoid' },
            { id: 'd3', text: 'DO3 pulls a solenoid' }, { id: 'd4', text: 'DO4 pulls a solenoid' },
            { id: 'both', text: 'Both solenoids work' },
          ],
          trouble: ['No pull on any output: LED group 3, position 1 shows the 5 V MOSFET gate supply. Check fuse F8.'],
        },
        {
          id: 't0-pneu', title: 'Pneumatics', level: 'guided',
          goal: 'Confirm both valves hold pressure and cycle a cylinder.',
          fig: [{ key: 'pneumatic', cap: 'Pump, tank, valve and cylinder connections. 4 mm tube from the pump, 6 mm tube after the tank.', page: 41 }],
          warn: 'Wear safety glasses. Clamp the cylinder away from hands, faces and anything fragile before pressurizing.',
          explain: ['A pneumatic valve is an on or off switch for air. With power on its coil, air flows from port 1 to port 2 and the cylinder extends. With power off, the spring returns the cylinder and the air vents. The needle valve sets how fast air flows, like a dimmer.'],
          do: [
            'With the track closed, connect each valve to a DO output and listen for a soft click during its phase. Then disconnect the valves.',
            'Connect pump, tank, valves and cylinders with the 4 mm and 6 mm tubing and the tee, as in the figure.',
            'Pressurize the tank. Confirm both valves hold pressure with no hiss.',
            'Reconnect the valves to DO outputs and close the track circuit.',
          ],
          checks: [
            { id: 'click', text: 'Both valves click when switched' },
            { id: 'hold', text: 'Both valves hold pressure' },
            { id: 'cycle', text: 'Cylinders extend and retract with their valves' },
          ],
        },
        {
          id: 't0-done', title: 'Status LEDs, fuses and wrap-up', level: 'guided',
          goal: 'Learn the board diagnostics and record the kit results.',
          fig: [{ key: 'leds', cap: 'Status LED groups 0 to 3.', page: 43 }, { key: 'fuses', cap: 'Fuse locations F1 to F10.', page: 43 }],
          explain: [
            'With #3 ON, the status LEDs show each supply. A dark LED points to its fuse: group 1 positions 1 to 4 are F1, F2, F5 and F6, group 2 position 3 is F9 (ultrasonic, LIDAR, potentiometer), group 3 position 1 is F8 (MOSFET gates) and position 2 is F7 (encoder).',
            'When a part fails: check the wiring, test it again with the Kit Check sketch, then swap in a known-good part from the TAs. A good part that still fails points to the board.',
          ],
          do: ['Turn #3 ON and confirm every status LED lights.', 'Report any part that failed to a TA for replacement.', 'Press **Copy log notes** below and paste the results into the Mechatronics Log.'],
          checks: [
            { id: 'leds', text: 'All status LEDs lit with #3 ON' },
            { id: 'bad', text: 'Failed parts reported and replaced (or none failed)' },
          ],
          record: [{ id: 'notes', label: 'Parts replaced, and anything unexpected', kind: 'text' }],
        },
      ],
    },

    // ================================================================== TASK 1
    {
      id: 't1', num: 1, title: 'Switches and bounce', level: 'coached',
      sum: 'Count switch presses, catch the contact bounce that inflates the count, measure how long it lasts, and filter it out: first with the library, then by hand.',
      outcome: 'Every press counts exactly once, and the debounce window comes from a measurement instead of a guess.',
      steps: [
        {
          id: 't1-count', title: 'Count presses, no debouncing', level: 'guided',
          goal: 'Find out whether one press of a switch reads as one press.',
          fig: [{ key: 'switch47', cap: 'Switch 4 on SCK1 of the SPI port (#8), with GND from the encoder port.', page: 29 }],
          explain: [
            'The sketch counts **rising edges**: the pass through `loop()` where the reading goes from 0 to 1. Counting the level instead would add 1 on every pass while the switch is held, thousands per second.',
            'Before pressing anything, predict: will 10 presses read as 10?',
          ],
          learn: ['edge', 'readButton'],
          do: [
            'Keep switch 4 wired from Task 0. Upload the sketch below and press **Connect Teensy**.',
            'Type a number of presses in the trial box and press **Start trial**.',
            'Press and release switch 4 that many times, then press **Finish trial**.',
            'Run at least three trials. Try slow presses, fast taps and a firm slap.',
          ],
          sketch: 'T1A_Count_No_Debounce',
          panel: 'trials', trialMode: 'observe', expectHeader: 'TASK1 COUNT debounce=0',
          observe: ['The counted number rarely matches. Each extra count is a bounce: the contacts touched, separated and touched again within a few milliseconds.'],
          record: [{ id: 'cause', label: 'Root cause of the difference', kind: 'text' }],
          checks: [{ id: 'trials', text: 'Three trials recorded', auto: 'trials:3' }],
        },
        {
          id: 't1-measure', title: 'Measure the bounce', level: 'guided',
          goal: 'Measure how long switch 4 bounces, and choose a debounce window from the data.',
          explain: [
            'The Teensy reads a switch in about a microsecond, fast enough to time each flip of the contacts. This sketch waits for the reading to change, times every flip until the contacts hold still for 20 ms, and prints the result.',
            'The debounce window must be longer than the longest bounce, with margin. Too short lets bounce through. Too long delays every press and ignores quick taps.',
          ],
          demo: 'debounce', learn: ['debounce', 'debounceInputs'],
          do: [
            'Upload the sketch below. The Trainer reconnects on its own after an upload.',
            'Press and release switch 4 at least 10 times, mixing slow presses and firm taps.',
            'Read the bounce times below. The Trainer suggests a window: twice the longest bounce, rounded up to 5 ms.',
          ],
          sketch: 'T1B_Measure_Bounce',
          sketchNote: 'This tool blocks inside a while loop on purpose, to time the flips. Robot code must never block like this.',
          panel: 'bounce',
          checks: [
            { id: 'n', text: 'Ten or more bounce events measured', auto: 'bounce:10' },
            { id: 'w', text: 'Debounce window chosen', auto: 'bounce:window' },
          ],
          record: [{ id: 'why', label: 'Why this window, and what a longer one would cost', kind: 'text' }],
        },
        {
          id: 't1-lib', title: 'Debounce with the library', level: 'coached',
          goal: 'Add one line to the Step 1 counter so every press counts once.',
          explain: [
            '`robot.debounceInputs(ms)` filters every `readButton()` call. A new reading counts only after it holds steady for the window. The window below comes from Step 2.',
            'Compare the sketch with Step 1. The only change is the `debounceInputs()` line in `setup()`.',
          ],
          learn: ['debounceInputs'],
          do: ['Upload the sketch below.', 'Run three trials. Each press must count exactly once.', 'If a trial misses, look at the bounce data again and adjust the window.'],
          sketch: 'T1C_Count_Library_Debounce', useWindow: true,
          panel: 'trials', trialMode: 'match', expectHeader: 'TASK1 COUNT debounce=',
          checks: [{ id: 'trials', text: 'Three trials in a row with every press counted once', auto: 'trials:match3' }],
          hints: ['A count still too high: the window is shorter than some bounces. Raise it by 5 ms.', 'Quick taps lost: the window is longer than the taps. Lower it, or tap more slowly and decide which the robot needs.'],
        },
        {
          id: 't1-hand', title: 'Debounce by hand', level: 'coached',
          goal: 'Write the debounce yourself, without `delay()`, so the method is understood and can be adapted.',
          explain: [
            'The library filter works on every input with one window. Robot code often needs different filtering per input, such as a long hold on the track circuit and a short one on a limit switch. That takes a hand-written debounce.',
            'The idea: remember when the raw reading last changed. Accept the reading only after it has held longer than the window. Never wait with `delay()`, because nothing else in `loop()` runs while it waits, and a robot that cannot see the track open cannot stop.',
          ],
          demo: 'debounce', learn: ['debounce', 'millis', 'timing'],
          do: [
            'Press **Open on the Code page** below. Complete the three TODO blocks there.',
            'Press **Check the Code page sketch**. The simulator presses switch 4 six times with contact bounce and checks the count.',
            'When the check passes, copy the sketch to the Arduino IDE, upload it and run three trials on the real switch.',
          ],
          sketch: 'T1D_Hand_Debounce_Start', useWindow: true, editOnCodePage: true,
          panel: 'simcheck', test: 'countPresses', testOpts: { noLibrary: true },
          trials: true, trialMode: 'match', expectHeader: 'TASK1 HAND',
          hints: [
            'TODO 1 is three lines: `if (raw != lastRaw) { lastRaw = raw; changedAt = millis(); }`',
            'TODO 2 compares two things: the time since the last change, and whether the reading differs from the accepted one. Both must be true.',
            'TODO 3 sits inside TODO 2, because a press is an accepted change to 1. A change to 0 is a release and does not count.',
          ],
          checks: [
            { id: 'sim', text: 'Simulator check passes', auto: 'sim' },
            { id: 'trials', text: 'Three trials in a row on the real switch, every press counted once', auto: 'trials:match3' },
          ],
          record: [{ id: 'diff', label: 'How the hand-written debounce differs from the library one', kind: 'text' }],
        },
      ],
    },

    // ================================================================== TASK 2
    {
      id: 't2', num: 2, title: 'Sensors, smoothing and control', level: 'coached',
      sum: 'Smooth a noisy distance reading with a moving average, see what the window costs in lag, use the smoothed reading to control a motor, then write a motor controller from requirements alone.',
      outcome: 'A filter chosen from measured noise and lag, and a motor that follows a sensor smoothly with safe stops.',
      steps: [
        {
          id: 't2-smooth', title: 'Raw and smoothed LIDAR', level: 'guided',
          goal: 'See sensor noise, and see what a moving average does to it.',
          fig: [{ key: 'lidar', cap: 'LIDAR on connector #13, as wired in Task 0.', page: 31 }],
          explain: [
            'Every sensor reading carries noise. A **moving average** keeps the last N readings and reports their mean. The sketch stores them in a **ring buffer**: an array with a slot index that wraps back to 0 after the last slot, so the newest reading always replaces the oldest.',
            'Failed reads (-1) and no target (8190) are skipped. Averaging them in would drag the result far from the truth.',
          ],
          demo: 'smooth', learn: ['smooth', 'readLIDAR'],
          do: ['Upload the sketch below and connect.', 'Hold a flat target, such as a notebook, still about 200 mm from the LIDAR for 5 s.', 'Then move it smoothly toward the sensor and away.'],
          sketch: 'T2A_LIDAR_Smoothing',
          panel: 'smooth',
          observe: ['With the target still, the raw trace jitters and the average barely moves. When the target moves, the average follows a little behind.'],
          checks: [{ id: 'data', text: 'Raw and average readings received', auto: 'smooth:data' }],
        },
        {
          id: 't2-window', title: 'Choose the window', level: 'coached',
          goal: 'Measure the tradeoff between noise and lag, and pick N for a robot.',
          explain: ['A longer window rejects more noise but responds more slowly. At one reading every 30 ms, N = 10 averages the last 0.3 s, and N = 30 the last 0.9 s. The right N depends on what the robot must react to.'],
          learn: ['smooth', 'hysteresis'],
          do: [
            'Change `N` in the sketch to 3, upload, and hold the target still for 5 s, then move it.',
            'Repeat with N = 10 and N = 30. The table fills in the spread for each N.',
            'Describe the lag for each N, and pick one for a robot that must stop 100 mm from a wall.',
          ],
          panel: 'smooth', smoothTable: true,
          checks: [{ id: 'three', text: 'Spread measured for N = 3, 10 and 30', auto: 'smooth:table' }],
          record: [{ id: 'pick', label: 'Chosen N and why', kind: 'text' }],
          hints: ['The spread is the standard deviation of the last 3 s of readings, with the target still. Smaller is steadier.', 'For lag, move the target quickly by about 100 mm and count how long the average takes to catch up.'],
        },
        {
          id: 't2-hold', title: 'Hold a distance', level: 'coached',
          goal: 'Use the smoothed reading to drive a motor, with stops for unsafe readings.',
          explain: [
            'The sketch compares the smoothed distance with a target of 300 mm. The difference is the **error**. Inside a dead band of 20 mm the motor stops. Outside it, the motor drives to close the gap, faster for a larger error. This is **proportional control**.',
            'Two safety stops come first: no good reading for 200 ms, or a target closer than 60 mm. A controller that drives on bad data is how robots break things.',
          ],
          learn: ['map', 'constrain', 'hysteresis', 'timeouts', 'moveMotor'],
          do: [
            'Connect a motor to M1. Upload the sketch below and close the track circuit.',
            'Move the target from 500 mm in to 50 mm and back out. Watch the motor direction and speed.',
            'Cover the LIDAR, then remove the target entirely. Confirm the motor stops both times.',
          ],
          sketch: 'T2C_LIDAR_Distance_Hold',
          panel: 'hold',
          checks: [
            { id: 'fwd', text: 'Drives forward when the target is far', auto: 'hold:fwd' },
            { id: 'rev', text: 'Reverses when the target is close', auto: 'hold:rev' },
            { id: 'band', text: 'Stops inside the dead band', auto: 'hold:band' },
            { id: 'safe', text: 'Stops with no target or a covered sensor' },
          ],
          record: [{ id: 'dead', label: 'What happens with DEADBAND set to 0? Why?', kind: 'text' }],
          hints: ['To see the dead band matter, set DEADBAND to 0, upload, and hold the target near 300 mm.'],
        },
        {
          id: 't2-enc', title: 'Drive a motor with the encoder', level: 'independent',
          goal: 'Write a controller from requirements alone.',
          explain: ['The encoder replaces the LIDAR as the input. Treat the encoder count as a knob position: turning it one way drives the motor forward, the other way in reverse, and a band around zero stops it.'],
          requirements: [
            'Motor 1 is stopped while the encoder count is within a home band around 0 (choose the band, about 6 counts).',
            'A positive count beyond the band drives Motor 1 forward. A negative count drives it in reverse.',
            'Speed grows with the size of the count, from about 60 at the edge of the band to 255 at three turns (use the counts per turn from Task 0).',
            'Competition mode on, so the track circuit can stop the motor. No `delay()`.',
            'Print `COUNT <count> SPEED <speed>` every 100 ms, with speed negative in reverse. The Trainer reads this line.',
          ],
          learn: ['encoderCount', 'map', 'constrain', 'moveMotor', 'timing'],
          do: [
            'Press **Open on the Code page** for a starting sketch with the encoder set up.',
            'Write the controller. Press **Check the Code page sketch** to test it in the simulator.',
            'Upload to the Teensy, close the track circuit, and turn the encoder through the full range.',
          ],
          sketch: 'T2D_Encoder_Motor_Start', editOnCodePage: true, hideSketch: true,
          panel: 'simcheck', test: 'encoderMotor', alsoPanel: 'encoder',
          checks: [
            { id: 'sim', text: 'Simulator check passes', auto: 'sim' },
            { id: 'hw', text: 'On the Teensy: stops at home, forward and reverse with speed growing', auto: 'enc:ctl' },
          ],
          record: [{ id: 'notes', label: 'Home band and full-speed count chosen, and why', kind: 'text' }],
        },
      ],
    },

    // ================================================================== TASK 3
    {
      id: 't3', num: 3, title: 'Staged outputs with a kill switch', level: 'independent', sandbox: true,
      sum: 'Turn on four outputs one at a time as the potentiometer turns, stop everything the instant the track circuit opens, and time out after 10 s. Build and test it in the Logic Sandbox, then on the kit.',
      outcome: 'A responsive, non-blocking sketch with a kill switch and a timeout.',
      brief: {
        hardware: ['Potentiometer on #12.', 'Track circuit on #1: the banana plugs act as the enable and kill switch.', 'Two solenoids and two pneumatic valves on DO1 to DO4.'],
        requirements: [
          '**Enable:** the system is active only while the track circuit is closed. Debounce the track circuit: the plugs are very noisy on the competition track.',
          '**Staged outputs:** divide the potentiometer range (0 to 1023) into four thresholds. Passing each one turns on the next output and keeps the earlier ones on: DO1, then DO1 and DO2, and so on.',
          '**Kill switch:** opening the track circuit turns every output off immediately, whatever the potentiometer says. Nothing turns back on until the circuit closes again.',
          '**Timeout:** after 10 s of continuous activation, return all outputs to their state before the activation began and wait for a new activation cycle.',
          'Use `millis()` for the timeout, never `delay()`, so the kill switch stays responsive.',
        ],
        deliverables: ['A well-commented sketch.', 'Methods: how the functionality was tested, with evidence of root cause analysis for anything that failed.', 'Analysis: evidence for the conclusions and the corrective or preventive actions taken.'],
        tips: ['Draw the states first. **State Builder** can generate the sketch from the diagram.', 'Run **Stress tests** on the Analysis page. Contact bounce and a track dropout test exactly the failures this task is about.', 'With a Teensy connected, the Analysis page shows the real robot on the same timeline.'],
        learn: ['statemachine', 'timing', 'timeouts', 'debounce', 'hysteresis', 'readPOT', 'digital', 'competitionMode'],
        open: [{ label: 'Open the State Builder', page: 'builder' }, { label: 'Open the Code page', page: 'code' }],
      },
    },

    // ================================================================== TASK 4
    {
      id: 't4', num: 4, title: 'Competition-ready state machine', level: 'independent', sandbox: true,
      sum: 'Design a finite state machine for a real competition use, and prove with a shakedown test that it can never get the robot disqualified.',
      outcome: 'A state machine that starts on the track, runs 40 s, stops instantly when the track opens, and runs again after any number of matches.',
      brief: {
        hardware: ['Required: the activation circuit (track circuit, #1).', 'At least two more parts: switches, potentiometer, encoder, ultrasonic, LIDAR, motors, solenoids or pneumatic valves.'],
        requirements: [
          '**Must not activate** unless the activation circuit is closed. Debounce it or average it. A single check such as `if (track == 1)` results in disqualification, because of noise on the track.',
          '**Must activate** when the circuit closes, and do something for at least 40 s while it stays closed, even if only blinking an output.',
          '**Must deactivate immediately** whenever the circuit opens. No `delay()` and no other blocking code.',
          '**Must reactivate** and run normally again, many times, after being interrupted or after a full 40 s run followed by at least 3 minutes idle.',
          'At least three states, defined with `enum`, handled with `switch`. Every enum state has a case. Conditions based on time, sensor inputs or analog inputs.',
        ],
        shakedown: [
          'Plug in the Teensy and every part in use. Connect the activation circuit to a competition track.',
          'Wait at least 3 minutes before activating the track.',
          'Activate for a full 40 s run. Record the behavior and any deviation.',
          'Wait at least 3 minutes.',
          'Activate for a second full 40 s run. Record the behavior.',
          'Activate a final time and cancel the run partway (or pull the activation plugs, not the power). All motion must stop. LEDs may stay lit only to show an error.',
        ],
        deliverables: ['Enumerated state definitions: each state, its conditions and its purpose.', 'State behaviors: what each output does in each state.', 'State diagram with transitions labeled by their conditions.', 'Connections: a diagram or photo of all wiring.', 'Shakedown observations for every attempt, with a final complete run.', 'A well-commented sketch using `enum` and `switch`.'],
        tips: ['Rehearse the shakedown in the sandbox first: **Stress tests** include a second match without a reset and a track dropout.', 'Log every state change to the Serial Monitor, or turn on telemetry and watch the state on the Analysis page with the Teensy connected.', 'State Builder generates `enum` and `switch` code from a diagram and keeps every output set on every pass.'],
        learn: ['statemachine', 'parallel', 'timeouts', 'competitionMode', 'trackCircuit', 'debounce', 'watch'],
        open: [{ label: 'Open the State Builder', page: 'builder' }, { label: 'Open the Code page', page: 'code' }],
        checklist: true,
      },
    },
  ];
})();
