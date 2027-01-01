# Changelog

## Mechatronics Trainer v0.4 preview (December 2026)

- **Pneumatics in Task 0 is now six screens** on an interactive 3D model of the kit: the circuit and an exploded view with bill of materials numbers, ring or tape, a condition check of six parts, animated assembly, a leak check, and the valves under power. G (BSPP) threads seal on a ring and take no tape. The 1/4 NPT valve ports take tape. The needle valve text now warns that it vents air.
- The LIDAR kit test sketch matches the library example again: it now prints "The #3 Power Switch" in its wiring messages.
- The Valve view has an animated cutaway of the air flow. It cycles between output on (P to A) and output off (A to R, vented at port 3).
- The 3D model has the reflective finish and dark part outlines used on Mechanical concepts. Labels, section cuts and tubing colors are unchanged.
- Tubing in the 3D model keeps a 1 in minimum bend radius, like the real tubing. When zoomed in, labels for parts outside the view are hidden.
- Tank pressure: the text states that the course sets no limit, and that a fitting can fail above 100 psi.
- Pneumatic valves: a Hold button for DO1 and DO2 keeps one valve on for the leak check past the valves. Cycle starts and stops as before.
- Task 0 is now listed at about 90 minutes, with the pneumatic tools in What to have ready.
- The student Trainer has its own address: [me2110.martinjacobson.com/me2110-tasks](https://me2110.martinjacobson.com/me2110-tasks/), built to `index.html`. The demo link is unchanged. The two keep separate saved progress.
- The simulator follows me2110 library v1.3.0, as the Logic Sandbox and State Builder do: switches are filtered once per millisecond while a debounce window is set, `readUltrasonic()` and `readLIDAR()` return the latest finished measurement without waiting, and a repeated `competitionMode(true)` is ignored and reported. Learn pages match.
- `robot.ultrasonicReady()` and `robot.lidarReady()` are simulated: each is true once for every new measurement, a miss included. The simulator reports a check made in two places in one pass. New Learn page, and the Smoothing example uses the check.
- A switch closure that ends between two reads is reported for one debounce window, so a second `readButton()` of the same switch in one pass of `loop()` does not miss it.
- Learn pages for `watch()` and `telemetry()`: library v1.3.0 sends a watched number at most every 20 ms, with its latest value always following, and sends every change of a bool or enum. An output commanded from an interrupt is reported on the next library call from `loop()`. The `doEncoder()` page says to keep range sensor reads out of interrupt handlers.
- **Task 2 starting sketch acts once per new reading** with `robot.ultrasonicReady()`. Without it, library v1.3.0 repeats a missed echo on every pass of `loop()`, so one miss counted as four and stopped the motor. The Canvas copy needs the same edit. The average is now 5 readings instead of 20. Readings are about 60 ms apart, so 20 would span 1.2 s and delay the too-close stop. The Tune the filter step compares 5, 20 and 40. The line-by-line lesson and its ring buffer panel use 5 as well.
- Task 2 lesson, Part 4: `delay(60)` replaces `delay(50)`, so every pass gets a new reading. The trainer sketch reads the range sensors every 65 ms in BRIDGE mode for the same reason.
- State Builder: the debounce default is 15 ms, and a smoothed range sensor adds one reading per measurement, using the new check. Saved work keeps its own debounce window.
- Task 2 rebuilt around what Tasks 3 and 4 need. Part 5 is now "A timed output": a pot threshold, a rising edge and a non-blocking `millis()` timer on DO1, with a live threshold, edge and timer panel. It is one output of Task 3. The moving average is shown running with its ring buffer panel but is no longer typed (the Canvas sketch already contains it). "Reverse instead of stopping" is removed. 29 typed lines in all.
- Task 2 fades its scaffolding: four lines in Part 5 are described, not shown. A hint follows a wrong try, and "Show the line" appears after two.
- Encoder activity starts from the Part 4 distance-to-speed sketch the student typed, with new hints. The Canvas ultrasonic sketch can be loaded instead.
- Tasks 3 and 4 keep their assignments unchanged and gain a "Start here" block: an order to work in, a starting point, and a check. Task 3: open the Part 5 sketch or a one-output State Builder starter, "Check one output", then "Check all four outputs" (the check ramps the pot, finds each threshold, times each output, and tests re-trigger, re-arm and the kill switch). Task 4: a three-state starter diagram and "Check the requirements", which maps each requirement to simulator stress tests plus a 40 s match run, a state count and the safety features.
- Step counts ("7 of 39") beside the task name on every screen.
- Task 2: the live board is cropped to the region each part of the lesson uses, so the parts, pin labels and LEDs are readable.
- Add Teensy support and Install the two libraries show the Windows screenshots from the Mechatronics Manual (Fig. 3 and Fig. 6). No macOS screenshots yet.
- Wide windows (1100 px and up): a screen with a figure and something live (a reading, controls, code) splits into two columns. The figure stays in view on the left while the text, reading and controls scroll on the right.
- Save progress and Load progress, on the opening screen, the Task 0 and Task 1 summaries and the Tasks 3 and 4 page. Progress downloads as a JSON file and restores in any Chrome or Edge browser.
- Count 10 presses again: after two tries that do not count exactly 10, "Continue and log this count" appears with a note that the switch bounces longer than the window.
- LIDAR: the Teensy has no reset button, so the screen has a Restart the Teensy button (firmware RESTART command) and the troubleshooting text says to power cycle by unplugging USB.
- Review fixes. The Task 0 log recorded the potentiometer range as "1023 to 0" and the Task 1 log lost the bounce measurement, because both were cleared on leaving their screens. Both are now saved with the progress. The bounce chart drew at about half size and now fills the card. Measure the bounce needs 10 presses, as its text says (it accepted 5). Enable debouncing quotes the measured longest bounce and says so when it exceeds 15 ms. When the firmware watchdog turns the outputs off (for example, the tab was in the background), the Task 2 sketch sends its outputs again and the DO1 to DO4 buttons reset. The distance-to-speed panel shows the requested speed and notes when competition mode holds the motor off. Pin labels in the wiring figures sit on a white plate, so wires no longer show through "3.3V". The opening screen says Tasks 0 to 4.
- Firmware: RESTART command. The watchdog also resets the COUNT mode DO1 toggle. The bounce timer gives up after half a second on an input that never settles.
- Contact bounce is animated: a spring contact arm strikes the fixed contact and rebounds, while the ideal and real signals draw underneath at 1/50 speed with a transition counter (Replay, Pause, reduced motion). Measure the bounce adds a Most transitions stat.
- Potentiometer check accepts the measured range: it needs a reading near 0 and a top of 500 or more, and records both endpoints, since some kits top out near 600. A fail tip asks for a multimeter reading of the #12 3.3V pin. Task 1 opens with "Mechatronics is messy: does one press register as one count?"
- LIDAR and ultrasonic screens plot the last 10 seconds as a Logic Sandbox timeline row. Quiz questions wrap instead of clipping.
- Animation and concept-panel captions keep the height of their longest message, so the page no longer shifts as the text changes (pin functions, debounce, fail-safe, and the Task 2 PWM, mapping, ring buffer and encoder panels).
- Pin functions is now two screens, one per sensor, and the wiring figure itself shows power and data. Moving dashes run along 3.3V toward the sensor and along GND back to the board at all times. Ultrasonic (#9): a ping runs dashes along TRIG toward the sensor, then along ECHO toward the Teensy for the round trip to a target drawn beside the sensor, with a distance slider and the pulse width. Potentiometer (#12): the A2 wire stays still, the knob slider turns the knob in the figure and labels the wiper voltage.
- Task 0 switch sequence rebuilt around the track input. The pushbutton is drawn with three lugs (NO, COM in the center, NC). Students wire COM to GND and NO to D37, watch a live trace of the D37 voltage and `readButton(1)`, and classify the switch as momentary or latching; move D37 to NC and watch the trace invert; learn fail-safe (normally closed) wiring, where any broken wire or switch reads as actuated and stops the robot, with a table and a check question; replace the switch with the banana plugs to see that the track supplies only a closed circuit; then classify all three kit switches by action and contacts. The input-by-input screens for inputs 2 to 9 are gone.

- Text rewritten throughout Tasks 0 to 2 for a university engineering audience: precise terms (pull-up, active-low, duty cycle, quadrature, ring buffer, modulo, standard deviation), shorter and more direct sentences, fewer simplifications. Pin colors are introduced as function codes; sensor lead colors are irrelevant and the PCB silkscreen decides.

- The pushbutton in the wiring figures is drawn as the kit part: plunger on top and two solder lugs underneath, wired at the lugs. On the track figure it sits upright with the wires coming around from below; beside a side connector it turns so the lugs face the connector, with readButton(n) labels beside it.

- Task 0 has a short wiring lesson before the first wiring figure: tap the pins of #9 and #12 to learn what red (power), black (ground), green (digital signal) and purple (analog signal) mean; close and open a switch to see the loop it makes between a signal pin and GND; then three quick questions.

- The speed picture in Task 2 Part 1 has a **Try a speed** slider, as on the Learn page: it drives motor 1 on both boards and shows the share of each cycle and the average voltage from the 12 V supply. **Back to the sketch** returns control to the code.

- Task 2 measures the student's own hardware at two points. After "Slow it down", a slider takes over motor 1 to find the speed where it starts turning and the speed where it stops. After "One ping every 50 ms", 100 readings of a still target give the ultrasonic sensor's spread and standard deviation, and what a 20-reading average should achieve. Both go into the Task 2 log notes.
- Code entry works like the Logic Sandbox editor: the sketch is one editor with the Sandbox's autocomplete, parameter hints and auto-indent. In Task 2 the new line opens in place in the sketch, highlighted, with the cursor on it; Enter checks it, and only that line can change. The encoder activity uses the same editor.

- Switch #5 (USB POWER / EXT POWER) is disconnected on current boards. Task 0 now says it does nothing, the Task 4 brief no longer asks for it, and the board drawing reads #5 NOT USED.

- State Builder: switch and track conditions add **just closed (rising edge)** and **just opened (falling edge)**, true for one pass of loop() when the switch changes. Same change as the Logic Sandbox.

- Task 2 concept pictures beside the board, drawn live from the running sketch:
  - speed as a share of each cycle, with the average (Part 1)
  - the lines that are running light up in the sketch (all parts)
  - competition mode between what the sketch asks and what the motor gets (Part 3)
  - distance to speed on the map() line, with the current reading as a dot (Part 4)
  - raw readings against the moving average over the last 8 seconds (Parts 4 and 5)
  - the 20-slot ring buffer with slot, total and average (Part 5)
  - encoder channels A and B with the count and direction (activity)
- New Task 2 step: `delay(50)` paces the ultrasonic sensor at 20 readings a second, so the moving average spans one second.
- Without a Teensy, the ultrasonic distance in Parts 4 and 5 carries a few cm of noise, as a real sensor does.

## Mechatronics Trainer v0.3 preview (December 2026)

- Tasks 0 and 1 are setup-assistant screens: one figure, one or two sentences and one control per screen, Back and Continue, progress across the top. Continue waits until the board shows the step worked, or for a Yes to the screen's question.
- One trainer sketch, uploaded once, replaces the per-part test sketches. The Trainer switches its modes over USB: kit check, press counting with a set debounce window, bounce timing, and a live bridge. A 600 ms watchdog turns outputs off if the browser goes quiet.
- Task 2 builds a sketch line by line. The browser runs it on the simulator and mirrors the real board through the trainer sketch. Five parts: a motor, a switch with if and else, competition mode, distance sets speed, a moving average. Then the Canvas encoder activity, edited freely and checked in the simulator.
- The State Builder, Code and Analysis pages, the Learn window and the board window stay hidden until Task 2 is done. Tasks 3 and 4 and log notes for Tasks 0 to 2 are on the Training page after that.
- New wiring figures drawn on the simulator's own board, with the kit parts wired on and the connector in focus highlighted. The raster figures from the manual are gone.
- Board drawing: track input labeled #1 and a single 12 V input #2, as in the manual's Fig. 2.
- Style follows the ME1670 Teaching App style guide.

## Mechatronics Trainer v0.2 preview (December 2026)

Matched to the December 2026 Canvas export of the Mechatronics Training Tasks.

- Task 0 follows Mechatronics Task Prep: software installation (Teensyduino board URL, me2110 and VL53L0X libraries, macOS steps), then each part tested with the course sketches (ME2110_Actuator_and_Inputs, LIDAR, Ultrasonic, Encoder and Potentiometer tests) instead of a Trainer-only sketch. New steps for the three switch types and a 12 V check of every digital output. Encoder wiring now shows GND at the top.
- Task 1 uses the Canvas Activity 1 and 2 sketches with the pushbutton on the track input (#1, D37) and DO1 toggling. Activity 2 is `debounceInputs(15)`. Bounce measurement and the hand-written debounce are optional extensions.
- Task 2 uses the Canvas ultrasonic moving-average sketch with trend detection, hysteresis and timeout handling, then the encoder activity with the Canvas approach hints and indicator outputs. The LIDAR smoothing and distance-hold steps are gone.
- Task 3 has independent 10 s timers per output, rising-edge triggering and the "how to think about this problem" guidance. Task 4 is the Sprint 1 controller with the two-switch warning.
- Overview page: submission requirements, video guidance and root cause analysis examples.
- Optional steps are labeled and left out of progress counts.
- Fixed: the training sketches were left out of the repository by an ignore rule.

## Mechatronics Trainer v0.1 preview (December 2026)

Forked from Logic Sandbox v0.5 preview.

- **Training page**, first in the top bar and the page the app opens on. Mechatronics Tasks 0 to 2 step by step, Tasks 3 and 4 as assignments built in the Logic Sandbox pages.
- Content rewritten for the Teensy 4.1 driver board and me2110 v1.2.0 from the Canvas Mechatronics Task pages.
- Fading scaffolding: Guided, Coached and Independent steps.
- Wiring figures from the Teensy Mechatronics Manual, embedded Learn demos, sketches with Copy, Download and Try in the simulator.
- Checks that tick themselves from the Teensy's serial text, over the sandbox's Web Serial link or from pasted Serial Monitor text.
- Panels: press-count trials, contact bounce measurement with a suggested debounce window, live LIDAR raw and average traces with a spread table, distance-hold and encoder motor traces.
- Simulator checks for the hand-written debounce and the encoder motor controller.
- Mechatronics Log fields and Copy log notes.
- The guided tour no longer starts on its own. The Tour button still opens it.
- Browser storage key changed so the Trainer and the Logic Sandbox keep separate saved work.

# Logic Sandbox history

## v0.5 preview (December 2026)

### Hardware: a real Teensy, live
- Hardware tab on the Analysis page. With me2110 library v1.2.0 and `robot.telemetry(true)`, a running Teensy streams over USB (Web Serial, Chrome or Edge): commanded outputs, the competition gate, the track, the inputs the sketch read, the encoder, and variables named with `robot.watch()`.
- The board, timeline, Serial Monitor, Variables panel and State Builder diagram follow the real robot. Enum states show by name from the sketch on the page, or from names typed or pasted in the Hardware tab.
- Connection health: build time of the running sketch, frames per second, dropped frames and a warning when loop() is blocked.
- State Builder setting **Telemetry** adds the telemetry and watch lines to the generated code.
- Learn entries for `telemetry()` and `watch()`.
- Save raw data on the Hardware tab downloads the last few minutes of frames and text from the Teensy, for bug reports.
- With a Teensy connected, the board is read-only: switches and sliders show what the sketch read, sensors the sketch never reads say not read, and the board header shows the time between library calls instead of a loop rate. Back to simulator runs a Quick Match; Show live data returns to the Teensy.

### Analysis page
- The Simulation page is now **Analysis**. Findings and Stress tests sit under the timeline instead of on their own tabs.
- Quick Match and Stress tests open the Analysis page on the timeline. A run that stops on an error stays on the editor page, where the error line is marked.
- The **Simulate** switch moved from the top bar to the Analysis page and the board window.

### Guided tour
- 21 steps from inputs and outputs to the same program as code. Live mode steps for the track circuit, gold arrows at the control each step needs, a blinking + handle and a gold X for drawing arrows, and animations in the cards.
- The tour resumes where it was left, with a Restart option. The card stays clear of the editors and the timeline.

### LIDAR
- The simulated LIDAR works to 1000 mm. Past 1000 mm, or with No reflection set, a read returns 8190, which the sandbox treats as no reflection, the LIDAR version of no echo. The board slider stops at 1000 mm. The timeline row auto-scales like the other rows, with values above 1000 mm clipped to its top edge so 8190 cannot stretch the scale.
- State Builder code skips 8190 the same way it skips -1: in conditions (`lidar >= 0 && lidar < 8190 && ...`) and in the moving average.
- The readLIDAR() Learn page describes the 1000 mm range and 8190.

### Fixes
- The first click after typing a state name in the State Builder no longer gets lost.
- A state's screen reader name no longer goes stale when its timer label clears.
- After Live mode stops, the run summary reads Live run, not Match complete.
- The settings gear icon is centered.
- Hardware: the board's match clock no longer flickers to match over while the track is closed, and the timeline draws a match end marker only once the track opens.
- Hardware: the connection no longer starts a new session every 4 s while data is flowing. A retry timer kept asking the Teensy for its hello line, and each answer reset the timeline.

## v0.4 preview (December 2026)
- State Builder is the first page. Pages: State Builder, Code and Simulation, with a switch that picks which program runs.
- Copy for Arduino IDE on the Code page.
- Guided tour, first version.

## v0.3 preview (December 2026)

### Learn
- Learn window with a reference for every me2110 function and a set of mechatronics concepts: the loop, timing with millis(), state machines, parallel machines, edge detection, debouncing, smoothing, hysteresis and timeouts.
- Each entry has a live demo, example code that opens in the Code tab, and State Builder patterns where they apply.

### State Builder
- Generated code sets every output on every pass through loop(), so competition mode can stop outputs the moment the track opens.
- State declarations come first in the generated sketch. The Arduino IDE places its automatic function prototypes above the first function, and the earlier order failed to compile there.

### Checks
- New error finding: code the Arduino IDE will not compile because a function uses an enum, struct or class declared below the first function.

### Accessibility
- WCAG 2.1 AA pass on the default interface: keyboard use throughout, screen reader names and live status, timeline as a text table, contrast, reflow at 320 px. See [ACCESSIBILITY.md](ACCESSIBILITY.md).
- Motor indicators follow the system reduced-motion setting, with a Spin option in the board menu.

### Interface
- The driver board scales cleanly. Below 700 px wide the controls move to a panel under the board. On phones the board starts minimized at the bottom of the screen.
- Timeline scrollbar, plus sideways trackpad swipe and Shift + wheel to scroll through time.
- Smooth dragging and closing of windows on tablets.
- Copy buttons show a brief "Copied" confirmation.

## v0.2 (November 25, 2026)
- State Builder tab: parallel state machines in lanes, ANY_STATE arrows, timed and held conditions, sensor smoothing, variables.
- Generated code is plain C++ and always visible. The diagram travels inside the sketch as a comment block and also saves as a .json file.
- Run marks on the diagram: active state, time in state, states never entered.
- Floating driver board window with controls at their connectors, results dock, status bar.
- Five State Builder examples, ending with a four-machine robot.

## v0.1 (November 19, 2026)
- Quick Match and Live mode on a virtual driver board.
- Timeline with click-to-line attribution, sensor reads and plotted variables.
- Findings: compile errors with did-you-mean, logic-mistake warnings, coverage.
- Stress tests, input scripts, sensor noise and contact bounce.
- Arduino IDE style editor with autocomplete, parameter hints and auto-indent.
