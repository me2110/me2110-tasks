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
    out.checks.push({ ok: got === presses, text: got === presses ? `${presses} bouncing presses counted as ${got}.` : `${presses} bouncing presses counted as ${got}. ${got > presses ? 'Some bounce is still counted.' : 'Some presses were lost: check that a change counts after it holds for the window.'}` });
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

  // Task 3: timed outputs with a kill switch. n = 1 checks DO1 alone (the first milestone), n = 4 all four.
  // The thresholds are the student's choice, so the check finds them: it ramps the pot and records
  // where each output turns on. Outputs are judged on what the board actually drives (after competition mode).
  function timedOutputs(src, n) {
    n = n || 4;
    const out = { checks: [], pass: false };
    const k = compileOrFail(src); if (k.fail) { out.checks.push({ ok: false, text: k.fail }); return out; }
    const code = codeOnly(src);
    const add = (ok, good, bad) => out.checks.push({ ok, text: ok ? good : bad });
    add(!/\bdelay\s*\(/.test(code), 'No delay() calls.', 'Uses delay(). A blocked loop cannot read the kill switch or update the other timers. Time with millis().');
    // track closed 1 s to 25 s. Pot: 0, ramp to full from 2 s to 6 s, hold, back to 0 at 20 s, full again from 21 s to 23 s.
    const script = [{ ref: 'power', t: 2, input: 'POT', action: 'ramp', value: 1023, dur: 4000 }, { ref: 'power', t: 20, input: 'POT', action: 'set', value: 0 }, { ref: 'power', t: 21, input: 'POT', action: 'ramp', value: 1023, dur: 2000 }];
    let sim;
    try {
      sim = new Sim(k.c, { pot: 0, seed: 2110 });
      sim.scheduleMatches([{ start: 1 * S, end: 25 * S }], 0); sim.loadScript(script, []);
      sim.runUntil(27 * S);
    } catch (e) { out.checks.push({ ok: false, text: 'The simulator stopped: ' + e.message }); return out; }
    if (sim.error) { out.checks.push({ ok: false, text: `The simulator stopped at line ${sim.error.line}: ${sim.error.message}` }); return out; }
    const ids = ['D1', 'D2', 'D3', 'D4'].slice(0, n), sig = id => sim.tl.sig[id] || [];
    const firstOn = (id, from, to) => { for (const e of sig(id)) if (e[0] >= from * S && e[0] <= to * S && e[1]) return e[0] / S; return null; };
    const firstOff = (id, from, to) => { for (const e of sig(id)) if (e[0] >= from * S && e[0] <= to * S && !e[1]) return e[0] / S; return null; };
    const onAt = (id, t) => !!at(sig(id), t * S), nm = id => 'DO' + id[1], list = a => a.map(nm).join(', ');
    const potAt = t => Math.round(Math.max(0, Math.min(1, (t - 2) / 4)) * 1023);
    // before the pot moves, with the track closed: everything off
    const early = ids.filter(id => onAt(id, 1.9));
    add(!early.length, 'With the pot at 0, every output is off.', `${list(early)} on with the pot at 0. An output turns on only when the pot crosses its threshold.`);
    // rising: each output turns on during the ramp, in order
    const t1 = ids.map(id => firstOn(id, 2, 6.5)), missing = ids.filter((id, i) => t1[i] == null);
    if (missing.length) add(false, '', `${list(missing)} never turned on as the pot swept from 0 to 1023 with the track closed.`);
    else {
      add(true, n === 1 ? `DO1 turns on when the pot rises past about ${potAt(t1[0])}.` : `All four turn on as the pot rises: at about ${t1.map(potAt).join(', ')}.`, '');
      if (n > 1) { const ordered = t1.every((x, i) => i === 0 || x > t1[i - 1] + 0.05); add(ordered, 'Each output has its own threshold, in order from DO1 to DO4.', `The thresholds are not four separate, increasing values: the outputs turned on at pot ${t1.map(potAt).join(', ')}.`); }
      // independent 10 s timers
      const off = ids.map((id, i) => firstOff(id, t1[i], 19.5)), dur = off.map((x, i) => x == null ? null : x - t1[i]);
      const badT = ids.filter((id, i) => dur[i] == null || Math.abs(dur[i] - 10) > 0.3);
      add(!badT.length, n === 1 ? 'DO1 turns off 10 s after it turned on, with the pot still above the threshold.' : 'Each output turns off 10 s after its own start, so DO1 times out before DO4.',
        badT.map(id => { const i = ids.indexOf(id); return dur[i] == null ? `${nm(id)} was still on 13 s after it turned on` : `${nm(id)} stayed on ${dur[i].toFixed(1)} s`; }).join('. ') + '. Each output must turn off 10 s after its own start.');
      // no re-trigger while the pot stays high
      const again = ids.filter((id, i) => off[i] != null && firstOn(id, off[i] + 0.01, 19.9) != null);
      if (!off.some(x => x == null)) add(!again.length, 'No re-trigger: with the pot left above the threshold, a timed-out output stays off.', `${list(again)} turned on again without the pot dropping below its threshold. Trigger on the upward crossing (an edge), not on the level.`);
    }
    // re-arm after the pot drops and rises again
    const t2 = ids.map(id => firstOn(id, 21, 24)), noRearm = ids.filter((id, i) => t2[i] == null);
    add(!noRearm.length, 'After the pot drops to 0 and rises again, the outputs turn on again.', `${list(noRearm)} did not turn on a second time after the pot dropped to 0 and rose again.`);
    // kill switch
    const live = ids.filter(id => onAt(id, 24.9)), late = live.filter(id => onAt(id, 25.06)), back = ids.filter(id => firstOn(id, 25.06, 27) != null);
    add(live.length > 0 && !late.length && !back.length, 'Kill switch: opening the track input turns every output off at once, and they stay off.',
      !live.length ? 'No output was on when the track opened at 25 s, so the kill switch could not be tested. Fix the checks above first.' : late.length ? `${list(late)} still on 60 ms after the track opened. Use robot.competitionMode(true), or turn every output off whenever the track is open.` : `${list(back)} turned back on while the track was open.`);
    out.pass = out.checks.every(c => c.ok);
    return out;
  }

  // Task 4, the parts a simulator stress test does not cover: structure and safety features in the code.
  function competitionStatic(src) {
    const out = { checks: [], pass: false };
    const k = compileOrFail(src); if (k.fail) { out.checks.push({ ok: false, text: k.fail }); return out; }
    const code = codeOnly(src), add = (ok, good, bad) => out.checks.push({ ok, text: ok ? good : bad });
    add(!/\bdelay\s*\(/.test(code), 'No delay() calls.', 'Uses delay(). Blocking code cannot stop immediately when the track opens.');
    const en = /\benum\b[^{]*\{([^}]*)\}/.exec(code), nStates = en ? en[1].split(',').filter(x => x.trim()).length : 0;
    add(nStates >= 3, `${nStates} states in the enum.`, nStates ? `Only ${nStates} states in the enum. The task asks for at least three.` : 'No enum of states found. Three or more named states are required (any clear structure is accepted by the graders, but this check looks for an enum).');
    add(/competitionMode\s*\(\s*(true|1)\s*\)/.test(code), 'competitionMode is on.', 'competitionMode is not turned on. It holds every output off while the track is open.');
    const deb = /debounceInputs\s*\(\s*([0-9]+)/.exec(code);
    add(!!deb && +deb[1] >= 5, deb ? `Inputs debounced with a ${deb[1]} ms window.` : '', deb ? `The debounce window is ${deb[1]} ms. About 15 ms is recommended.` : 'Inputs are not debounced. Add robot.debounceInputs(15); a single unfiltered check of the track input is grounds for disqualification.');
    out.pass = out.checks.every(c => c.ok);
    return out;
  }

  // Task 4: one 40 s match. Nothing moves before the track closes, something runs during the match,
  // and everything is off within 60 ms of the track opening.
  function competitionRun(src) {
    const out = { checks: [], pass: false };
    const k = compileOrFail(src); if (k.fail) { out.checks.push({ ok: false, text: k.fail }); return out; }
    let sim;
    try { sim = new Sim(k.c, { seed: 2110 }); sim.scheduleMatches([{ start: 5 * S, end: 45 * S }], 0); sim.loadScript([], []); sim.runUntil(48 * S); }
    catch (e) { out.checks.push({ ok: false, text: 'The simulator stopped: ' + e.message }); return out; }
    if (sim.error) { out.checks.push({ ok: false, text: `The simulator stopped at line ${sim.error.line}: ${sim.error.message}` }); return out; }
    const ids = ['M1', 'M2', 'D1', 'D2', 'D3', 'D4'], NAME = { M1: 'Motor 1', M2: 'Motor 2', D1: 'DO1', D2: 'DO2', D3: 'DO3', D4: 'DO4' };
    const any = (from, to) => ids.filter(id => (sim.tl.sig[id] || []).some(e => e[0] >= from * S && e[0] <= to * S && e[1] !== 0) || (at(sim.tl.sig[id], from * S) !== 0));
    const before = any(0, 4.95), during = any(5.2, 44.9), after = ids.filter(id => at(sim.tl.sig[id], 45.06 * S) !== 0 || (sim.tl.sig[id] || []).some(e => e[0] > 45.06 * S && e[1] !== 0));
    const names = a => a.map(id => NAME[id]).join(', ');
    out.checks.push({ ok: !before.length, text: !before.length ? 'Nothing is driven during 5 s of waiting with the track open.' : `${names(before)} driven before the track closed.` });
    out.checks.push({ ok: during.length > 0, text: during.length ? `Active during the 40 s match: ${names(during)}.` : 'No output is driven at any time during the 40 s match. At least one output must operate while the track is closed.' });
    out.checks.push({ ok: !after.length, text: !after.length ? 'Every output is off within 60 ms of the track opening, and stays off.' : `${names(after)} still driven after the track opened.` });
    out.pass = out.checks.every(c => c.ok);
    return out;
  }

  const api = { countPresses, encoderMotor, timedOutputs, competitionStatic, competitionRun, codeOnly };
  if (isNode) module.exports = api; else window.TrainerTests = api;
})();
