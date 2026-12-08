// ME2110 Mechatronics Trainer: the Training page.
// Walks students through Mechatronics Tasks 0 to 2 step by step, with wiring figures from the
// Teensy Mechatronics Manual, live demos from the Learn window, sketches to upload, and checks
// that tick themselves from what the Teensy prints. Tasks 3 and 4 are assigned here and built
// in the Logic Sandbox pages.
//
// Data in: window.TrainerContent (tasks), window.TrainerSketches (sketch text by name),
// window.TrainerFigures (manual figures as data URLs), window.TrainerTests (simulator checks).
// The Teensy connection is the app's telemetry link, shared through hooks.hw.
'use strict';
(function () {
  const TR = window.SandboxTrainer = {};
  const TC = window.TrainerContent, SK = window.TrainerSketches || {}, FIG = window.TrainerFigures || {};
  const LEARN = window.SandboxLearn;

  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k]; if (v == null || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c instanceof Node ? c : String(c));
    return e;
  }
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const md = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\[\[([\w.]+)\|([^\]]+)\]\]/g, '<a href="#" class="tlearn" data-learn="$1">$2</a>');
  const P_ = (tag, s, cls) => h(tag, { class: cls || null, html: md(s) });

  let H = null;          // hooks from app.js
  let P = null;          // saved progress
  const save = () => H.store.set('trainer', P);

  // every step in order, with its task
  const STEPS = [];
  for (const t of TC.tasks) { if (t.steps) for (const s of t.steps) STEPS.push({ task: t, step: s }); }
  const taskOf = id => TC.tasks.find(t => t.id === id);
  const stepOf = id => STEPS.find(x => x.step.id === id);

  // ------------------------------------------------------------------ monitor: what the Teensy has shown
  // Transient readings live here. Anything that proves a check is written into P (sticky).
  const M = { header: '', lines: [], lastPress: null, us: [], enc: [], encMin: null, encMax: null, sensors: null };

  function sticky(key, val = true) { if (!P.auto[key]) { P.auto[key] = val; save(); return true; } return false; }

  function feedLine(raw) {
    const s = String(raw).replace(/\r/g, '').trim(); if (!s) return;
    M.lines.push(s); if (M.lines.length > 400) M.lines.splice(0, M.lines.length - 400);
    let m, changed = false;
    // headers: the first line each training sketch prints
    if (/^(ME2110 Actuator|=== ME2110 LIDAR|Ultrasonic Sensor Reading|Button Toggle Exercise|Ultrasonic Moving Average|TASK\d)/.test(s)) {
      M.header = s.replace(/^=+\s*|\s*=+$/g, ''); M.lastPress = null; M.sensors = null; changed = true;
      if (/^ME2110 Actuator/.test(s)) sticky('kit:act');
    }
    // ME2110_Actuator_and_Inputs: "DI4 ON" / "DI4 OFF", "Outputs Active, Motor Direction 1"
    if ((m = /^DI(\d) (ON|OFF)/.exec(s))) {
      const n = m[1];
      if (m[2] === 'ON') P.auto['swc' + n] = true;
      else if (P.auto['swc' + n]) sticky('sw:' + n);
      changed = true;
    }
    if ((m = /Motor Direction (\d)/.exec(s))) { sticky(m[1] === '2' ? 'out:rev' : 'out:fwd'); changed = true; }
    // ME2110_LIDAR_Test: "Found device at 0x29", "123 mm"
    if (/Found device at 0x29/.test(s)) { sticky('lidar:found'); changed = true; }
    if ((m = /^(-?\d+) mm$/.exec(s))) { const v = +m[1]; M.sensors = { k: 'LIDAR', v: v + ' mm' }; if (v >= 0 && v < 120) sticky('lidar:near'); if (v > 400 && v < 8190) sticky('lidar:far'); changed = true; }
    // ME2110_Ultrasonic_Test: "Ultrasound Distance Value: 23 cm"
    if ((m = /^Ultrasound Distance Value: (-?\d+)/.exec(s))) { const v = +m[1]; M.sensors = { k: 'Ultrasonic', v: v + ' cm' }; if (v > 0 && v < 15) sticky('us:near'); if (v > 50 && v < 1000) sticky('us:far'); changed = true; }
    // ME2110_Encoder_Test: "Encoder Count: 12\tEncoder Direction: 1"
    if ((m = /^Encoder Count: (-?\d+)/.exec(s))) {
      const enc = +m[1]; M.sensors = { k: 'Encoder count', v: String(enc) };
      M.encMin = M.encMin === null ? enc : Math.min(M.encMin, enc); M.encMax = M.encMax === null ? enc : Math.max(M.encMax, enc);
      if (enc - M.encMin >= 24) sticky('enc:up');
      if (M.encMax - enc >= 24) sticky('enc:down');
      changed = true;
    }
    // ME2110_Potentiometer_Test: "Potentiometer Value: 512"
    if ((m = /^Potentiometer Value: (-?\d+)/.exec(s))) { const v = +m[1]; M.sensors = { k: 'Potentiometer', v: String(v) }; if (v <= 40) sticky('pot:lo'); if (v >= 980) sticky('pot:hi'); changed = true; }
    // Task 1 sketches: "State: ON  | Counter: 3"
    if ((m = /Counter: (\d+)/.exec(s))) {
      const k = +m[1];
      const inc = k === 0 ? 0 : M.lastPress === null ? (k === 1 ? 1 : 0) : k > M.lastPress ? k - M.lastPress : (k === 1 ? 1 : 0);
      M.lastPress = k;
      const tr = P.activeTrial;
      if (tr && inc) { tr.got += inc; save(); }
      changed = true;
    }
    if ((m = /^BOUNCE (CLOSE|OPEN|GLITCH) flips=(\d+) us=(\d+)/.exec(s))) {
      P.bounce.push({ kind: m[1], flips: +m[2], us: +m[3] }); if (P.bounce.length > 200) P.bounce.shift();
      if (P.bounce.filter(b => b.kind !== 'GLITCH').length >= 10) sticky('bounce:10');
      save(); changed = true;
    }
    // Task 2 ultrasonic sketch: "FORWARD  | Reading: 42 cm | Average: 40 cm | Delta: 3 | Speed: 180 | Trend: Farther"
    if ((m = /^(FORWARD|BACKWARD)\s*\| Reading: (-?\d+) cm \| Average: (-?\d+) cm \| Delta: (-?\d+) \| Speed: (\d+)/.exec(s))) {
      const back = m[1] === 'BACKWARD', sp = +m[5] * (back ? -1 : 1);
      M.us.push({ t: performance.now(), raw: +m[2], avg: +m[3], sp, N: P.usN || 20 }); if (M.us.length > 600) M.us.shift();
      sticky('us2:data'); sticky(back ? 'us2:back' : 'us2:fwd'); usMeasure(); changed = true;
    }
    if (/^SAFETY STOP \| Avg/.test(s)) { M.us.push({ t: performance.now(), sp: 0, stop: true }); sticky('us2:close'); changed = true; }
    if (/^SAFETY STOP \| sustained NO ECHO/.test(s)) { M.us.push({ t: performance.now(), sp: 0, stop: true }); sticky('us2:noecho'); changed = true; }
    if ((m = /^COUNT (-?\d+) SPEED (-?\d+)/.exec(s))) {
      const c = +m[1], sp = +m[2];
      M.enc.push({ t: performance.now(), c, sp }); if (M.enc.length > 600) M.enc.shift();
      encRules(c, sp); changed = true;
    }
    if (changed) scheduleRender();
  }
  function encRules(c, sp) {
    const e = P.encCtl || (P.encCtl = {});
    if (Math.abs(c) <= 4 && sp === 0) e.home = true;
    if (c > 10 && sp > 0) { e.fwd = true; e.fwdPts = (e.fwdPts || []).concat([[c, sp]]).slice(-50); }
    if (c < -10 && sp < 0) e.rev = true;
    const pts = e.fwdPts || [];
    if (pts.some(a => pts.some(b => b[0] > a[0] + 12 && b[1] > a[1]))) e.grow = true;
    if (e.home && e.fwd && e.rev && e.grow) sticky('enc:ctl');
    save();
  }
  // spread of the readings while the target is still: the steadiest 3 s window seen at this N
  function std(a) { if (a.length < 2) return 0; const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) * (y - m), 0) / (a.length - 1)); }
  function usMeasure() {
    const now = performance.now(), N = P.usN || 20;
    const win = M.us.filter(x => x.N === N && x.raw != null && now - x.t <= 3000);
    if (win.length < 20) return;
    const r = std(win.map(x => x.raw)), a = std(win.map(x => x.avg));
    const cur = P.smooth[N];
    if (!cur || r < cur.raw) P.smooth[N] = { raw: +r.toFixed(1), avg: +a.toFixed(1) };
    if (P.smooth[5] && P.smooth[20] && P.smooth[40]) sticky('us2:table');
    save();
  }

  // ------------------------------------------------------------------ check state
  function checkKey(stepId, c) { return stepId + ':' + c.id; }
  function autoOk(rule, step) {
    if (!rule) return false;
    if (rule === 'sim') return !!(P.sim[step.id] && P.sim[step.id].pass);
    if (rule.startsWith('trials:')) {
      const T = P.trials[step.id] || [];
      if (rule === 'trials:3') return T.length >= 3;
      if (rule === 'trials:match3') return T.length >= 3 && T.slice(-3).every(t => t.n > 0 && t.got === t.n);
    }
    return !!P.auto[rule];
  }
  function isDone(step, c) { return !!P.checks[checkKey(step.id, c)] || autoOk(c.auto, step); }
  function stepProgress(step) {
    const cs = step.checks || []; if (!cs.length) return { done: 0, total: 0, full: !!P.visited[step.id] };
    const done = cs.filter(c => isDone(step, c)).length;
    return { done, total: cs.length, full: done === cs.length };
  }
  function taskProgress(task) {
    if (!task.steps) { const cl = (task.brief && task.brief.checklist) ? (task.brief.shakedown || []).length : 0; const d = (P.brief[task.id] || []).filter(Boolean).length; return { done: d, total: cl, full: cl > 0 && d === cl }; }
    let d = 0, t = 0; for (const s of task.steps) { if (s.optional) continue; const p = stepProgress(s); d += p.done; t += p.total; }
    return { done: d, total: t, full: t > 0 && d === t };
  }

  // ------------------------------------------------------------------ figures
  function figure(f) {
    const src = FIG[f.key]; if (!src) return null;
    const img = h('img', { src, alt: f.cap, loading: 'lazy' });
    const fig = h('figure', { class: 'trfig' },
      h('button', { type: 'button', class: 'trfigbtn', title: 'Enlarge', 'aria-label': 'Enlarge figure: ' + f.cap, onclick: () => lightbox(src, f.cap) }, img),
      h('figcaption', null, f.cap, f.page ? h('span', { class: 'trpage' }, ` Teensy Mechatronics Manual, p. ${f.page}.`) : null));
    return fig;
  }
  function lightbox(src, cap) {
    const close = () => { box.remove(); document.removeEventListener('keydown', key); };
    const key = e => { if (e.key === 'Escape') close(); };
    const box = h('div', { class: 'trlight', role: 'dialog', 'aria-label': cap, onclick: e => { if (e.target === box) close(); } },
      h('figure', null, h('img', { src, alt: cap }), h('figcaption', null, cap)),
      h('button', { type: 'button', class: 'btn small trlightx', onclick: close }, 'Close'));
    document.body.append(box); document.addEventListener('keydown', key); box.querySelector('button').focus();
  }

  // ------------------------------------------------------------------ Learn demos embedded in a step
  let demo = null, demoRaf = 0;
  function stopDemo() { cancelAnimationFrame(demoRaf); demoRaf = 0; if (demo && demo.stop) try { demo.stop(); } catch (_) { } demo = null; }
  function embedDemo(id) {
    const e = (LEARN.lib || []).find(x => x.id === id) || (LEARN.con || []).find(x => x.id === id);
    if (!e || !e.demo) return null;
    const box = h('div', { class: 'ldemo' });
    const wrap = h('div', { class: 'ldemowrap trdemo', role: 'group', 'aria-label': 'Live demo: ' + e.title },
      h('div', { class: 'ldemohead' }, h('span', null, 'Live demo: ' + (e.nav || e.title)), e.demoHint ? h('span', { class: 'ldemohint' }, e.demoHint) : null),
      box);
    try { demo = e.demo(box, LEARN.kit) || null; } catch (err) { console.error(err); return null; }
    box.querySelectorAll('canvas.lcv').forEach(c => c.setAttribute('aria-label', `Animated demo for ${e.nav || e.title}. The readouts below it give the same information as text.`));
    if (demo && demo.tick) {
      let last = performance.now();
      const loop = ts => { demoRaf = requestAnimationFrame(loop); const dt = Math.min(50, ts - last); last = ts; if (!document.body.classList.contains('page-train')) return; try { demo.tick(dt); } catch (_) { } };
      demoRaf = requestAnimationFrame(loop);
    }
    return wrap;
  }

  // ------------------------------------------------------------------ sketches
  function sketchText(step) {
    let s = SK[step.sketch] || '';
    return s;
  }
  function sketchBlock(step) {
    const src = sketchText(step), name = step.sketch;
    const copyB = h('button', { type: 'button', class: 'btn small primary' }, 'Copy for Arduino IDE');
    copyB.addEventListener('click', async () => { try { await navigator.clipboard.writeText(src); copyB.textContent = 'Copied'; } catch (_) { copyB.textContent = 'Copy blocked: select the code'; } setTimeout(() => copyB.textContent = 'Copy for Arduino IDE', 1600); });
    const dl = h('button', { type: 'button', class: 'btn small', onclick: () => download(name + '.ino', src) }, 'Download .ino');
    const sim = h('button', { type: 'button', class: 'btn small', title: 'Open this sketch on the Code page and run it on the virtual board', onclick: () => H.openSketch(src, step.title) }, step.editOnCodePage ? 'Open on the Code page' : 'Try it in the simulator');
    const parts = [];
    if (!step.hideSketch) parts.push(h('pre', { class: 'lcode trcode', tabindex: '0', 'aria-label': 'Sketch ' + name, html: H.highlight(src) }));
    parts.push(h('div', { class: 'lcodebar' }, step.hideSketch ? null : copyB, step.hideSketch ? null : dl, sim, step.sketchNote ? h('span', { class: 'lcodenote', html: md(step.sketchNote) }) : null));
    return h('section', { class: 'trsec' }, h('h3', null, step.hideSketch ? 'Starting sketch' : 'Sketch'), parts);
  }
  function copyBtn(text, label) {
    const b = h('button', { type: 'button', class: 'btn small' }, label);
    b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch (_) { b.textContent = 'Copy blocked: select the code'; } setTimeout(() => b.textContent = label, 1600); });
    return b;
  }
  function download(name, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = name;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }

  // ------------------------------------------------------------------ Teensy strip
  let strip = null;
  function renderStrip() {
    const st = H.hw.status(), live = ['streaming', 'nohello', 'connected', 'reconnected', 'waiting', 'opening'].includes(st);
    const sup = H.hw.supported();
    const txt = !sup ? 'This browser cannot open USB ports. Use Chrome or Edge, or paste the Serial Monitor text.'
      : { idle: 'Teensy not connected', opening: 'Opening the port…', connected: 'Connected. Waiting for the sketch…', reconnected: 'Reconnected. Waiting for the sketch…', waiting: 'Connected. Waiting for the sketch…', nohello: 'Connected', streaming: 'Connected, telemetry streaming', cancelled: 'No Teensy picked', busy: 'The port is in use. Close the Arduino IDE Serial Monitor.', lost: 'Connection lost. Replug the USB cable.', unsupported: 'This browser cannot open USB ports' }[st] || st;
    strip.querySelector('.trdot').className = 'trdot ' + (st === 'streaming' || st === 'nohello' ? 'on' : live ? 'wait' : 'off');
    strip.querySelector('.trst').textContent = txt;
    strip.querySelector('.trrun').innerHTML = (M.header ? 'Running: <code>' + esc(M.header) + '</code>' : '') + (M.sensors ? ` <span class="trlast">${esc(M.sensors.k)}: <b>${esc(M.sensors.v)}</b></span>` : '');
    const b = strip.querySelector('.trconn'); b.hidden = !sup; b.textContent = live || st === 'lost' ? 'Disconnect' : 'Connect Teensy'; b.classList.toggle('primary', !(live || st === 'lost'));
    const log = strip.querySelector('.trlog'); if (log && !log.hidden) { log.textContent = M.lines.slice(-12).join('\n'); log.scrollTop = log.scrollHeight; }
  }
  function buildStrip() {
    const log = h('pre', { class: 'trlog', hidden: true, 'aria-live': 'off', 'aria-label': 'Latest lines from the Teensy' });
    const paste = h('div', { class: 'trpaste', hidden: true },
      h('label', { for: 'trpastebox' }, 'Paste text from the Arduino IDE Serial Monitor. The Trainer reads it the same way as a live connection.'),
      h('textarea', { id: 'trpastebox', rows: 5, spellcheck: 'false' }),
      h('div', { class: 'lcodebar' }, h('button', { type: 'button', class: 'btn small primary', onclick: () => { const ta = paste.querySelector('textarea'); ta.value.split('\n').forEach(feedLine); ta.value = ''; paste.hidden = true; H.status('Read the pasted Serial Monitor text.', 'good'); render(); } }, 'Read pasted text'),
        h('button', { type: 'button', class: 'btn small', onclick: () => { paste.hidden = true; } }, 'Cancel')));
    strip = h('div', { class: 'trstrip', role: 'region', 'aria-label': 'Teensy connection' },
      h('div', { class: 'trstripl' },
        h('span', { class: 'trdot off', 'aria-hidden': 'true' }), h('span', { class: 'trst', role: 'status' }), h('span', { class: 'trrun' })),
      h('div', { class: 'trstripr' },
        h('button', { type: 'button', class: 'btn small trconn primary', onclick: async () => { const st = H.hw.status(); if (['streaming', 'nohello', 'connected', 'reconnected', 'waiting', 'opening', 'lost'].includes(st)) await H.hw.disconnect(); else await H.hw.connect(); renderStrip(); } }, 'Connect Teensy'),
        h('button', { type: 'button', class: 'btn small', 'aria-expanded': 'false', onclick: e => { log.hidden = !log.hidden; e.currentTarget.setAttribute('aria-expanded', String(!log.hidden)); renderStrip(); } }, 'Serial lines'),
        h('button', { type: 'button', class: 'btn small', onclick: () => { paste.hidden = !paste.hidden; if (!paste.hidden) paste.querySelector('textarea').focus(); } }, 'Paste Serial Monitor text')),
      log, paste);
    return strip;
  }

  // ------------------------------------------------------------------ panels
  function trialsPanel(step) {
    const T = P.trials[step.id] || (P.trials[step.id] = []);
    const active = P.activeTrial && P.activeTrial.step === step.id ? P.activeTrial : null;
    const wrongSketch = M.header && step.expectHeader && !M.header.startsWith(step.expectHeader);
    const nIn = h('input', { type: 'number', min: 1, max: 99, value: active ? active.n : (P.lastN || 10), class: 'trnum', 'aria-label': 'Presses to make', disabled: active ? true : null });
    const gotIn = h('input', { type: 'number', min: 0, max: 999, value: active ? active.got : '', class: 'trnum', 'aria-label': 'Presses counted', placeholder: '0', oninput: e => { if (P.activeTrial) { P.activeTrial.got = +e.target.value || 0; save(); } } });
    const start = h('button', { type: 'button', class: 'btn small primary', onclick: () => { const n = Math.max(1, Math.min(99, +nIn.value || 10)); P.lastN = n; P.activeTrial = { step: step.id, n, got: 0 }; save(); render(); } }, 'Start trial');
    const finish = h('button', { type: 'button', class: 'btn small primary', onclick: () => { const a = P.activeTrial; T.push({ n: a.n, got: a.got }); P.activeTrial = null; save(); render(); } }, 'Finish trial');
    const cancel = h('button', { type: 'button', class: 'btn small', onclick: () => { P.activeTrial = null; save(); render(); } }, 'Cancel');
    const rows = T.map((t, i) => h('tr', { class: t.got === t.n ? 'ok' : 'bad' }, h('td', null, String(i + 1)), h('td', null, String(t.n)), h('td', null, String(t.got)), h('td', null, t.got === t.n ? 'match' : (t.got > t.n ? '+' : '') + (t.got - t.n)),
      h('td', null, h('button', { type: 'button', class: 'linkbtn', 'aria-label': 'Delete trial ' + (i + 1), onclick: () => { T.splice(i, 1); save(); render(); } }, 'Delete'))));
    return h('section', { class: 'trsec trpanel' }, h('h3', null, 'Trials'),
      wrongSketch ? h('p', { class: 'trnote warn', html: md(`The Teensy is running \`${M.header}\`. Upload the sketch for this step.`) }) : null,
      active
        ? h('div', { class: 'trtrial live' }, h('div', { class: 'trbig', 'aria-live': 'polite' }, h('span', null, 'Pressed'), h('b', null, String(active.n)), h('span', null, 'Counted'), h('b', { class: active.got === active.n ? 'okc' : active.got > active.n ? 'badc' : '' }, String(active.got))),
          h('p', { class: 'trnote' }, `Press switch 4 ${active.n} times. The count fills in from the Teensy. Without a live connection, type the count from the Serial Monitor.`), h('div', { class: 'lrow' }, h('label', { class: 'trlbl' }, 'Counted ', gotIn), finish, cancel))
        : h('div', { class: 'lrow' }, h('label', { class: 'trlbl' }, 'Presses to make ', nIn), start),
      T.length ? h('table', { class: 'trtable' }, h('thead', null, h('tr', null, ['Trial', 'Pressed', 'Counted', 'Difference', ''].map(x => h('th', null, x)))), h('tbody', null, rows)) : null);
  }
  function bounceStats() {
    const ev = P.bounce.filter(b => b.kind !== 'GLITCH');
    if (!ev.length) return null;
    const us = ev.map(b => b.us).sort((a, b) => a - b), max = us[us.length - 1], med = us[Math.floor(us.length / 2)];
    const rec = Math.max(5, Math.ceil((2 * max / 1000) / 5) * 5);
    return { n: ev.length, max, med, rec, glitch: P.bounce.length - ev.length };
  }
  const WIN = 15;   // the Activity 2 debounce window, ms
  function bouncePanel() {
    const st = bounceStats(), ev = P.bounce.slice(-60);
    const W = 560, Hh = 150, maxUs = Math.max(1000, ...ev.map(b => b.us)) * 1.15;
    const svg = [`<svg viewBox="0 0 ${W} ${Hh}" class="trchart" role="img" aria-label="Bounce time for each change of switch 4, in milliseconds">`];
    for (let g = 0; g <= 4; g++) { const y = 12 + (Hh - 34) * (1 - g / 4); svg.push(`<line x1="36" x2="${W - 6}" y1="${y}" y2="${y}" class="grid"/><text x="30" y="${y + 4}" class="ax" text-anchor="end">${(maxUs * g / 4 / 1000).toFixed(1)}</text>`); }
    { const y = 12 + (Hh - 34) * (1 - Math.min(1, WIN * 1000 / maxUs)); svg.push(`<line x1="36" x2="${W - 6}" y1="${y}" y2="${y}" class="win"/><text x="${W - 8}" y="${Math.max(10, y - 4)}" class="ax win" text-anchor="end">${WIN} ms window${WIN * 1000 > maxUs ? ' (above the chart)' : ''}</text>`); }
    ev.forEach((b, i) => { const x = 44 + i * ((W - 56) / Math.max(1, 59)), y = 12 + (Hh - 34) * (1 - b.us / maxUs); svg.push(`<circle cx="${x}" cy="${y}" r="4.5" class="pt ${b.kind.toLowerCase()}"><title>${b.kind.toLowerCase()} ${(b.us / 1000).toFixed(2)} ms, ${b.flips} flips</title></circle>`); });
    svg.push(`<text x="36" y="${Hh - 4}" class="ax">each change of switch 4, oldest to newest · ms of bounce</text></svg>`);
    return h('section', { class: 'trsec trpanel' }, h('h3', null, 'Bounce measurements'),
      h('div', { class: 'trlegend' }, h('span', { class: 'k close' }, 'press (closing)'), h('span', { class: 'k open' }, 'release (opening)')),
      h('div', { html: svg.join('') }),
      st ? h('div', { class: 'lstats' }, stat('Changes measured', st.n), stat('Median bounce', (st.med / 1000).toFixed(2) + ' ms'), stat('Longest bounce', (st.max / 1000).toFixed(2) + ' ms'), stat('Window with 2x margin', st.rec + ' ms'))
        : h('p', { class: 'trnote' }, 'No measurements yet. Press and release the button on #1 with the sketch running.'),
      st ? h('p', { class: 'trnote ' + (st.max / 1000 < WIN ? 'good' : 'warn'), html: md(st.max / 1000 < WIN ? `The longest bounce, ${(st.max / 1000).toFixed(2)} ms, fits inside the ${WIN} ms window used in Activity 2.` : `The longest bounce, ${(st.max / 1000).toFixed(2)} ms, is longer than the ${WIN} ms window. Check the wiring first: a loose terminal looks like a long bounce.`) }) : null,
      st && st.glitch ? h('p', { class: 'trnote' }, `${st.glitch} glitch${st.glitch > 1 ? 'es' : ''}: the contacts moved and settled back. Noise like this is another reason to debounce.`) : null,
      P.bounce.length ? h('div', { class: 'lrow' }, h('button', { type: 'button', class: 'btn small', onclick: () => { P.bounce = []; delete P.auto['bounce:10']; save(); render(); } }, 'Clear measurements')) : null);
  }
  function stat(l, v) { return h('div', { class: 'lstat' }, h('span', null, l), h('b', null, String(v))); }
  // a small two-trace chart of the last 10 s; series: [{ key, cls, label }]
  function trace(data, series, o = {}) {
    const W = 560, Hh = 170, now = performance.now(), span = 10000;
    const pts = data.filter(d => now - d.t <= span);
    const vals = pts.flatMap(p => series.map(s => p[s.key])).filter(v => v != null);
    let lo = o.min != null ? o.min : Math.min(...vals, 0), hi = o.max != null ? o.max : Math.max(...vals, 1);
    if (hi - lo < 10) { hi += 5; lo -= 5; }
    const X = t => 40 + (W - 50) * (1 - (now - t) / span), Y = v => 10 + (Hh - 30) * (1 - (v - lo) / (hi - lo));
    const out = [`<svg viewBox="0 0 ${W} ${Hh}" class="trchart" role="img" aria-label="${esc(o.label || 'Live readings, last 10 seconds')}">`];
    for (let g = 0; g <= 4; g++) { const v = lo + (hi - lo) * g / 4, y = Y(v); out.push(`<line x1="40" x2="${W - 10}" y1="${y}" y2="${y}" class="grid"/><text x="34" y="${y + 4}" class="ax" text-anchor="end">${Math.round(v)}</text>`); }
    if (o.zero) out.push(`<line x1="40" x2="${W - 10}" y1="${Y(0)}" y2="${Y(0)}" class="zero"/>`);
    for (const b of o.bands || []) out.push(`<rect x="40" width="${W - 50}" y="${Y(b[1])}" height="${Math.max(1, Y(b[0]) - Y(b[1]))}" class="band"/>`);
    for (const s of series) {
      const d = pts.filter(p => p[s.key] != null).map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)},${Y(p[s.key]).toFixed(1)}`).join('');
      if (d) out.push(`<path d="${d}" class="ln ${s.cls}"/>`);
    }
    out.push(`<text x="40" y="${Hh - 4}" class="ax">last 10 s${o.unit ? ' · ' + o.unit : ''}</text></svg>`);
    return h('div', { class: 'trchartw' }, h('div', { class: 'trlegend' }, series.map(s => h('span', { class: 'k ' + s.cls }, s.label))), h('div', { html: out.join('') }));
  }
  function usPanel(step) {
    const pts = M.us, last = [...pts].reverse().find(x => x.raw != null);
    const parts = [h('h3', null, 'Live: ultrasonic and motor')];
    if (step.usTable) {
      parts.push(h('div', { class: 'lrow' }, h('span', { class: 'trlbl' }, 'numReadings in the uploaded sketch'),
        h('div', { class: 'lseg', role: 'group', 'aria-label': 'numReadings in the uploaded sketch' }, [5, 20, 40].map(n => h('button', { type: 'button', class: (P.usN || 20) === n ? 'on' : '', 'aria-pressed': (P.usN || 20) === n ? 'true' : 'false', onclick: () => { P.usN = n; save(); render(); } }, String(n))))));
    }
    parts.push(pts.length ? trace(pts, [{ key: 'raw', cls: 'raw', label: 'reading (cm)' }, { key: 'avg', cls: 'avg', label: 'moving average (cm)' }], { unit: 'cm', bands: [[10, 15]], label: 'Ultrasonic reading and moving average, last 10 seconds. The shaded band is the 10 to 15 cm safety hysteresis.' })
      : h('p', { class: 'trnote', html: md('Waiting for `FORWARD | Reading: …` lines from the Teensy. `setup()` waits for 20 good readings first.') }));
    if (pts.length) parts.push(trace(pts, [{ key: 'sp', cls: 'spd', label: 'motor command (+ forward, - backward, 0 stopped)' }], { min: -255, max: 255, zero: true, label: 'Motor command' }));
    if (last) parts.push(h('div', { class: 'lstats' }, stat('Reading', last.raw + ' cm'), stat('Average', last.avg + ' cm'), stat('Motor', last.sp > 0 ? 'forward ' + last.sp : last.sp < 0 ? 'backward ' + (-last.sp) : 'stopped')));
    parts.push(h('ul', { class: 'trrules' }, [['us2:fwd', 'Forward'], ['us2:back', 'Backward'], ['us2:close', 'Too-close stop'], ['us2:noecho', 'No-echo stop (optional: point at open sky or cover the sensor)']].map(([k, l]) => h('li', { class: P.auto[k] ? 'ok' : '' }, l))));
    if (step.usTable) {
      const lagRec = P.rec[step.id + ':lag'] || (P.rec[step.id + ':lag'] = {});
      parts.push(h('table', { class: 'trtable' }, h('thead', null, h('tr', null, ['numReadings', 'Reading spread (cm)', 'Average spread (cm)', 'Lag observed'].map(x => h('th', null, x)))),
        h('tbody', null, [5, 20, 40].map(n => { const r = P.smooth[n]; return h('tr', null, h('td', null, String(n)), h('td', null, r ? String(r.raw) : 'not yet'), h('td', null, r ? String(r.avg) : 'not yet'),
          h('td', null, h('input', { type: 'text', class: 'trin', value: lagRec[n] || '', 'aria-label': `Lag observed with ${n} readings`, oninput: e => { lagRec[n] = e.target.value; save(); } }))); }))));
      parts.push(h('p', { class: 'trnote' }, 'Spread fills in after 3 s of readings. Hold the target still: the steadiest 3 s is kept for each setting.'));
    }
    return h('section', { class: 'trsec trpanel' }, parts);
  }
  function encPanel() {
    return h('section', { class: 'trsec trpanel' }, h('h3', null, 'Live: encoder and motor command'),
      M.enc.length ? trace(M.enc, [{ key: 'c', cls: 'avg', label: 'encoder count' }], { zero: true, label: 'Encoder count' }) : h('p', { class: 'trnote', html: md('Waiting for `COUNT … SPEED …` lines from the Teensy.') }),
      M.enc.length ? trace(M.enc, [{ key: 'sp', cls: 'spd', label: 'motor speed (+ forward, - reverse)' }], { min: -255, max: 255, zero: true, label: 'Motor command' }) : null,
      h('ul', { class: 'trrules' }, [['home', 'Stopped at home'], ['fwd', 'Forward for positive counts'], ['rev', 'Reverse for negative counts'], ['grow', 'Speed grows with the count']].map(([k, l]) => h('li', { class: (P.encCtl || {})[k] ? 'ok' : '' }, l))));
  }
  function simPanel(step) {
    const r = P.sim[step.id];
    const run = h('button', { type: 'button', class: 'btn small primary', onclick: () => {
      const src = H.codeText();
      const res = window.TrainerTests[step.test](src, step.testOpts || {});
      P.sim[step.id] = { pass: res.pass, checks: res.checks, at: Date.now() }; save(); render();
      H.status(res.pass ? 'Simulator check passed.' : 'Simulator check found problems. See the Training page.', res.pass ? 'good' : 'warn');
    } }, 'Check the Code page sketch');
    const open = h('button', { type: 'button', class: 'btn small', onclick: () => H.openSketch(sketchText(step), step.title) }, 'Open on the Code page');
    const go = h('button', { type: 'button', class: 'btn small', onclick: () => H.setPage('code') }, 'Go to the Code page');
    return h('section', { class: 'trsec trpanel' }, h('h3', null, 'Simulator check'),
      h('p', { class: 'trnote', html: md(step.test === 'countPresses' ? 'Runs the sketch on the Code page with six bouncing presses of switch 4. Every press must count once, with no `delay()`.' : 'Runs the sketch on the Code page while the encoder turns forward and back. The Motor 1 command must follow the requirements.') }),
      h('div', { class: 'lcodebar' }, run, open, go),
      r ? h('ul', { class: 'trrules' }, r.checks.map(c => h('li', { class: c.ok ? 'ok' : 'bad' }, c.text))) : null);
  }

  // ------------------------------------------------------------------ hints
  function hintsBlock(step) {
    const n = P.hints[step.id] || 0, hs = step.hints;
    return h('section', { class: 'trsec' }, h('h3', null, 'Hints'),
      h('ol', { class: 'trhints' }, hs.slice(0, n).map(x => h('li', { html: md(x) }))),
      n < hs.length ? h('button', { type: 'button', class: 'btn small', onclick: () => { P.hints[step.id] = n + 1; save(); render(); } }, n ? `Show hint ${n + 1} of ${hs.length}` : `Show a hint (${hs.length})`) : h('p', { class: 'trnote' }, 'All hints shown.'));
  }

  // ------------------------------------------------------------------ views
  let root = null, nav = null, main = null, cur = null;
  function levelChip(lv) { const L = TC.levels[lv]; return h('span', { class: 'trlvl ' + lv, title: L.desc }, L.label); }
  function renderNav() {
    nav.innerHTML = '';
    nav.append(h('button', { type: 'button', class: 'trni home' + (cur === 'home' ? ' on' : ''), onclick: () => go('home') }, 'Overview'));
    for (const t of TC.tasks) {
      const tp = taskProgress(t);
      const tb = h('button', { type: 'button', class: 'trni task' + (cur === t.id ? ' on' : '') + (tp.full ? ' full' : ''), onclick: () => go(t.id) },
        h('span', { class: 'trnum0' }, String(t.num)), h('span', { class: 'trnt' }, t.title), tp.total ? h('span', { class: 'trcount' }, `${tp.done}/${tp.total}`) : null);
      nav.append(tb);
      if (t.steps && (cur === t.id || t.steps.some(s => s.id === cur))) {
        const ol = h('ol', { class: 'trsteps' });
        t.steps.forEach((s, i) => { const sp = stepProgress(s); ol.append(h('li', null, h('button', { type: 'button', class: 'trni step' + (cur === s.id ? ' on' : '') + (sp.full ? ' full' : ''), 'aria-current': cur === s.id ? 'step' : null, onclick: () => go(s.id) }, h('span', { class: 'trtick', 'aria-hidden': 'true' }), h('span', { class: 'trnt' }, `${t.num}.${i + 1} ${s.title}`), sp.full ? h('span', { class: 'sr' }, ' (complete)') : null))); });
        nav.append(ol);
      }
    }
    const resetB = h('button', { type: 'button', class: 'linkbtn trreset', onclick: () => {
      if (resetB.dataset.armed) { P = fresh(); save(); render(); H.status('Training progress cleared.'); return; }
      resetB.dataset.armed = '1'; resetB.textContent = 'Press again to clear all progress'; setTimeout(() => { delete resetB.dataset.armed; resetB.textContent = 'Clear progress'; }, 3000);
    } }, 'Clear progress');
    nav.append(h('div', { class: 'trnavfoot' }, resetB));
  }
  function homeView() {
    const v = h('article', { class: 'trdoc' });
    v.append(h('div', { class: 'trkick' }, 'ME2110 Mechatronics Training'), h('h2', null, 'From a box of parts to a robot that cannot be disqualified'));
    v.append(P_('p', 'Five tasks build the mechatronics skills every ME2110 robot needs. The first three run here, one step at a time, with the wiring, the code and what to look for. Help fades as skills grow. Tasks 3 and 4 are built in the **Logic Sandbox**: the State Builder, Code and Analysis pages in the top bar.', 'trlead'));
    const grid = h('div', { class: 'trcards' });
    for (const t of TC.tasks) {
      const tp = taskProgress(t);
      grid.append(h('button', { type: 'button', class: 'trcard' + (tp.full ? ' full' : ''), onclick: () => go(t.id) },
        h('div', { class: 'trcardh' }, h('span', { class: 'trnum0' }, String(t.num)), levelChip(t.level), t.sandbox ? h('span', { class: 'trlvl sbx' }, 'In the Logic Sandbox') : null),
        h('b', null, t.title), h('span', { html: md(t.sum) }),
        tp.total ? h('span', { class: 'trbar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': tp.total, 'aria-valuenow': tp.done, 'aria-label': t.title + ' progress' }, h('i', { style: `width:${(100 * tp.done / tp.total).toFixed(0)}%` })) : null));
    }
    v.append(grid);
    v.append(h('section', { class: 'trsec' }, h('h3', null, 'What to have ready'), h('ul', null,
      ['The mechatronics kit, the driver board with a Teensy 4.1, and the 12 V supply.', 'A computer for the Arduino IDE, Teensyduino, and the me2110 and VL53L0X libraries (Task 0 covers the installation).', 'Chrome or Edge to connect the Trainer to the Teensy. Other browsers work with pasted Serial Monitor text.', 'The Mechatronics Log, for the notes each task asks for.'].map(x => h('li', { html: md(x) })))));
    const S = TC.submission, R = TC.rca;
    v.append(h('section', { class: 'trsec' }, h('h3', null, 'Submitting the training'), P_('p', S.intro),
      h('p', null, 'Completion is verified by:'), h('ul', null, S.items.map(x => h('li', { html: md(x) }))),
      h('details', { class: 'trmore' }, h('summary', null, 'Recording the video'), h('ul', null, S.video.map(x => h('li', { html: md(x) }))))));
    v.append(h('section', { class: 'trsec' }, h('h3', null, 'Root cause analysis'), P_('p', R.text),
      h('div', { class: 'trrca' }, h('div', { class: 'bad' }, h('b', null, 'Weak'), h('p', null, R.bad)), h('div', { class: 'good' }, h('b', null, 'Strong'), h('p', null, R.good)))));
    v.append(h('section', { class: 'trsec' }, h('h3', null, 'How help fades'), h('dl', { class: 'trlv' }, Object.entries(TC.levels).flatMap(([k, L]) => [h('dt', null, levelChip(k)), h('dd', null, L.desc)]))));
    return v;
  }
  function taskView(t) {
    const v = h('article', { class: 'trdoc' });
    v.append(h('div', { class: 'trkick' }, `Mechatronics Task ${t.num}`), h('h2', null, t.title), h('div', { class: 'trchips' }, levelChip(t.level), t.sandbox ? h('span', { class: 'trlvl sbx' }, 'In the Logic Sandbox') : null));
    v.append(P_('p', t.sum, 'trlead'));
    if (t.warn) v.append(h('div', { class: 'trwarn', role: 'note', html: md('**Warning:** ' + t.warn) }));
    v.append(h('p', { class: 'trout', html: md('**Outcome:** ' + t.outcome) }));
    if (t.steps) {
      v.append(liveSec(() => h('ol', { class: 'trsteplist' }, t.steps.map(s => { const sp = stepProgress(s); return h('li', { class: sp.full ? 'full' : '' }, h('button', { type: 'button', class: 'linkbtn', onclick: () => go(s.id) }, s.title), ' ', levelChip(s.level), s.optional ? h('span', { class: 'trlvl opt' }, 'Optional') : null, sp.total ? h('span', { class: 'trcount' }, ` ${sp.done}/${sp.total}`) : null); }))));
      v.append(h('div', { class: 'lcodebar' }, h('button', { type: 'button', class: 'btn primary', onclick: () => go(t.steps.find(s => !stepProgress(s).full) ? t.steps.find(s => !stepProgress(s).full).id : t.steps[0].id) }, taskProgress(t).done ? 'Continue' : 'Start'), logButton(t)));
    } else v.append(...briefView(t));
    return v;
  }
  function briefView(t) {
    const b = t.brief, out = [];
    const ul = (title, items, cls) => h('section', { class: 'trsec' }, h('h3', null, title), h(cls === 'ol' ? 'ol' : 'ul', { class: cls === 'ol' ? 'trdo' : null }, items.map(x => h('li', { html: md(x) }))));
    out.push(ul('Hardware', b.hardware), ul('Requirements', b.requirements));
    if (b.think) out.push(ul('How to think about this problem', b.think));
    if (b.shakedown) {
      const st = P.brief[t.id] || (P.brief[t.id] = []);
      out.push(h('section', { class: 'trsec' }, h('h3', null, 'Shakedown test'), h('p', { class: 'trnote' }, 'Tick each step as it is done on the real track. Record observations in the Mechatronics Log.'),
        h('ol', { class: 'trchecks' }, b.shakedown.map((x, i) => { const id = `${t.id}-sd${i}`; return h('li', null, h('input', { type: 'checkbox', id, checked: st[i] ? true : null, onchange: e => { st[i] = e.target.checked; save(); renderNav(); } }), h('label', { for: id, html: md(x) })); }))));
    }
    out.push(ul('Deliverables', b.deliverables));
    out.push(ul('Working in the Logic Sandbox', b.tips));
    out.push(h('section', { class: 'trsec' }, h('h3', null, 'Learn'), h('div', { class: 'lsee' }, b.learn.map(id => learnChip(id)))));
    out.push(h('div', { class: 'lcodebar' }, b.open.map(o => h('button', { type: 'button', class: 'btn primary', onclick: () => H.setPage(o.page) }, o.label))));
    return out;
  }
  function learnChip(id) {
    const e = (LEARN.lib || []).find(x => x.id === id) || (LEARN.con || []).find(x => x.id === id); if (!e) return null;
    return h('a', { href: '#', class: 'lchip' + (e.kind === 'lib' || (LEARN.lib || []).includes(e) ? ' fn' : ''), 'data-learn': id }, e.nav || e.title);
  }
  function stepView(task, step) {
    P.visited[step.id] = true;
    const idx = task.steps.indexOf(step);
    const v = h('article', { class: 'trdoc' });
    v.append(h('div', { class: 'trkick' }, `Task ${task.num} · ${task.title} · Step ${idx + 1} of ${task.steps.length}`), h('h2', null, step.title), h('div', { class: 'trchips' }, levelChip(step.level), step.optional ? h('span', { class: 'trlvl opt', title: 'A Trainer extension beyond the Canvas activities. Not counted in progress.' }, 'Optional') : null));
    v.append(h('p', { class: 'trgoal', html: md('**Goal:** ' + step.goal) }));
    if (step.warn) v.append(h('div', { class: 'trwarn', role: 'note', html: md('**Safety:** ' + step.warn) }));
    const body = h('div', { class: 'trcols' }), left = h('div', { class: 'trcol' }), right = h('div', { class: 'trcol' });
    if (step.fig) for (const f of step.fig) { const e = figure(f); if (e) left.append(e); }
    if (step.explain) left.append(h('section', { class: 'trsec' }, h('h3', null, 'How it works'), step.explain.map(x => P_('p', x))));
    if (step.demo) { const d = embedDemo(step.demo); if (d) left.append(d); }
    if (step.note) left.append(h('div', { class: 'trsec trnotebox', html: md('**Note:** ' + step.note) }));
    if (step.learn && step.learn.length) left.append(h('div', { class: 'lsee' }, h('span', null, 'Learn'), step.learn.map(learnChip)));
    if (step.requirements) right.append(h('section', { class: 'trsec' }, h('h3', null, 'Requirements'), h('ol', { class: 'trdo' }, step.requirements.map(x => h('li', { html: md(x) })))));
    if (step.do) right.append(h('section', { class: 'trsec' }, h('h3', null, 'Do this'), h('ol', { class: 'trdo' }, step.do.map(x => h('li', { html: md(x) })))));
    if (step.snippet) right.append(h('section', { class: 'trsec' }, h('h3', null, step.snippet.title), h('pre', { class: 'lcode trcode', tabindex: '0', 'aria-label': step.snippet.title, html: H.highlight(step.snippet.code) }), h('div', { class: 'lcodebar' }, copyBtn(step.snippet.code, 'Copy'))));
    if (step.sketch) right.append(sketchBlock(step));
    if (step.observe) right.append(h('section', { class: 'trsec' }, h('h3', null, 'Look for'), step.observe.map(x => P_('p', x))));
    if (step.panel === 'trials' || step.trials) right.append(liveSec(() => trialsPanel(step)));
    if (step.panel === 'bounce') right.append(liveSec(() => bouncePanel()));
    if (step.panel === 'us') right.append(liveSec(() => usPanel(step)));
    if (step.panel === 'simcheck') right.append(simPanel(step));
    if (step.alsoPanel === 'encoder') right.append(liveSec(() => encPanel()));
    if (step.hints) right.append(hintsBlock(step));
    if (step.checks) right.append(liveSec(() => h('section', { class: 'trsec trchecksec' }, h('h3', null, 'Checks'),
      h('ul', { class: 'trchecks' }, step.checks.map(c => {
        const id = 'trc-' + step.id + '-' + c.id, auto = autoOk(c.auto, step), done = isDone(step, c);
        return h('li', { class: done ? 'ok' : '' }, h('input', { type: 'checkbox', id, checked: done ? true : null, disabled: auto ? true : null, onchange: e => { P.checks[checkKey(step.id, c)] = e.target.checked; save(); refreshLive(); } }),
          h('label', { for: id }, c.text), c.auto ? h('span', { class: 'trauto', title: 'Ticks itself from the Teensy or the simulator. Tick by hand when checking without a connection.' }, auto ? 'confirmed' : 'automatic') : null);
      })))));
    if (step.record) right.append(h('section', { class: 'trsec' }, h('h3', null, 'For the Mechatronics Log'), step.record.map(r => {
      const key = step.id + ':' + r.id, id = 'trr-' + key.replace(/[^\w-]/g, '-');
      const inp = r.kind === 'number' ? h('input', { type: 'number', id, class: 'trin', value: P.rec[key] || '' }) : h('textarea', { id, rows: 2, class: 'trin' }, P.rec[key] || '');
      inp.addEventListener('input', () => { P.rec[key] = inp.value; save(); });
      return h('div', { class: 'trrec' }, h('label', { for: id }, r.label), inp);
    })));
    if (step.trouble) right.append(h('details', { class: 'trsec trtrouble' }, h('summary', null, 'Troubleshooting'), h('ul', null, step.trouble.map(x => h('li', { html: md(x) })))));
    body.append(left, right); v.append(body);
    const prev = STEPS[STEPS.findIndex(x => x.step === step) - 1], next = STEPS[STEPS.findIndex(x => x.step === step) + 1];
    const last = idx === task.steps.length - 1;
    v.append(h('div', { class: 'trpager' },
      prev ? h('button', { type: 'button', class: 'btn', onclick: () => go(prev.step.id) }, '← ' + prev.step.title) : h('span'),
      last ? logButton(task) : null,
      last ? h('button', { type: 'button', class: 'btn primary', onclick: () => go(TC.tasks[TC.tasks.indexOf(task) + 1].id) }, `Task ${task.num + 1} →`)
        : next ? h('button', { type: 'button', class: 'btn primary', onclick: () => go(next.step.id) }, next.step.title + ' →') : h('span')));
    return v;
  }
  function logButton(task) {
    const b = h('button', { type: 'button', class: 'btn' }, 'Copy log notes');
    b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(logText(task)); b.textContent = 'Copied'; } catch (_) { download(`Task${task.num}_log.txt`, logText(task)); b.textContent = 'Downloaded'; } setTimeout(() => b.textContent = 'Copy log notes', 1600); });
    return b;
  }
  function logText(task) {
    const L = [`ME2110 Mechatronics Task ${task.num}: ${task.title}`, `Recorded ${new Date().toLocaleString()}`, ''];
    for (const s of task.steps || []) {
      L.push(`${task.num}.${task.steps.indexOf(s) + 1} ${s.title}`);
      for (const c of s.checks || []) L.push(`  [${isDone(s, c) ? 'x' : ' '}] ${c.text}${autoOk(c.auto, s) ? ' (confirmed)' : ''}`);
      const T = P.trials[s.id]; if (T && T.length) { L.push('  Trials (pressed / counted):'); T.forEach((t, i) => L.push(`    ${i + 1}. ${t.n} / ${t.got}${t.got === t.n ? '' : ' (' + (t.got > t.n ? '+' : '') + (t.got - t.n) + ')'}`)); }
      if (s.panel === 'bounce') { const st = bounceStats(); if (st) L.push(`  Bounce: ${st.n} changes, median ${(st.med / 1000).toFixed(2)} ms, longest ${(st.max / 1000).toFixed(2)} ms. Compared with the 15 ms window.`); }
      if (s.usTable) { for (const n of [5, 20, 40]) { const r = P.smooth[n], lag = (P.rec[s.id + ':lag'] || {})[n]; if (r || lag) L.push(`  numReadings = ${n}: reading spread ${r ? r.raw : '?'} cm, average spread ${r ? r.avg : '?'} cm. Lag: ${lag || 'not recorded'}`); } }
      if (P.sim[s.id]) L.push(`  Simulator check: ${P.sim[s.id].pass ? 'passed' : 'not passed'}`);
      for (const r of s.record || []) { const v = P.rec[s.id + ':' + r.id]; if (v) L.push(`  ${r.label}: ${v}`); }
      L.push('');
    }
    return L.join('\n');
  }

  // ------------------------------------------------------------------ render
  // Live data refreshes only the parts that show it, so demos keep running and typing keeps focus.
  let rq = 0, live = [];
  function liveSec(make) { const el = make(); live.push({ el, make }); return el; }
  function refreshLive() {
    const ae = document.activeElement;
    for (const L of live) {
      if (!L.el.isConnected) continue;
      if (ae && L.el.contains(ae) && /INPUT|TEXTAREA/.test(ae.tagName)) continue;
      const btn = ae && L.el.contains(ae) && ae.tagName === 'BUTTON' ? ae.textContent : null;
      const n = L.make(); L.el.replaceWith(n); L.el = n;
      if (btn) { const f = [...n.querySelectorAll('button')].find(x => x.textContent === btn); if (f) f.focus({ preventScroll: true }); }
    }
    if (!(ae && nav.contains(ae))) renderNav();
  }
  function scheduleRender() {
    if (rq) return;
    rq = setTimeout(() => {
      rq = 0; renderStrip();
      if (document.body.classList.contains('page-train')) refreshLive();
    }, 200);
  }
  function render() {
    stopDemo(); live = [];
    renderNav(); renderStrip();
    const y = main.scrollTop, same = main.dataset.cur === cur;
    main.innerHTML = '';
    if (cur === 'home') main.append(homeView());
    else if (taskOf(cur)) main.append(taskView(taskOf(cur)));
    else { const x = stepOf(cur); if (x) main.append(stepView(x.task, x.step)); else { cur = 'home'; main.append(homeView()); } }
    main.dataset.cur = cur;
    main.scrollTop = same ? y : 0;
    save();
  }
  function go(id) { cur = id; P.cur = id; render(); const hd = main.querySelector('h2'); if (hd) { hd.tabIndex = -1; hd.focus({ preventScroll: true }); } }

  function fresh() { return { v: 1, cur: 'home', checks: {}, auto: {}, rec: {}, trials: {}, activeTrial: null, bounce: [], usN: 20, smooth: {}, sim: {}, hints: {}, visited: {}, brief: {}, encCtl: {} }; }

  TR.mount = function (hooks) {
    H = hooks;
    P = Object.assign(fresh(), H.store.get('trainer', {}));
    cur = P.cur || 'home';
    root = document.getElementById('trainview');
    nav = h('nav', { class: 'trnav', 'aria-label': 'Training tasks' });
    main = h('div', { class: 'trmain', tabindex: '-1' });
    root.append(buildStrip(), h('div', { class: 'trbody' }, nav, main));
    root.addEventListener('click', e => { const a = e.target.closest('[data-learn]'); if (!a) return; e.preventDefault(); LEARN.open(a.dataset.learn); });
    H.hw.subscribe({ text: feedLine, status: () => renderStrip() });
    render();
    setInterval(() => { if (document.body.classList.contains('page-train') && (M.us.length || M.enc.length)) scheduleRender(); }, 500);
  };
  TR.shown = () => { render(); };
  TR.feed = feedLine;   // tests and the paste box
})();
