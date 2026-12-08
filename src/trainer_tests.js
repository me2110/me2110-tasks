// ME2110 Mechatronics Trainer: simulator checks for the steps where students write code.
// Each check compiles the student's sketch, runs it on the Logic Sandbox simulator under a
// fixed input script, and reports pass or fail with the reason in plain words.
// Works in the browser (window.TrainerTests) and in Node (tests/test_trainer.js).
'use strict';
(function () {
  const isNode = typeof module !== 'undefined' && typeof window === 'undefined';
  const C = isNode ? require('./compiler.js') : window.SandboxCompiler;
  const R = isNode ? require('./runtime.js') : window.SandboxRuntime;
  const { Sim, S } = R;

  // value of a recorded signal at time t (records are [t, v, ...], sorted)
  function at(rec, t) { let v = 0; if (rec) for (const e of rec) { if (e[0] > t) break; v = e[1]; } return v; }

  function compileOrFail(src) {
    try { return { c: C.compile(src) }; }
    catch (e) { return { fail: `The sketch does not compile${e.line ? ' (line ' + e.line + ')' : ''}: ${e.message}` }; }
  }
  // strip comments and strings so a word in a comment never counts as code
  function codeOnly(src) {
    return src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ').replace(/"(?:\\.|[^"\\])*"/g, '""');
  }
  function globalsOf(sim) { try { return sim.prog.globals(); } catch (_) { return {}; } }

  // Task 1, hand debounce: count bouncing presses of the button on Input 1 (#1, D37). Six presses, contact bounce on.
  function countPresses(src, opts = {}) {
    const out = { checks: [], pass: false };
    const k = compileOrFail(src); if (k.fail) { out.checks.push({ ok: false, text: k.fail }); return out; }
    const code = codeOnly(src);
    out.checks.push({ ok: !/\bdelay\s*\(/.test(code), text: /\bdelay\s*\(/.test(code) ? 'Uses delay(). The debounce must not block loop().' : 'No delay() calls.' });
    out.checks.push({ ok: /\bmillis\s*\(/.test(code), text: /\bmillis\s*\(/.test(code) ? 'Times the window with millis().' : 'Does not call millis(). The window needs a timer.' });
    const lib = /debounceInputs\s*\(\s*([0-9]+)/.exec(code);
    if (opts.noLibrary) out.checks.push({ ok: !lib || +lib[1] === 0, text: !lib || +lib[1] === 0 ? 'Library filter off: the sketch filters by hand.' : `debounceInputs(${lib[1]}) is on. Set it to 0 so the hand-written filter does the work.` });
    const presses = opts.presses || 6;
    const script = [];
    for (let i = 0; i < presses; i++) script.push({ ref: 'power', t: 1 + i * 0.8, input: 'TRACK', action: 'pulse', dur: 250 });
    let sim;
    try {
      sim = new Sim(k.c, { switchBounce: true, seed: opts.seed || 2110 });
      sim.scheduleMatches([], 0); sim.loadScript(script, []);
      sim.runUntil((2 + presses * 0.8) * S);
    } catch (e) { out.checks.push({ ok: false, text: 'The simulator stopped: ' + e.message }); return out; }
    if (sim.error) { out.checks.push({ ok: false, text: `The simulator stopped at line ${sim.error.line}: ${sim.error.message}` }); return out; }
    const g = globalsOf(sim);
    const key = 'counter' in g ? 'counter' : 'presses' in g ? 'presses' : null;
    if (!key) { out.checks.push({ ok: false, text: 'No global variable named counter. Keep the counter from the starting sketch.' }); return out; }
    const got = g[key];
    out.got = got; out.expected = presses;
    out.checks.push({ ok: got === presses, text: got === presses ? `${presses} bouncing presses counted as ${got}.` : `${presses} bouncing presses counted as ${got}. ${got > presses ? 'Bounce is still getting through.' : 'Some presses were lost: check that a change counts after it holds for the window.'}` });
    out.pass = out.checks.every(c => c.ok);
    return out;
  }

  // Task 2, Step 4: encoder sets Motor 1. Home band stops, sign sets direction, size sets speed.
  function encoderMotor(src) {
    const out = { checks: [], pass: false };
    const k = compileOrFail(src); if (k.fail) { out.checks.push({ ok: false, text: k.fail }); return out; }
    const code = codeOnly(src);
    out.checks.push({ ok: !/\bdelay\s*\(/.test(code), text: /\bdelay\s*\(/.test(code) ? 'Uses delay(). The motor must follow the encoder on every pass.' : 'No delay() calls.' });
    // encoder rate script: counts/s. Positions: 0 → +24 → +72 → 0 → -48 → 0
    const steps = [[1, 24], [2, 48], [3, -72], [4, -48], [5, 48], [6, 0]];
    const script = steps.map(([t, r]) => ({ ref: 'power', t, input: 'ENC', action: 'set', value: r }));
    let sim;
    try {
      sim = new Sim(k.c, { seed: 2110 });
      sim.scheduleMatches([{ start: 0.5 * S, end: 7.5 * S }], 0); sim.loadScript(script, []);
      sim.runUntil(8 * S);
    } catch (e) { out.checks.push({ ok: false, text: 'The simulator stopped: ' + e.message }); return out; }
    if (sim.error) { out.checks.push({ ok: false, text: `The simulator stopped at line ${sim.error.line}: ${sim.error.message}` }); return out; }
    const m1 = sim.tl.cmd.M1 || [];
    const cmd = t => at(m1, t * S);
    const enc = t => at(sim.tl.inp.ENCN, t * S);
    // sample points with the encoder count they should see
    const home = cmd(0.9), small = cmd(1.95), big = cmd(2.95), back = cmd(4.95), rest = cmd(7.2);
    const pos = [enc(0.9), enc(1.95), enc(2.95), enc(4.95), enc(7.2)];
    out.detail = { home, small, big, back, rest, pos };
    out.checks.push({ ok: home === 0, text: home === 0 ? 'At count 0 the motor is stopped.' : `At count 0 the motor runs at ${home}. The home band must stop it.` });
    out.checks.push({ ok: small > 0, text: small > 0 ? `At count ${pos[1]} the motor runs forward (${small}).` : `At count ${pos[1]} the motor should run forward; it is at ${small}.` });
    out.checks.push({ ok: big > small && small > 0, text: big > small && small > 0 ? `More turn, more speed: ${small} at ${pos[1]} counts, ${big} at ${pos[2]}.` : `Speed should grow with the count: ${small} at ${pos[1]} counts, ${big} at ${pos[2]}.` });
    out.checks.push({ ok: back < 0, text: back < 0 ? `At count ${pos[3]} the motor runs in reverse (${-back}).` : `At count ${pos[3]} the motor should run in reverse; the command is ${back}.` });
    const d1 = t => at(sim.tl.cmd.D1, t * S), d2 = t => at(sim.tl.cmd.D2, t * S);
    const ind = d1(2.95) === 1 && d2(2.95) === 0 && d1(4.95) === 0 && d2(4.95) === 1;
    out.checks.push({ ok: ind, text: ind ? 'Indicators: DO1 on while forward, DO2 on while in reverse.' : `Indicators should show direction: DO1 on while forward, DO2 on while in reverse. Seen forward DO1=${d1(2.95)} DO2=${d2(2.95)}, reverse DO1=${d1(4.95)} DO2=${d2(4.95)}.` });
    out.checks.push({ ok: rest === 0, text: rest === 0 ? `Back near home (count ${pos[4]}) the motor stops.` : `Back near home (count ${pos[4]}) the motor still runs at ${rest}.` });
    out.pass = out.checks.every(c => c.ok);
    return out;
  }

  const api = { countPresses, encoderMotor, codeOnly };
  if (isNode) module.exports = api; else window.TrainerTests = api;
})();
