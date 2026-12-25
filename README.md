# ME2110 Mechatronics Trainer

A guided introduction to the ME2110 mechatronics kit, built on the [ME2110 Logic Sandbox](https://github.com/me2110/me2110-logic-sandbox). It adds a **Training** page that walks students through the Mechatronics Training Tasks one step at a time, then hands them off to the full Logic Sandbox (State Builder, Code and Analysis) for the open-ended tasks.

Current version: **v0.4 preview**, built on Logic Sandbox v0.5 with the me2110 library v1.3.0 input and range sensor model. See [docs/CHANGELOG.md](docs/CHANGELOG.md).

## Try the demo

[Open the demo](dist/mechatronics-trainer-demo.html) to click through every task with no Teensy. A demo board panel on the right stands in for the board: hold inputs 1 to 9, set the sensors, watch the outputs, and jump to any task. This branch (`demo`) is `main` plus the demo board. On this branch `dist/mechatronics-trainer.html` is the demo as well. The build for students is on `main`.

## Use it

1. Open [me2110.martinjacobson.com/me2110-tasks](https://me2110.martinjacobson.com/me2110-tasks/) in Chrome or Edge on a computer.
2. To run it offline, download [index.html](index.html) and open that. Tasks 0 to 2 talk to the Teensy over USB (Web Serial), which other browsers do not support.


## How it works

The app opens on the **Training** page, and nothing else is reachable until Task 2 is done: no State Builder, Code or Analysis pages, no Learn window, no board window. There is no bypass.

1. **Tasks 0 and 1: one thing at a time.** Setup-assistant screens, each with one figure, one or two sentences and at most one control. The student installs the software, uploads the **trainer sketch** once, and connects. From then on the Trainer drives the board itself: it switches the sketch between modes over USB, ticks each step off when the Teensy reports it (a switch pressed and released, the potentiometer at both ends, the encoder counting both ways, a near and a far distance), and runs outputs only while a Hold button is held. Task 1 counts presses with no debouncing, measures the contact bounce in microseconds, then counts again with `debounceInputs(15)`.
2. **Task 2: a sketch typed line by line.** The trainer sketch stays on the Teensy. The browser runs the student's sketch on the Logic Sandbox simulator and mirrors the real board through the trainer sketch: switches and sensors stream in, motor and output commands go out. Each typed line changes both boards at once, from `#include <me2110.h>` to a motor, a switch, `if`/`else`, competition mode, the ultrasonic sensor and a moving average. Concept pictures beside the board follow the running sketch: motor speed as a share of each cycle, the lines that are running, competition mode, the map() line, raw readings against the moving average, the ring buffer, and the encoder channels. It ends with the Canvas encoder activity, edited freely, run on both boards and checked in the simulator.
3. **Tasks 3 and 4: the Logic Sandbox opens.** The Training page holds their assignments, shakedown test and deliverables, and log notes for Tasks 0 to 2.

Outputs on the real board stop within 600 ms if the browser goes quiet (a closed tab, a pulled cable).

The wiring figures are drawn on the simulator's own driver board (`src/board.js`), with the kit parts added and the connector in focus highlighted, cropped so the labels stay large.

## The trainer sketch

`trainer/firmware/ME2110_Trainer/ME2110_Trainer.ino`, built into the app (Copy or Download on the upload screen). Needs the me2110 library. Line protocol at the top of the file. Modes: `IDLE`, `KIT` (report every input change and the sensors, outputs on command), `COUNT` (count presses on Input 1 and toggle DO1, with a set debounce window), `BOUNCE` (time contact bounce on Input 1), `BRIDGE` (stream raw inputs 50 times a second, outputs on command).

## Build from source

Requires Node.js 18 or later. No packages to install.

```
node build.js     # writes index.html and dist/mechatronics-trainer.html (the same file)
npm test          # sandbox tests, plus every training sketch and the simulator checks
npm run report    # findings and stress results for every example sketch
```

| Path | Contents |
|---|---|
| `src/trainer.js` | The Training page: onboarding screens, the Task 2 builder with its live mirror, the unlocked page for Tasks 3 and 4, log notes |
| `src/trainer_screens.js` | The Task 0 and Task 1 screens as data |
| `src/trainer_lessons.js` | The Task 2 lesson steps (each typed line and what it changes) and the encoder activity |
| `src/trainer_figs.js` | Wiring figures: kit parts and wires on the sandbox's board drawing |
| `src/trainer_link.js` | Web Serial link to the trainer sketch, with heartbeat |
| `src/trainer_content.js` | Tasks 3 and 4, submission requirements, root cause analysis examples |
| `src/trainer_tests.js` | Simulator check for the encoder activity |
| `src/trainer.css` | Training page styles (ME1670 Teaching App style), injected at build |
| `trainer/firmware/` | The trainer sketch |
| `trainer/sketches/` | Canvas task sketches used by the activity and the tests. `*_Reference.ino` are test solutions, not built into the app |
| `tests/test_trainer.js` | Every sketch and every Task 2 lesson step compiles and runs; the encoder check passes the reference and fails the starting sketch |

Everything else is the Logic Sandbox, with these changes: the Training page and its lock in `src/app.js`, an encoder-count setter in `src/runtime.js` for the live mirror, the board's connector labels corrected to the manual's Fig. 2 (track input #1, one 12 V input #2) in `src/board.js`, the title, and a separate browser storage key.

## Limits

- The trainer sketch has been checked for syntax against stub headers, not yet compiled with Teensyduino or run on a board.
- Physical motion is confirmed by the student (Yes or No). The Trainer knows what it commanded, not what moved.
- Tasks 0 to 2 need Chrome or Edge on a computer. Without a connection, screens that wait on the board offer "It works, continue without the Trainer".
- In Task 2 the real switches reach the simulated sketch 50 times a second, so contact bounce is not mirrored. Task 1 measures bounce on the Teensy itself.

## License

MIT. See [LICENSE](LICENSE).
