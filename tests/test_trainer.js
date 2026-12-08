// Trainer checks: every trainer sketch compiles and runs, and the automated
// checks pass the reference solutions and fail the unfinished starting sketches.
const fs = require('fs'), path = require('path');
const { compile } = require('../src/compiler.js');
const { Sim, S } = require('../src/runtime.js');
const T = require('../src/trainer_tests.js');
const dir = path.join(__dirname, '../trainer/sketches');
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const fill = s => s;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.ino'))) {
  const src = fill(fs.readFileSync(path.join(dir, f), 'utf8'));
  let c = null;
  try { c = compile(src); } catch (e) { ok(false, `${f} compiles: ${e.message} line ${e.line}`); continue; }
  const sim = new Sim(c, { switchBounce: true });
  sim.scheduleMatches([{ start: 1 * S, end: 6 * S }], 0);
  sim.loadScript([{ ref: 'power', t: 2, input: 'TRACK', action: 'pulse', dur: 300 }], []);
  try { sim.runUntil(7 * S); } catch (e) { ok(false, `${f} runs: ${e.message}`); continue; }
  ok(!sim.error, `${f} compiles and runs 7 s` + (sim.error ? `: line ${sim.error.line} ${sim.error.message}` : ''));
}
const rd = f => fill(fs.readFileSync(path.join(dir, f), 'utf8'));
let r = T.countPresses(rd('T1D_Hand_Debounce_Reference.ino'), { noLibrary: true });
ok(r.pass, 'hand debounce reference passes: ' + r.checks.map(c => c.text).join(' | '));
r = T.countPresses(rd('T1D_Hand_Debounce_Start.ino'), { noLibrary: true });
ok(!r.pass, 'hand debounce starting sketch fails: ' + r.checks.filter(c => !c.ok).map(c => c.text).join(' | '));
r = T.countPresses(rd('T1_Activity1_No_Debounce.ino'));
ok(!r.pass && r.got > 6, `Activity 1 (no debounce) overcounts bouncing presses (${r.got} for 6)`);
r = T.countPresses(rd('T1_Activity2_Debounced.ino'));
ok(r.got === 6, `Activity 2 (debounceInputs(15)) counts 6 (${r.got})`);
r = T.encoderMotor(rd('T2D_Encoder_Motor_Reference.ino'));
ok(r.pass, 'encoder reference passes: ' + r.checks.map(c => c.text).join(' | ') + ' ' + JSON.stringify(r.detail));
r = T.encoderMotor(rd('T2_Ultrasonic_Motor_Control.ino'));
ok(!r.pass, 'ultrasonic starting sketch fails the encoder check');
// Task 2: the sketch compiles after every lesson step, and the final one runs
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, '../src/trainer_lessons.js'), 'utf8'))(win);
  const LS = win.TrainerLessons;
  let lines = [];
  const apply = op => { const [k, a, b, c] = op; if (k === 'add') { const i = a === 'top' ? -1 : lines.findIndex(l => l.id === a); if (a !== 'top' && i < 0) throw new Error('no line ' + a); lines.splice(i + 1, 0, { id: b, text: c }); } else if (k === 'replace') { const l = lines.find(x => x.id === a); if (!l) throw new Error('no line ' + a); l.text = b; } else if (k === 'remove') lines = lines.filter(x => x.id !== a); };
  LS.steps.forEach((st, i) => {
    try { if (st.op) apply(st.op); for (const g of st.given || []) apply(g); } catch (e) { ok(false, `lesson step ${i + 1} ops: ${e.message}`); return; }
    const code = lines.map(l => l.text).join('\n') + '\n';
    if (!/void setup/.test(code) || !/void loop/.test(code)) return;
    try { const c = compile(code); const sim = new Sim(c, {}); sim.loadScript([], []); sim.runUntil(2 * S); if (sim.error) ok(false, `lesson step ${i + 1} runs: ${sim.error.message}`); }
    catch (e) { ok(false, `lesson step ${i + 1} (${st.title}) compiles: ${e.message} line ${e.line}\n${code}`); }
  });
  ok(true, `Task 2: all ${LS.steps.length} lesson steps compile and run`);
}
console.log(fail ? fail + ' failed' : 'all passed');
process.exit(fail ? 1 : 0);
