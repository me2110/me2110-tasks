# Working in this repo

- This is the Mechatronics Trainer, a fork of the ME2110 Logic Sandbox. The remote `sandbox` points at me2110/me2110-logic-sandbox. Never push Trainer work there. Push to `origin` (me2110/me2110-tasks).
- `main` is the Trainer students get. `demo` is `main` plus the demo board (`src/demo_board.js` and the demo step at the end of `build.js`, which writes `dist/mechatronics-trainer-demo.html` and, on `demo` only, the same demo as `dist/mechatronics-trainer.html`). GitHub Pages publishes from `demo`, so https://me2110.martinjacobson.com/me2110-tasks/dist/mechatronics-trainer.html is the demo. The original me2110.github.io link went out for review and redirects here, so keep this path working. It lets the Trainer be clicked through with no Teensy.
- Keep `demo` in sync. After every push to `main`, merge `main` into `demo`, rebuild, run `npm test`, push `demo`, and republish the demo artifact from `dist/mechatronics-trainer-demo.html`. Demo-only changes go on `demo` and never on `main`.
- Rebuild with `node build.js` before committing, so `dist/` matches `src/`. Run `npm test`.
- Student-facing text: no en or em dashes, sentence case, the ME1670 Teaching App style. Always call switch #3 "the #3 Power Switch".
