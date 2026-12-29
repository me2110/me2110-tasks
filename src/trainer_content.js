// ME2110 Mechatronics Trainer: the training tasks as data.
// Follows the Canvas Mechatronics Training Task pages (December 2026 export): Task Prep (Task 0 here)
// and Tasks 1 to 4. Tasks 0 to 2 run step by step in the Trainer. Tasks 3 and 4 are assigned here and
// built in the Logic Sandbox pages. Scaffolding fades from Guided to Coached to Independent.
// Steps marked optional are Trainer extensions beyond the Canvas activities; they do not count toward progress.
//
// Inline markup in text: `code`, **bold**, [[learnId|link text]] opens a Learn entry.
// Step fields:
//   level      'guided' | 'coached' | 'independent'      optional: true for Trainer extensions
//   fig        [{ key, cap, page }]  figures from the Teensy Mechatronics Manual (trainer/figures)
//   explain    paragraphs              demo: Learn entry id whose live demo is embedded
//   learn      Learn entry ids         do: numbered instructions     observe: what to notice
//   sketch     file in trainer/sketches (without .ino)                sketchNote: text under it
//   snippet    { title, code }         a short code block to copy
//   checks     [{ id, text, auto }]    auto: a monitor rule in trainer.js; without auto, ticked by hand
//   panel      special interactive panel: 'trials' | 'bounce' | 'us' | 'simcheck'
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

  // Canvas: Mechatronics Training Task Submission Requirements
  TC.submission = {
    intro: 'There are four Mechatronics Training Tasks. Submit evidence of the training to the assignment in the lab instructor\'s Canvas site for the lab section. Record progress in the **Mechatronics Log** format (Mechatronics Log.docx on Canvas).',
    items: [
      'A Mechatronics Training Log in the Canvas format.',
      'A video. One video showing all tasks is expected. Separate videos per task are also accepted.',
      'A contribution statement.',
      'A copy of the final code (the .ino file) for each task.',
    ],
    video: [
      'The video clearly shows the Teensy working for each task, then shows the code that ran it with a spoken explanation of how it works.',
      'Every student in the team (group A and group B) takes part in the video for another teammate\'s task. A recorded Zoom or Teams call works well.',
      'Example sequence: everyone joins a recorded call. Student 1 films the kit running Task 1. Student 2 shares the code and explains it step by step. Student 1 sets up Task 2 off camera while Student 3 takes over for the code, and so on through every task.',
      'Teams recordings land in a OneDrive folder called Recordings as .mp4 files. Upload the video files to the Canvas submission with the contribution statement and code in one PDF.',
      'To put code in the PDF: open the .ino in VS Code, paste into a Word document with formatting kept (the syntax colors carry over), and export the contribution statement and code together as one PDF.',
    ],
  };
  TC.rca = {
    text: 'When something takes several attempts, log the failed attempts too, with a **root cause analysis**: not just what went wrong, but what caused it.',
    bad: 'The ultrasonic sensor did not work, so we asked the TA for a different sensor, which also didn\'t work. So we asked for another one, which worked.',
    good: 'The provided ultrasonic sensor displayed no change in results when varying input distances were used. Upon inspection, the cause was found to be a loose connection at the ground wire terminal.',
  };

  TC.tasks = [
    // ================================================================== TASK 0 (Canvas: Mechatronics Task Prep)
    {
      id: 't0', num: 0, title: 'Teensy board familiarization', level: 'guided',
      sum: 'Install the software, then wire each part of the mechatronics kit, watch it respond, and confirm it works before any robot code is written. A part that fails here is a hardware problem, not a code problem.',
      outcome: 'Every input reports, every output moves, and any faulty part is found and replaced before design work depends on it.',
      steps: [
        {
          id: 't0-board', title: 'Know the driver board', level: 'guided',
          goal: 'Identify every connector and switch on the driver board before wiring anything.',
          fig: [{ key: 'board', cap: 'Driver board connections. Inputs in green, outputs in orange, power in gray.', page: 3 }],
          explain: [
            'The Teensy 4.1 plugs into the center of the driver board. Screw terminals around the edge take the wires from switches, sensors, motors and solenoids. Each terminal block has a number, and the rest of this training refers to them by number.',
            '**Inputs** (green): #1 track input, #7 encoder, #8 SPI port, #9 ultrasonic, #11 analog (A0, A1), #12 potentiometer, #13 LIDAR. With the encoder and SPI pins used as switches, the board reads **9 inputs** in all.',
            '**Outputs** (orange): #4 motors M1 and M2, #6 MOSFET digital outputs DO1 to DO4 for solenoids and pneumatic valves.',
            '**Power**: #2 is the 12 V input, and the #3 Power Switch turns the board on and off. Switch #5 is disconnected and does nothing.',
          ],
          learn: ['robot'],
          do: ['Find connectors #1 to #13 on the real board. Match each one to the figure.', 'Find the #3 Power Switch.'],
          checks: [
            { id: 'c1', text: 'Every connector on the board matched to the figure' },
            { id: 'c2', text: '#3 Power Switch located' },
          ],
        },
        {
          id: 't0-power', title: 'Power and USB safety', level: 'guided',
          goal: 'Learn the switch positions that protect the Teensy, and follow them every time.',
          fig: [{ key: 'power', cap: '#3 Power Switch. Switch #5 is disconnected and not used.', page: 9 }],
          warn: 'Never connect or disconnect any wire with the #3 Power Switch ON. That includes motors, solenoids, valves and the USB cable.',
          explain: [
            'The Teensy takes power from USB while code uploads and while the computer watches it. The driver board takes power from one 6 A, 12 V supply. The #3 Power Switch cuts both board supplies at once.',
            'Switch #5 is disconnected on these boards and does nothing. The manual still describes USB POWER and EXT POWER positions: ignore them.',
            'Sensors and outputs need 12 V on the board. With the #3 Power Switch OFF, the ultrasonic sensor, LIDAR, motors and MOSFET outputs do nothing.',
          ],
          do: ['Set the #3 Power Switch to OFF.', 'Connect the 12 V supply to #2. Leave the #3 Power Switch OFF for now.', 'Plug the USB cable into the Teensy and the computer.'],
          checks: [
            { id: 'c1', text: '#3 Power Switch OFF before any wire or cable moves' },
            { id: 'c3', text: '12 V supply connected to #2' },
          ],
        },
        {
          id: 't0-install', title: 'Install the software', level: 'guided',
          goal: 'Install the Arduino IDE, Teensy board support and the two libraries the kit needs.',
          explain: [
            'The me2110 library runs the driver board. The **vl53l0x** library is a dependency for the LIDAR and must be installed too. Both come as .zip files from the Canvas Mechatronics Task Prep page.',
          ],
          do: [
            'Download and install the Arduino IDE from arduino.cc.',
            'In **File > Preferences** (macOS: **Arduino IDE > Settings**), paste `https://www.pjrc.com/teensy/package_teensy_index.json` into **Additional Boards Manager URLs**.',
            'In **Tools > Board > Boards Manager**, search for Teensy and install **Teensy (for Arduino IDE 2.x.x)** by Paul Stoffregen.',
            'Windows: **Sketch > Include Library > Add .ZIP Library**, select `me2110.zip`. Repeat for `vl53l0x.zip`.',
            'macOS: unzip both files. Copy the two folders (`me2110` and `vl53l0x-arduino-master`) into **Documents/Arduino/libraries** (create `libraries` if it is missing, with that exact capitalization). Restart the IDE.',
            'Check **Sketch > Include Library**: both **me2110** and **VL53L0X** appear in the list.',
          ],
          checks: [
            { id: 'ide', text: 'Arduino IDE and Teensy board support installed' },
            { id: 'lib', text: 'me2110 and VL53L0X both listed under Sketch > Include Library' },
          ],
          trouble: [
            'A library is missing from the list: the folder pasted into libraries must hold the .h and .cpp files directly. Unzipping sometimes adds an extra wrapper folder. Move the inner folder up one level.',
            'The Arduino IDE will not open: delete the hidden `.arduinoIDE` folder in the home folder (type the path into the file explorer). If it still fails, reinstall the IDE and Teensyduino.',
          ],
        },
        {
          id: 't0-upload', title: 'Upload the Actuator and Inputs test', level: 'guided',
          goal: 'Get the ME2110 Actuator and Inputs test sketch running, and connect it to the Trainer.',
          explain: [
            'This sketch prints a line whenever any of the 9 inputs changes, and every second it turns all outputs on or off, reversing the motors each cycle. It turns on [[competitionMode|competition mode]], so the outputs only run while the track input (#1) is closed. It also debounces every input with a 15 ms window.',
            'The Trainer reads what the sketch prints. Chrome or Edge on a computer can connect to the Teensy directly. In any other browser, copy the Arduino IDE Serial Monitor text and paste it into the Trainer.',
          ],
          learn: ['competitionMode', 'debounceInputs', 'serial'],
          do: [
            'Select **Tools > Board > Teensy > Teensy 4.1**, and the Teensy under **Tools > Port**.',
            'Copy the sketch below into a new sketch and press **Upload**.',
            'Close the Arduino IDE Serial Monitor. Only one program can hold the port.',
            'Press **Connect Teensy** at the top of the Trainer and pick the Teensy.',
          ],
          sketch: 'ME2110_Actuator_and_Inputs',
          sketchNote: 'The course test sketch, unchanged. The input and output steps all use it.',
          checks: [{ id: 'run', text: 'Actuator and Inputs test running', auto: 'kit:act' }],
          trouble: [
            'Upload fails but Verify works: select the Teensy port under **Tools > Port** again. It must be reselected every time the Teensy is unplugged.',
            'An error about the library instance: create a new sketch, not a new tab in an open sketch.',
            'Connect Teensy lists nothing: use Chrome or Edge, close the Serial Monitor, and replug the USB cable.',
          ],
        },
        {
          id: 't0-track', title: 'Track input (#1)', level: 'guided',
          goal: 'Confirm Input 1, the track input. It is the start signal and the kill switch.',
          fig: [{ key: 'board', cap: 'The track input is connector #1, bottom left: GND and D37.', page: 3 }],
          explain: [
            'On the competition track, banana plugs connect #1 to the track, which closes this circuit for the 40 s match and opens it to stop every robot. `robot.readButton(1)` (the same as `robot.trackCircuit()`) reads 1 while closed.',
            'Wire switches with **COM** to the input and **NO** to GND, so a press reads 1. A closed switch connects the input to GND, and the library reports it as 1.',
          ],
          demo: 'readButton', learn: ['readButton', 'trackCircuit'],
          do: ['Turn the #3 Power Switch OFF. Connect the pushbutton to #1: COM to D37, NO to GND.', 'Turn the #3 Power Switch ON. Press and release the button.'],
          observe: ['`DI1 ON` when pressed, `DI1 OFF` when released.'],
          checks: [{ id: 'sw1', text: 'Input 1 seen on, then off', auto: 'sw:1' }],
          trouble: ['No change: check both wires in #1 and that the screw terminals clamp bare wire, not insulation.', 'Reads ON while untouched: the lead is on NC. Move it to NO.'],
        },
        {
          id: 't0-sw23', title: 'Inputs 2 and 3 (#7)', level: 'guided',
          goal: 'Confirm the two inputs on the encoder port.',
          fig: [{ key: 'switch23', cap: 'Two switches on the encoder port (#7): readButton(2) on ENCA, readButton(3) on ENCB, both to GND.', page: 29 }],
          explain: ['Inputs 2 and 3 share pins with the encoder. Use them as switches only on a robot without an encoder.'],
          do: ['Turn the #3 Power Switch OFF. Move the switch to ENCA and GND, then to ENCB and GND.', 'Turn the #3 Power Switch ON each time and press and release the switch.'],
          checks: [
            { id: 'sw2', text: 'Input 2 seen on, then off', auto: 'sw:2' },
            { id: 'sw3', text: 'Input 3 seen on, then off', auto: 'sw:3' },
          ],
        },
        {
          id: 't0-sw47', title: 'Inputs 4 to 7 (#8)', level: 'guided',
          goal: 'Confirm the four inputs on the SPI port.',
          fig: [{ key: 'switch47', cap: 'Four switches on the SPI port (#8), sharing GND from the encoder port: SCK1 is input 4, MOSI1 input 5, MISO1 input 6, CS1 input 7.', page: 29 }],
          explain: ['The SPI port takes four switches while the encoder stays usable, so it is the usual place for limit switches.'],
          do: ['Turn the #3 Power Switch OFF. Wire a switch to each SPI pin and GND in turn.', 'Turn the #3 Power Switch ON. Press and release the switch on each input.'],
          checks: [
            { id: 'sw4', text: 'Input 4 seen on, then off', auto: 'sw:4' },
            { id: 'sw5', text: 'Input 5 seen on, then off', auto: 'sw:5' },
            { id: 'sw6', text: 'Input 6 seen on, then off', auto: 'sw:6' },
            { id: 'sw7', text: 'Input 7 seen on, then off', auto: 'sw:7' },
          ],
        },
        {
          id: 't0-sw89', title: 'Inputs 8 and 9 (#11), and all three switches', level: 'guided',
          goal: 'Confirm the last two inputs and every switch in the kit.',
          fig: [{ key: 'switch89', cap: 'Two switches on the analog port (#11): A0 is input 8, A1 is input 9.', page: 30 }],
          explain: [
            'The analog port takes two more switches when both the encoder and the SPI port are in use.',
            'The kit has three switches: the **pushbutton**, the **roller** limit switch and the **long arm** limit switch. The pushbutton has two wires. The roller and long arm switches are single-pole, double-throw: solder their leads to COM and NO.',
          ],
          do: ['Turn the #3 Power Switch OFF. Wire switches to A0 and A1 with GND.', 'Turn the #3 Power Switch ON. Press and release each one.', 'Test the roller and long arm switches the same way on any input.'],
          checks: [
            { id: 'sw8', text: 'Input 8 seen on, then off', auto: 'sw:8' },
            { id: 'sw9', text: 'Input 9 seen on, then off', auto: 'sw:9' },
            { id: 'three', text: 'Pushbutton, roller and long arm switches all work' },
          ],
        },
        {
          id: 't0-lidar', title: 'LIDAR (#13)', level: 'guided',
          goal: 'Confirm the VL53L0X LIDAR measures distance.',
          fig: [{ key: 'lidar', cap: 'VL53L0X LIDAR on connector #13 (I²C): 3.3 V, SDA, SCL, and any GND.', page: 31 }],
          explain: ['The LIDAR times reflected infrared light and returns millimeters, about 30 to 1000. `robot.readLIDAR()` returns **8190** when nothing reflects within range and **-1** when the sensor fails to start or a read times out. It needs 12 V on the board: with the #3 Power Switch OFF it does not work.'],
          demo: 'readLIDAR', learn: ['readLIDAR'],
          do: ['Turn the #3 Power Switch OFF. Wire the LIDAR as in the figure.', 'Turn the #3 Power Switch ON. Upload the LIDAR test below and connect.', 'Move a hand from about 5 cm to 50 cm in front of the sensor.'],
          sketch: 'ME2110_LIDAR_Test',
          observe: ['The scan finds a device at 0x29, then distances print in mm.'],
          checks: [
            { id: 'found', text: 'Sensor found at 0x29 on the I²C scan', auto: 'lidar:found' },
            { id: 'near', text: 'A reading under 120 mm', auto: 'lidar:near' },
            { id: 'far', text: 'A reading over 400 mm', auto: 'lidar:far' },
          ],
          trouble: ['No I²C devices found: check 3.3 V and GND at the sensor and the SDA and SCL wires. The sensor must have power when the Teensy starts: turn the #3 Power Switch ON, then power cycle the Teensy by unplugging the USB cable and plugging it back in. The Teensy has no reset button.', 'readLIDAR() returned -1: the board lost 12 V, or SDA and SCL are swapped.'],
        },
        {
          id: 't0-us', title: 'Ultrasonic sensor (#9)', level: 'guided',
          goal: 'Confirm the ultrasonic sensor measures distance in centimeters.',
          fig: [{ key: 'ultrasonic', cap: 'RCWL-1601 ultrasonic sensor on connector #9. 3.3 V is usually labeled Vcc on the sensor.', page: 35 }],
          explain: ['The sensor sends a sound pulse and times the echo. `robot.readUltrasonic()` returns centimeters, about 2 to 400, or -1 when no echo returns. It needs 12 V on the board.'],
          demo: 'readUltrasonic', learn: ['readUltrasonic'],
          do: ['Turn the #3 Power Switch OFF. Wire the sensor as in the figure.', 'Turn the #3 Power Switch ON. Upload the ultrasonic test below and connect.', 'Point the sensor at a wall, then move a hand from about 5 cm to 60 cm away.'],
          sketch: 'ME2110_Ultrasonic_Test',
          checks: [
            { id: 'near', text: 'A reading under 15 cm', auto: 'us:near' },
            { id: 'far', text: 'A reading over 50 cm', auto: 'us:far' },
          ],
          trouble: ['Always -1: TRIG and ECHO swapped, or the #3 Power Switch OFF. With the #3 Power Switch ON, check LED group 2 position 3 and fuse F9.'],
        },
        {
          id: 't0-enc', title: 'Encoder (#7)', level: 'guided',
          goal: 'Confirm the encoder counts both ways, and measure counts per turn.',
          fig: [{ key: 'encoder', cap: 'Rotary encoder on connector #7, with GND at the top.', page: 34 }],
          explain: [
            'The quadrature encoder turns shaft rotation into pulses on two channels. The library counts them in the background with interrupts on D2 and D3, which is why every encoder sketch attaches `encHandler` in `setup()`.',
            'Counts per turn vary between encoders. Measure it now: a robot that measures distance with the encoder needs it.',
          ],
          demo: 'encoderCount', learn: ['doEncoder', 'encoderCount', 'encoderDir'],
          do: ['Turn the #3 Power Switch OFF. Remove any switches from #7 and wire the encoder as in the figure (GND at the top).', 'Upload the encoder test below and connect.', 'Turn the shaft slowly one way, then the other. Mark the shaft and turn exactly one full turn.'],
          sketch: 'ME2110_Encoder_Test',
          checks: [
            { id: 'up', text: 'Count rises by 24 or more', auto: 'enc:up' },
            { id: 'down', text: 'Count falls by 24 or more', auto: 'enc:down' },
          ],
          record: [{ id: 'cpt', label: 'Counts per full turn', kind: 'number' }],
          trouble: ['Counts only one way or jitters by 1: one channel is loose. Check ENCA and ENCB.'],
        },
        {
          id: 't0-pot', title: 'Potentiometer (#12)', level: 'guided',
          goal: 'Confirm the potentiometer reads across its travel and record its actual range.',
          fig: [{ key: 'pot', cap: '5 kΩ rotary potentiometer on connector #12, straight across: GND to GND, wiper to A2, 3.3 V to 3.3 V.', page: 32 }],
          explain: ['The potentiometer divides 3.3 V according to the knob angle. `robot.readPOT()` ideally returns 0 to 1023 across about 300° of travel. Real kits often top out lower, some near 600. Record the reading at each end: a robot that measures an angle with it needs this calibration.'],
          demo: 'readPOT', learn: ['readPOT', 'map'],
          do: ['Turn the #3 Power Switch OFF. Wire the potentiometer as in the figure.', 'Upload the potentiometer test below and connect.', 'Turn the knob slowly from one end to the other and back.'],
          sketch: 'ME2110_Potentiometer_Test',
          checks: [
            { id: 'lo', text: 'Reading near 0 at one end (40 or less)', auto: 'pot:lo' },
            { id: 'hi', text: 'Reading at the other end recorded (500 or more. Some kits top out near 600.)', auto: 'pot:hi' },
          ],
          record: [{ id: 'range', label: 'Readings at the two ends of travel', kind: 'text' }],
          trouble: ['Stuck near 0 or 1023: the wiper is not on A2. The middle pin of the potentiometer is the wiper.'],
        },
        {
          id: 't0-motors', title: 'Motors (#4)', level: 'guided',
          goal: 'Confirm both motor outputs drive a motor forward and in reverse.',
          fig: [{ key: 'motors', cap: 'Large and small DC motors from the kit.', page: 36 }, { key: 'board', cap: 'Motor outputs M1 and M2 are connector #4, top left.', page: 3 }],
          explain: [
            '`robot.moveMotor(motor, direction, speed)` sets motor 1 or 2, direction 1 forward or 2 reverse, at a speed from 0 to 255.',
            'The Actuator and Inputs test runs both motors for 1 s, stops them for 1 s, and reverses them each cycle. Competition mode holds them off unless the track input (#1) is closed.',
          ],
          demo: 'moveMotor', learn: ['moveMotor', 'competitionMode'],
          do: [
            'Upload the Actuator and Inputs test again. Turn the #3 Power Switch OFF and connect a motor to M1.',
            'Turn the #3 Power Switch ON. Hold the pushbutton on #1 closed (or short the track input with a jumper).',
            'Confirm the motor runs forward and in reverse, and the motor LEDs light, blinking in reverse.',
            'Turn the #3 Power Switch OFF, move the motor to M2, turn the #3 Power Switch ON, and confirm it runs both ways.',
          ],
          sketch: 'ME2110_Actuator_and_Inputs',
          observe: ['`Outputs Active, Motor Direction 1`, then `Motor Direction 2` on the next cycle.'],
          checks: [
            { id: 'fwd', text: 'Outputs commanded forward with the track closed', auto: 'out:fwd' },
            { id: 'rev', text: 'Outputs commanded in reverse', auto: 'out:rev' },
            { id: 'm1', text: 'M1 runs the motor both ways, LEDs lit and blinking in reverse' },
            { id: 'm2', text: 'M2 runs the motor both ways' },
          ],
          trouble: ['No motion: is the #3 Power Switch ON and the track input closed? LED group 1 position 2 shows motor power. Check fuse F2, then F5 for M1 or F6 for M2.'],
        },
        {
          id: 't0-sol', title: 'Solenoids (#6)', level: 'guided',
          goal: 'Confirm both solenoids pull and release.',
          fig: [{ key: 'solenoids', cap: 'Small and large solenoids.', page: 39 }, { key: 'board', cap: 'MOSFET outputs DO1 to DO4 are connector #6, right side, + and - for each.', page: 3 }],
          explain: ['`robot.digital(n, 1)` switches 12 V to DO n through a MOSFET. The large solenoid can pull more weakly than the small one unless the linkage starts the plunger less than halfway out.'],
          demo: 'digital', learn: ['digital'],
          do: ['With the #3 Power Switch OFF, connect a solenoid to a digital output.', 'Turn the #3 Power Switch ON with the track input closed. Confirm it pulls and releases each second.', 'Turn the #3 Power Switch OFF and repeat with the other solenoid.'],
          checks: [{ id: 's1', text: 'First solenoid pulls and releases' }, { id: 's2', text: 'Second solenoid pulls and releases' }],
        },
        {
          id: 't0-out', title: 'Digital outputs (#6)', level: 'guided',
          goal: 'Confirm all four MOSFET outputs deliver 12 V.',
          warn: 'Do not connect or disconnect anything with the #3 Power Switch ON.',
          explain: ['Measure each output with a voltmeter while it is on. A solenoid also shows that an output switches, but it is not a definitive test: a solenoid appears to pull even when the output is below 12 V.'],
          do: ['Run the Actuator and Inputs test with the #3 Power Switch ON and the track input closed.', 'Measure DO1 to DO4 (+ to -) during the on second of each cycle.'],
          checks: [{ id: 'd1', text: 'DO1 delivers 12 V' }, { id: 'd2', text: 'DO2 delivers 12 V' }, { id: 'd3', text: 'DO3 delivers 12 V' }, { id: 'd4', text: 'DO4 delivers 12 V' }],
          trouble: ['No output on any DO: LED group 3 position 1 shows the 5 V MOSFET gate supply. Check fuse F8.'],
        },
        {
          id: 't0-pneu', title: 'Pneumatics', level: 'guided',
          goal: 'Confirm both valves switch, hold pressure and cycle the cylinders.',
          fig: [{ key: 'pneumatic', cap: 'Pump, tank, valve and cylinder connections. 4 mm tube from the pump, 6 mm tube after the tank.', page: 41 }],
          warn: 'Wear safety glasses. Secure the cylinders away from hands, faces and anything fragile before pressurizing. Connect and disconnect valves only with the #3 Power Switch OFF.',
          explain: ['A pneumatic valve is an on or off switch for air. With power on its coil, air flows from port 1 to port 2 and the cylinder extends. With power off, the spring returns the cylinder and the air vents.', 'A needle valve slows a cylinder, but it is risky: it vents air to create the proportional drop in pressure, so the tank empties sooner.', 'G threads on the tank, adapter, distributor, gauge and cylinders seal on a ring and take no tape. The 1/4 NPT ports on the valves take 2 to 3 turns of tape.'],
          do: [
            'With the #3 Power Switch OFF, connect both valves to DO1 and DO2 on #6.',
            'Turn the #3 Power Switch ON with the test running and the track input closed. Listen for a soft click or thunk from each valve.',
            'Assemble the tank, valves and cylinders as in the Pneumatics screens of Task 0. Fill to 100 psi and pull out the pump tube.',
            'Wait 2 minutes, then confirm the gauge drops less than 5 psi in the next 10 minutes. Then let the test run.',
          ],
          checks: [
            { id: 'click', text: 'Both valves click when switched' },
            { id: 'hold', text: 'The tank loses less than 5 psi in 10 minutes' },
            { id: 'cycle', text: 'Cylinders extend and retract on 1 s intervals' },
          ],
        },
        {
          id: 't0-done', title: 'Status LEDs, fuses and wrap-up', level: 'guided',
          goal: 'Learn the board diagnostics and record the results.',
          fig: [{ key: 'leds', cap: 'Status LED groups 0 to 3.', page: 43 }, { key: 'fuses', cap: 'Fuse locations F1 to F10.', page: 43 }],
          explain: [
            'With the #3 Power Switch ON, the status LEDs show each supply. A dark LED points to its fuse: group 1 positions 1 to 4 are F1, F2, F5 and F6, group 2 position 3 is F9 (ultrasonic, LIDAR, potentiometer), group 3 position 1 is F8 (MOSFET gates) and position 2 is F7 (encoder).',
            'When a part fails: check the wiring, test again with the test sketch, then swap in a known-good part from the TAs. A good part that still fails points to the board.',
          ],
          do: ['Turn the #3 Power Switch ON and confirm every status LED lights.', 'Report any failed part to a TA.', 'Press **Copy log notes** and paste the results into the Mechatronics Log.'],
          checks: [{ id: 'leds', text: 'All status LEDs lit with the #3 Power Switch ON' }, { id: 'bad', text: 'Failed parts reported and replaced (or none failed)' }],
          record: [{ id: 'notes', label: 'Parts replaced, and anything unexpected, with root cause', kind: 'text' }],
        },
      ],
    },

    // ================================================================== TASK 1
    {
      id: 't1', num: 1, title: 'Switch bounce and debouncing', level: 'coached',
      sum: 'Toggle an output and count presses, catch the contact bounce that inflates the count, measure it, and filter it out with the library debounce.',
      outcome: 'Every press counts exactly once, and the reason is understood.',
      steps: [
        {
          id: 't1-a1', title: 'Activity 1: LED toggle and counter', level: 'guided',
          goal: 'Find out whether one press of a switch reads as one press.',
          fig: [{ key: 'board', cap: 'The pushbutton goes on #1, the track input: COM to D37, NO to GND.', page: 3 }],
          explain: [
            'The sketch counts **rising edges**: the pass through `loop()` where the reading goes from 0 to 1. Each press toggles MOSFET output DO1 and adds 1 to the counter.',
            'Before pressing anything, predict: will 10 presses read as 10?',
          ],
          learn: ['edge', 'readButton'],
          do: [
            'Connect the pushbutton to #1: COM to D37, NO to GND.',
            'Optional: with the #3 Power Switch OFF, connect a solenoid or valve to DO1. It switches with each counted press. Never connect it with the #3 Power Switch ON.',
            'Upload the sketch below and connect.',
            'Type a number of presses in the trial box and press **Start trial**. Press and release the button that many times, then press **Finish trial**.',
            'Run at least three trials. Try slow presses, fast taps and a firm slap.',
          ],
          sketch: 'T1_Activity1_No_Debounce', sketchNote: 'The Canvas Activity 1 sketch, unchanged.',
          panel: 'trials', expectHeader: 'Button Toggle Exercise - NO DEBOUNCING',
          observe: ['The counter rarely matches the presses. Each extra count is a bounce: the contacts touched, separated and touched again within a few milliseconds.'],
          record: [{ id: 'cause', label: 'Root cause of the difference, and next steps toward a solution', kind: 'text' }],
          checks: [{ id: 'trials', text: 'Three trials recorded', auto: 'trials:3' }],
        },
        {
          id: 't1-measure', title: 'Measure the bounce', level: 'guided', optional: true,
          goal: 'See how long the button bounces, and whether a 15 ms window covers it.',
          explain: [
            'The Teensy reads an input in about a microsecond, fast enough to time each flip of the contacts. This sketch waits for the reading to change, times every flip until the contacts hold still for 20 ms, and prints the result.',
            'Activity 2 uses a 15 ms debounce window. The window must be longer than the longest bounce. Too short lets bounce through. Too long delays every press and ignores quick taps.',
          ],
          demo: 'debounce', learn: ['debounce', 'debounceInputs'],
          do: ['Upload the sketch below. The Trainer reconnects on its own after an upload.', 'Press and release the button on #1 at least 10 times, mixing slow presses and firm taps.', 'Compare the longest bounce with the 15 ms line on the chart.'],
          sketch: 'T1B_Measure_Bounce',
          sketchNote: 'This tool blocks inside a while loop on purpose, to time the flips. Robot code must never block like this.',
          panel: 'bounce',
          checks: [{ id: 'n', text: 'Ten or more bounce events measured', auto: 'bounce:10' }],
          record: [{ id: 'why', label: 'Is 15 ms enough for this button? What would a longer window cost?', kind: 'text' }],
        },
        {
          id: 't1-a2', title: 'Activity 2: debounced output toggle', level: 'coached',
          goal: 'Add the library debounce so every press counts once.',
          explain: [
            '`robot.debounceInputs(15);` in `setup()` filters every input, including the track input. A new reading counts only after it holds steady for 15 ms. See Input Debouncing in the Mechatronics Manual (page 20).',
            'How it works: the library notices any change in the raw reading and restarts a timer. It keeps watching instead of acting at once, using `millis()` rather than a blocking `delay()`, so the rest of `loop()` keeps running. Only after the reading holds for the full window does the steady state change. The sketch still toggles only on a confirmed rising edge, never on release.',
          ],
          learn: ['debounceInputs', 'debounce', 'edge'],
          do: [
            'Start from the Activity 1 sketch and add `robot.debounceInputs(15);` inside `setup()`. The sketch below has the line added.',
            'Upload it with the pushbutton still on #1. Run three trials. Each press must toggle DO1 once and count once.',
            'If a trial misses, find the root cause before changing anything.',
          ],
          sketch: 'T1_Activity2_Debounced', sketchNote: 'Activity 1 plus the `debounceInputs(15)` line. The first printed line names the version.',
          panel: 'trials', expectHeader: 'Button Toggle Exercise - DEBOUNCED',
          checks: [{ id: 'trials', text: 'Three trials in a row with every press counted once', auto: 'trials:match3' }],
          hints: ['A count still too high: some bounces last longer than 15 ms, or the wiring is intermittent. Check the screw terminals before changing the window.', 'Quick taps lost: a tap shorter than 15 ms is filtered as noise. Decide which the robot needs.'],
          record: [{ id: 'obs', label: 'Observations and root cause analysis', kind: 'text' }],
        },
        {
          id: 't1-hand', title: 'Going further: debounce by hand', level: 'coached', optional: true,
          goal: 'Write the debounce without the library, to understand what it does.',
          explain: [
            'The library filter applies one window to every input. Robot code sometimes needs different filtering per input, such as a long hold on the track input and a short one on a limit switch. That takes a hand-written debounce.',
            'The idea: remember when the raw reading last changed. Accept the reading only after it has held longer than the window. Never wait with `delay()`: nothing else in `loop()` runs while it waits, and a robot that cannot see the track open cannot stop.',
          ],
          demo: 'debounce', learn: ['debounce', 'millis', 'timing'],
          do: [
            'Press **Open on the Code page**. Complete the three TODO blocks there.',
            'Press **Check the Code page sketch**. The simulator presses the button six times with contact bounce and checks the count.',
            'When the check passes, upload to the Teensy and run three trials.',
          ],
          sketch: 'T1D_Hand_Debounce_Start', editOnCodePage: true,
          panel: 'simcheck', test: 'countPresses', testOpts: { noLibrary: true },
          trials: true, expectHeader: 'Button Toggle Exercise - HAND',
          hints: [
            'TODO 1 is three lines: `if (raw != lastRaw) { lastRaw = raw; changedAt = millis(); }`',
            'TODO 2 compares two things: the time since the last change, and whether the reading differs from the accepted one. Both must be true.',
            'TODO 3 sits inside TODO 2, because a press is an accepted change to 1. A change to 0 is a release and does not count.',
          ],
          checks: [
            { id: 'sim', text: 'Simulator check passes', auto: 'sim' },
            { id: 'trials', text: 'Three trials in a row on the real button, every press counted once', auto: 'trials:match3' },
          ],
        },
      ],
    },

    // ================================================================== TASK 2
    {
      id: 't2', num: 2, title: 'Sensor filtering and motor control', level: 'coached',
      sum: 'Run an ultrasonic sensor through a moving average, drive a motor from the filtered reading with safety stops, then rework the sketch so an encoder controls the motor.',
      outcome: 'Filtered sensor input, proportional motor control with safe stops, and an encoder-driven motor controller.',
      steps: [
        {
          id: 't2-start', title: 'Starting point: the ultrasonic sketch', level: 'guided',
          goal: 'Run the ultrasonic motor control sketch and see what filtering, trend detection and safety stops do.',
          fig: [{ key: 'ultrasonic', cap: 'Ultrasonic sensor on connector #9.', page: 35 }, { key: 'board', cap: 'Motor 1 on #4. Indicator outputs on DO1 (forward) and DO2 (backward), #6.', page: 3 }],
          explain: [
            'The sketch waits for each new ultrasonic reading (`robot.ultrasonicReady()`, about every 60 ms) and keeps a rolling average of the last 5 readings in a **ring buffer**: an array whose index wraps back to 0 after the last slot (`readIndex = (readIndex + 1) % numReadings`), so the newest reading overwrites the oldest.',
            'It compares the average with the average from 5 readings earlier to detect a **trend**. Changes smaller than a 2 cm dead band keep the previous direction, which stops the twitching. An approaching object drives Motor 1 backward, a retreating one forward, with speed mapped from distance: closer is faster. DO1 shows forward, DO2 backward.',
            'Safety: an average under 10 cm latches a stop that releases only above 15 cm (**hysteresis**), with both indicators blinking. Four missed echoes in a row also stop the motor. A single missed echo is normal and is ignored.',
            '**Low speeds:** PWM switches the motor on and off rapidly. At a low speed command the motor is on for a smaller share of each cycle, so average voltage, current and torque all drop. The motor is not weaker, but it has less average torque to overcome friction, gear losses and load. A robot that runs fine at 80 % can stall or refuse to start at 20 %.',
          ],
          demo: 'smooth', learn: ['smooth', 'hysteresis', 'readUltrasonic', 'ultrasonicReady', 'map', 'constrain', 'moveMotor'],
          do: [
            'Turn the #3 Power Switch OFF. Wire the ultrasonic sensor to #9, a motor to M1, and indicators (LEDs, solenoids or valves) to DO1 and DO2.',
            'Turn the #3 Power Switch ON, upload the sketch below and connect. Point the sensor at open space at least 1 m away.',
            'Move a flat target, such as a notebook, slowly toward the sensor and away. Hold it still, then bring it closer than 10 cm.',
            'Watch for the moments the behavior looks wrong. The Canvas page notes the sketch is not perfect.',
          ],
          sketch: 'T2_Ultrasonic_Motor_Control', sketchNote: 'The Canvas Task 2 starting sketch. It needs library v1.3.0.',
          panel: 'us',
          checks: [
            { id: 'data', text: 'Readings and averages received', auto: 'us2:data' },
            { id: 'fwd', text: 'Forward seen (target moving away)', auto: 'us2:fwd' },
            { id: 'back', text: 'Backward seen (target approaching)', auto: 'us2:back' },
            { id: 'close', text: 'Too-close safety stop seen', auto: 'us2:close' },
            { id: 'slow', text: 'Motor behavior at low speed commands observed' },
          ],
          record: [{ id: 'imperfect', label: 'What is not perfect about it, and the root cause', kind: 'text' }],
          trouble: [
            'Nothing prints after the header: `setup()` waits until it has 5 good readings. With the sensor unplugged, the #3 Power Switch OFF or nothing in range, it waits forever. Check the wiring and point the sensor at a wall.',
            'Frequent -1 readings: soft, angled or absorbent targets (foam, cloth, an angled wall) reflect sound poorly. The sensor also sees the closest object anywhere in a cone about 15° wide.',
            'Slow reactions: the ultrasonic sensor has a new measurement about every 60 ms, and averaging adds more delay. Other slow code in the same loop adds to it.',
          ],
          note: 'The VL53L0X LIDAR (`robot.readLIDAR()`) also works for this: millimeters, a much narrower beam, faster response, and no trouble with soft surfaces. The control logic carries over. Only the sensor calls (`robot.lidarReady()` and `robot.readLIDAR()`) and the threshold values change.',
        },
        {
          id: 't2-tune', title: 'Tune the filter', level: 'coached', optional: true,
          goal: 'Measure what the averaging window costs in lag, and what it buys in steadiness.',
          explain: ['A longer window rejects more noise but responds more slowly. The sensor has a new measurement about every 60 ms, so 5 readings span about 0.3 s and 20 span about 1.2 s. The starting sketch uses 5.'],
          learn: ['smooth', 'hysteresis'],
          do: [
            'Upload the starting sketch, where `numReadings` is 5, and pick **5** in the panel. Hold the target still for 5 s, then move it.',
            'Set `numReadings` to 20, upload, and pick **20**. Repeat with 40.',
            'Note the lag for each, and try a larger `trendDeadband` to see the direction settle.',
          ],
          panel: 'us', usTable: true,
          checks: [{ id: 'three', text: 'Spread measured for 5, 20 and 40 readings', auto: 'us2:table' }],
          record: [{ id: 'pick', label: 'Chosen window and dead band, and why', kind: 'text' }],
          hints: ['Spread is the standard deviation of 3 s of readings with the target still. Smaller is steadier.', 'For lag, move the target quickly by about 20 cm and watch how long the average takes to catch up.'],
        },
        {
          id: 't2-enc', title: 'Activity: encoder control of a motor', level: 'independent',
          goal: 'Rework the ultrasonic sketch so a rotary encoder controls the motor.',
          requirements: [
            'The encoder tracks position and direction. Clockwise rotation drives the motor forward with speed increasing as the count grows. Counterclockwise rotation drives it backward.',
            'Use the encoder interrupt handling, read the encoder count, and map the count to motor speed.',
            'Choose thresholds for the encoder range. The indicator outputs (DO1 forward, DO2 backward) still show the direction.',
            'A **home** position, a count near zero, stops the motor completely.',
            'Rotating the encoder gives smooth, proportional control.',
            'Trainer live check: print `COUNT <count> SPEED <speed>` about every 100 ms, with speed negative in reverse.',
          ],
          learn: ['encoderCount', 'encoderDir', 'doEncoder', 'map', 'constrain', 'moveMotor'],
          snippet: { title: 'Encoder boilerplate (required in every encoder sketch)', code: '#include <me2110.h>\nme2110 robot;\n\nvoid encHandler() {\n  robot.doEncoder();  // wrapper function\n}\n\nvoid setup() {\n  attachInterrupt(digitalPinToInterrupt(2), encHandler, CHANGE);  // encoder channel A (D2)\n  attachInterrupt(digitalPinToInterrupt(3), encHandler, CHANGE);  // encoder channel B (D3)\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  // main code here\n}\n' },
          explain: [
            '`robot.encoderCount()` returns the signed count. `robot.encoderDir()` returns 0 at first, then 1 or -1 for the most recent direction (which way depends on wiring). `robot.doEncoder()` is called only by the interrupt handler, never from `loop()`.',
          ],
          do: [
            'Check the encoder first with ME2110_Encoder_Test.ino (Task 0). The behavior can never be right with an encoder that does not count.',
            'Press **Open on the Code page** to start from the ultrasonic sketch. Rework it there.',
            'Press **Check the Code page sketch** to test it in the simulator.',
            'Upload to the Teensy and turn the encoder through its full range.',
          ],
          sketch: 'T2_Ultrasonic_Motor_Control', editOnCodePage: true, hideSketch: true,
          panel: 'simcheck', test: 'encoderMotor', alsoPanel: 'encoder',
          hints: [
            'Do not adapt the filtering code. The moving average exists to clean up a noisy distance sensor. The encoder gives a clean, exact count, and filtering it only slows the response.',
            'Remove the whole moving-average system: `numReadings`, `usReadings[]`, `readIndex`, `usTotal`, `usAverage`, the seeding while loop in `setup()`, and the ring-buffer update at the top of `loop()`.',
            'Remove the `robot.ultrasonicReady()` line and the no-echo timeout handling. The encoder count is always current, never times out and has no -1 error.',
            'Add the encoder boilerplate: the `encHandler()` wrapper and the two `attachInterrupt()` calls on D2 and D3.',
            'Replace `robot.readUltrasonic()` with `robot.encoderCount()`, and use `robot.encoderDir()` where the sketch checked `wasMovingCloser`.',
            'Re-tune the thresholds. Centimeters and counts are different scales: 10 cm means nothing to an encoder. Decide which count is home, and which counts mean full forward and full backward.',
          ],
          checks: [
            { id: 'sim', text: 'Simulator check passes', auto: 'sim' },
            { id: 'hw', text: 'On the Teensy: stops at home, forward and reverse with speed growing', auto: 'enc:ctl' },
          ],
          record: [{ id: 'notes', label: 'Home band and full-speed counts chosen, and why', kind: 'text' }],
        },
      ],
    },

    // ================================================================== TASK 3
    {
      id: 't3', num: 3, title: 'Timed outputs with a kill switch', level: 'independent', sandbox: true,
      sum: 'Turn on four outputs one at a time as the potentiometer turns, each with its own 10 s timer, and stop everything the instant the track input opens. Build and test it in the Logic Sandbox, then on the kit.',
      outcome: 'Four independent, non-blocking output timers with edge detection and a kill switch.',
      brief: {
        hardware: [
          'Connect everything with the #3 Power Switch OFF.',
          'Potentiometer on #12 (A2). `robot.readPOT()` returns 0 to 1023.',
          'Banana plugs on the track input, #1 (D37): the enable and kill switch. `robot.competitionMode(1);` makes this easy.',
          'Two solenoids on DO1 and DO2, two pneumatic valves on DO3 and DO4 (#6).',
        ],
        requirements: [
          '**Thresholds:** divide the potentiometer range into four thresholds, one per output (DO1 to DO4).',
          '**Rising edges:** while the track input is closed, the moment the pot crosses an output\'s threshold upward, that output turns on. DO1 at the first threshold, DO2 at the second while DO1\'s timer keeps running, and so on up to DO4.',
          '**Independent 10 s timers:** each output stays on for at most 10 s, then turns off. Each output tracks its own start time, so DO1 can time out long before DO4 turns on.',
          '**No re-trigger:** a timer does not reset until the pot goes back below that output\'s threshold.',
          '**Kill switch:** opening the track input turns every output off immediately, whatever the pot says. The system stays off until the plugs are shorted again. `competitionMode()` does this for the outputs. Ideally, a safety event also expires every timer, so nothing starts unexpectedly afterward.',
          'Use `millis()` for the timers, never `delay()`. Debounce the track input with `robot.debounceInputs(ms)` (manual, page 20): the connection is very noisy in competition.',
        ],
        deliverables: ['Teensy sketch: well commented.', 'Methods: functionality analyzed, with evidence of root cause analysis. Attach any separate code and reference it by file name.', 'Analysis: evidence for the conclusions, defense of the solution, and corrective or preventive actions taken.'],
        think: [
          'This is a logic exercise, not a programming exercise. One big if/else tree with nested timers gets stuck every semester.',
          'Treat it as **four independent systems** that share a potentiometer and a kill switch. DO1 has nothing to do with DO2 except reading the same pot.',
          'Get **one output** working completely first: on at its threshold, off after 10 s, off at once when the kill switch opens. Then that is 80 % of the assignment.',
          'Then copy and rename for DO2, DO3 and DO4, with their own thresholds. Each output gets its own state, its own timer and its own threshold, all running in parallel in `loop()`.',
          'Each output needs three things: is it ON (a `bool`), when did it turn on (an `unsigned long` from `millis()`), and its pot threshold (a `const int`).',
          'Each pass, ask three questions per output, in order: is the kill switch open (skip this with competition mode)? Is it ON and past 10 s? If so, turn it OFF. Is it OFF and the pot above its threshold, on a fresh crossing? If so, turn it ON and record the time.',
          'Detect edges, not levels. "On whenever the pot is above the threshold" re-triggers the timer every loop. Read the edge detection section of the Mechatronics Manual.',
          'Four levels of nested if statements mean it is time to reread this list. The outputs do not need to know about each other.',
        ],
        tips: ['Build one output in the **State Builder** as its own machine, then add three more machines side by side.', 'Run **Stress tests** on the Analysis page: contact bounce and a track dropout test exactly the failures this task is about.', 'With a Teensy connected, the Analysis page shows the real outputs on the same timeline.'],
        learn: ['edge', 'timing', 'parallel', 'timeouts', 'competitionMode', 'debounceInputs', 'readPOT', 'digital', 'statemachine'],
        open: [{ label: 'Open the State Builder', page: 'builder' }, { label: 'Open the Code page', page: 'code' }],
      },
    },

    // ================================================================== TASK 4
    {
      id: 't4', num: 4, title: 'Competition-ready controller', level: 'independent', sandbox: true,
      sum: 'Prepare the controller for Sprint 1: a robust code platform with state awareness, debounced inputs and safety features that resets itself between competition runs.',
      outcome: 'A controller that waits safely, runs 40 s, stops instantly when the track opens, and runs again after any number of matches.',
      warn: 'Only the #3 Power Switch needs to be ON for the robot to run on its own. Switch #5 is disconnected and does nothing. Practice on the track with no laptop connected to prepare for Sprint 1.',
      brief: {
        hardware: ['Required: the activation circuit (banana plugs on the track input, #1), which starts the mechanism and acts as the kill switch. While it is open, nothing may move.', 'At least two more parts. Inputs: switches, buttons, potentiometer, encoder, LIDAR, ultrasonic. Outputs: LEDs, DC motor, solenoids, pneumatic valves.'],
        requirements: [
          '**Must not activate** unless the activation circuit is closed. Debounce it or use a running average. A single check such as `if (bananaPlugs == 1)` results in disqualification, because of noise in the electronics.',
          '**Must activate** when the circuit closes, and do something for at least 40 s while it stays closed, even if only lighting or blinking an LED.',
          '**Must deactivate immediately** whenever the circuit opens. No `delay()` and no other blocking or non-state-aware code.',
          '**Must reactivate** and run completely normally many times, after being interrupted or after a full 40 s run followed by at least 3 minutes idle.',
          'At least three distinct states (for example WAITING, ACTIVE, RETRACTING, RESETTING). An `enum` with a `switch()` is suggested, but any logical structure works. Each state\'s conditions come from time, sensor inputs (for example LIDAR above 200 for no object found) or analog inputs, and each state has its own output behaviors.',
          'Safety features such as `robot.competitionMode()`, and inputs debounced with a window of about 15 ms.',
        ],
        shakedown: [
          'Plug in the controller and every part in use. Connect the activation banana plugs to a competition track in the classroom or IDEA lab.',
          'Wait at least 3 minutes before activating the track. The robot must not do anything unexpected.',
          'Activate for a full 40 s run. Record the behavior and any deviation.',
          'Wait at least 3 minutes.',
          'Activate for a second full 40 s run. Record the behavior.',
          'Activate a final time and cancel the run partway, or pull the activation plugs (not the power). All motion must stop. LEDs may stay lit only to show an error.',
        ],
        deliverables: ['Enumerated state definitions: each state, its conditions and its purpose.', 'State behaviors: what each output does in each state.', 'State diagram with transitions labeled by their conditions.', 'Connections: a diagram or photo of all wiring.', 'Shakedown observations for every attempt, with a final complete run.', 'A well-commented sketch implementing the state machine.'],
        tips: ['Rehearse the shakedown in the sandbox first: **Stress tests** include a second match without a reset and a track dropout.', 'Log every state change to the Serial Monitor or an SD card, or turn on telemetry and watch the state on the Analysis page with the Teensy connected.', 'Handle every enum state in the `switch()` so nothing is undefined. The State Builder generates `enum` and `switch` code from a diagram and sets every output on every pass.'],
        learn: ['statemachine', 'parallel', 'timeouts', 'competitionMode', 'trackCircuit', 'debounceInputs', 'watch'],
        open: [{ label: 'Open the State Builder', page: 'builder' }, { label: 'Open the Code page', page: 'code' }],
        checklist: true,
      },
    },
  ];
})();
