// Trainer checks: every trainer sketch compiles and runs, and the automated
// checks pass the reference solutions and fail the unfinished starting sketches.
const fs = require('fs'), path = require('path');
const { compile } = require('../src/compiler.js');
const { Sim, S } = require('../src/runtime.js');
const T = require('../src/trainer_tests.js');
const dir = path.join(__dirname, '../trainer/sketches');
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const fill = s => s.replace(/\/\*WINDOW\*\/10/g, '10');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.ino'))) {
  const src = fill(fs.readFileSync(path.join(dir, f), 'utf8'));
  let c = null;
  try { c = compile(src); } catch (e) { ok(false, `${f} compiles: ${e.message} line ${e.line}`); continue; }
  const sim = new Sim(c, { switchBounce: true });
  sim.scheduleMatches([{ start: 1 * S, end: 6 * S }], 0);
  sim.loadScript([{ ref: 'power', t: 2, input: 'B4', action: 'pulse', dur: 300 }], []);
  try { sim.runUntil(7 * S); } catch (e) { ok(false, `${f} runs: ${e.message}`); continue; }
  ok(!sim.error, `${f} compiles and runs 7 s` + (sim.error ? `: line ${sim.error.line} ${sim.error.message}` : ''));
}
const rd = f => fill(fs.readFileSync(path.join(dir, f), 'utf8'));
let r = T.countPresses(rd('T1D_Hand_Debounce_Reference.ino'), { noLibrary: true });
ok(r.pass, 'hand debounce reference passes: ' + r.checks.map(c => c.text).join(' | '));
r = T.countPresses(rd('T1D_Hand_Debounce_Start.ino'), { noLibrary: true });
ok(!r.pass, 'hand debounce starting sketch fails: ' + r.checks.filter(c => !c.ok).map(c => c.text).join(' | '));
r = T.countPresses(rd('T1A_Count_No_Debounce.ino'), { noLibrary: true });
ok(!r.pass && r.got > 6, `no-debounce counter overcounts bouncing presses (${r.got} for 6)`);
r = T.countPresses(rd('T1C_Count_Library_Debounce.ino'));
ok(r.got === 6, `library debounce counter counts 6 (${r.got})`);
r = T.encoderMotor(rd('T2D_Encoder_Motor_Reference.ino'));
ok(r.pass, 'encoder reference passes: ' + r.checks.map(c => c.text).join(' | ') + ' ' + JSON.stringify(r.detail));
r = T.encoderMotor(rd('T2D_Encoder_Motor_Start.ino'));
ok(!r.pass, 'encoder starting sketch fails');
console.log(fail ? fail + ' failed' : 'all passed');
process.exit(fail ? 1 : 0);
