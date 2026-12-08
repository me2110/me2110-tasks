# ME2110 Mechatronics Trainer

A guided introduction to the ME2110 mechatronics kit, built on the [ME2110 Logic Sandbox](https://github.com/me2110/me2110-logic-sandbox). It adds a **Training** page that walks students through the Mechatronics Training Tasks one step at a time, then hands them off to the full Logic Sandbox (State Builder, Code and Analysis) for the open-ended tasks.

Current version: **v0.2 preview**, built on Logic Sandbox v0.5. See [docs/CHANGELOG.md](docs/CHANGELOG.md).

## Use it

1. Download [dist/mechatronics-trainer.html](dist/mechatronics-trainer.html).
2. Open it in Chrome or Edge to connect a Teensy over USB. Any current browser works with pasted Serial Monitor text.

The app opens on the Training page. The Logic Sandbox pages are one click away in the top bar.

## The training tasks

Help fades as the tasks go on: **Guided** shows every wire, line of code and observation, **Coached** gives a goal, a starting point and hints on request, **Independent** gives requirements and checks only.

| Task | Where | Level | What students do |
|---|---|---|---|
| 0 Teensy board familiarization | Training page | Guided | Install the IDE, Teensyduino, me2110 and VL53L0X. Wire and confirm every part with the course test sketches: all 9 inputs and the three switch types, LIDAR, ultrasonic, encoder, potentiometer, motors, solenoids, digital outputs, pneumatics, then status LEDs and fuses. |
| 1 Switch bounce and debouncing | Training page | Guided to Coached | Activity 1: toggle DO1 and count presses on the track input with no debouncing. Activity 2: add `robot.debounceInputs(15)`. Optional: measure the bounce in microseconds, and debounce by hand. |
| 2 Sensor filtering and motor control | Training page | Guided to Independent | Run the ultrasonic moving-average motor sketch with trend detection and safety stops. Optional: tune the window. Activity: rework it so the encoder drives the motor, with the Canvas approach hints. |
| 3 Timed outputs with a kill switch | Logic Sandbox | Independent | Four outputs, each with its own 10 s timer started on a rising edge of a potentiometer threshold, with the track input as kill switch. Assignment, requirements, how to think about it, deliverables. |
| 4 Competition-ready controller | Logic Sandbox | Independent | Sprint 1 controller: state machine, debounced inputs, safety features, shakedown test checklist, deliverables. |

The tasks follow the Canvas Mechatronics Training Task pages (December 2026 export). The Canvas sketches are used unchanged, apart from a header line added to the Activity 2 sketch so the Trainer can tell it from Activity 1. Steps marked **Optional** are Trainer extensions and do not count toward progress. The overview page carries the Canvas submission requirements (log, video, contribution statement, code) and the root cause analysis guidance.

Each step has:
- **Wiring figures** from the Teensy Mechatronics Manual, with page references. Click to enlarge.
- **How it works**, with the matching **live demo** from the Learn window embedded in the step.
- **Do this** instructions and the **sketch** to upload: Copy for Arduino IDE, Download .ino, or open it in the simulator.
- **Checks** that tick themselves from what the Teensy prints. Without a connection, they can be ticked by hand.
- Interactive panels where the task needs them: press-count trials, a bounce-time chart with a suggested window, live raw and averaged traces, motor command traces, and simulator checks for the code students write.
- Fields for the **Mechatronics Log**, and **Copy log notes**, which gathers checks, trials, measurements and answers into text for the log.

Progress is kept in the browser.

## How the checks work

The Trainer reads the lines the course sketches already print (`DI4 ON`, `Outputs Active, Motor Direction 2`, `Ultrasound Distance Value: 23 cm`, `Encoder Count: 30`, `State: ON  | Counter: 3`, `FORWARD  | Reading: 42 cm | Average: 40 cm | ...`, and so on). The Trainer reads them from the Teensy through the Logic Sandbox's Web Serial link, or from text pasted out of the Arduino IDE Serial Monitor. The rules live in `src/trainer.js` (`feedLine`).

For the two steps where students write code (the optional Task 1 hand debounce and the Task 2 encoder activity), **Check the Code page sketch** runs their sketch on the sandbox simulator under a fixed input script, with contact bounce on, and reports what passed in plain words (`src/trainer_tests.js`).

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
