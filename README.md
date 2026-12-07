# ME2110 Mechatronics Trainer

A guided introduction to the ME2110 mechatronics kit, built on the [ME2110 Logic Sandbox](https://github.com/me2110/me2110-logic-sandbox). It adds a **Training** page that walks students through the Mechatronics Training Tasks one step at a time, then hands them off to the full Logic Sandbox (State Builder, Code and Analysis) for the open-ended tasks.

Current version: **v0.1 preview**, built on Logic Sandbox v0.5. See [docs/CHANGELOG.md](docs/CHANGELOG.md).

## Use it

1. Download [dist/mechatronics-trainer.html](dist/mechatronics-trainer.html).
2. Open it in Chrome or Edge to connect a Teensy over USB. Any current browser works with pasted Serial Monitor text.

The app opens on the Training page. The Logic Sandbox pages are one click away in the top bar.

## The training tasks

Help fades as the tasks go on: **Guided** shows every wire, line of code and observation, **Coached** gives a goal, a starting point and hints on request, **Independent** gives requirements and checks only.

| Task | Where | Level | What students do |
|---|---|---|---|
| 0 Kit check | Training page | Guided | Wire and confirm every part of the kit: track circuit, switches 2 to 9, potentiometer, encoder, ultrasonic, LIDAR, motors, MOSFET outputs, pneumatics, status LEDs and fuses. One Kit Check sketch covers it all. |
| 1 Switches and bounce | Training page | Guided to Coached | Count presses with no debouncing, measure the contact bounce in microseconds, choose a debounce window from the data, debounce with the library, then by hand without `delay()`. |
| 2 Sensors, smoothing and control | Training page | Coached to Independent | Moving average on the LIDAR, the noise and lag tradeoff for N = 3, 10, 30, proportional distance hold with safety stops, then an encoder motor controller from requirements alone. |
| 3 Staged outputs with a kill switch | Logic Sandbox | Independent | Assignment, requirements, Learn links and deliverables. Built and tested in the sandbox. |
| 4 Competition-ready state machine | Logic Sandbox | Independent | Assignment, shakedown test checklist, deliverables. Rehearsed with Stress tests in the sandbox. |

The tasks follow the Canvas Mechatronics Task pages, rewritten for the Teensy 4.1 driver board and me2110 library v1.2.0: the pushbutton moves from DI1 (now the track circuit) to switch 4, and the LIDAR replaces the retired Sharp IR sensor.

Each step has:
- **Wiring figures** from the Teensy Mechatronics Manual, with page references. Click to enlarge.
- **How it works**, with the matching **live demo** from the Learn window embedded in the step.
- **Do this** instructions and the **sketch** to upload: Copy for Arduino IDE, Download .ino, or open it in the simulator.
- **Checks** that tick themselves from what the Teensy prints. Without a connection, they can be ticked by hand.
- Interactive panels where the task needs them: press-count trials, a bounce-time chart with a suggested window, live raw and averaged traces, motor command traces, and simulator checks for the code students write.
- Fields for the **Mechatronics Log**, and **Copy log notes**, which gathers checks, trials, measurements and answers into text for the log.

Progress is kept in the browser.

## How the checks work

Every training sketch prints short, fixed lines (`KIT CHECK v1`, `SW4 CLOSED`, `POT 512 | ENC 30 | US 22 | LIDAR 140`, `BOUNCE CLOSE flips=5 us=1840`, `RAW 203 AVG 199`, and so on). The Trainer reads them from the Teensy through the Logic Sandbox's Web Serial link, or from text pasted out of the Arduino IDE Serial Monitor. The rules live in `src/trainer.js` (`feedLine`).

For the two steps where students write code (Task 1 hand debounce, Task 2 encoder controller), **Check the Code page sketch** runs their sketch on the sandbox simulator under a fixed input script, with contact bounce on, and reports what passed in plain words (`src/trainer_tests.js`).

## Build from source

Requires Node.js 18 or later. No packages to install.

```
node build.js     # writes dist/mechatronics-trainer.html
npm test          # sandbox tests, plus every training sketch and the simulator checks
npm run report    # findings and stress results for every example sketch
```

| Path | Contents |
|---|---|
| `src/trainer_content.js` | The training tasks as data: steps, figures, text, checks, hints |
| `src/trainer.js` | The Training page: navigation, step views, panels, Teensy line rules, log notes |
| `src/trainer_tests.js` | Simulator checks for student-written sketches |
| `src/trainer.css` | Training page styles, injected into `src/template.html` at build |
| `trainer/sketches/` | Training sketches. `*_Reference.ino` files are solutions used by the tests only and are not built into the app |
| `trainer/figures/` | Figures cropped from the Teensy Mechatronics Manual, inlined at build |
| `tests/test_trainer.js` | Compiles and runs every training sketch, and checks the simulator checks against the reference and starting sketches |

Everything else is the Logic Sandbox, unchanged except for the Training page hooks in `src/app.js` (the shared Teensy link and the page switch), the title, and a separate browser storage key so the two apps never share saved work.

## Limits

- Physical motion (motors, solenoids, pneumatics) is confirmed by the student. The Trainer can confirm that outputs were commanded with the track closed, not that they moved.
- Web Serial needs Chrome or Edge on a computer. Other browsers use pasted Serial Monitor text.
- The sandbox's own limits apply to the simulator checks: logic only, no wiring or power faults.

## License

MIT. See [LICENSE](LICENSE).
