// ME2110 Mechatronics Trainer: the Training page.
// Three phases, and the rest of the app stays locked until the third:
//   1. Tasks 0 and 1: setup-assistant screens, one thing at a time (trainer_screens.js)
//   2. Task 2: a sketch built line by line, run in the browser and mirrored on the real board
//      through the trainer firmware (trainer_lessons.js)
//   3. Tasks 3 and 4: the full Logic Sandbox unlocks; this page holds their assignments
// The Teensy runs the trainer firmware (trainer/firmware) and talks over TrainerLink.
'use strict';
(function () {
  const TR = window.SandboxTrainer = {};
  const SC = window.TrainerScreens, LS = window.TrainerLessons, TC = window.TrainerContent, FIG = window.TrainerFigs;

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
  // Code shown anywhere in the Trainer uses the builder's look: dark box, line numbers, highlighting.
  // A line spec is a string, or { t, v, on }: t is the text (or a function of the live state), v adds
  // a live value as a trailing comment, on lights the line green while it is doing something.
  function codeView(lines, label) {
    const wrap = h('div', { class: 'bdcodewrap obcodeview', role: 'group', tabindex: '0', 'aria-label': label || 'Code' });
    const rows = lines.map((spec, i) => {
      const s = typeof spec === 'string' ? { t: spec } : spec, txt = h('span', { class: 'bdtxt' });
      const row = h('div', { class: 'bdline' }, h('span', { class: 'bdln' }, String(i + 1)), txt);
      wrap.append(row);
      return { s, row, txt, last: null };
    });
    const update = () => rows.forEach(r => {
      const tx = typeof r.s.t === 'function' ? r.s.t(S, P) : r.s.t, v = r.s.v ? r.s.v(S, P) : null, key = tx + '|' + v;
      if (key !== r.last) { r.last = key; r.txt.innerHTML = H.highlight(tx).replace(/\n+$/, '') + (v != null && v !== '' ? `<span class="c">   // ${esc(String(v))}</span>` : ''); }
      r.row.classList.toggle('ran', !!(r.s.on && r.s.on(S, P)));
    });
    update();
    return { el: wrap, update };
  }
  const md = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  const TASKS = ['Board familiarization', 'Switch bounce', 'Build a sketch', 'Timed outputs', 'Competition-ready controller'];

  let H, P, link, root, view;
  const save = () => H.store.set('trainer2', P);
  const fresh = () => ({ v: 2, screen: SC[0].id, res: {}, notes: {}, done: {}, lesson: 0, code: null, activity: null, actPass: false, meas: {} });

  // ------------------------------------------------------------------ live state from the Teensy
  const S = { ready: false, status: 'idle', in: [], seen: {}, pot: null, potMin: 1023, potMax: 0, enc: null, encMin: null, encMax: null, encZero: 0, us: null, lidar: null, count: 0, countAt: 0, lastIn: 1, bounces: [], frame: null, cmd: { M: [null, [1, 0], [1, 0]], D: [0, 0, 0, 0, 0] } };
  function resetSeen() {
    S.seen = {}; S.potMin = 1023; S.potMax = 0; S.potLo = S.potHi = false; S.encMin = S.encMax = null; S.encUp = S.encDown = false;
    S.usNear = S.usFar = S.lidarNear = S.lidarFar = false; S.bounces = []; S.count = 0;
  }
  resetSeen();
  function onLine(l) {
    let m;
    if ((m = /^E (\d) ([01])/.exec(l))) {
      const n = +m[1], v = +m[2]; S.in[n] = v; if (v) S.lastIn = n; if (n === 1) { (S.ev1 = S.ev1 || []).push([Date.now(), v]); if (S.ev1.length > 400) S.ev1.splice(0, 200); }
      const s = S.seen[n] || (S.seen[n] = {});
      if (v) s.closed = true; else if (s.closed) s.released = true;
    } else if ((m = /^S (-?\d+) (-?\d+) (\S+) (\S+)/.exec(l))) sensors(+m[1], +m[2], m[3], m[4]);
    else if ((m = /^F ([01]{9}) (-?\d+) (-?\d+) (\S+) (\S+)/.exec(l))) {
      S.frame = { b: m[1].split('').map(Number), pot: +m[2], enc: +m[3], us: m[4] === '-' ? null : +m[4], lidar: m[5] === '-' ? null : +m[5] };
      sensors(+m[2], +m[3], m[4], m[5]);
    }
    else if (l === 'WD') wdTripped();
    else if ((m = /^C (\d+)/.exec(l))) { if (+m[1] > S.count) S.countAt = Date.now(); S.count = +m[1]; }
    else if ((m = /^B (CLOSE|OPEN|GLITCH) (\d+) (\d+)/.exec(l))) { S.bounces.push({ kind: m[1], flips: +m[2], us: +m[3] }); if (S.bounces.length > 100) S.bounces.shift(); }
    tick();
  }
  function sensors(pot, enc, us, li) {
    S.pot = pot; S.potMin = Math.min(S.potMin, pot); S.potMax = Math.max(S.potMax, pot);
    if (pot <= 40) S.potLo = true; if (pot >= 500) S.potHi = true;
    S.enc = enc; S.encMin = S.encMin === null ? enc : Math.min(S.encMin, enc); S.encMax = S.encMax === null ? enc : Math.max(S.encMax, enc);
    if (enc - S.encMin >= 24) S.encUp = true; if (S.encMax - enc >= 24) S.encDown = true;
    if (us !== '-') { S.us = +us; if (S.us > 0 && S.us < 15) S.usNear = true; if (S.us > 50 && S.us < 1000) S.usFar = true; }
    if (li !== '-') { S.lidar = +li; if (S.lidar >= 0 && S.lidar < 120) S.lidarNear = true; if (S.lidar > 400 && S.lidar < 8190) S.lidarFar = true; }
  }
  // The firmware watchdog turned every output off (the page was in the background, or stalled).
  // Forget what was sent, so the running sketch sends its outputs again and on-screen switches reset.
  function wdTripped() {
    S.cmd = { M: [null, [1, 0], [1, 0]], D: [0, 0, 0, 0, 0] };
    B.sent = {};
    if (ob && ob.widget && ob.widget.wd) ob.widget.wd();
  }
  function onStatus(st, detail) {
    S.status = st; S.ready = st === 'ready';
    if (st === 'ready') applyMode();   // a fresh HELLO: the Teensy restarted or just connected
    tick(); renderPill();
  }
  const send = c => {
    if (!link || !S.ready) return;
    let m;
    if ((m = /^M (\d) (\d) (\d+)/.exec(c))) S.cmd.M[+m[1]] = [+m[2], +m[3]];
    else if ((m = /^D (\d) (\d)/.exec(c))) S.cmd.D[+m[1]] = +m[2];
    else if (/^MODE /.test(c)) S.cmd = { M: [null, [1, 0], [1, 0]], D: [0, 0, 0, 0, 0] };
    link.send(c);
  };

  // ------------------------------------------------------------------ connection pill
  let pill = null;
  function renderPill() {
    if (!pill) return;
    const st = S.status, sup = window.TrainerLink.supported() || link && link.fakeSend;
    const txt = !sup ? 'This browser cannot reach the Teensy. Use Chrome or Edge.' : { idle: 'Teensy not connected', cancelled: 'No Teensy picked', opening: 'Connecting', waiting: 'Waiting for the trainer sketch', ready: 'Teensy connected', lost: 'Connection lost', busy: 'The port is in use. Close the Serial Monitor.', unsupported: 'This browser cannot reach the Teensy' }[st] || st;
    pill.querySelector('.tpdot').className = 'tpdot ' + (st === 'ready' ? 'on' : ['opening', 'waiting'].includes(st) ? 'wait' : 'off');
    pill.querySelector('.tptxt').textContent = txt;
    const b = pill.querySelector('button'); b.hidden = !sup || st === 'ready' || st === 'opening' || st === 'waiting';
    b.textContent = st === 'lost' ? 'Reconnect' : 'Connect';
  }
  async function connect() { if (!link) makeLink(); if (link.state === 'lost') { try { await link.disconnect(); } catch (_) { } } await link.connect(); }
  function makeLink(fake) { link = fake ? window.TrainerLink.fake({ status: onStatus, line: onLine }, fake) : new window.TrainerLink({ status: onStatus, line: onLine }); }

  // ------------------------------------------------------------------ firmware mode for what is on screen
  let curMode = null;
  function applyMode() {
    if (!S.ready) return;
    if (phase() === 'build') { send('MODE BRIDGE'); const p = LS.parts[(LS.steps[P.lesson] || LS.steps[LS.steps.length - 1]).part] || {}; const s = buildSens(); send(`SENS ${s[0]} ${s[1]}`); return; }
    const sc = screen(); if (!sc) return;
    if (sc.deb != null) send('DEB ' + sc.deb);
    send('MODE ' + (sc.mode || 'IDLE'));
    const sn = sc.sens || [0, 0]; send(`SENS ${sn[0]} ${sn[1]}`);
    if (sc.zero) send('ZERO');
    curMode = sc.mode;
  }

  // ------------------------------------------------------------------ phases
  const phase = () => P.done.t2 ? 'open' : P.done.t1 ? 'build' : 'onboard';
  const screen = () => SC.find(s => s.id === P.screen) || SC[0];
  function setLocked() {
    const locked = !P.done.t2;
    document.body.classList.toggle('trlocked', locked);
    if (locked) H.setPage('train');
  }

  // ================================================================== onboarding (Tasks 0 and 1)
  let ob = null;   // { sc, widget, cont, ... }
  function gotoScreen(id) {
    stopWidget();
    P.screen = id; save();
    resetSeen();
    if (S.ready) applyMode();
    render();
  }
  function stopWidget() { if (ob && ob.widget && ob.widget.stop) try { ob.widget.stop(); } catch (_) { } }
  function next() {
    const sc = screen(), i = SC.indexOf(sc);
    if (sc.id === 't0done') P.done.t0 = true;
    if (sc.id === 't1done') { P.done.t1 = true; save(); stopWidget(); send('MODE IDLE'); render(); applyMode(); return; }
    if (i < SC.length - 1) gotoScreen(SC[i + 1].id);
  }
  function back() { const i = SC.indexOf(screen()); if (i > 0) gotoScreen(SC[i - 1].id); }
  function needMet(sc) { return !sc.need || !!P.res[sc.id] || !!sc.need(S, P); }

  let codeTimer = 0;
  function onboardView() {
    S.enter = Date.now();
    const sc = screen(), i = SC.indexOf(sc), inTask = SC.filter(s => s.task === sc.task), k = inTask.indexOf(sc);
    const v = h('div', { class: 'ob' });
    v.append(h('div', { class: 'obtop' },
      h('div', { class: 'obtask' }, h('span', { class: 'obnum' }, String(sc.task)), h('span', null, `Task ${sc.task}: ${TASKS[sc.task]}`), h('span', { class: 'obstep' }, `${k + 1} of ${inTask.length}`)),
      h('div', { class: 'obbar', role: 'progressbar', 'aria-label': 'Progress through this task', 'aria-valuemin': 0, 'aria-valuemax': inTask.length, 'aria-valuenow': k + 1 }, h('i', { style: `width:${((k + 1) / inTask.length * 100).toFixed(1)}%` })),
      pill = h('div', { class: 'tpill' }, h('span', { class: 'tpdot off', 'aria-hidden': 'true' }), h('span', { class: 'tptxt', role: 'status' }), h('button', { type: 'button', class: 'tqbtn', onclick: connect }, 'Connect'))));
    const card = h('div', { class: 'obcard', role: 'main', 'aria-labelledby': 'obtitle' });
    const figs = [].concat(sc.fig || []);
    // a screen with a figure and something live (a reading, controls, code) splits into two columns
    // on a wide window: the figure stays in view on the left while the right side scrolls
    const split = figs.length && (sc.widget || sc.code), page = card;
    const side = split ? h('div', { class: 'obside' }) : card, main = split ? h('div', { class: 'obmain' }) : card;
    if (split) { page.classList.add('split'); page.append(side, main); }
    if (figs.length) side.append(h('div', { class: 'obfig' + (figs.length > 1 ? ' two' : '') }, figs.map(f => FIG.node(f))));
    // a warning sits right above its figure: under a top figure, or just before a widget that draws one
    const warnEl = sc.warn ? h('p', { class: 'obwarn', html: md(sc.warn) }) : null;
    if (warnEl && (figs.length || !sc.widget)) side.append(warnEl);
    main.append(h('h1', { id: 'obtitle', class: 'obtitle', tabindex: '-1' }, sc.title));
    for (const p of sc.body || []) main.append(h('p', { class: 'obbody', html: md(p) }));
    if (sc.list) main.append(h('ul', { class: 'oblist' }, sc.list.map(x => h('li', { html: md(x) }))));
    clearInterval(codeTimer);
    ob = { sc };
    if (sc.code) {
      ob.code = codeView(sc.code, sc.codeLabel || 'What the trainer sketch runs');
      main.append(h('p', { class: 'obcodehd' }, sc.codeLabel || 'What the trainer sketch runs'), ob.code.el);
      codeTimer = setInterval(() => { if (ob && ob.code && ob.code.el.isConnected) ob.code.update(); else clearInterval(codeTimer); }, 120);
    }
    if (sc.widget) { ob.widget = WIDGETS[sc.widget.type](sc.widget, sc); if (warnEl && !figs.length) main.append(warnEl); main.append(ob.widget.el); }
    if (sc.progress) main.append(h('p', { class: 'obhint' }, 'Continuing from another computer? Load the progress file saved there.'), progressBtns());
    for (const p of sc.after || []) main.append(h('p', { class: 'obbody', html: md(typeof p === 'function' ? p(S, P) : p) }));
    // a screenshot of the step, from the Mechatronics Manual
    if (sc.shot && (window.TrainerShots || {})[sc.shot.key]) main.append(h('figure', { class: 'obshot' }, h('img', { src: window.TrainerShots[sc.shot.key], alt: sc.shot.alt, loading: 'lazy' }), h('figcaption', null, sc.shot.cap)));
    ob.failBox = h('div', { class: 'obfail', hidden: true });
    main.append(ob.failBox);
    v.append(h('div', { class: 'obscroll', tabindex: '0', role: 'region', 'aria-label': sc.title }, page));
    // footer: Back, and either Continue or a yes / no question
    const foot = h('div', { class: 'obfoot' });
    foot.append(i > 0 && !['t1hello'].includes(sc.id) ? h('button', { type: 'button', class: 'tqbtn', onclick: back }, 'Back') : h('span'));
    const right = h('div', { class: 'obact' });
    if (sc.ask) {
      right.append(h('span', { class: 'obask' }, sc.ask),
        h('button', { type: 'button', class: 'tqbtn', onclick: () => { P.res[sc.id] = 'no'; save(); showFail(sc); } }, 'No'),
        ob.cont = h('button', { type: 'button', class: 'tpbtn', onclick: () => { P.res[sc.id] = true; save(); next(); } }, 'Yes'));
    } else {
      if (sc.need && sc.manual !== null) right.append(ob.manual = h('button', { type: 'button', class: 'tqlink', hidden: true, onclick: () => { P.res[sc.id] = 'manual'; save(); next(); } }, 'The part operates. Continue without the Trainer'));
      right.append(ob.cont = h('button', { type: 'button', class: 'tpbtn', onclick: () => { if (needMet(sc)) { if (sc.need && !P.res[sc.id]) P.res[sc.id] = true; save(); next(); } } }, sc.cta || 'Continue'));
    }
    foot.append(right);
    v.append(foot);
    return v;
  }
  function showFail(sc) {
    const f = ob.failBox; f.hidden = false; f.innerHTML = '';
    f.append(h('p', { class: 'obbody' }, h('b', null, 'Check these, then try again.')));
    if (sc.fail) f.append(h('ul', { class: 'oblist' }, sc.fail.map(x => h('li', { html: md(x) }))));
    else f.append(h('p', { class: 'obbody' }, 'Check every wire in its screw terminal, and that the #3 Power Switch is ON. If a part still fails, ask a TA for a replacement and note it in the log.'));
    f.append(h('button', { type: 'button', class: 'tqlink', onclick: () => next() }, 'Continue and log it as not working'));
  }
  function tickOnboard() {
    if (!ob) return;
    if (ob.widget && ob.widget.tick) ob.widget.tick();
    if (ob.code) ob.code.update();
    const sc = ob.sc;
    if (sc.keep) { const k = JSON.stringify(P.notes); sc.keep(S, P); if (JSON.stringify(P.notes) !== k) save(); }
    if (!sc.ask && ob.cont) {
      const ok = !sc.need || needMet(sc);
      ob.cont.disabled = !ok;
      if (ob.manual) ob.manual.hidden = ok || S.ready;
      if (sc.need && ok && !P.res[sc.id]) { P.res[sc.id] = true; save(); }
    }
  }

  // ------------------------------------------------------------------ widgets
  const big = (v, unit) => h('div', { class: 'obbig' }, h('b', null, v), unit ? h('span', null, unit) : null);
  const tickRow = items => h('div', { class: 'obticks' }, items.map(([ok, label]) => h('span', { class: 'obtick' + (ok ? ' ok' : '') }, label)));
  // a labeled single-choice group (radio buttons)
  function choice(label, opts, get, setv) {
    const name = 'ch' + Math.random().toString(36).slice(2, 8);
    const g = h('div', { class: 'chg', role: 'radiogroup', 'aria-label': label }, h('span', { class: 'chl' }, label));
    opts.forEach(([v, txt]) => {
      const inp = h('input', { type: 'radio', name, value: v }); if (get() === v) inp.checked = true;
      inp.addEventListener('change', () => { if (inp.checked) setv(v); });
      g.append(h('label', { class: 'cho' }, inp, h('span', null, txt)));
    });
    return g;
  }
  // the voltage at D37 and readButton(1) over the last 6 s, from the board
  // a live trace drawn the same way as one analog row of the Logic Sandbox timeline: label column,
  // seconds axis, beige row, navy line auto-scaled to the values in view, scale labels at the row edges,
  // and a red tick for each invalid read (no echo, no target)
  function tlTrace(o) {
    const LABEL_W = 132, AXIS_H = 22, RH = 70, SPAN = 10000;
    const COL = { navy: '#003057', grid: '#e4e1d6', text: '#1d2733', muted: '#7a8590', red: '#c0392b' };
    const cv = h('canvas', { class: 'tltrace', role: 'img', 'aria-label': `${o.label} over the last 10 seconds. The current value is shown above.` });
    const hist = []; let was = false;
    const draw = () => {
      if (!cv.isConnected) { if (was) clearInterval(iv); return; } was = true;
      const now = performance.now(), v = o.get();
      if (v != null) hist.push([now, v]);
      while (hist.length && hist[0][0] < now - SPAN - 500) hist.shift();
      const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 600, H = AXIS_H + RH + 6;
      cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr;
      const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      const x0 = LABEL_W, x1 = W - 8, t0 = now - SPAN, X = t => x0 + (t - t0) / SPAN * (x1 - x0);
      ctx.font = '11px "Roboto Flex", Roboto, system-ui, sans-serif'; ctx.strokeStyle = COL.grid; ctx.fillStyle = COL.muted; ctx.lineWidth = 1;
      // axis: one gridline per second, labeled as seconds ago
      for (let s = 10; s >= 0; s--) { const x = Math.round(X(now - s * 1000)) + 0.5; ctx.beginPath(); ctx.moveTo(x, AXIS_H - 4); ctx.lineTo(x, H); ctx.stroke(); if (s % 2 === 0) { if (s) ctx.fillText(`-${s}s`, x + 3, 12); else { ctx.textAlign = 'right'; ctx.fillText('now', x - 3, 12); ctx.textAlign = 'left'; } } }
      const top = AXIS_H + 4, hh = RH - 8;
      ctx.fillStyle = COL.text; ctx.fillText(o.label, 8, AXIS_H + RH / 2 + 4);
      ctx.fillStyle = '#f3f1ea'; ctx.fillRect(x0, top, x1 - x0, hh);
      const pts = hist.filter(q => q[0] >= t0), cap = o.cap || Infinity;
      let mn = Infinity, mx = -Infinity;
      for (const [, q] of pts) { if (o.bad(q)) continue; const c = Math.min(q, cap); if (c < mn) mn = c; if (c > mx) mx = c; }
      if (!isFinite(mn)) { mn = 0; mx = 1; }
      if (mx - mn < 2) { const c = (mx + mn) / 2; mn = c - 1; mx = c + 1; }
      const pad = (mx - mn) * 0.08; mn -= pad; mx += pad;
      const Y = q => top + hh - (Math.min(mx, Math.max(mn, Math.min(q, cap))) - mn) / (mx - mn) * hh;
      ctx.save(); ctx.beginPath(); ctx.rect(x0, top, x1 - x0, hh); ctx.clip();
      ctx.strokeStyle = COL.navy; ctx.lineWidth = 1.3; ctx.beginPath(); let pen = false;
      for (const [t, q] of pts) { if (o.bad(q)) { pen = false; continue; } const x = X(t); if (!pen) { ctx.moveTo(x, Y(q)); pen = true; } else ctx.lineTo(x, Y(q)); }
      ctx.stroke();
      ctx.fillStyle = COL.red; let lastX = -9;
      for (const [t, q] of pts) { if (!o.bad(q)) continue; const x = X(t); if (x - lastX < 2) continue; ctx.fillRect(x, top, 1.5, hh); lastX = x; }
      ctx.restore();
      ctx.font = '10px "Roboto Flex", Roboto, system-ui, sans-serif';
      const f = q => Math.round(q) + ' ' + o.unit;
      for (const [txt, yy] of [[f(mx - pad), top + 9], [f(mn + pad), top + hh - 1]]) { const tw = ctx.measureText(txt).width; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(x0 + 2, yy - 9, tw + 5, 11); ctx.fillStyle = COL.muted; ctx.fillText(txt, x0 + 4, yy); }
      if (!pts.length) { ctx.fillStyle = COL.muted; ctx.font = '11px "Roboto Flex", Roboto, system-ui, sans-serif'; ctx.fillText(o.empty || 'Waiting for readings.', x0 + 8, top + hh / 2 + 4); }
    };
    const iv = setInterval(draw, 50); setTimeout(draw, 0);
    return { el: h('div', { class: 'tltracew' }, cv, h('p', { class: 'obhint' }, o.note)), stop() { clearInterval(iv); } };
  }
  function liveWave1() {
    const box = h('figure', { class: 'wlwave' }, h('figcaption', { class: 'vzh' }, 'Track input #1 over time')), plot = h('div'), now1 = h('p', { class: 'obhint', role: 'status' });
    box.append(plot, now1);
    const hist = [], SPAN = 6000; let was = false;
    const draw = () => {
      if (!plot.isConnected) { if (was) clearInterval(iv); return; } was = true;
      const now = performance.now(), c = !!S.in[1];
      hist.push([now, c]); while (hist.length && now - hist[0][0] > SPAN + 200) hist.shift();
      const W = Math.max(280, plot.clientWidth || 520), L = 118, R = 12, X = ts => L + (1 - (now - ts) / SPAN) * (W - L - R);
      const lane = (y0, hgt, hiWhen) => { let d = '', prev = null; for (const [ts, cl] of hist) { const y = cl === hiWhen ? y0 : y0 + hgt, x = Math.max(L, X(ts)); d += d ? (prev !== y ? ` L${x.toFixed(1)} ${prev} L${x.toFixed(1)} ${y}` : ` L${x.toFixed(1)} ${y}`) : `M${x.toFixed(1)} ${y}`; prev = y; } return d + (prev != null ? ` L${W - R} ${prev}` : ''); };
      const T = (x, y, s, o = '') => `<text x="${x}" y="${y}" class="vzt" ${o}>${s}</text>`;
      plot.innerHTML = `<svg viewBox="0 0 ${W} 150" class="vzsvg" role="img" aria-label="${S.ready ? `D37 is at ${c ? '0 V' : '3.3 V'}; readButton(1) returns ${c ? 1 : 0}.` : 'No board connected.'}">
        ${T(0, 22, 'D37 voltage', 'font-weight="600" fill="#1E2329"')}${T(L - 8, 26, '3.3 V', 'text-anchor="end"')}${T(L - 8, 62, '0 V', 'text-anchor="end"')}
        <line x1="${L}" x2="${W - R}" y1="22" y2="22" stroke="#E3E6EA"/><line x1="${L}" x2="${W - R}" y1="58" y2="58" stroke="#E3E6EA"/>
        <path d="${lane(22, 36, false)}" fill="none" stroke="#27ae60" stroke-width="3" stroke-linejoin="round"/>
        ${T(0, 98, 'readButton(1)', 'font-weight="600" fill="#1E2329" font-family="Roboto Mono, monospace"')}${T(L - 8, 102, '1', 'text-anchor="end"')}${T(L - 8, 138, '0', 'text-anchor="end"')}
        <line x1="${L}" x2="${W - R}" y1="98" y2="98" stroke="#E3E6EA"/><line x1="${L}" x2="${W - R}" y1="134" y2="134" stroke="#E3E6EA"/>
        <path d="${lane(98, 36, true)}" fill="none" stroke="#1E2329" stroke-width="3" stroke-linejoin="round"/></svg>`;
      const t2 = S.ready ? (c ? 'Circuit closed: D37 at 0 V, readButton(1) = 1.' : 'Circuit open: D37 at 3.3 V, readButton(1) = 0.') : 'Connect the Teensy to see the input.';
      if (now1.textContent !== t2) now1.textContent = t2;
    };
    const iv = setInterval(draw, 50); setTimeout(draw, 0);
    return { el: box, stop() { clearInterval(iv); } };
  }
  // a caption that keeps the height of its longest message, so the page does not shift as it changes.
  // Every message is laid out invisibly in the same grid cell; only the live one is shown and announced.
  function steadyCap(samples, live) {
    const cur = h('span', { class: 'sccur' });
    const el = h('p', Object.assign({ class: 'obbody dbcap steadycap' }, live === false ? {} : { role: 'status' }), samples.map(s => h('span', { class: 'scsz', 'aria-hidden': 'true' }, s)), cur);
    el.set = m => { if (cur.textContent !== m) cur.textContent = m; };
    return el;
  }
  // pieces shared by the limit switch animations
  // a switch arm hinged at (px, py) that rests dx across and dy down from its hinge. dir is the way it
  // points: 1 right, -1 left. A part whose top is at height top slides in along dir with its leading edge
  // at lead. Returns the arm's tip, lifted just enough to ride on that part.
  function armOn(px, py, dx, dy, dir, lead, top) {
    const L = Math.hypot(dx, dy), rest = Math.atan2(dy, dx), reach = (lead - px) * dir;
    const th = reach <= 0 ? rest : Math.min(rest, Math.max(Math.asin((top - py) / L), Math.atan2(top - py, reach)));
    return { x: px + dir * L * Math.cos(th), y: py + L * Math.sin(th) };
  }
  const wallSvg = (x, y, ht) => `<rect x="${x}" y="${y}" width="14" height="${ht}" fill="#5E6773"/>${Array.from({ length: Math.floor((ht - 6) / 8) }, (_, i) => `<line x1="${x}" y1="${y + 8 + i * 8}" x2="${x + 14}" y2="${y + 2 + i * 8}" stroke="#E3E6EA" stroke-width="1.5"/>`).join('')}`;
  const burst = (n, r, col, w) => Array.from({ length: n }, (_, i) => `<line x1="0" y1="${-r}" x2="0" y2="${r}" stroke="${col}" stroke-width="${w}" transform="rotate(${i * 180 / n})"/>`).join('');
  // power and data, drawn on the wiring figure itself. Moving dashes run along a wire in the direction
  // current or data flows: power and ground always, a signal wire only while it carries data.
  function figFlow(fig) {
    const NS = 'http://www.w3.org/2000/svg', partsG = fig.querySelector('.tfparts'), wiresG = partsG.previousSibling;
    const ds = [...wiresG.querySelectorAll('path')].filter((_, i) => i % 2).map(p => p.getAttribute('d'));
    const ends = ds.map(d => { const n = d.match(/-?\d+(\.\d+)?/g).map(Number); return { b: [n[0], n[1]], a: [n[n.length - 2], n[n.length - 1]] }; });
    const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'tfflow'); fig.insertBefore(g, partsG);
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    // flows: [{ k: wire index, dir: 1 board to part, -1 part to board, glow: color }]
    return { ds, ends, paint(flows, extra) {
      const off = reduce ? 0 : (performance.now() / 25) % 18;
      g.innerHTML = flows.map(f => (f.glow ? `<path d="${ds[f.k]}" fill="none" stroke="${f.glow}" stroke-width="9" opacity=".3" stroke-linejoin="round"/>` : '') +
        `<path d="${ds[f.k]}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="4 14" stroke-dashoffset="${-f.dir * off}" stroke-linejoin="round" opacity=".95"/>`).join('') + (extra || '');
    } };
  }
  const flab = (x, y, s, c, anchor) => `<text x="${x}" y="${y}" class="tflbl" font-size="11" font-weight="700" fill="${c}" text-anchor="${anchor || 'start'}" font-family="Roboto Flex, Roboto, system-ui, sans-serif">${s}</text>`;
  // ultrasonic on #9: a ping drives TRIG toward the sensor, then the sensor holds ECHO high toward the Teensy
  // for the round trip of the sound to a target drawn to the left of the sensor
  function usFlow(fig, onRun) {
    const F = figFlow(fig), cap = steadyCap(["Current flows out on 3.3V and back on GND to power the sensor, whether or not it is measuring. TRIG and ECHO sit at 0 V: no data moves.", "The Teensy drives TRIG high for 10 µs. Data flows from the Teensy to the sensor: start a ping.", "The sensor emits the ping and raises ECHO. Data now flows from the sensor to the Teensy.", "ECHO stays high while the sound travels back from the target.", "The echo arrives after 8700 µs and ECHO falls. The library divides the pulse width by 58 µs per cm: 150 cm."]);
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    // room on the left for the target
    const vb = fig.getAttribute('viewBox').split(' ').map(Number), sxL = -120, room = 150;
    fig.setAttribute('viewBox', `${vb[0] - room} ${vb[1]} ${vb[2] + room} ${vb[3] + 22}`);
    let cm = 40, ping = null, was = false;
    const sl = h('input', { type: 'range', min: '5', max: '150', value: String(cm), 'aria-label': 'Distance to the target in centimeters', class: 'msrsl' });
    const slv = h('output', { class: 'wlslv' }, cm + ' cm');
    sl.addEventListener('input', () => { cm = +sl.value; slv.textContent = cm + ' cm'; if (ping && ping.done) ping = null; });
    const pb = h('button', { type: 'button', class: 'tpbtn' }, 'Send a ping');
    pb.addEventListener('click', () => { ping = { t0: performance.now(), cm, done: false }; onRun(); });
    const code = codeView([{ t: 'int cm = robot.readUltrasonic();', v: () => ping && ping.done ? ping.cm : null }], 'Library call');
    const TRIG = 0.6, FLY = c => 0.6 + c / 150 * 1.4;
    const draw = () => {
      if (!fig.isConnected) { if (was) clearInterval(iv); return; } was = true;
      let ph = 'idle', tt = 0; const pc = ping ? ping.cm : cm, fl = FLY(pc), us = Math.round(pc * 58);
      if (ping) { tt = reduce ? TRIG + 2 * fl : (performance.now() - ping.t0) / 1000; ph = tt < TRIG ? 'trig' : tt < TRIG + fl ? 'out' : tt < TRIG + 2 * fl ? 'back' : 'done'; if (ph === 'done' && !ping.done) { ping.done = true; code.update(); } }
      const flows = [{ k: 0, dir: 1 }, { k: 3, dir: -1 }];
      if (ph === 'trig') flows.push({ k: 1, dir: 1, glow: '#27ae60' });
      if (ph === 'out' || ph === 'back') flows.push({ k: 2, dir: -1, glow: '#27ae60' });
      const wallX = sxL - 18 - (cm / 150) * (room - 34), y0 = 147;
      let x = `<rect x="${wallX - 8}" y="${y0 - 40}" width="8" height="80" fill="#5E6773"/>` + flab(wallX - 4, y0 + 54, 'target', '#5E6773', 'middle');
      if (ph === 'out' || ph === 'back') {
        const f = ph === 'out' ? (tt - TRIG) / fl : 1 - (tt - TRIG - fl) / fl, px = sxL - 4 - f * (sxL - 4 - wallX);
        for (let k = 0; k < 3; k++) x += `<path d="M${px + (ph === 'out' ? k * 6 : -k * 6)} ${y0 - 16 + k} a 18 18 0 0 ${ph === 'out' ? 0 : 1} 0 ${32 - 2 * k}" fill="none" stroke="#2f6db5" stroke-width="2.2" opacity="${1 - k * .3}"/>`;
      }
      const nx = -70, ny = y0 + 46;
      if (ph === 'trig') x += flab(nx, ny, 'TRIG: 10 µs pulse in', '#1F7A3F', 'middle');
      if (ph === 'out' || ph === 'back') x += flab(nx, ny, 'ECHO high, out to the Teensy', '#1F7A3F', 'middle');
      if (ph === 'done') x += flab(nx, ny, `ECHO was high ${us} µs`, '#003057', 'middle');
      F.paint(flows, x);
      const msg = ph === 'idle' ? 'Current flows out on 3.3V and back on GND to power the sensor, whether or not it is measuring. TRIG and ECHO sit at 0 V: no data moves.'
        : ph === 'trig' ? 'The Teensy drives TRIG high for 10 µs. Data flows from the Teensy to the sensor: start a ping.'
        : ph === 'out' ? 'The sensor emits the ping and raises ECHO. Data now flows from the sensor to the Teensy.'
        : ph === 'back' ? 'ECHO stays high while the sound travels back from the target.'
        : `The echo arrives after ${us} µs and ECHO falls. The library divides the pulse width by 58 µs per cm: ${ping.cm} cm.`;
      cap.set(msg);
    };
    const iv = setInterval(draw, 40); draw();
    return { el: h('div', { class: 'wl' }, cap, h('div', { class: 'wlctl' }, h('label', { class: 'oblbl' }, 'Target distance', sl, slv), pb), code.el), stop() { clearInterval(iv); } };
  }
  // potentiometer on #12: current runs through the whole track at a constant rate. The wiper only taps
  // a voltage: no data is exchanged, the Teensy samples a level on A2.
  function potFlow(fig, onRun) {
    const F = figFlow(fig), cap = h('p', { class: 'obbody dbcap' });
    let pos = 620, was = false, moved = false;
    const sl = h('input', { type: 'range', min: '0', max: '1023', value: String(pos), 'aria-label': 'Knob position', class: 'msrsl' });
    const code = codeView([{ t: 'int pot = robot.readPOT();', v: () => pos }], 'Library call');
    const upd = () => { const v = (pos / 1023 * 3.3).toFixed(2); window.TrainerFigs.update(fig, { parts: { 0: { value: pos, note: `wiper ${v} V`, noteColor: '#6b3483' } } }); code.update(); };
    sl.addEventListener('input', () => { pos = +sl.value; upd(); if (!moved) { moved = true; onRun(); } });
    cap.textContent = 'Current flows from 3.3V through the full resistive track to GND, at the same rate wherever the knob points. The wiper contacts the track between its ends. A2 measures the voltage at that point and draws almost no current, so no data is sent in either direction: the Teensy samples a voltage level.';
    const vb = fig.getAttribute('viewBox').split(' ').map(Number);
    fig.setAttribute('viewBox', `${vb[0] - 20} ${vb[1]} ${vb[2] + 20} ${vb[3] + 16}`);
    const draw = () => { if (!fig.isConnected) { if (was) clearInterval(iv); return; } was = true;
      F.paint([{ k: 2, dir: 1 }, { k: 0, dir: -1 }]); };
    upd();
    const iv = setInterval(draw, 40); draw();
    return { el: h('div', { class: 'wl' }, cap, h('div', { class: 'wlctl' }, h('label', { class: 'oblbl' }, 'Turn the knob', sl)), code.el), stop() { clearInterval(iv); } };
  }
  const WIDGETS = {
    copy(w) {
      const b = h('button', { type: 'button', class: 'tqbtn' }, 'Copy');
      b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(w.text); b.textContent = 'Copied'; } catch (_) { b.textContent = 'Select and copy it'; } setTimeout(() => b.textContent = 'Copy', 1600); });
      return { el: h('div', { class: 'obcopy' }, h('code', null, w.text), b) };
    },
    firmware() {
      const src = window.TrainerFirmware || '';
      const c = h('button', { type: 'button', class: 'tpbtn' }, 'Copy the sketch');
      c.addEventListener('click', async () => { try { await navigator.clipboard.writeText(src); c.textContent = 'Copied. Paste it into a new sketch.'; } catch (_) { c.textContent = 'Copy blocked: use Download'; } });
      const d = h('button', { type: 'button', class: 'tqbtn', onclick: () => download('ME2110_Trainer.ino', src) }, 'Download ME2110_Trainer.ino');
      return { el: h('div', { class: 'obrow' }, c, d) };
    },
    connect() {
      const sup = window.TrainerLink.supported() || (link && link.fakeSend);
      const b = h('button', { type: 'button', class: 'tpbtn obbigbtn', onclick: connect }, 'Connect Teensy');
      const t = h('p', { class: 'obbody obstatus', role: 'status' });
      return { el: h('div', { class: 'obcenter' }, sup ? b : null, t), tick() {
        t.textContent = !sup ? 'This browser cannot open USB ports. Open the Trainer in Chrome or Edge on a computer.' : S.ready ? 'Connected. The trainer sketch answered.' : S.status === 'waiting' ? 'Connected to the port. Waiting for the trainer sketch to answer. If it does not answer, upload it again.' : S.status === 'busy' ? 'The port is in use. Close the Arduino IDE Serial Monitor and try again.' : 'Pick the Teensy in the list that opens.';
        b.hidden = S.ready; } };
    },
    inputs(w) {
      const dots = w.list.map(n => h('div', { class: 'obin' }, h('span', { class: 'obdot' }), h('span', null, w.compact ? String(n) : 'Input ' + n)));
      return { el: h('div', { class: 'obins' + (w.compact ? ' compact' : '') }, dots), tick() {
        w.list.forEach((n, i) => { dots[i].classList.toggle('on', !!S.in[n] && S.ready); dots[i].classList.toggle('ok', !!(S.seen[n] && S.seen[n].released)); });
      } };
    },
    distance(w) {
      const v = h('div'); const t = h('div');
      const L = w.key === 'lidar';
      const rs = L ? h('button', { type: 'button', class: 'tqbtn', onclick: () => { send('RESTART'); rs.textContent = 'Restarting. The Trainer reconnects on its own.'; setTimeout(() => { rs.textContent = 'Restart the Teensy'; }, 4000); } }, 'Restart the Teensy') : null;
      const tr = tlTrace({ label: L ? 'LIDAR reads' : 'Ultrasonic reads', unit: w.unit, get: () => S.ready ? S[w.key] : null, cap: L ? 1000 : Infinity,
        bad: q => q < 0 || q >= 8190, empty: 'Connect the Teensy to plot readings.',
        note: L ? 'The last 10 seconds of readings, in the same format as the Logic Sandbox timeline. Red ticks mark reads of 8190 (no target) or -1 (no sensor). Values past 1000 mm are clipped to the top edge.' : 'The last 10 seconds of readings, in the same format as the Logic Sandbox timeline. Red ticks mark reads of -1 (no echo).' });
      return { el: h('div', { class: 'obcenter' }, v, t, rs, tr.el), stop: tr.stop, tick() {
        if (rs) rs.disabled = !S.ready;
        const x = S[w.key];
        v.replaceChildren(big(x == null ? '–' : x === w.none ? 'none' : String(x), x == null || x === w.none ? '' : w.unit));
        t.replaceChildren(tickRow([[S[w.key + 'Near'], `Closer than ${w.near} ${w.unit}`], [S[w.key + 'Far'], `Farther than ${w.far} ${w.unit}`]]));
      } };
    },
    encoder() {
      const v = h('div'), t = h('div');
      return { el: h('div', { class: 'obcenter' }, v, t), tick() { v.replaceChildren(big(S.enc == null ? '–' : String(S.enc), 'counts')); t.replaceChildren(tickRow([[S.encUp, 'Counts up'], [S.encDown, 'Counts down']])); } };
    },
    turn() {
      const v = h('div'); const inp = h('input', { type: 'number', class: 'obnumin', min: 1, value: P.notes.cpt || '', 'aria-label': 'Counts per full turn', oninput: e => { P.notes.cpt = e.target.value; save(); } });
      return { el: h('div', { class: 'obcenter' }, v, h('div', { class: 'obrow' }, h('button', { type: 'button', class: 'tqbtn', onclick: () => { S.encZero = S.enc || 0; } }, 'Zero'), h('label', { class: 'oblbl' }, 'Counts per turn ', inp))),
        tick() { v.replaceChildren(big(S.enc == null ? '–' : String(S.enc - S.encZero), 'since Zero')); } };
    },
    pot() {
      const v = h('div'), bar = h('div', { class: 'obgauge' }, h('i'), h('em')), t = h('div');
      return { el: h('div', { class: 'obcenter' }, v, bar, t), tick() {
        v.replaceChildren(big(S.pot == null ? '–' : String(S.pot), 'of 1023'));
        if (S.pot != null) { bar.querySelector('i').style.width = (S.pot / 10.23).toFixed(1) + '%'; bar.querySelector('em').style.cssText = `left:${(Math.min(S.potMin, S.potMax) / 10.23).toFixed(1)}%;width:${(Math.max(0, S.potMax - S.potMin) / 10.23).toFixed(1)}%`; }
        t.replaceChildren(tickRow([[S.potLo, 'Near 0'], [S.potHi, S.potMax >= 500 ? `Top of the range: ${S.potMax}` : 'Top of the range']]));
      } };
    },
    hold(w) {
      const btns = w.items.map(([label, on, off]) => {
        const b = h('button', { type: 'button', class: 'obhold' }, label);
        let down = false;
        const start = e => { if (down) return; down = true; b.classList.add('down'); send(on); if (e && e.pointerId != null) try { b.setPointerCapture(e.pointerId); } catch (_) { } };
        const end = () => { if (!down) return; down = false; b.classList.remove('down'); send(off); };
        b.addEventListener('pointerdown', e => { e.preventDefault(); start(e); });
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, end));
        b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } });
        b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') end(); });
        return b;
      });
      const note = h('p', { class: 'obhint' });
      return { el: h('div', { class: 'obcenter' }, h('div', { class: 'obrow' }, btns), note), tick() { note.textContent = S.ready ? 'Hold to run. Release to stop.' : 'Connect the Teensy to run the outputs.'; btns.forEach(b => b.disabled = !S.ready); }, stop() { send('M 1 1 0'); send('M 2 1 0'); for (let i = 1; i <= 4; i++) send(`D ${i} 0`); } };
    },
    // wiring lesson 1: one sensor per screen. Tap each pin to learn its role, then run the
    // sensor in an animated schematic that shows where power flows and where data does (or does not)
    pins(w, sc) {
      const COLOR = { pwr: ['#c0392b', 'Red: power'], gnd: ['#222', 'Black: ground'], sig: ['#27ae60', 'Green: digital signal'], ana: ['#8e44ad', 'Purple: analog signal'] };
      const INFO = {
        '3.3V': ['pwr', '**3.3V: supply.** A regulated 3.3 V source that powers the sensor. Red marks a supply voltage.'],
        'GND': ['gnd', '**GND: ground.** The 0 V reference and the return path for current. Every component needs a ground connection.'],
        'TRIG': ['sig', '**TRIG: digital output.** The Teensy sends a short pulse here to start a ping. Green marks a digital signal, either 0 or 3.3 V.'],
        'ECHO': ['sig', '**ECHO: digital input.** The sensor holds this pin high for the round-trip time of the ping, and the Teensy converts that pulse width to distance.'],
        'A2': ['ana', '**A2: analog input.** The analog-to-digital converter maps any voltage from 0 to 3.3 V to a value from 0 to 1023. Purple marks an analog signal.'],
      };
      const US = w.con === '#9';
      const con = w.con, pinList = US ? ['3.3V', 'TRIG', 'ECHO', 'GND'] : ['GND', 'A2', '3.3V'];
      const kinds = [...new Set(pinList.map(pn => INFO[pn][0]))];
      const seen = new Set(), out = h('p', { class: 'obbody wlout', role: 'status' }, 'Select a pin on the board or in the list.');
      const fs = window.TrainerFigs.figs;
      const fig = window.TrainerFigs.create({ focus: [con], parts: (US ? fs.ultrasonic : fs.pot).parts,
        alt: US ? 'The ultrasonic sensor wired to connector 9: 3.3V, TRIG, ECHO and GND. Select a pin to see its function.' : 'The potentiometer wired to connector 12: GND, the wiper to A2, and 3.3V. Select a pin to see its function.' });
      fig.classList.add('wlfig');
      const NS = 'http://www.w3.org/2000/svg', hits = {};
      const ring = document.createElementNS(NS, 'rect'); ring.setAttribute('class', 'wlring'); ring.setAttribute('visibility', 'hidden'); fig.append(ring);
      for (const pn of pinList) {
        const P0 = window.TrainerFigs.PINS[con + '.' + pn]; if (!P0) continue;
        const r = document.createElementNS(NS, 'rect');
        Object.entries({ x: P0.x - 40, y: P0.y - 8, width: 58, height: 16, fill: 'transparent', class: 'wlhit' }).forEach(([k, v]) => r.setAttribute(k, v));
        r.addEventListener('click', () => pick(pn)); fig.append(r); hits[pn] = r;
      }
      const btns = {};
      let ran = !!P.res[sc.id];
      const check = () => { if (!P.res[sc.id] && seen.size === kinds.length && ran) { P.res[sc.id] = true; save(); tickOnboard(); } };
      const pick = pn => {
        const k = INFO[pn][0];
        Object.entries(btns).forEach(([id, b]) => b.classList.toggle('on', id === pn));
        const hr = hits[pn]; if (hr) { ['x', 'y', 'width', 'height'].forEach(a => ring.setAttribute(a, hr.getAttribute(a))); ring.setAttribute('visibility', 'visible'); }
        out.innerHTML = md(INFO[pn][1]); seen.add(k);
        legend.querySelector(`[data-k=${k}]`).classList.add('seen');
        check();
      };
      const legend = h('div', { class: 'wllegend' }, kinds.map(k => h('span', { class: 'wlchip', 'data-k': k }, h('i', { style: `background:${COLOR[k][0]}` }), COLOR[k][1])));
      const block = h('div', { class: 'wlblock' }, h('div', { class: 'wlhd' }, h('b', null, con), ' ' + (US ? 'Ultrasonic' : 'Potentiometer')),
        pinList.map(pn => { const [k] = INFO[pn]; const b = h('button', { type: 'button', class: 'wlpin' }, h('i', { style: `background:${COLOR[k][0]}` }), h('span', null, pn));
          b.addEventListener('click', () => pick(pn)); btns[pn] = b; return b; }));
      const anim = (US ? usFlow : potFlow)(fig, () => { ran = true; check(); });
      const box = h('div', { class: 'wl' }, fig, anim.el, h('div', { class: 'wlrow' }, block), out, legend,
        h('p', { class: 'obhint' }, US ? 'Select every pin type, then send a ping, to continue.' : 'Select every pin type, then turn the knob, to continue.'));
      if (P.res[sc.id]) legend.querySelectorAll('.wlchip').forEach(c => c.classList.add('seen'));
      return { el: box, stop: anim.stop };
    },
    // Task 1: an animated timing diagram of the 15 ms debounce filter, one press and one release,
    // played at 1/50 speed: raw reading, the timer that restarts on every edge, the filtered state, the count
    debanim() {
      const RAW = [[0, 0], [10, 1], [12, 0], [13.5, 1], [16, 0], [18, 1], [55, 0], [57, 1], [60, 0]], WIN = 15, END = 100;
      const rawAt = ms => { let v = 0; for (const [t0, x] of RAW) if (t0 <= ms) v = x; return v; };
      const edges = RAW.slice(1).map(e => e[0]);
      const lastEdge = ms => { let e = null; for (const t0 of edges) if (t0 <= ms) e = t0; return e; };
      const filtAt = ms => { let s = 0, cnt = 0; for (const t0 of edges) { const settle = t0 + WIN; const nextEdge = edges.find(x => x > t0); if ((nextEdge == null || nextEdge >= settle) && settle <= ms && rawAt(t0) !== s) { s = rawAt(t0); if (s) cnt++; } } return [s, cnt]; };
      const box = h('figure', { class: 'wlwave dban' }), plot = h('div'), cap = steadyCap(["Switch open. Raw and debounced readings agree: 0.", "Contacts bouncing. Each raw edge restarts the timer before it reaches 15 ms, so the debounced state does not change.", "Raw reading steady at 1 for 15.0 ms. The timer runs toward 15 ms.", "Held for 15 ms: the debounced state becomes 1 and the count increments once, despite five raw edges.", "Release bounce. Each edge restarts the timer again.", "Raw reading steady at 0 for 15.0 ms.", "Held for 15 ms: the debounced state returns to 0. A release never increments the count."]);
      const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      let t0 = performance.now(), was = false, paused = reduce, pausedAt = 0;
      const pb = h('button', { type: 'button', class: 'tqbtn' }, paused ? 'Play' : 'Pause');
      pb.addEventListener('click', () => { if (paused) { t0 += performance.now() - pausedAt; paused = false; } else { pausedAt = performance.now(); paused = true; } pb.textContent = paused ? 'Play' : 'Pause'; });
      box.append(h('figcaption', { class: 'vzh' }, 'One press and one release, slowed 50 times'), plot, cap, h('div', { class: 'dbctl' }, pb));
      const draw = () => {
        if (!plot.isConnected) { if (was) clearInterval(iv); return; } was = true;
        const now = paused ? (pausedAt || t0 + 50 * END) : performance.now();
        const ms = Math.min(END, ((now - t0) / 50) % (END + 30));
        const W = Math.max(300, plot.clientWidth || 520), L = 104, R = 10, X = m => L + m / END * (W - L - R);
        const rows = { raw: 30, tim: 92, flt: 150 }, HI = 22;
        const step = (fn, y0, upTo) => { let d = `M${X(0)} ${y0 + HI - fn(0) * HI}`, prev = fn(0); const pts = [...new Set([0, ...edges, ...edges.map(e => e + WIN)].filter(m => m <= upTo))].sort((a, b) => a - b); for (const m of pts) { const v = fn(m + 1e-6); if (v !== prev) { d += ` L${X(m)} ${y0 + HI - prev * HI} L${X(m)} ${y0 + HI - v * HI}`; prev = v; } } return d + ` L${X(upTo)} ${y0 + HI - prev * HI}`; };
        // timer ramps: from each edge until the next edge or the 15 ms limit
        let ramps = '';
        edges.forEach((e, i) => { if (e > ms) return; const nx = edges[i + 1], stop = Math.min(ms, nx != null ? nx : Infinity, e + WIN); const frac = (stop - e) / WIN, full = stop === e + WIN;
          ramps += `<line x1="${X(e)}" y1="${rows.tim + HI}" x2="${X(stop)}" y2="${rows.tim + HI - frac * HI}" stroke="${full ? '#1F9D55' : '#C98A00'}" stroke-width="2.5"/>`;
          if (nx != null && nx <= ms && nx < e + WIN) ramps += `<line x1="${X(nx)}" x2="${X(nx)}" y1="${rows.tim + HI - frac * HI}" y2="${rows.tim + HI}" stroke="#C98A00" stroke-width="1.5" stroke-dasharray="3 3"/>`; });
        const [fs, cnt] = filtAt(ms), le = lastEdge(ms), held = le != null ? ms - le : 0;
        const T = (x, y, s, o = '') => `<text x="${x}" y="${y}" class="vzt" ${o}>${s}</text>`;
        plot.innerHTML = `<svg viewBox="0 0 ${W} 200" class="vzsvg" role="img" aria-label="Timing diagram of the debounce filter.">
          ${T(0, rows.raw + 16, 'Raw reading', 'font-weight="600" fill="#1E2329"')}<path d="${step(rawAt, rows.raw, ms)}" fill="none" stroke="#5E6773" stroke-width="2.5"/>
          ${T(0, rows.tim + 16, 'Timer', 'font-weight="600" fill="#1E2329"')}<line x1="${L}" x2="${W - R}" y1="${rows.tim}" y2="${rows.tim}" stroke="#9AA2AD" stroke-dasharray="4 4"/>${T(W - R, rows.tim - 4, '15 ms', 'text-anchor="end"')}${ramps}
          ${T(0, rows.flt + 16, 'Debounced', 'font-weight="600" fill="#1E2329"')}<path d="${step(m => filtAt(m)[0], rows.flt, ms)}" fill="none" stroke="#1E2329" stroke-width="3"/>
          ${T(W - R, 14, 'count ' + cnt, 'font-weight="600" fill="#1F9D55" text-anchor="end"')}<line x1="${L}" x2="${W - R}" y1="${rows.tim + HI}" y2="${rows.tim + HI}" stroke="#E3E6EA"/>
          <line x1="${X(ms)}" x2="${X(ms)}" y1="18" y2="182" stroke="#003057" stroke-width="1.5" opacity=".5"/>
          ${T(L, 196, '0 ms')}${T(W - R, 196 - 0, END + ' ms', 'text-anchor="end"')}</svg>`;
        cap.set(ms < 10 ? 'Switch open. Raw and debounced readings agree: 0.'
          : ms < 18 ? 'Contacts bouncing. Each raw edge restarts the timer before it reaches 15 ms, so the debounced state does not change.'
          : ms < 33 ? `Raw reading steady at 1 for ${held.toFixed(1)} ms. The timer runs toward 15 ms.`
          : ms < 55 ? 'Held for 15 ms: the debounced state becomes 1 and the count increments once, despite five raw edges.'
          : ms < 60 ? 'Release bounce. Each edge restarts the timer again.'
          : ms < 75 ? `Raw reading steady at 0 for ${held.toFixed(1)} ms.`
          : 'Held for 15 ms: the debounced state returns to 0. A release never increments the count.');
      };
      const iv = setInterval(draw, 40); draw();
      return { el: box, stop() { clearInterval(iv); } };
    },
    // live trace of the track input (D37) from the board: the voltage and what readButton(1) returns
    wave1(w) { const lw = liveWave1(); return { el: lw.el, stop: lw.stop }; },
    // the first switch: watch the trace, then classify it as momentary or latching
    sw1(w, sc) {
      const lw = liveWave1(), q = choice('This switch is', [['momentary', 'Momentary: returns when released'], ['latching', 'Latching: holds until pressed again']], () => (P.cls || {}).sw1, v => { (P.cls = P.cls || {}).sw1 = v; save(); tickOnboard(); });
      return { el: h('div', { class: 'wl' }, lw.el, q), stop: lw.stop };
    },
    // fail-safe wiring, animated: the same wire breaks on two carts. Wired to NO, the break reads as
    // idle and the cart drives past its limit switch into the wall. Wired to NC, the break reads as
    // actuated and the cart stops at once.
    failanim() {
      const box = h('figure', { class: 'wlwave fsan' }), plot = h('div'), cap = steadyCap(["Both carts drive toward their limit switches. The switch should stop each cart before the wall.", "The signal wire is cut. The NC input reads 0, the same as a pressed switch, and that cart stops. The NO input reads 0, the same as a released switch, and that cart continues.", "The NO cart presses its switch, but the cut wire cannot carry the signal. readButton(1) still returns 0.", "The NO cart collides with the wall. The NC cart remains stopped at the location of the fault."]);
      const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      let t0 = performance.now(), paused = reduce, pausedAt = 0, was = false;
      const pb = h('button', { type: 'button', class: 'tqbtn' }, paused ? 'Play' : 'Pause');
      pb.addEventListener('click', () => { if (paused) { t0 += performance.now() - (pausedAt || performance.now()); paused = false; } else { pausedAt = performance.now(); paused = true; } pb.textContent = paused ? 'Play' : 'Pause'; });
      const rb = h('button', { type: 'button', class: 'tqbtn' }, 'Replay');
      rb.addEventListener('click', () => { t0 = performance.now(); pausedAt = 0; paused = false; pb.textContent = 'Pause'; });
      box.append(h('figcaption', { class: 'vzh' }, 'Effect of a cut wire on NO and NC limit switch circuits'), plot, cap, h('div', { class: 'dbctl' }, rb, pb));
      const CYC = 7.5, BREAK = 1.6, WALL = 3.9;
      const draw = () => {
        if (!plot.isConnected) { if (was) clearInterval(iv); return; } was = true;
        const tt = paused ? (pausedAt ? (pausedAt - t0) / 1000 % CYC : CYC - 0.5) : ((performance.now() - t0) / 1000) % CYC;
        // the switch hangs from a beam above the track, and the top of the cart passes under its arm
        const W = Math.max(300, plot.clientWidth || 560), LH = 122, cw = 46, x0 = 34, xSw = W - 92, xWall = W - 46, xEnd = xWall - 2 - cw / 2;
        const v = (xEnd - x0) / WALL, TOP = 72, PX = xSw - 12, PY = 62, HIT = (xSw + 4 - cw / 2 - x0) / v;
        const broken = tt >= BREAK;
        const lane = (y, nc) => {
          // cart position: drives at constant speed; NC stops at the break, NO runs into the wall
          const cx = x0 + v * Math.min(tt, nc && broken ? BREAK : WALL), crashed = !nc && tt >= WALL;
          const pressedSw = !nc && tt >= HIT, val = nc ? (broken ? 0 : 1) : 0;
          const state = nc ? (broken ? 'Open circuit, reads 0, same as pressed: stopped' : 'Released, circuit closed: driving') : crashed ? 'Collision with the wall' : broken ? (pressedSw ? 'Switch pressed, circuit cut: reads 0, same as released' : 'Wire cut, reads 0, same as released: driving') : 'Released, circuit open: driving';
          const col = nc ? (broken ? '#1F9D55' : '#5E6773') : crashed ? '#D33A2C' : broken ? '#B32A1E' : '#5E6773';
          const shake = crashed && tt < WALL + 0.5 ? Math.sin(tt * 90) * 3 : 0;
          const wy = y + 53, mid = (52 + xSw - 14) / 2, arm = armOn(PX, PY, 26, 17, 1, cx + cw / 2, TOP);
          let s = `<text x="0" y="${y + 14}" class="vzt" font-weight="600" fill="#1E2329">Wired to ${nc ? 'NC' : 'NO'}</text>
            <text x="${W}" y="${y + 14}" class="vzt" text-anchor="end" font-family="Roboto Mono, monospace" fill="#1E2329">readButton(1) = ${val}</text>
            <text x="0" y="${y + 32}" class="vzt" fill="${col}" font-weight="600">${state}</text>
            <line x1="0" x2="${xWall}" y1="${y + 97}" y2="${y + 97}" stroke="#9AA2AD" stroke-width="3"/>
            ${wallSvg(xWall, y + 40, 58)}<rect x="${xSw - 14}" y="${y + 41}" width="${xWall - xSw + 14}" height="4" fill="#5E6773"/>
            <rect x="${xSw - 14}" y="${y + 45}" width="28" height="16" rx="3" fill="#5f6368"/><line x1="${PX}" y1="${y + PY}" x2="${arm.x}" y2="${y + arm.y}" stroke="#1E2329" stroke-width="2.5" stroke-linecap="round"/>
            <rect x="0" y="${wy - 11}" width="52" height="22" rx="4" fill="#14365a"/><text x="26" y="${wy + 4}" text-anchor="middle" font-size="11" fill="#fff" font-family="Roboto Mono, monospace">D37</text>`;
          // the signal wire, cut in the middle once broken
          if (broken) s += `<path d="M52 ${wy} H${mid - 8} M${mid + 8} ${wy + 6} V${wy} H${xSw - 14}" stroke="#2f6db5" stroke-width="2.5" fill="none"/>` +
            (tt < BREAK + 0.6 ? `<g transform="translate(${mid} ${wy})">${burst(4, 7, '#EAAA00', 2)}</g>` : '');
          else s += `<path d="M52 ${wy} H${xSw - 14}" stroke="#2f6db5" stroke-width="2.5" fill="none"/>`;
          // the cart
          s += `<g transform="translate(${cx + shake} ${y + TOP})"><rect x="${-cw / 2}" y="0" width="${cw}" height="17" rx="3" fill="${crashed ? '#D33A2C' : '#1E2329'}"/><circle cx="${-cw / 2 + 10}" cy="19.5" r="4" fill="#5E6773"/><circle cx="${cw / 2 - 10}" cy="19.5" r="4" fill="#5E6773"/></g>`;
          if (crashed) s += `<g transform="translate(${xWall - 2} ${y + 81})">${burst(6, 12, '#D33A2C', 2.5)}</g><text x="${xWall}" y="${y + 113}" text-anchor="end" font-size="14" font-weight="700" fill="#D33A2C">CRASH</text>`;
          if (nc && broken) s += `<text x="${cx}" y="${y + 113}" text-anchor="middle" font-size="13" font-weight="700" fill="#1F9D55">STOP</text>`;
          return s;
        };
        plot.innerHTML = `<svg viewBox="0 0 ${W} ${LH * 2 + 10}" class="vzsvg" role="img" aria-label="Two carts drive toward a wall. A limit switch hangs above each track, and the top of the cart presses its arm on the way past. The signal wire is cut. The cart wired to NO still reads released, passes under its switch and collides with the wall. The cart wired to NC reads pressed and stops.">${lane(0, false)}<line x1="0" x2="${W}" y1="${LH + 2}" y2="${LH + 2}" stroke="#E3E6EA"/>${lane(LH + 10, true)}</svg>`;
        const msg = tt < BREAK ? 'Both carts drive toward their limit switches. The switch should stop each cart before the wall.'
          : tt < HIT ? 'The signal wire is cut. The NC input reads 0, the same as a pressed switch, and that cart stops. The NO input reads 0, the same as a released switch, and that cart continues.'
          : tt < WALL ? 'The NO cart presses its switch, but the cut wire cannot carry the signal. readButton(1) still returns 0.'
          : 'The NO cart collides with the wall. The NC cart remains stopped at the location of the fault.';
        cap.set(msg);
      };
      const iv = setInterval(draw, 40); draw();
      return { el: box, stop() { clearInterval(iv); } };
    },
    // the animation, then the table
    failsafe(w, sc) { const a = WIDGETS.failanim(w, sc), tb = WIDGETS.failtable(w, sc); return { el: h('div', { class: 'wl' }, a.el, tb.el), stop: a.stop }; },
    // fail-safe wiring: what the input reads in each case, NO against NC
    failtable() {
      const rows = [['Released', '0 (open)', '1 (closed)'], ['Pressed', '1 (closed)', '0 (open)'], ['Wire cut or switch broken', '0, same as released: robot keeps moving', '0, same as pressed: robot stops']];
      return { el: h('div', { class: 'wltablew', tabindex: '0', role: 'region', 'aria-label': 'readButton(1) for normally open and normally closed wiring' }, h('table', { class: 'wltable' },
        h('caption', null, 'Value returned by readButton(1)'),
        h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Switch state'), h('th', { scope: 'col' }, 'Wired to NO'), h('th', { scope: 'col' }, 'Wired to NC'))),
        h('tbody', null, rows.map((r, i) => h('tr', { class: i === 2 ? 'fault' : '' }, h('th', { scope: 'row' }, r[0]), h('td', null, r[1]), h('td', null, r[2])))))) };
    },
    // mounting a limit switch: the same approach to a wall, with the switch as the bumper and with a
    // sliding bumper whose flag passes under the switch arm until the bumper meets a hard stop
    bumpanim() {
      const MSG = ['Both robots drive toward a wall. Each has one limit switch, wired to NC, to detect it.',
        'The top robot reaches the wall with its switch arm. The bottom robot reaches it with a rigid bumper, which slides back while the robot keeps moving.',
        'Top: the arm bends and the switch body takes the impact. Bottom: the flag on the bumper rod passes under the switch arm and presses it. The input reads 0 and the motors stop.',
        'Top: the crushed contacts stay closed, so the input still reads 1 and the motors keep driving. Bottom: the robot coasts until the bumper meets its hard stops. The switch is undamaged.'];
      const box = h('figure', { class: 'wlwave' }), plot = h('div'), cap = steadyCap(MSG);
      const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      const CYC = 9, HIT = 3;
      let t0 = performance.now(), paused = reduce, pausedAt = 0, was = false;
      const pb = h('button', { type: 'button', class: 'tqbtn' }, paused ? 'Play' : 'Pause');
      pb.addEventListener('click', () => { if (paused) { t0 += performance.now() - (pausedAt || performance.now()); paused = false; } else { pausedAt = performance.now(); paused = true; } pb.textContent = paused ? 'Play' : 'Pause'; });
      const rb = h('button', { type: 'button', class: 'tqbtn' }, 'Replay');
      rb.addEventListener('click', () => { t0 = performance.now(); pausedAt = 0; paused = false; pb.textContent = 'Pause'; });
      box.append(h('figcaption', { class: 'vzh' }, 'Limit switch mounting and impact load'), plot, cap, h('div', { class: 'dbctl' }, rb, pb));
      // robot dimensions, measured from the front edge of the chassis (x = 0, positive toward the wall)
      const REACH = 36, STROKE = 30, PRESS = 11, CREEP = 26;
      const draw = () => {
        if (!plot.isConnected) { if (was) clearInterval(iv); return; } was = true;
        const tt = paused ? (pausedAt ? (pausedAt - t0) / 1000 % CYC : CYC - 0.5) : ((performance.now() - t0) / 1000) % CYC;
        const W = Math.max(300, plot.clientWidth || 560), LH = 140, xWall = W - 16, f0 = 104;
        const v = (xWall - REACH - f0) / HIT;
        // distance the chassis has moved past first contact, slowed to CREEP px/s so the mechanism can be seen
        const past = Math.max(0, tt - HIT) * CREEP, base = tt < HIT ? f0 + v * tt : xWall - REACH;
        const chassis = '<rect x="-100" y="88" width="100" height="12" rx="3" fill="#14365a"/><circle cx="-80" cy="106" r="9" fill="#5E6773"/><circle cx="-20" cy="106" r="9" fill="#5E6773"/>';
        const frame = (y, title, val, state, col, body, foot) => `<g transform="translate(0 ${y})"><text x="0" y="14" class="vzt" font-weight="600" fill="#1E2329">${title}</text>
          <text x="${W}" y="14" class="vzt" text-anchor="end" font-family="Roboto Mono, monospace" fill="#1E2329">readButton(1) = ${val}</text>
          <text x="0" y="32" class="vzt" fill="${col}" font-weight="600">${state}</text>
          <line x1="0" x2="${xWall}" y1="116.5" y2="116.5" stroke="#9AA2AD" stroke-width="3"/>${wallSvg(xWall, 44, 74)}${body}${foot}</g>`;
        // top: the switch is on the front and the wall advances into it
        const aPast = Math.min(past, REACH - 7), gap = REACH - aPast, bent = gap < 32, crush = Math.max(0, Math.min(1, (17 - gap) / 10)), dead = crush >= 1;
        const jit = dead ? Math.sin(tt * 70) * 1.2 : 0, bw = 15 - 8 * crush;
        const armA = `M${bw} 72 L${Math.max(bw + 1, Math.min(32, gap))} ${bent ? 80 : 88}${bent ? ` L${Math.max(bw + 1, gap - 1)} 91` : ''}`;
        const top = frame(0, 'Switch as the bumper', 1, dead ? 'Switch crushed, still reads 1: motors still driving' : tt >= HIT ? 'Impact on the switch' : 'Released: driving', dead ? '#D33A2C' : tt >= HIT ? '#B32A1E' : '#5E6773',
          `<g transform="translate(${base + aPast + jit} 0)">${chassis}<rect x="-14" y="66" width="14" height="24" fill="#5E6773"/>
            <rect x="0" y="70" width="${bw}" height="24" rx="${3 - 2 * crush}" fill="${crush > 0 ? '#D33A2C' : '#5f6368'}"/>${crush > 0.4 ? '<path d="M1 76 L5 81 L2 85 L6 91" stroke="#fff" stroke-width="1.5" fill="none"/>' : ''}
            <path d="${armA}" stroke="#1E2329" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
            ${dead ? [-80, -20].map(x => `<path d="M${x - 14} 100 A15 15 0 0 1 ${x - 4} 92" transform="rotate(${tt * 400 % 360} ${x} 106)" stroke="#D33A2C" stroke-width="2" fill="none"/>`).join('') : ''}</g>`,
          (crush > 0 && past < REACH ? `<g transform="translate(${xWall - 3} 62)">${burst(6, 9, '#D33A2C', 2)}</g>` : '') + (dead ? `<text x="${xWall}" y="133" text-anchor="end" font-size="14" font-weight="700" fill="#D33A2C">CRUSHED</text>` : ''));
        // bottom: the bumper slides back, its flag presses the switch, and the robot coasts to the hard stop
        const s = past < PRESS ? past : PRESS + (STROKE - PRESS) * (1 - Math.exp(-(past - PRESS) / (STROKE - PRESS))), hit = past >= PRESS, home = s > STROKE - 1.5;
        const flag = -40 - s, arm = armOn(-36, 61, 22, 14, -1, flag, 68), bar = STROKE - s;
        const coil = Array.from({ length: 9 }, (_, i) => `${i ? 'L' : 'M'}${(i * bar / 8).toFixed(1)} ${i === 0 || i === 8 ? 78 : i % 2 ? 73 : 83}`).join(' ');
        const bot = frame(LH + 10, 'Bumper passes the switch', hit ? 0 : 1, home ? 'Stopped: hard stops carry the load' : hit ? 'Pressed: motors off, coasting' : tt >= HIT ? 'Bumper sliding back' : 'Released: driving', hit ? '#1F9D55' : '#5E6773',
          `<g transform="translate(${base + s} 0)">${chassis}<rect x="-96" y="70" width="8" height="18" fill="#5E6773"/><rect x="-8" y="70" width="8" height="18" fill="#5E6773"/>
            <path d="M-26 88 V46 H-62" stroke="#5E6773" stroke-width="4" fill="none"/><rect x="-62" y="46" width="30" height="14" rx="3" fill="#5f6368"/>
            <g transform="translate(${-s} 0)"><rect x="-76" y="76" width="${76 + STROKE}" height="5" fill="#B3A369"/><path d="M-40 68 H-10 V76 H-40 Z" fill="#8E7B3A"/><rect x="${STROKE}" y="62" width="${REACH - STROKE}" height="40" rx="2" fill="#8E7B3A"/></g>
            <path d="${coil}" stroke="#1E2329" stroke-width="1.5" fill="none"/>
            <line x1="-36" y1="61" x2="${arm.x}" y2="${arm.y}" stroke="#1E2329" stroke-width="2.5" stroke-linecap="round"/></g>`,
          home ? `<text x="${xWall}" y="133" text-anchor="end" font-size="14" font-weight="700" fill="#1F9D55">STOP</text>` : '');
        plot.innerHTML = `<svg viewBox="0 0 ${W} ${LH * 2 + 10}" class="vzsvg" role="img" aria-label="Two robots drive into a wall. The first has a limit switch on its front, which is crushed and still reads 1 while the motors keep driving. The second has a sliding bumper. Its flag passes under the switch arm, the input reads 0, the motors stop, and hard stops carry the load.">${top}<line x1="0" x2="${W}" y1="${LH + 2}" y2="${LH + 2}" stroke="#E3E6EA"/>${bot}</svg>`;
        cap.set(tt < HIT ? MSG[0] : !hit ? MSG[1] : !(dead && home) ? MSG[2] : MSG[3]);
      };
      const iv = setInterval(draw, 40); draw();
      return { el: box, stop() { clearInterval(iv); } };
    },
    // the animation, then what each mounting does to the switch
    bumper(w, sc) {
      const a = WIDGETS.bumpanim(w, sc);
      const rows = [['Contact point', 'The switch arm', 'A rigid bumper'], ['Force on the switch', 'The full impact of the robot', 'Only the force that moves the arm'], ['Overtravel', 'Crushes the switch body', 'Taken up by the bumper and a hard stop']];
      const tb = h('div', { class: 'wltablew', tabindex: '0', role: 'region', 'aria-label': 'Comparison of the two ways of mounting a limit switch' }, h('table', { class: 'wltable' },
        h('caption', null, 'Effect of mounting on switch load'),
        h('thead', null, h('tr', null, ['At impact', 'Switch as the bumper', 'Bumper passes the switch'].map(x => h('th', { scope: 'col' }, x)))),
        h('tbody', null, rows.map((r, i) => h('tr', { class: i === 2 ? 'fault' : '' }, h('th', { scope: 'row' }, r[0]), h('td', null, r[1]), h('td', null, r[2]))))));
      return { el: h('div', { class: 'wl' }, a.el, tb), stop: a.stop };
    },
    // the three switch types: classify each one's action and contacts
    swtypes(w, sc) {
      const lw = liveWave1(), cls = () => (P.cls = P.cls || {});
      const set = (k, v) => { cls()[k] = v; save(); tickOnboard(); };
      const cards = [['push', 'Pushbutton'], ['roller', 'Roller limit switch'], ['arm', 'Long-arm limit switch']].map(([k, name]) => h('fieldset', { class: 'swcard' }, h('legend', null, name),
        choice('Action', [['momentary', 'Momentary'], ['latching', 'Latching']], () => cls()[k + 'Act'], v => set(k + 'Act', v)),
        choice('Contacts', [['no', 'NO only'], ['nc', 'NC only'], ['both', 'NO and NC']], () => cls()[k + 'Con'], v => set(k + 'Con', v))));
      return { el: h('div', { class: 'wl' }, lw.el, h('div', { class: 'swcards' }, cards)), stop: lw.stop };
    },
    // wiring lesson 2: a switch closes a loop between a signal pin and GND
    loop(w, sc) {
      let closed = false, flips = 0;
      const svg = h('div', { class: 'wlsvg' }), code = codeView([{ t: 'int pressed = robot.readButton(4);', v: () => closed ? 1 : 0, on: () => closed }], 'Value returned by readButton()');
      const draw = () => {
        const sig = closed ? '#27ae60' : '#27ae60', live = closed ? 'wlflow' : '';
        svg.innerHTML = `<svg viewBox="0 0 520 190" role="img" aria-label="Input 4 wired through a switch to GND. The switch is ${closed ? 'closed' : 'open'}.">
          <rect x="10" y="30" width="150" height="130" rx="10" fill="#14365a"/><text x="85" y="58" text-anchor="middle" fill="#fff" font-size="15" font-weight="600">Driver board</text>
          <text x="148" y="94" text-anchor="end" fill="#cfe0f0" font-size="14">input 4 (SCK1)</text><text x="148" y="112" text-anchor="end" fill="#9fb6cc" font-size="12">held at 3.3 V inside</text><text x="148" y="143" text-anchor="end" fill="#cfe0f0" font-size="14">GND</text>
          <path d="M160 98 H330" stroke="${sig}" stroke-width="5" fill="none" class="${live}"/>
          <path d="M160 138 H330" stroke="#222" stroke-width="5" fill="none" class="${live}"/>
          <circle cx="330" cy="98" r="6" fill="#1E2329"/><circle cx="330" cy="138" r="6" fill="#1E2329"/>
          <line x1="330" y1="138" x2="${closed ? 330 : 372}" y2="${closed ? 98 : 106}" stroke="#1E2329" stroke-width="6" stroke-linecap="round"/>
          <text x="390" y="112" fill="#1E2329" font-size="15" font-weight="600">switch ${closed ? 'closed' : 'open'}</text>
          <text x="390" y="134" fill="#5E6773" font-size="13">${closed ? 'input pulled to 0 V' : 'input stays at 3.3 V'}</text></svg>`;
      };
      const say = h('p', { class: 'obbody', role: 'status' });
      const btn = h('button', { type: 'button', class: 'tpbtn' });
      const upd = () => { draw(); code.update(); btn.textContent = closed ? 'Open the switch' : 'Close the switch';
        say.innerHTML = md(closed ? 'Closed: the switch connects input 4 to GND and pulls it to 0 V. The library reports **1, pressed**.' : 'Open: the pull-up resistor holds input 4 at 3.3 V. The library reports **0, released**.'); };
      btn.addEventListener('click', () => { closed = !closed; flips++; upd(); if (flips >= 2) { P.res[sc.id] = true; save(); tickOnboard(); } });
      upd();
      // the voltage at input 4 over the last 6 s, and what readButton(4) returns: one falls as the other rises
      const wave = h('figure', { class: 'wlwave' }, h('figcaption', { class: 'vzh' }, 'Input 4 over time')), plot = h('div'); wave.append(plot);
      const hist = [], SPAN = 6000;
      const drawWave = () => {
        if (!plot.isConnected) { if (plot._was) clearInterval(wt); return; }
        plot._was = true;
        const now = performance.now(); hist.push([now, closed]); while (hist.length && now - hist[0][0] > SPAN + 200) hist.shift();
        const W = Math.max(280, plot.clientWidth || 520), L = 118, R = 12, X = ts => L + (1 - (now - ts) / SPAN) * (W - L - R);
        const lane = (y0, hgt, hiWhen) => { let d = '', prev = null; for (const [ts, c] of hist) { const hi = c === hiWhen, y = hi ? y0 : y0 + hgt, x = Math.max(L, X(ts)); d += d ? (prev !== y ? ` L${x.toFixed(1)} ${prev} L${x.toFixed(1)} ${y}` : ` L${x.toFixed(1)} ${y}`) : `M${x.toFixed(1)} ${y}`; prev = y; } return d + (prev != null ? ` L${W - R} ${prev}` : ''); };
        const t = (x, y, s, o = '') => `<text x="${x}" y="${y}" class="vzt" ${o}>${s}</text>`;
        plot.innerHTML = `<svg viewBox="0 0 ${W} 150" class="vzsvg" role="img" aria-label="Voltage at input 4 is ${closed ? '0 V' : '3.3 V'} and readButton(4) returns ${closed ? 1 : 0}.">
          ${t(0, 22, 'Voltage', 'font-weight="600" fill="#1E2329"')}${t(L - 8, 26, '3.3 V', 'text-anchor="end"')}${t(L - 8, 62, '0 V', 'text-anchor="end"')}
          <line x1="${L}" x2="${W - R}" y1="22" y2="22" stroke="#E3E6EA"/><line x1="${L}" x2="${W - R}" y1="58" y2="58" stroke="#E3E6EA"/>
          <path d="${lane(22, 36, false)}" fill="none" stroke="#27ae60" stroke-width="3" stroke-linejoin="round"/>
          ${t(0, 98, 'readButton(4)', 'font-weight="600" fill="#1E2329" font-family="Roboto Mono, monospace"')}${t(L - 8, 102, '1', 'text-anchor="end"')}${t(L - 8, 138, '0', 'text-anchor="end"')}
          <line x1="${L}" x2="${W - R}" y1="98" y2="98" stroke="#E3E6EA"/><line x1="${L}" x2="${W - R}" y1="134" y2="134" stroke="#E3E6EA"/>
          <path d="${lane(98, 36, true)}" fill="none" stroke="#1E2329" stroke-width="3" stroke-linejoin="round"/></svg>`;
      };
      const wt = setInterval(drawWave, 50); drawWave();
      const cap = h('p', { class: 'obhint' }, 'The input is active-low: 0 V means pressed, and the library inverts it so `readButton()` returns 1.');
      return { el: h('div', { class: 'wl' }, svg, h('div', { class: 'obcenter' }, btn), say, wave, cap, code.el), stop() { clearInterval(wt); } };
    },
    // wiring lesson 3: three quick questions, retry until right
    quiz(w, sc) {
      const box = h('div', { class: 'wl wlquiz' }), right = new Set();
      w.items.forEach((q, qi) => {
        const fb = h('p', { class: 'obbody wlfb', role: 'status' });
        const opts = q.opts.map(([txt, ok, why], oi) => { const b = h('button', { type: 'button', class: 'wlopt' }, txt);
          b.addEventListener('click', () => {
            [...b.parentElement.children].forEach(x => x.classList.remove('ok', 'bad'));
            b.classList.add(ok ? 'ok' : 'bad'); fb.className = 'obbody wlfb ' + (ok ? 'ok' : 'bad'); fb.innerHTML = md((ok ? '**Right.** ' : '**Not quite.** ') + why);
            if (ok) right.add(qi); else right.delete(qi);
            if (right.size === w.items.length) { P.res[sc.id] = true; save(); tickOnboard(); }
          }); return b; });
        box.append(h('div', { class: 'wlq' }, h('p', { class: 'wlqq', html: md(`${qi + 1}. ${q.q}`) }), h('div', { class: 'wlopts' }, opts), fb));
      });
      return { el: box };
    },
    toggles(w) {
      const st = {};
      const btns = w.items.map(n => h('button', { type: 'button', class: 'obtog', 'aria-pressed': 'false', onclick: e => { st[n] = !st[n]; send(`D ${n} ${st[n] ? 1 : 0}`); e.currentTarget.setAttribute('aria-pressed', String(st[n])); e.currentTarget.classList.toggle('on', st[n]); } }, 'DO' + n));
      return { el: h('div', { class: 'obcenter' }, h('div', { class: 'obrow' }, btns), h('p', { class: 'obhint' }, 'Each button turns its output on or off.')), tick() { btns.forEach(b => b.disabled = !S.ready); }, stop() { for (const n of w.items) send(`D ${n} 0`); },
        wd() { for (const n of w.items) st[n] = false; btns.forEach(b => { b.setAttribute('aria-pressed', 'false'); b.classList.remove('on'); }); } };
    },
    cycle() {
      let on = false, t = 0, ph = 0; const held = [0, 0, 0];
      const outs = [1, 2].map(n => h('button', { type: 'button', class: 'obtog', 'aria-pressed': 'false', onclick: () => { if (on) stop(); hold(n, !held[n]); } }, `Hold DO${n} on`));
      const hold = (n, v) => { held[n] = v; send(`D ${n} ${v ? 1 : 0}`); outs[n - 1].setAttribute('aria-pressed', String(!!v)); outs[n - 1].classList.toggle('on', !!v); };
      const stop = () => { on = false; b.textContent = 'Cycle both valves'; clearInterval(t); hold(1, false); hold(2, false); };
      const b = h('button', { type: 'button', class: 'tpbtn', onclick: () => { if (on) { stop(); return; } hold(1, false); hold(2, false); on = true; b.textContent = 'Stop cycling'; t = setInterval(() => { ph = 1 - ph; send(`D 1 ${ph}`); send(`D 2 ${ph}`); }, 1000); } }, 'Cycle both valves');
      return { el: h('div', { class: 'obcenter' }, h('div', { class: 'obrow' }, outs), b, h('p', { class: 'obhint' }, 'Hold keeps one valve on for the leak check. Cycle switches both, one second on and one second off.')), tick() { b.disabled = !S.ready; outs.forEach(x => x.disabled = !S.ready); }, stop, wd() { if (!on) { hold(1, false); hold(2, false); } } };
    },
    // the 3D pneumatics model. With pass, Continue unlocks once every part in the condition check is judged correctly
    pneu3d(w, sc) {
      const box = h('div', { class: 'pneu3d' });
      const note = w.pass ? h('p', { class: 'obhint', role: 'status' }, P.res[sc.id] ? 'Condition check complete.' : 'Judge all six parts to continue.') : null;
      const v = window.Pneumatics3D.mount(box, { views: w.views, onCheck: r => {
        if (!w.pass) return;
        const done = r.passed === r.total; note.textContent = done ? 'Condition check complete.' : `${r.passed} of ${r.total} parts judged correctly.`;
        if (done && !P.res[sc.id]) { P.res[sc.id] = true; save(); tickOnboard(); }
      } });
      return { el: h('div', { class: 'obwide' }, box, note), stop() { v.destroy(); } };
    },
    counter(w, sc) {
      const v = h('div'), res = h('div'), key = sc.id;
      const tk = key + 'Tries';
      const done = h('button', { type: 'button', class: 'tqbtn', onclick: () => { P.notes[key] = S.count; if (S.count !== w.target) P.notes[tk] = (P.notes[tk] || 0) + 1; save(); tickOnboard(); } }, `I pressed it ${w.target} times`);
      const again = h('button', { type: 'button', class: 'tqbtn', onclick: () => { delete P.notes[key]; delete P.res[key]; save(); send('ZERO'); S.count = 0; tickOnboard(); } }, 'Try again');
      // the filter did not hold twice: this switch bounces longer than the window. Log the count and go on.
      const logIt = h('button', { type: 'button', class: 'tqlink', hidden: true, onclick: () => { P.res[key] = true; save(); next(); } }, 'Continue and log this count');
      const why = h('p', { class: 'obhint', hidden: true }, 'Extra counts after two careful tries mean this switch bounces for longer than the window. Note that in the Mechatronics Log: the fix is a longer window, set above the longest bounce measured.');
      return { el: h('div', { class: 'obcenter' }, v, h('div', { class: 'obrow' }, done, again), res, why, logIt), tick() {
        v.replaceChildren(big(String(S.count), 'counted'));
        const n = P.notes[key];
        const stuck = !!w.expectExact && n != null && n !== w.target && (P.notes[tk] || 0) >= 2;
        logIt.hidden = why.hidden = !stuck;
        done.hidden = n != null; again.hidden = n == null;
        res.replaceChildren(n == null ? h('span') : h('p', { class: 'obresult ' + (n === w.target ? 'good' : 'bad') }, n === w.target ? `${n} counted for ${w.target} presses. Every press counted once.` : `${n} counted for ${w.target} presses.` + (w.expectExact ? ' Try again, pressing firmly and slowly.' : '')));
      } };
    },
    // contact bounce, animated: the moving contact strikes the fixed one and rebounds, while the
    // ideal signal and the real contact signal draw underneath at the same moment, slowed 50 times
    bouncefig() {
      const RAW = [[0, 0], [10, 1], [12, 0], [13.5, 1], [16, 0], [18, 1], [55, 0], [57, 1], [60, 0]], END = 80, SLOW = 50;
      const rawAt = ms => { let v = 0; for (const [t0, x] of RAW) if (t0 <= ms) v = x; return v; };
      const idealAt = ms => ms >= 10 && ms < 55 ? 1 : 0;
      const edges = RAW.slice(1).map(q => q[0]);
      // arm height above the fixed contact, 0 = touching, 1 = fully open
      const lift = ms => {
        if (ms < 4) return 1; if (ms < 10) return 1 - (ms - 4) / 6;
        if (ms >= 60) return Math.min(1, (ms - 60) / 10 * 0.9 + 0.1);
        for (let i = 0; i < RAW.length - 1; i++) { const [a, v] = RAW[i], b = RAW[i + 1][0]; if (ms >= a && ms < b && v === 0 && a >= 10) { const u = (ms - a) / (b - a); return 4 * u * (1 - u) * Math.min(0.35, (b - a) * 0.12); } }
        return 0;
      };
      const box = h('figure', { class: 'wlwave dban' }), plot = h('div');
      const cap = steadyCap(['Switch open. The input reads 0, released.', 'The moving contact closes on the fixed contact.',
        'Contact. The arm strikes and rebounds: the circuit opens and closes again. Transitions so far: 5.',
        'Settled closed after about 8 ms of bounce. A program that counts transitions has already counted 3 presses.',
        'Release. The contacts separate, touch once more, and separate again.', 'Open and settled. One press and one release produced 8 transitions.']);
      const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      let t0 = performance.now(), was = false, paused = reduce, pausedAt = 0;
      const pb = h('button', { type: 'button', class: 'tqbtn' }, paused ? 'Play' : 'Pause');
      pb.addEventListener('click', () => { if (paused) { t0 += performance.now() - (pausedAt || performance.now()); paused = false; } else { pausedAt = performance.now(); paused = true; } pb.textContent = paused ? 'Play' : 'Pause'; });
      const rb = h('button', { type: 'button', class: 'tqbtn' }, 'Replay');
      rb.addEventListener('click', () => { t0 = performance.now(); pausedAt = 0; paused = false; pb.textContent = 'Pause'; });
      box.append(h('figcaption', { class: 'vzh' }, 'One press and one release, slowed 50 times'), plot, cap, h('div', { class: 'dbctl' }, rb, pb));
      const draw = () => {
        if (!plot.isConnected) { if (was) clearInterval(iv); return; } was = true;
        const now = paused ? (pausedAt || t0 + SLOW * END) : performance.now();
        const ms = Math.min(END, ((now - t0) / SLOW) % (END + 25));
        const W = Math.max(300, plot.clientWidth || 520), SW = W >= 480 ? 150 : 0, L = SW + 92, R = 10, X = m => L + m / END * (W - L - R), HI = 26;
        const T = (x, y, s, o = '') => `<text x="${x}" y="${y}" class="vzt" ${o}>${s}</text>`;
        const step = (fn, y0) => { let d = `M${X(0)} ${y0 + HI - fn(0) * HI}`, prev = fn(0); for (const m of edges) { if (m > ms) break; const v = fn(m + 1e-6); if (v !== prev) { d += ` L${X(m)} ${y0 + HI - prev * HI} L${X(m)} ${y0 + HI - v * HI}`; prev = v; } } return d + ` L${X(ms)} ${y0 + HI - prev * HI}`; };
        const flips = edges.filter(m => m <= ms).length, on = rawAt(ms);
        let svg = '';
        if (SW) {
          // the switch: a fixed contact and a spring arm pivoting at the left
          const px = 18, py = 70, fx = 118, fy = 98, ang = -lift(ms) * 22 * Math.PI / 180, len = fx - px - 4, tx = px + len * Math.cos(ang), ty = py + 26 + len * Math.sin(ang);
          svg += `<rect x="${fx - 12}" y="${fy + 2}" width="26" height="8" rx="2" fill="#5E6773"/><circle cx="${fx}" cy="${fy}" r="4" fill="#C98A00"/>
            <circle cx="${px}" cy="${py + 26}" r="5" fill="#1E2329"/><line x1="${px}" y1="${py + 26}" x2="${tx}" y2="${ty}" stroke="#1E2329" stroke-width="4" stroke-linecap="round"/><circle cx="${tx}" cy="${ty + 1}" r="4" fill="#C98A00"/>
            ${on ? `<circle cx="${fx}" cy="${fy - 1}" r="9" fill="none" stroke="#1F9D55" stroke-width="2"/>` : ''}
            ${T(px - 6, 40, on ? 'Closed' : 'Open', `font-weight="600" fill="${on ? '#1F9D55' : '#1E2329'}"`)}${T(px - 6, 140, `transitions ${flips}`, 'font-weight="600" fill="#1E2329"')}`;
        }
        svg += T(SW, 52, 'Ideal', 'font-weight="600" fill="#1E2329"') + `<path d="${step(idealAt, 30)}" fill="none" stroke="#1E2329" stroke-width="2.5"/>`;
        svg += T(SW, 112, 'Real contact', 'font-weight="600" fill="#1E2329"') + `<path d="${step(rawAt, 90)}" fill="none" stroke="#D33A2C" stroke-width="2.5"/>`;
        svg += `<line x1="${X(ms)}" x2="${X(ms)}" y1="22" y2="124" stroke="#003057" stroke-width="1.5" opacity=".5"/>` + T(L, 146, '0 ms') + T(W - R, 146, END + ' ms', 'text-anchor="end"');
        if (!SW) svg += T(W - R, 14, `transitions ${flips}`, 'font-weight="600" fill="#1E2329" text-anchor="end"');
        plot.innerHTML = `<svg viewBox="0 0 ${W} 152" class="vzsvg" role="img" aria-label="A switch contact closing and rebounding. The ideal signal steps once from open to closed and once back. The real contact signal flips several times over a few milliseconds at each change before it settles.">${svg}</svg>`;
        cap.set(ms < 4 ? 'Switch open. The input reads 0, released.' : ms < 10 ? 'The moving contact closes on the fixed contact.'
          : ms < 18 ? `Contact. The arm strikes and rebounds: the circuit opens and closes again. Transitions so far: ${flips}.`
          : ms < 55 ? 'Settled closed after about 8 ms of bounce. A program that counts transitions has already counted 3 presses.'
          : ms < 62 ? 'Release. The contacts separate, touch once more, and separate again.' : 'Open and settled. One press and one release produced 8 transitions.');
      };
      const iv = setInterval(draw, 40); draw();
      return { el: box, stop() { clearInterval(iv); } };
    },
    bounce() {
      const chart = h('div', { class: 'obchart' }), stats = h('div');
      return { el: h('div', { class: 'obcenter' }, chart, stats), tick() {
        const ev = S.bounces.slice(-30), good = S.bounces.filter(b => b.kind !== 'GLITCH');
        const W = 520, Hh = 150, mx = Math.max(1500, ...ev.map(b => b.us)) * 1.1;
        const pts = ev.map((b, i) => `<circle cx="${30 + i * (W - 40) / 29}" cy="${10 + (Hh - 30) * (1 - b.us / mx)}" r="5" fill="${b.kind === 'CLOSE' ? '#1E2329' : b.kind === 'OPEN' ? '#C98A00' : '#D33A2C'}"/>`).join('');
        chart.innerHTML = `<svg viewBox="0 0 ${W} ${Hh}" class="obsvg" role="img" aria-label="Bounce time for each press and release"><line x1="30" x2="${W - 10}" y1="${Hh - 20}" y2="${Hh - 20}" stroke="#E3E6EA"/>${pts}<text x="30" y="${Hh - 4}" class="t">each press (dark) and release (amber), in order</text><text x="${W - 10}" y="14" class="t" text-anchor="end">${(mx / 1000).toFixed(1)} ms</text></svg>`;
        const us = good.map(b => b.us);
        stats.replaceChildren(us.length ? h('div', { class: 'obstats' }, h('div', null, h('span', null, 'Measured'), h('b', null, String(us.length))), h('div', null, h('span', null, 'Longest'), h('b', null, (Math.max(...us) / 1000).toFixed(2) + ' ms')), h('div', null, h('span', null, 'Typical'), h('b', null, (us.slice().sort((a, b) => a - b)[us.length >> 1] / 1000).toFixed(2) + ' ms')), h('div', null, h('span', null, 'Most transitions'), h('b', null, String(Math.max(...good.map(b => b.flips)))))) : h('p', { class: 'obhint' }, 'Waiting for the first press.'));
      } };
    },
    code(w) { return { el: codeView([].concat(w.text)).el }; },
    note(w) {
      const t = h('textarea', { class: 'obnote', rows: 5, placeholder: w.placeholder || '', 'aria-label': w.placeholder || 'Note' }, P.notes[w.key] || '');
      t.addEventListener('input', () => { P.notes[w.key] = t.value; save(); tickOnboard(); });
      const ex = TC.rca;
      return { el: h('div', null, t, h('div', { class: 'obrca' }, h('p', null, h('b', null, 'Weak: '), ex.bad), h('p', null, h('b', null, 'Strong: '), ex.good))) };
    },
    summary(w) {
      const rows = SC.filter(s => s.task === w.task && s.log).map(s => { const r = P.res[s.id]; const extra = s.result ? s.result(S, P) : ''; return h('li', { class: r === true ? 'ok' : r === 'manual' ? 'man' : r === 'no' ? 'bad' : '' }, h('span', null, s.log), h('em', null, r === true ? (extra || 'works') : r === 'manual' ? 'confirmed by hand' : r === 'no' ? 'not working' : 'skipped')); });
      return { el: h('div', null, h('ul', { class: 'obsum' }, rows), h('div', { class: 'obrow' }, logBtn(w.task)), h('p', { class: 'obhint' }, 'Progress is stored in this browser only. Save it to a file to continue on another computer.'), progressBtns()) };
    },
  };
  function logText(task) {
    const L = [`ME2110 Mechatronics Task ${task}: ${TASKS[task]}`, `Recorded ${new Date().toLocaleString()}`, ''];
    if (task <= 1) for (const s of SC.filter(x => x.task === task && x.log)) {
      const r = P.res[s.id], extra = s.result ? s.result(S, P) : '';
      L.push(`[${r === true ? 'x' : ' '}] ${s.log}${r === true ? (extra ? ': ' + extra : '') : r === 'manual' ? ': confirmed by hand' : r === 'no' ? ': NOT WORKING' : ': skipped'}`);
    }
    if (task === 2) {
      const M = P.meas || {};
      if (M.stall && M.stall.start != null && M.stall.stop != null) L.push(`Motor 1 stall: starts turning at ${M.stall.start} of 255, keeps turning down to ${M.stall.stop}.`);
      if (M.noise) L.push(`Ultrasonic noise, 100 readings of a still target: average ${M.noise.mean.toFixed(1)} cm, ${M.noise.min} to ${M.noise.max} cm, standard deviation ${M.noise.sd.toFixed(1)} cm.`);
      if (M.stall || M.noise) L.push('');
      L.push('Sketch built line by line in the Trainer:', '', buildCode(), '', `Encoder activity simulator check: ${P.actPass ? 'passed' : 'not passed'}`, '', 'Encoder activity sketch:', '', P.activity || '(not started)'); }
    return L.join('\n');
  }
  function logBtn(task) {
    const b = h('button', { type: 'button', class: 'tqbtn' }, 'Copy log notes');
    b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(logText(task)); b.textContent = 'Copied'; } catch (_) { download(`Mechatronics_Task${task}_log.txt`, logText(task)); b.textContent = 'Downloaded'; } setTimeout(() => b.textContent = 'Copy log notes', 1600); });
    return b;
  }
  // progress lives in this browser. A saved file carries it to another computer or past a cleared browser.
  function progressBtns() {
    const msg = h('span', { class: 'obhint', role: 'status' });
    const inp = h('input', { type: 'file', accept: '.json,application/json', hidden: true, 'aria-label': 'Progress file' });
    inp.addEventListener('change', async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      try {
        const d = JSON.parse(await f.text());
        if (!d || d.app !== 'me2110-trainer' || !d.progress || d.progress.v !== 2) throw new Error('not a Trainer progress file');
        P = Object.assign(fresh(), d.progress); save(); stopWidget(); stopSim(); setLocked(); render(); applyMode();
      } catch (e) { msg.textContent = 'That file could not be loaded: ' + e.message + '.'; }
      inp.value = '';
    });
    const sv = h('button', { type: 'button', class: 'tqbtn', onclick: () => { download('ME2110_Trainer_progress.json', JSON.stringify({ app: 'me2110-trainer', saved: new Date().toISOString(), progress: P }, null, 1)); msg.textContent = 'Saved. Keep the file: it restores this progress in any Chrome or Edge browser.'; } }, 'Save progress');
    const ld = h('button', { type: 'button', class: 'tqbtn', onclick: () => inp.click() }, 'Load progress');
    return h('div', { class: 'obprog' }, h('div', { class: 'obrow' }, sv, ld, inp), msg);
  }
  function download(name, text) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = name;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }

  // ================================================================== Task 2: build a sketch line by line
  // The sketch: an ordered list of { id, text } built by applying each finished step's ops.
  function programAt(n) {
    let lines = [];
    const apply = op => {
      const [kind, a, b, c] = op;
      if (kind === 'add') { const i = a === 'top' ? -1 : lines.findIndex(l => l.id === a); lines.splice(i + 1, 0, { id: b, text: c }); }
      else if (kind === 'replace') { const l = lines.find(x => x.id === a); if (l) l.text = b; }
      else if (kind === 'remove') lines = lines.filter(x => x.id !== a);
    };
    for (let i = 0; i < Math.min(n, LS.steps.length); i++) { const st = LS.steps[i]; if (st.op) apply(st.op); for (const g of st.given || []) apply(g); }
    return lines;
  }
  const buildCode = () => programAt(P.lesson).map(l => l.text).join('\n') + '\n';
  const norm = s => s.trim().replace(/\s+/g, ' ').replace(/ ?([(){};,=<>+\-*/%!&|]) ?/g, '$1');
  function buildSens() { if (P.lesson >= LS.steps.length) return [0, 0]; const st = LS.steps[P.lesson]; return (LS.parts[st.part] || {}).sens || [0, 0]; }

  // ---------------------------------------------------------------- the live simulation, mirrored on the real board
  const B = { sim: null, code: null, raf: 0, last: 0, sent: {}, manual: { b: Array(10).fill(0), us: 60, enc: 0, pot: 100 }, err: null };
  function startSim(code, ids) {
    stopSim();
    B.code = code; B.err = null; B.ids = ids || null; vizReset();
    let c;
    try { c = window.SandboxCompiler.compile(code); } catch (e) { B.err = `Line ${e.line || '?'}: ${e.message}`; return false; }
    const sim = new window.SandboxRuntime.Sim(c, { switchBounce: false, seed: 2110 });
    sim.loadScript([], []); sim.tl.matches = [];
    B.sim = sim; B.last = performance.now(); B.sent = {};
    syncInputs(true);
    const frame = now => {
      if (!B.sim) return;
      const dt = Math.min(0.1, (now - B.last) / 1000); B.last = now;
      syncInputs(false);
      try { sim.runUntil(sim.now + dt * 1e6); } catch (e) { B.err = e.message; }
      if (sim.error) { B.err = `Line ${sim.error.line}: ${sim.error.message}`; drawBoard(); stopSim(); return; }
      pushOutputs();
      drawBoard();
      vizDraw();
      B.raf = requestAnimationFrame(frame);
    };
    B.raf = requestAnimationFrame(frame);
    return true;
  }
  function stopSim() { cancelAnimationFrame(B.raf); B.raf = 0; B.sim = null; ['M 1 1 0', 'M 2 1 0', 'D 1 0', 'D 2 0', 'D 3 0', 'D 4 0'].forEach(c => send(c)); B.sent = {}; }
  const last = rec => (rec && rec.length ? rec[rec.length - 1][1] : 0);
  function syncInputs(force) {
    const sim = B.sim; if (!sim) return;
    const hw = S.ready && S.frame;
    for (let n = 1; n <= 9; n++) {
      const v = hw ? (S.in[n] != null ? S.in[n] : S.frame.b[n - 1]) : B.manual.b[n];
      if (force || !!sim.buttons[n] !== !!v) sim.setButton(n, !!v, 'hw');
    }
    if (hw) {
      if (S.frame.pot != null && (force || sim.inputs.pot !== S.frame.pot)) sim.setAnalog('POT', S.frame.pot, 'hw');
      if (S.us != null) { if (S.us < 0) sim.inputs.us.noTarget = true; else { sim.inputs.us.noTarget = false; if (sim.inputs.us.cm !== S.us) sim.setAnalog('US', S.us, 'hw'); } }
      if (S.lidar != null) { if (S.lidar < 0 || S.lidar >= 8190) sim.inputs.lidar.noTarget = true; else { sim.inputs.lidar.noTarget = false; if (sim.inputs.lidar.mm !== S.lidar) sim.setAnalog('LIDAR', S.lidar, 'hw'); } }
      if (S.enc != null && (!sim.lib || sim.lib.encCount !== S.enc)) sim.setEncoderCount(S.enc);
    } else {
      // a still hand still reads a few cm either way; the noise the moving average removes
      const us = B.noise ? Math.max(3, Math.round(B.manual.us + (Math.random() * 2 - 1) * 4)) : B.manual.us;
      if (force || sim.inputs.us.cm !== us) sim.setAnalog('US', us, 'hw');
      if (!sim.lib || sim.lib.encCount !== B.manual.enc) sim.setEncoderCount(B.manual.enc);
      if (force || sim.inputs.pot !== B.manual.pot) sim.setAnalog('POT', B.manual.pot, 'hw');
    }
  }
  function outputs() {
    const sim = B.sim; if (!sim) return { M1: 0, M2: 0, D1: 0, D2: 0, D3: 0, D4: 0 };
    const o = {}; for (const k of ['M1', 'M2', 'D1', 'D2', 'D3', 'D4']) o[k] = last(sim.tl.sig[k]);
    if (B.override) Object.assign(o, B.override);   // a measurement step drives an output directly
    return o;
  }
  function pushOutputs() {
    if (!S.ready) return;
    const o = outputs();
    for (const k of ['M1', 'M2']) { const v = o[k]; if (B.sent[k] !== v) { B.sent[k] = v; send(`M ${k[1]} ${v < 0 ? 2 : 1} ${Math.min(255, Math.abs(Math.round(v)))}`); } }
    for (const k of ['D1', 'D2', 'D3', 'D4']) { const v = o[k] ? 1 : 0; if (B.sent[k] !== v) { B.sent[k] = v; send(`D ${k[1]} ${v}`); } }
  }
  // the live board: the simulator's board drawing with this part's kit attached
  const LIVE_PARTS = {
    motor: { kind: 'motor', x: 221, y: -30, wires: [['a', '#4M1.a', 'pwr', 0], ['b', '#4M1.b', 'gnd', 0]] },
    button4: { kind: 'button', x: 640, y: 400, label: 'Input 4', lx: 672, ly: 452, opts: { face: 'L' }, wires: [['NO', '#8.SCK1', 'c', 2], ['COM', '#7.GND', 'gnd', 5]] },
    plugs: { kind: 'plugs', x: 199, y: 540, label: 'Track #1', lx: 272, ly: 566, wires: [['D37', '#1.D37', 'pwr', 2], ['GND', '#1.GND', 'gnd', 1]] },
    ultrasonic: { kind: 'ultrasonic', x: -60, y: 147, wires: [['Vcc', '#9.3.3V', 'pwr', 0], ['TRIG', '#9.TRIG', 'a', 0], ['ECHO', '#9.ECHO', 'd', 0], ['GND', '#9.GND', 'gnd', 0]] },
    encoder: { kind: 'encoder', x: 640, y: 279, label: 'Encoder', wires: [['GND', '#7.GND', 'gnd', 0], ['ENCB', '#7.ENCB', 'b', 0], ['ENCA', '#7.ENCA', 'd', 0]] },
    pot: { kind: 'pot', x: -40, y: 329, wires: [['GND', '#12.GND', 'gnd', 0], ['A2', '#12.A2', 'c', 0], ['3.3V', '#12.3.3V', 'pwr', 0]] },
    do1: { kind: 'lamp', x: 640, y: 120, label: 'DO1', lx: 676, ly: 124, wires: [['+', '#6.DO1+', 'pwr', 0], ['-', '#6.DO1-', 'gnd', 0]] },
    do2: { kind: 'lamp', x: 640, y: 170, label: 'DO2', lx: 676, ly: 174, wires: [['+', '#6.DO2+', 'pwr', 2], ['-', '#6.DO2-', 'gnd', 1]] },
  };
  let boardSvg = null, boardPart = null, boardBox = null;
  function makeBoard(part) {
    const names = LS.parts[part].parts;
    // show only the region of the board this part of the lesson uses, so its labels are readable
    const CROPS = { motor: [120, -85, 400, 190], button: [120, -85, 720, 480], safety: [110, -85, 720, 590], sense: [-130, -85, 400, 268], filter: [-130, -85, 400, 268], enc: [120, -85, 720, 340], timer: [-110, 60, 720, 400] };
    boardSvg = FIG.create({ parts: names.map(n => LIVE_PARTS[n]), crop: CROPS[part] || [-140, -80, 700, 600], alt: 'The driver board running the sketch. The motor, switches and sensors show the inputs the sketch reads and the outputs it commands.' });
    boardSvg._names = names; boardPart = part;
    return boardSvg;
  }
  function drawBoard() {
    if (!boardSvg || !boardSvg.isConnected) return;
    const o = outputs(), sim = B.sim, names = boardSvg._names, st = { parts: {} };
    names.forEach((n, i) => {
      if (n === 'motor') st.parts[i] = { speed: Math.round(o.M1), note: o.M1 ? (o.M1 > 0 ? 'forward ' : 'reverse ') + Math.abs(Math.round(o.M1)) : 'stopped', noteColor: o.M1 ? '#1F9D55' : '#5E6773' };
      if (n === 'button4') st.parts[i] = { closed: sim && sim.buttons[4] };
      if (n === 'plugs') st.parts[i] = { closed: sim && sim.buttons[1], note: sim && sim.buttons[1] ? 'closed' : 'open', noteColor: sim && sim.buttons[1] ? '#1F9D55' : '#5E6773' };
      if (n === 'encoder') st.parts[i] = { note: sim && sim.lib ? 'count ' + sim.lib.encCount : '', noteColor: '#003057' };
      if (n === 'do1') st.parts[i] = { on: !!o.D1 };
      if (n === 'pot') st.parts[i] = { value: sim ? sim.inputs.pot : 0, note: sim ? 'reads ' + Math.round(sim.inputs.pot) : '', noteColor: '#003057' };
      if (n === 'do2') st.parts[i] = { on: !!o.D2 };
      if (n === 'ultrasonic') st.parts[i] = { note: sim ? (sim.inputs.us.noTarget ? 'no echo' : Math.round(sim.inputs.us.cm) + ' cm') : '', noteColor: '#003057' };
    });
    FIG.update(boardSvg, st);
    boardSvg.querySelectorAll('.led').forEach(l => { const id = l.dataset.led; l.classList.toggle('on', /^PWR/.test(id) || (id === 'LED23' && !!o.M1) || (id === 'LED22' && !!o.M2) || (id === 'TRACK' && sim && sim.buttons[1])); });
    if (boardBox) boardBox.textContent = B.err ? 'Stopped: ' + B.err : S.ready ? 'Mirrored on the physical board' : 'Simulator only. Connect the Teensy to drive the physical board as well.';
  }

  // ---------------------------------------------------------------- concept pictures beside the board
  // Each Task 2 step can list pictures in `viz`. They draw from the running sketch every frame:
  // pwm (speed as a share of each cycle), gate (competition mode), map (distance to speed),
  // trace (raw readings against the moving average), ring (the 5-slot buffer), quad (encoder channels).
  // `path` is not a panel: it lights the lines of the sketch that are running.
  const V = { keys: [], el: null, rows: [], t0: 0 };
  const ns = 'http://www.w3.org/2000/svg';
  const C = { ink: '#1E2329', ink2: '#5E6773', ink3: '#9AA2AD', rule: '#E3E6EA', good: '#1F9D55', bad: '#D33A2C', mid: '#C98A00', navy: '#003057' };
  const has = id => (B.ids || []).includes(id);
  const svgText = (x, y, s, o = {}) => `<text x="${x}" y="${y}" class="vzt" ${o.anchor ? `text-anchor="${o.anchor}"` : ''} ${o.fill ? `fill="${o.fill}"` : ''} ${o.weight ? `font-weight="${o.weight}"` : ''}>${s}</text>`;
  const RING_N = 5;   // readings in the lesson's moving average: matches N in trainer_lessons.js
  function vizReset() { Object.assign(B, { readIdx: 0, ring: Array(RING_N).fill(0), k: 0, lastRaw: null, hist: [], encSeq: [], encLast: null, encDir: 0 }); }
  function vizPanel(keys) {
    V.keys = keys || []; V.parts = {};
    const box = h('div', { class: 'vz' }); V.el = box;
    const VZS = { pwm: ['Speed 255 of 255: 100% duty cycle, an average of about 12.0 V from the 12 V supply (dashed green line). Lower average voltage means lower speed and torque.'],
      map: ['Average 150 cm gives speed 255. The track input is open, so competition mode holds the motor off.'], quad: ['Count -88888. Each edge on A or B is one count (quadrature decoding). B leads A, so the count decreases.'],
      timer: ['Above the threshold, but the output has timed out. It turns on again only after the knob drops below the threshold and crosses upward once more.'] };
    const make = (k, title, cap) => { const fig = h('div', { class: 'vzfig' }); const c = steadyCap(VZS[k] || [], false); c.className = 'vzcap steadycap'; const p = h('figure', { class: 'vzp', 'data-k': k }, h('figcaption', { class: 'vzh' }, title), fig, c); V.parts[k] = { fig, cap: c }; if (cap) c.set(cap); box.append(p); };
    if (V.keys.includes('pwm')) {
      make('pwm', 'PWM duty cycle');
      // try a speed: the slider drives motor 1 on both boards until "Back to the sketch"
      if (!V.noTry) {
        const val = h('output', { class: 'vztryv' }), sl = h('input', { type: 'range', min: 0, max: 255, step: 1, value: 0, class: 'msrsl', 'aria-label': 'Try a motor 1 speed, 0 to 255' });
        const back = h('button', { type: 'button', class: 'tqbtn', hidden: true }, 'Back to the sketch');
        const sync = () => { const on = B.tryPwm != null; back.hidden = !on; val.textContent = on ? String(B.tryPwm) : 'from the sketch'; };
        sl.addEventListener('input', () => {
          const o = outputs(), sign = B.override && B.override.M1 != null ? Math.sign(B.override.M1) || 1 : Math.sign(last(B.sim && B.sim.tl.sig.M1)) || 1;
          B.tryPwm = +sl.value; B.override = { M1: sign * B.tryPwm }; sync();
        });
        back.addEventListener('click', () => { B.tryPwm = null; B.override = null; sync(); });
        V.parts.pwm.fig.after(h('div', { class: 'vztry' }, h('label', { class: 'vztryl' }, 'Set speed ', val), sl, back));
        V.syncTry = () => { if (B.tryPwm == null) { const v = Math.min(255, Math.abs(Math.round(outputs().M1))); if (+sl.value !== v) sl.value = v; } sync(); };
        sync();
      }
    }
    if (V.keys.includes('gate')) make('gate', 'Competition mode gates the motor output');
    if (V.keys.includes('map')) make('map', 'Distance-to-speed mapping');
    if (V.keys.includes('ring')) make('ring', `Ring buffer: the last ${RING_N} readings`);
    if (V.keys.includes('trace')) make('trace', 'Ultrasonic readings, last 8 s');
    if (V.keys.includes('quad')) make('quad', 'Encoder quadrature channels A and B');
    if (V.keys.includes('timer')) make('timer', 'Threshold, edge and timer');
    box.hidden = !box.children.length;
    return box;
  }
  // gather what the sketch did since the last frame
  function vizGather() {
    const sim = B.sim; if (!sim) return;
    const reads = sim.tl.reads.US || [];
    for (let i = B.readIdx; i < reads.length; i++) {
      const v = reads[i][1]; B.lastRaw = v;
      if (B.collect && v >= 0 && B.collect.length < 100) B.collect.push(v);
      if (v < 0 && has('skip')) continue;
      if (has('store')) { B.ring[has('wrap') ? B.k % RING_N : 0] = v; B.k++; }
    }
    B.readIdx = reads.length;
    if (reads.length > 4000) { reads.length = 0; B.readIdx = 0; }
    const g = sim.prog && sim.prog.globals ? sim.prog.globals() : {};
    B.slot = 'slot' in g ? g.slot : null; B.total = 'total' in g ? g.total : null;
    B.avg = has('avg') ? Math.trunc((B.total != null ? B.total : B.ring.reduce((a, b) => a + b, 0)) / RING_N) : null;
    const now = performance.now();
    if (B.lastRaw != null) B.hist.push([now, B.lastRaw, B.avg]);
    while (B.hist.length && now - B.hist[0][0] > 8000) B.hist.shift();
    if (sim.lib) {
      const c = sim.lib.encCount;
      if (B.encLast == null) B.encLast = c;
      let guard = 0;
      while (B.encLast !== c && guard++ < 200) { B.encDir = c > B.encLast ? 1 : -1; B.encLast += B.encDir; B.encSeq.push(B.encLast); }
      if (B.encSeq.length > 24) B.encSeq.splice(0, B.encSeq.length - 24);
    }
  }
  function vizDraw() {
    if (B.rows && B.sim) {
      const sim = B.sim;
      for (const [row, id] of B.rows) {
        const i = (B.ids || []).indexOf(id), ln = i + 1;
        row.classList.toggle('ran', i >= 0 && !!sim.cov[ln] && sim.now - sim.lastT[ln] < 150000 && has('loop'));
      }
    }
    if (!V.el || !V.el.isConnected) return;
    vizGather();
    const o = outputs(), P_ = V.parts, t = performance.now() / 1000;
    if (P_.pwm) {
      const sp = Math.min(255, Math.abs(Math.round(o.M1))), d = sp / 255, W = P_.pwm.fig.clientWidth || 440, per = 56, off = 0, hi = 18, lo = 70;
      let path = `M0 ${lo}`;
      for (let x0 = -per - off; x0 < W; x0 += per) { const x1 = x0 + d * per; path += ` L${x0} ${lo} L${x0} ${sp ? hi : lo} L${x1} ${sp ? hi : lo} L${x1} ${lo}`; }
      const ay = lo - (lo - hi) * d;
      P_.pwm.fig.innerHTML = `<svg viewBox="0 0 ${W} 96" class="vzsvg" role="img" aria-label="Motor power switching on and off. On ${Math.round(d * 100)} percent of each cycle."><defs><clipPath id="vzpc"><rect x="44" y="0" width="${W - 44}" height="96"/></clipPath></defs>${svgText(0, hi + 5, 'on')}${svgText(0, lo + 5, 'off')}<line x1="44" x2="${W}" y1="${lo}" y2="${lo}" stroke="${C.rule}"/><path d="${path}" fill="none" stroke="${C.ink}" stroke-width="2.5" clip-path="url(#vzpc)"/>${sp ? `<line x1="44" x2="${W}" y1="${ay}" y2="${ay}" stroke="${C.good}" stroke-width="2" stroke-dasharray="6 5"/>` : ''}</svg>`;
      P_.pwm.cap.set(sp ? `Speed ${sp} of 255: ${Math.round(d * 100)}% duty cycle, an average of about ${(12 * d).toFixed(1)} V from the 12 V supply (dashed green line). Lower average voltage means lower speed and torque.` : 'Speed 0: the motor is off.');
      if (V.syncTry) V.syncTry();
    }
    if (P_.gate) {
      const lib = B.sim && B.sim.lib, req = lib ? (lib.reqSpd[1] ? (lib.reqDir[1] === 2 ? 'reverse ' : 'forward ') + lib.reqSpd[1] : 'stop') : 'stop';
      const on = lib && lib.compMode, open = lib ? lib.gateOpen : true, got = Math.round(o.M1);
      const gst = !on ? ['Off', 'passes everything', 'off'] : open ? ['Track closed', 'passes', 'ok'] : ['Track open', 'holds outputs off', 'bad'];
      P_.gate.fig.replaceChildren(h('div', { class: 'vzgate' },
        h('div', { class: 'vzbox' }, h('small', null, 'The sketch asks'), h('b', null, req)),
        h('div', { class: 'vzarrow', 'aria-hidden': 'true' }),
        h('div', { class: 'vzbox vzg ' + gst[2] }, h('small', null, 'Competition mode'), h('b', null, gst[0]), h('small', null, gst[1])),
        h('div', { class: 'vzarrow', 'aria-hidden': 'true' }),
        h('div', { class: 'vzbox' }, h('small', null, 'The motor gets'), h('b', null, got ? (got > 0 ? 'forward ' : 'reverse ') + Math.abs(got) : 'stop'))));
    }
    if (P_.map) {
      const W = P_.map.fig.clientWidth || 440, H = 210, l = 40, r = 14, tp = 12, b = 40, X = cm => l + Math.min(150, Math.max(0, cm)) / 150 * (W - l - r), Y = s => H - b - s / 255 * (H - tp - b);
      const usesAvg = /constrain\(average/.test(B.code || '');
      const lib = B.sim && B.sim.lib, held = !!(lib && lib.compMode && !lib.gateOpen);
      const inp = usesAvg ? B.avg : B.lastRaw, sp = held ? (lib.reqSpd[1] || 0) : Math.abs(Math.round(o.M1));
      const ticks = [0, 15, 50, 100, 150].map(v => `<line x1="${X(v)}" x2="${X(v)}" y1="${H - b}" y2="${H - b + 4}" stroke="${C.ink3}"/>${svgText(X(v), H - b + 18, v, { anchor: 'middle' })}`).join('') + [50, 255].map(v => `<line x1="${l - 4}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${C.rule}"/>${svgText(l - 8, Y(v) + 5, v, { anchor: 'end' })}`).join('');
      const curve = `<polyline points="${X(0)},${Y(255)} ${X(15)},${Y(255)} ${X(100)},${Y(50)} ${X(150)},${Y(50)}" fill="none" stroke="${C.ink2}" stroke-width="3" stroke-linejoin="round"/>`;
      const dot = inp != null && inp >= 0 ? `<line x1="${X(inp)}" x2="${X(inp)}" y1="${Y(sp)}" y2="${H - b}" stroke="${C.good}" stroke-dasharray="4 4"/><line x1="${l}" x2="${X(inp)}" y1="${Y(sp)}" y2="${Y(sp)}" stroke="${C.good}" stroke-dasharray="4 4"/><circle cx="${X(inp)}" cy="${Y(sp)}" r="7" fill="${C.good}" stroke="#fff" stroke-width="2"/>` : '';
      P_.map.fig.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="vzsvg" role="img" aria-label="Speed against distance: 255 at 15 cm or closer, falling to 50 at 100 cm or farther.">${ticks}${curve}${svgText(X(1), Y(140), '255 at 15 cm or closer')}${svgText(X(150), Y(50) - 10, '50 at 100 cm or farther', { anchor: 'end' })}${dot}${svgText(W - r, H - 2, 'distance, cm', { anchor: 'end', fill: C.ink3 })}</svg>`;
      P_.map.cap.set(inp == null ? 'Waiting for a reading.' : inp < 0 ? 'No echo: this pass is skipped.' : `${usesAvg ? 'Average' : 'Reading'} ${inp} cm gives speed ${sp}.` + (held ? ' The track input is open, so competition mode holds the motor off.' : ''));
    }
    if (P_.timer) {
      const sim = B.sim, g = sim && sim.prog && sim.prog.globals ? sim.prog.globals() : {}, code = B.code || '';
      const pot = sim ? Math.round(sim.inputs.pot) : 0, th = +((/pot\s*>\s*(\d+)/.exec(code) || [])[1] || 300), lim = +((/>=\s*(\d+)/.exec(code) || [])[1] || 0);
      const above = pot > th, hasOn = 'on' in g, on = hasOn ? !!g.on : null, el = on && 'startTime' in g ? Math.max(0, sim.now / 1000 - g.startTime) : 0;
      if (B.tmWas === false && above) B.tmEdge = performance.now();
      B.tmWas = above;
      const edge = B.tmEdge && performance.now() - B.tmEdge < 900;
      const W = P_.timer.fig.clientWidth || 440, l = 8, r = 8, X = v => l + v / 1023 * (W - l - r);
      let s = `<rect x="${l}" y="26" width="${W - l - r}" height="12" rx="6" fill="${C.rule}"/><rect x="${l}" y="26" width="${Math.max(0, X(pot) - l)}" height="12" rx="6" fill="${above ? C.good : C.ink3}"/>` +
        `<line x1="${X(th)}" x2="${X(th)}" y1="18" y2="46" stroke="${C.ink}" stroke-width="2"/>${svgText(X(th), 12, 'threshold ' + th, { anchor: 'middle', fill: C.ink, weight: 600 })}` +
        svgText(l, 60, `pot ${pot}: ${above ? 'above' : 'below'}`, { fill: above ? C.good : C.ink2, weight: 600 }) + (edge ? svgText(W - r, 60, 'rising edge', { anchor: 'end', fill: C.mid, weight: 600 }) : '');
      if (lim) { const f = on ? Math.min(1, el / lim) : 0;
        s += `<rect x="${l}" y="78" width="${W - l - r}" height="12" rx="6" fill="${C.rule}"/><rect x="${l}" y="78" width="${f * (W - l - r)}" height="12" rx="6" fill="${C.mid}"/>` + svgText(l, 112, on ? `timer ${(el / 1000).toFixed(1)} of ${(lim / 1000).toFixed(0)} s` : 'timer idle', { fill: C.ink2 }); }
      s += svgText(W - r, lim ? 112 : 84, 'DO1 ' + (o.D1 ? 'ON' : 'off'), { anchor: 'end', fill: o.D1 ? C.good : C.ink2, weight: 600 });
      P_.timer.fig.innerHTML = `<svg viewBox="0 0 ${W} ${lim ? 120 : 92}" class="vzsvg" role="img" aria-label="Potentiometer at ${pot}, ${above ? 'above' : 'below'} the threshold of ${th}. DO1 is ${o.D1 ? 'on' : 'off'}.">${s}</svg>`;
      const lib = sim && sim.lib, held = !!(lib && lib.compMode && !lib.gateOpen);
      P_.timer.cap.set(held ? 'The track input is open, so competition mode holds DO1 off. Close it to see the output.'
        : !hasOn ? (above ? 'Above the threshold.' : 'Below the threshold. Turn the knob up.')
        : on ? (lim ? 'On, and timing.' : 'On. No statement turns it off yet.')
        : above && lim ? 'Above the threshold, but the output has timed out. It turns on again only after the knob drops below the threshold and crosses upward once more.'
        : above ? 'Above the threshold.' : 'Off. Waiting for the knob to cross the threshold upward.');
    }
    if (P_.trace) {
      const W = P_.trace.fig.clientWidth || 440, H = 160, l = 34, r = 74, tp = 10, b = 22, now = performance.now(), X = ts => l + (1 - (now - ts) / 8000) * (W - l - r), Y = cm => H - b - Math.min(150, Math.max(0, cm)) / 150 * (H - tp - b);
      const raw = B.hist.filter(p => p[1] >= 0).map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');
      const avg = B.hist.filter(p => p[2] != null).map(p => `${X(p[0]).toFixed(1)},${Y(p[2]).toFixed(1)}`).join(' ');
      const lastP = B.hist[B.hist.length - 1];
      const grid = [0, 50, 100, 150].map(v => `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${C.rule}"/>${svgText(l - 6, Y(v) + 5, v, { anchor: 'end' })}`).join('');
      let labs = '';
      if (lastP && lastP[1] >= 0) labs += svgText(W - r + 6, Y(lastP[1]) + (lastP[2] != null && lastP[2] > lastP[1] ? 14 : -2), 'readings', { fill: C.ink2 });
      if (lastP && lastP[2] != null) labs += svgText(W - r + 6, Y(lastP[2]) + (lastP[2] > lastP[1] ? -2 : 14), 'average', { fill: C.ink, weight: 600 });
      P_.trace.fig.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="vzsvg" role="img" aria-label="Distance readings over the last 8 seconds${avg ? ', with the moving average' : ''}.">${grid}<polyline points="${raw}" fill="none" stroke="${C.ink3}" stroke-width="1.5" stroke-linejoin="round"/>${avg ? `<polyline points="${avg}" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>` : ''}${labs}${svgText(l, H - 2, 'cm, newest at the right', { fill: C.ink3 })}</svg>`;
    }
    if (P_.ring) {
      if (!has('arr')) { P_.ring.fig.replaceChildren(h('p', { class: 'vzempty' }, 'The array appears when it is declared.')); P_.ring.cap.set(''); }
      else {
        const slot = has('slot') ? (B.slot != null ? B.slot : 0) : null, newest = has('store') && B.k ? (has('wrap') ? (B.k - 1) % RING_N : 0) : -1;
        const cells = B.ring.map((v, i) => h('div', { class: 'vzcell' + (i === slot ? ' slot' : '') + (i === newest ? ' new' : '') }, h('small', null, String(i)), h('b', null, String(v))));
        P_.ring.fig.replaceChildren(h('div', { class: 'vzring' }, cells));
        const parts = [];
        if (slot != null) parts.push(`slot ${slot}`);
        if (has('total')) parts.push(`total ${B.total != null ? B.total : 0}`);
        if (B.avg != null) parts.push(`average = total / ${RING_N} = ${B.avg}`);
        P_.ring.cap.set(parts.join('   '));
      }
    }
    if (P_.quad) {
      const W = P_.quad.fig.clientWidth || 440, H = 120, n = 24, dx = (W - 30) / n, gray = [[0, 0], [1, 0], [1, 1], [0, 1]], st = c => gray[((c % 4) + 4) % 4];
      const seq = B.encSeq.length ? B.encSeq : [B.encLast || 0];
      const wave = (ch, y0) => { let x = seq.length < 2 ? 30 : 30 + (n - seq.length) * dx, s = st(seq[0])[ch], d = `M${x} ${y0 - s * 26}`; for (let i = 1; i < seq.length; i++) { x += dx; const v = st(seq[i])[ch]; if (v !== s) d += ` L${x} ${y0 - s * 26} L${x} ${y0 - v * 26}`; s = v; } d += ` L${W} ${y0 - s * 26}`; return d; };
      P_.quad.fig.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="vzsvg" role="img" aria-label="Encoder channels A and B as square waves.">${svgText(0, 38, 'A', { weight: 600 })}${svgText(0, 98, 'B', { weight: 600 })}<path d="${wave(0, 48)}" fill="none" stroke="${C.navy}" stroke-width="2.5"/><path d="${wave(1, 108)}" fill="none" stroke="${C.mid}" stroke-width="2.5"/></svg>`;
      const c = B.sim && B.sim.lib ? B.sim.lib.encCount : 0;
      P_.quad.cap.set(`Count ${c}. Each edge on A or B is one count (quadrature decoding). ` + (B.encDir > 0 ? 'A leads B, so the count increases.' : B.encDir < 0 ? 'B leads A, so the count decreases.' : 'Turn the encoder.'));
    }
  }

  // ---------------------------------------------------------------- code editor
  // The Logic Sandbox editor's behavior (autocomplete, parameter hints, auto-indent) in the builder's
  // look. Layers: line bands (highlights), syntax colors, and a transparent textarea on top.
  const ELH = 24, EPX = 10, EPY = 8; let hintN = 0;
  function codeEditor(value, opts = {}) {
    const ta = h('textarea', { class: 'bdedit', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', 'aria-label': opts.label || 'Sketch' });
    ta.value = value;
    const hl = h('pre', { class: 'bdhl bdtxt', 'aria-hidden': 'true' }), bands = h('div', { class: 'bdbands', 'aria-hidden': 'true' }), gut = h('div', { class: 'bdgut', 'aria-hidden': 'true' });
    const stack = h('div', { class: 'bdstack' }, h('div', { class: 'bdclip', 'aria-hidden': 'true' }, bands, hl), ta), wrap = h('div', { class: 'bdcodewrap bdeditor' }, gut, stack);
    const E = { wrap, ta, bands, ghostAt: -1, ghost: '' };
    E.hint = h('p', { class: 'bdhint', id: 'bdhint' + (++hintN) }, 'Tab indents. To leave the editor with the keyboard, press Escape, then Tab.');
    ta.setAttribute('aria-describedby', E.hint.id);
    E.paint = () => {
      const ls = ta.value.split('\n');
      let html = H.highlight(ta.value).replace(/\n+$/, '');
      if (E.ghostAt >= 0 && ls[E.ghostAt] != null && !ls[E.ghostAt].trim()) {
        const parts = html.split('\n'); parts[E.ghostAt] = (parts[E.ghostAt] || '') + `<span class="bdghost">${esc(E.ghost)}</span>`; html = parts.join('\n');
      }
      hl.innerHTML = html + '\n';
      gut.textContent = ls.map((_, i) => i + 1).join('\n');
      ta.style.height = (ls.length * ELH + 2 * EPY) + 'px';
      if (bands.children.length !== ls.length) { bands.replaceChildren(...ls.map((_, i) => h('div', { class: 'bdband', style: `top:${EPY + i * ELH}px` }))); }
    };
    ta.addEventListener('scroll', () => { const x = -ta.scrollLeft; hl.style.transform = `translateX(${x}px)`; });
    ta.addEventListener('input', () => E.paint());
    ta.addEventListener('keydown', e => {
      if (e.key === 'Escape') { ta._tabOut = true; return; }
      if (e.key === 'Tab' && !e.defaultPrevented) { if (ta._tabOut) { ta._tabOut = false; return; } e.preventDefault(); ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
      else if (e.key !== 'Shift') ta._tabOut = false;
    });
    E.paint();
    if (window.SandboxAutocomplete) window.SandboxAutocomplete.install(ta, { lineHeight: ELH });
    E.popOpen = () => { const p = stack.querySelector('.ac-pop'); return !!p && !p.hidden; };
    return E;
  }
  // ---------------------------------------------------------------- Task 2 measurements on the student's own hardware
  let curMeas = null;
  const meanSd = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; return [m, Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1))]; };
  const MEASURE = {
    // stall: the slider drives M1 directly. Speed up from 0 until it turns, slow down from 255 until it stops.
    stall() {
      if (!P.meas) P.meas = {};
      const R = P.meas.stall || (P.meas.stall = {});
      const box = h('div', { class: 'msr' }), self = { el: box, done: () => !S.ready || (R.start != null && R.stop != null) };
      let phase = R.start == null ? 1 : R.stop == null ? 2 : 3;
      const val = h('output', { class: 'msrval' }), sl = h('input', { type: 'range', min: 0, max: 255, step: 1, value: 0, class: 'msrsl', 'aria-label': 'Motor 1 speed, 0 to 255' });
      const set = v => { sl.value = v; B.override = { M1: +v }; val.textContent = `${v} of 255 (on ${Math.round(v / 2.55)}% of each cycle)`; };
      sl.addEventListener('input', () => set(sl.value));
      const step = d => () => set(Math.max(0, Math.min(255, +sl.value + d)));
      const ctl = h('div', { class: 'msrctl' }, h('button', { type: 'button', class: 'tqbtn', onclick: step(-5), 'aria-label': 'Slower by 5' }, '−5'), sl, h('button', { type: 'button', class: 'tqbtn', onclick: step(5), 'aria-label': 'Faster by 5' }, '+5'));
      const say = h('p', { class: 'obbody msrsay', role: 'status' }), act = h('div', { class: 'obrow' }), res = h('div', { class: 'msrres' });
      const draw = () => {
        self.ready = S.ready; act.replaceChildren();
        if (!S.ready) { say.innerHTML = md('Connect the Teensy, with a motor on **M1** and the #3 Power Switch ON, to measure it. Without a connection, Continue skips this measurement.'); }
        else if (phase === 1) { say.innerHTML = md('**1. Speed up from 0.** Raise the speed a little at a time. Press **It started** the moment the shaft begins to turn.'); act.append(h('button', { type: 'button', class: 'tpbtn', onclick: () => { R.start = +sl.value; save(); phase = 2; set(255); draw(); } }, 'It started')); }
        else if (phase === 2) { say.innerHTML = md('**2. Slow down from 255.** Lower the speed a little at a time. Press **It stopped** the moment the shaft stops.'); act.append(h('button', { type: 'button', class: 'tpbtn', onclick: () => { R.stop = +sl.value; save(); phase = 3; set(0); draw(); } }, 'It stopped')); }
        else { say.innerHTML = md(`Start threshold **${R.start}**, stop threshold **${R.stop}** (of 255).`); act.append(h('button', { type: 'button', class: 'tqbtn', onclick: () => { delete R.start; delete R.stop; save(); phase = 1; set(0); draw(); } }, 'Measure again')); }
        res.replaceChildren();
        if (R.start != null && R.stop != null) res.append(
          h('p', { class: 'obbody', html: md(R.stop < R.start ? `Starting the shaft takes more torque than keeping it turning, because static friction exceeds kinetic friction: the start threshold sits ${R.start - R.stop} above the stop threshold.` : 'The start and stop thresholds are nearly equal. Measure again, stepping by 1 near the threshold.') }),
          h('p', { class: 'obbody', html: md(`Below about **${R.start}**, a stationary motor draws current and hums without turning. Load on the robot raises both thresholds, so design with margin above them.`) }));
        if (self.gate) self.gate();
      };
      set(phase === 2 ? 255 : 0);
      box.append(h('div', { class: 'msrhd' }, 'Motor 1 speed ', val), ctl, say, act, res);
      draw(); self.redraw = draw;
      return self;
    },
    // noise: 100 readings of a still target, then the spread
    noise() {
      if (!P.meas) P.meas = {};
      const box = h('div', { class: 'msr' }), self = { el: box, done: () => !!P.meas.noise };
      const say = h('p', { class: 'obbody msrsay', role: 'status' }), act = h('div', { class: 'obrow' }), res = h('div', { class: 'msrres' });
      let timer = 0;
      const show = () => {
        res.replaceChildren(); const N = P.meas.noise; if (!N) return;
        const fig = h('div', { class: 'msrfig' }); res.append(fig);
        const W = Math.max(280, Math.min(560, (box.clientWidth || 520))), Hh = 78, lo = Math.floor(N.min) - 2, hi = Math.ceil(N.max) + 2, X = v => 12 + (v - lo) / Math.max(1, hi - lo) * (W - 24);
        const counts = {}; let dots = '';
        for (const v of N.vals) { const c = counts[v] = (counts[v] || 0) + 1; dots += `<circle cx="${X(v).toFixed(1)}" cy="${Hh - 22 - (c - 1) * 5}" r="2.4" fill="#5E6773"/>`; }
        const ticks = [lo, Math.round(N.mean), hi].map(v => `<text x="${X(v)}" y="${Hh - 4}" text-anchor="middle" class="vzt">${v}</text>`).join('');
        fig.innerHTML = `<svg viewBox="0 0 ${W} ${Hh}" class="vzsvg" role="img" aria-label="100 readings from ${N.min} to ${N.max} cm"><rect x="${X(N.mean - N.sd)}" y="0" width="${X(N.mean + N.sd) - X(N.mean - N.sd)}" height="${Hh - 16}" fill="#E9F6EF"/><line x1="${X(N.mean)}" x2="${X(N.mean)}" y1="0" y2="${Hh - 16}" stroke="#1F9D55" stroke-width="2"/>${dots}${ticks}</svg>`;
        res.append(h('p', { class: 'obbody', html: md(`100 readings of a stationary target: mean **${N.mean.toFixed(1)} cm**, range ${N.min} to ${N.max} cm, standard deviation **${N.sd.toFixed(1)} cm** (the green band).`) }),
          h('p', { class: 'obbody', html: md(`For independent noise, averaging N readings reduces the standard deviation by a factor of √N. A moving average of ${RING_N} readings, shown next, should hold to about **±${(N.sd / Math.sqrt(RING_N)).toFixed(1)} cm**.`) }));
      };
      const start = () => {
        B.collect = []; act.replaceChildren();
        timer = setInterval(() => {
          if (!box.isConnected) { clearInterval(timer); B.collect = null; return; }
          const n = B.collect ? B.collect.length : 0;
          say.textContent = `Hold still. ${n} of 100 readings.`;
          if (n >= 100) {
            clearInterval(timer);
            const vals = B.collect.slice(0, 100); B.collect = null;
            const [mean, sd] = meanSd(vals);
            P.meas.noise = { vals, mean, sd, min: Math.min(...vals), max: Math.max(...vals) }; save();
            draw(); show(); if (self.gate) self.gate();
          }
        }, 100);
      };
      const draw = () => {
        act.replaceChildren(h('button', { type: 'button', class: P.meas.noise ? 'tqbtn' : 'tpbtn', onclick: start }, P.meas.noise ? 'Record again' : 'Record 100 readings'));
        say.textContent = P.meas.noise ? '' : 'Ready when the target is still.';
      };
      box.append(say, act, res);
      draw(); setTimeout(show, 0);
      return self;
    },
  };
  function buildView() {
    const done = P.lesson >= LS.steps.length;
    const v = h('div', { class: 'bd' });
    const st = LS.steps[Math.min(P.lesson, LS.steps.length - 1)];
    v.append(h('div', { class: 'obtop' },
      h('div', { class: 'obtask' }, h('span', { class: 'obnum' }, '2'), h('span', null, 'Task 2: ' + TASKS[2] + (done ? '' : ', ' + LS.parts[st.part].title)), h('span', { class: 'obstep' }, done ? 'Activity' : `${P.lesson + 1} of ${LS.steps.length}`)),
      h('div', { class: 'obbar', role: 'progressbar', 'aria-label': 'Progress through Task 2', 'aria-valuemin': 0, 'aria-valuemax': LS.steps.length + 1, 'aria-valuenow': P.lesson }, h('i', { style: `width:${(P.lesson / (LS.steps.length + 1) * 100).toFixed(1)}%` })),
      pill = h('div', { class: 'tpill' }, h('span', { class: 'tpdot off', 'aria-hidden': 'true' }), h('span', { class: 'tptxt', role: 'status' }), h('button', { type: 'button', class: 'tqbtn', onclick: connect }, 'Connect'))));
    const left = h('section', { class: 'bdleft' }), right = h('section', { class: 'bdright', 'aria-label': 'The board and concept pictures', tabindex: '0' });
    v.append(h('div', { class: 'bdbody' }, left, right));
    right.append(makeBoard(done ? 'enc' : st.part), boardBox = h('p', { class: 'obhint bdstate', role: 'status' }));
    B.tryPwm = null; V.syncTry = null; V.noTry = !done && !!st.measure;
    right.append(vizPanel(done ? LS.activity.viz : st.viz));
    right.classList.toggle('hasviz', !V.el.hidden);
    right.append(manualControls(done ? 'enc' : st.part));
    B.noise = !done && (st.part === 'sense' || st.part === 'filter');
    B.rows = []; B.override = null; B.collect = null;
    if (done) { left.append(...activityView()); return v; }

    const card = h('div', { class: 'bdcard' });
    card.append(h('h1', { class: 'obtitle', tabindex: '-1' }, st.title));
    for (const p of st.body || []) card.append(h('p', { class: 'obbody', html: md(p) }));
    if (st.fade) card.append(h('p', { class: 'obbody bdfade', html: md('**Write this line without a model.** ' + st.fade) }));
    if (st.fig) { const f = FIG.node(st.fig); f.classList.add('bdfig'); card.append(f); }
    let meas = null;
    if (st.measure) { meas = curMeas = MEASURE[st.measure](); card.append(meas.el); }
    left.append(card);
    // the sketch so far, with an open line where the new one goes. The student types into the sketch
    // itself, with the same autocomplete as the Logic Sandbox editor. Only that line can change.
    const lines = programAt(P.lesson), next = programAt(P.lesson + 1);
    const target = st.op ? (st.op[0] === 'add' ? st.op[3] : st.op[2]) : null;
    const targetId = st.op ? (st.op[0] === 'add' ? st.op[2] : st.op[1]) : null;
    const idx = target ? next.findIndex(l => l.id === targetId) : -1;
    const indent = target ? (target.match(/^ */) || [''])[0] : '';
    const before = idx >= 0 ? next.slice(0, idx).map(l => l.text) : [], after = idx >= 0 ? next.slice(idx + 1).map(l => l.text) : [];
    const pre = before.length ? before.join('\n') + '\n' : '', post = after.length ? '\n' + after.join('\n') : '';
    const ed = codeEditor(target ? pre + indent + post : next.map(l => l.text).join('\n'), { label: target ? 'The sketch. Type the new line on the open line ' + (idx + 1) + ', then press Enter.' : 'The sketch' });
    const ta = ed.ta, msg = h('p', { class: 'bdmsg', role: 'status' });
    [...ed.bands.children].forEach((b, i) => {
      const l = next[i]; if (!l) return;
      B.rows.push([b, l.id]);
      const old = lines.find(x => x.id === l.id);
      if (i === idx) b.classList.add('typing'); else if (!old || old.text !== l.text) b.classList.add('given');
    });
    if (target) { ed.ghostAt = idx; ed.ghost = 'type the new line here, then press Enter'; ed.paint(); }
    else ta.readOnly = true;
    left.append(ed.wrap, ed.hint);
    if (target && !st.fade) left.append(h('div', { class: 'bdtype' }, h('span', null, 'Line ' + (idx + 1)), h('code', { class: 'bdtxt', html: H.highlight(target.trim()).replace(/\n+$/, '') })));
    if (st.watch) left.append(h('p', { class: 'bdwatch', hidden: true, html: md('**Watch:** ' + st.watch) }));
    left.append(msg);
    const foot = h('div', { class: 'obfoot bdfoot' });
    foot.append(P.lesson > 0 ? h('button', { type: 'button', class: 'tqbtn', onclick: () => { P.lesson--; save(); render(); } }, 'Back') : h('span'));
    const cont = h('button', { type: 'button', class: 'tpbtn', onclick: () => { P.lesson++; save(); render(); } }, P.lesson === LS.steps.length - 1 ? 'Start the activity' : 'Continue');
    foot.append(h('div', { class: 'obact' }, cont));
    left.append(foot);
    if (meas) { meas.gate = () => { cont.disabled = !meas.done(); }; meas.gate(); }

    // run what is on screen: before the line is typed, the sketch without it
    const runNow = (code, ids) => {
      if (!/void\s+setup\s*\(/.test(code) || !/void\s+loop\s*\(/.test(code)) { stopSim(); msg.textContent = ''; drawBoard(); if (boardBox) boardBox.textContent = 'Nothing runs until the sketch has setup() and loop().'; return; }
      const ok = startSim(code, ids); if (!ok) msg.textContent = 'This sketch does not compile: ' + B.err;
    };
    if (target) {
      cont.disabled = true;
      runNow(lines.map(l => l.text).join('\n') + '\n', lines.map(l => l.id));
      const lo = () => pre.length, hi = () => ta.value.length - post.length;
      const typed = () => ta.value.slice(lo(), hi());
      // keep every other line as it is: edits outside the open line are refused, pasted line breaks become spaces
      ta.addEventListener('beforeinput', e => {
        if (ta.readOnly) return;
        if (e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph') { e.preventDefault(); return; }
        const s = ta.selectionStart, en = ta.selectionEnd, del = e.inputType.startsWith('delete');
        const okRange = s >= lo() && en <= hi() && !(del && s === en && ((e.inputType.includes('Backward') && s === lo()) || (e.inputType.includes('Forward') && en === hi())));
        if (!okRange) { e.preventDefault(); if (s < lo() || en > hi()) { ta.setSelectionRange(hi(), hi()); } }
      });
      ta.addEventListener('input', () => { const tx = typed(); if (/\n/.test(tx)) { const c = ta.selectionStart; ta.value = pre + tx.replace(/\n/g, ' ') + post; ta.setSelectionRange(c, c); ed.paint(); } });
      let tries = 0;
      const check = () => {
        const val = typed();
        const altOk = (st.alt || []).some(x => norm(x) === norm(val));
        if (norm(val) === norm(target) || altOk) {
          P.lesson++; save();
          const code = buildCode();
          ta.value = pre + target + post; ta.readOnly = true; ed.ghostAt = -1; ed.paint();
          ed.bands.children[idx].classList.remove('typing'); ed.bands.children[idx].classList.add('given');
          const runs = /void\s+setup\s*\(/.test(code) && /void\s+loop\s*\(/.test(code);
          msg.className = 'bdmsg good'; msg.textContent = (altOk ? 'That works too. The sketch uses the usual form, shown above. ' : '') + (runs ? 'Running.' : 'Correct.');
          if (B.tryPwm != null) { B.tryPwm = null; B.override = null; }
          if (runs) startSim(code, programAt(P.lesson).map(l => l.id));
          const w = left.querySelector('.bdwatch'); if (w) w.hidden = false;
          // stay on this screen to watch; Continue goes on
          cont.disabled = false; cont.textContent = 'Continue';
          cont.onclick = null; cont.replaceWith(cont.cloneNode(true));
          left.querySelector('.bdfoot .tpbtn').addEventListener('click', () => render());
          left.querySelector('.bdfoot .tpbtn').focus();
          return;
        }
        tries++;
        const a = norm(val), b = norm(target); let k = 0; while (k < a.length && a[k] === b[k]) k++;
        msg.className = 'bdmsg bad';
        msg.textContent = !a ? `Type line ${idx + 1} on the open line in the sketch, then press Enter.` : k >= b.length ? `The line is complete at "${b}". Remove the extra "${a.slice(k)}" after it.` : k >= a.length ? `So far so good. The line continues after "${a}".` : `Check what comes after "${a.slice(0, k) || 'the start'}": expected "${b.slice(k, k + 12)}".`;
        if (tries >= (st.fade ? 2 : 3) && !left.querySelector('.bdfill')) msg.after(h('button', { type: 'button', class: 'tqlink bdfill', onclick: () => { ta.value = pre + target + post; check(); } }, st.fade ? 'Show the line' : 'Type it for me'));
      };
      // Enter checks the line, unless the autocomplete list is open (then Enter picks from it)
      ed.wrap.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === ta && !ta.readOnly && !ed.popOpen()) { e.preventDefault(); e.stopPropagation(); check(); } }, true);
      ta.addEventListener('focus', () => { if (!ta.readOnly && (ta.selectionStart < lo() || ta.selectionEnd > hi())) setTimeout(() => ta.setSelectionRange(hi(), hi()), 0); });
      ta.addEventListener('click', () => { if (!ta.readOnly && (ta.selectionStart < lo() || ta.selectionStart > hi())) ta.setSelectionRange(hi(), hi()); });
      setTimeout(() => { ta.focus(); ta.setSelectionRange(hi(), hi()); }, 50);
    } else {
      // an explain step: apply the given changes and run
      { const pr = programAt(P.lesson + 1); runNow(pr.map(l => l.text).join('\n') + '\n', pr.map(l => l.id)); }
      }
    applyMode();
    return v;
  }
  function manualControls(part) {
    const names = LS.parts[part].parts, box = h('div', { class: 'bdmanual' });
    const holdBtn = (n, label) => { const b = h('button', { type: 'button', class: 'obhold small' }, label); const on = v => { B.manual.b[n] = v; b.classList.toggle('down', !!v); }; b.addEventListener('pointerdown', e => { e.preventDefault(); on(1); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, () => on(0))); return b; };
    if (names.includes('button4')) box.append(holdBtn(4, 'Hold input 4'));
    if (names.includes('plugs') || LS.parts[part].track) { const b = h('button', { type: 'button', class: 'obtog', 'aria-pressed': String(!!B.manual.b[1]), onclick: () => { B.manual.b[1] = B.manual.b[1] ? 0 : 1; b.classList.toggle('on', !!B.manual.b[1]); b.setAttribute('aria-pressed', String(!!B.manual.b[1])); } }, 'Track closed'); b.classList.toggle('on', !!B.manual.b[1]); box.append(b); }
    if (names.includes('ultrasonic')) { const s = h('input', { type: 'range', min: 5, max: 150, value: B.manual.us, 'aria-label': 'Distance in front of the ultrasonic sensor, cm', oninput: e => { B.manual.us = +e.target.value; } }); box.append(h('label', { class: 'oblbl' }, 'Distance ', s)); }
    if (names.includes('pot')) { const s = h('input', { type: 'range', min: 0, max: 1023, value: B.manual.pot, 'aria-label': 'Potentiometer position, 0 to 1023', oninput: e => { B.manual.pot = +e.target.value; } }); box.append(h('label', { class: 'oblbl' }, 'Knob ', s)); }
    if (part === 'enc') { box.append(h('button', { type: 'button', class: 'tqbtn', onclick: () => B.manual.enc -= 6 }, 'Turn back'), h('button', { type: 'button', class: 'tqbtn', onclick: () => B.manual.enc += 6 }, 'Turn forward')); }
    const wrap = h('div', { class: 'bdmanualw' }, h('p', { class: 'obhint' }, 'No Teensy connected. Simulated inputs:'), box);
    const upd = () => { wrap.hidden = S.ready; }; upd(); wrap._upd = upd;
    return wrap;
  }
  // the encoder activity: edit the Canvas sketch freely, run it on both boards, check it
  function activityView() {
    const A = LS.activity, out = [];
    out.push(h('div', { class: 'bdcard' }, h('h1', { class: 'obtitle', tabindex: '-1' }, A.title), ...A.body.map(p => h('p', { class: 'obbody', html: md(p) })),
      h('ul', { class: 'oblist' }, A.requirements.map(r => h('li', { html: md(r) })))));
    // start from the distance-to-speed sketch the student typed in Part 4 (the Canvas sketch can be loaded instead)
    const p4 = (() => { const i = LS.steps.findIndex(s => s.op && s.op[2] === 'wait'); return '// Encoder activity. Starting point: the distance-to-speed sketch from Part 4.\n' + programAt(i + 1).map(l => l.text).join('\n') + '\n'; })();
    const canvasSrc = (window.TrainerSketches || {}).T2_Ultrasonic_Motor_Control || '';
    const src = P.activity || p4;
    const ed = codeEditor(src, { label: 'Sketch for the encoder activity' }), ta = ed.ta;
    ta.addEventListener('input', () => { P.activity = ta.value; save(); });
    const msg = h('div', { class: 'bdmsg', role: 'status' });
    const run = h('button', { type: 'button', class: 'tqbtn', onclick: () => { msg.className = 'bdmsg'; msg.textContent = startSim(ta.value) ? 'Running on the simulator' + (S.ready ? ' and your board.' : '.') : 'Does not compile. ' + B.err; } }, 'Run');
    const chk = h('button', { type: 'button', class: 'tpbtn', onclick: () => {
      const r = window.TrainerTests.encoderMotor(ta.value);
      P.actPass = r.pass; save();
      msg.className = 'bdmsg ' + (r.pass ? 'good' : 'bad');
      msg.replaceChildren(h('ul', { class: 'obsum' }, r.checks.map(c => h('li', { class: c.ok ? 'ok' : 'bad' }, h('span', null, c.text)))));
      fin.hidden = !r.pass;
    } }, 'Check it');
    const hints = h('details', { class: 'bdhints' }, h('summary', null, 'Hints'), h('ol', null, A.hints.map(x => h('li', { html: md(x) }))));
    const fin = h('div', { class: 'obrow', hidden: !P.actPass }, logBtn(2), h('button', { type: 'button', class: 'tpbtn', onclick: () => { P.done.t2 = true; save(); stopSim(); send('MODE IDLE'); setLocked(); render(); } }, 'Finish Task 2 and open the Logic Sandbox'));
    out.push(ed.wrap, ed.hint, h('div', { class: 'obrow' }, run, chk, h('button', { type: 'button', class: 'tqlink', onclick: () => { P.lesson = LS.steps.length - 1; save(); render(); } }, 'Back to the last step')),
      h('div', { class: 'obrow' }, h('span', { class: 'obhint' }, 'Replace the sketch with a starting point:'), h('button', { type: 'button', class: 'tqlink', onclick: () => { ta.value = p4; ta.dispatchEvent(new Event('input')); run.click(); } }, 'Part 4 sketch'), h('button', { type: 'button', class: 'tqlink', onclick: () => { ta.value = canvasSrc; ta.dispatchEvent(new Event('input')); run.click(); } }, 'Canvas ultrasonic sketch')), msg, hints, fin, h('div', { style: 'height:24px' }));
    setTimeout(() => { msg.textContent = startSim(ta.value) ? 'Running. Edit the sketch, then press Run.' : 'Does not compile. ' + B.err; }, 0);
    return out;
  }

  // ================================================================== Tasks 3 and 4: the sandbox is open
  // Support around the two independent tasks. The assignments are unchanged: these add a place to
  // start, an order to work in, and a check that says when each requirement is met.
  const checkList = (el, checks) => el.replaceChildren(h('ul', { class: 'obsum trchk' }, checks.map(c => h('li', { class: c.ok === true ? 'ok' : c.ok === false ? 'bad' : 'man' }, h('span', { html: md(c.text) })))));
  function checkBtn(label, run, key) {
    const res = h('div', { role: 'status' }), from = h('span', { class: 'obhint' });
    const b = h('button', { type: 'button', class: 'tpbtn', onclick: () => {
      const s = H.source(); from.textContent = 'Checked ' + s.from + '.';
      let r; try { r = run(s.code); } catch (e) { r = { pass: false, checks: [{ ok: false, text: 'The check could not run: ' + e.message }] }; }
      (P.chk = P.chk || {})[key] = !!r.pass; save();
      checkList(res, r.checks.concat(r.pass ? [{ ok: true, text: '**All checks pass.**' }] : []));
    } }, label);
    return h('div', { class: 'trcheck' }, h('div', { class: 'obrow' }, b, (P.chk || {})[key] ? h('span', { class: 'obtick ok' }, 'Passed earlier') : null, from), res);
  }
  const stepsList = items => h('ol', { class: 'trsteps' }, items.map(([title, ...kids]) => h('li', null, h('b', null, title), ...kids)));
  function supportT3() {
    const p5 = buildCode();
    const starter = () => H.G.example('Task 3 starter: one output', 'One machine for DO1. OFF waits for the potentiometer to rise past 250, then ON drives DO1. The 10 s timeout and the transition back to OFF are not built yet.', {
      machines: [{ name: 'Output1', states: [['Off', 40, 60], ['On', 300, 60, [{ k: 'dout', o: 'D1' }]], ['Spent', 560, 60]], trans: [['Off', 'On', [{ k: 'sensor', s: 'pot', op: '>', val: 250 }]]] }] });
    return h('div', { class: 'trsupport' }, h('h4', null, 'Start here'), stepsList([
      ['Get one output working.', h('p', { html: md('Part 5 of Task 2 built this exact pattern for DO1: a threshold, a rising edge and a `millis()` timer. Start from that sketch and change the timer to 10 s. The alternative is a diagram: the starter has the three states and the first arrow, and requires the timeout and the return transition.') }),
        h('div', { class: 'obrow' }, h('button', { type: 'button', class: 'tqbtn', onclick: () => H.openSketch('// Task 3, step 1: one timed output. From Task 2, Part 5.\n' + p5, 'Task 3: one timed output') }, 'Open my Part 5 sketch in the Code page'), h('button', { type: 'button', class: 'tqbtn', onclick: () => H.openDiagram(starter()) }, 'Open a one-output starter in the State Builder')),
        checkBtn('Check one output', code => window.TrainerTests.timedOutputs(code, 1), 't3one')],
      ['Copy it three times.', h('p', { html: md('Each output gets its own threshold, its own on/off state and its own start time. The four copies run in parallel, and each operates independently. In the State Builder, that is four machines.') }),
        checkBtn('Check all four outputs', code => window.TrainerTests.timedOutputs(code, 4), 't3four')],
      ['Run it on the kit.', h('p', { html: md('Run **Stress tests** on the Analysis page (contact bounce and a track dropout), then upload the sketch with **Copy for Arduino IDE** and repeat the test by hand: turn the knob up slowly, wait for each timeout, pull a banana plug.') })],
    ]), h('p', { class: 'obhint' }, 'The checks run in the simulator on whichever is active in the sandbox: the State Builder diagram or the Code page. They ramp the potentiometer and time each output, so any four increasing thresholds pass.'));
  }
  function supportT4() {
    const starter = () => H.G.example('Task 4 starter: three states', 'WAITING until the track holds closed for 0.1 s, then ACTIVE with DO1 on. The transitions from ACTIVE to RESETTING and back to WAITING are not built yet.', {
      machines: [{ name: 'Robot', states: [['Waiting', 40, 60], ['Active', 300, 60, [{ k: 'dout', o: 'D1' }]], ['Resetting', 560, 60]], trans: [['Waiting', 'Active', [{ k: 'track', is: 'closed', ms: 100 }]]] }] });
    const REQ = [['Must not activate unless the circuit is closed', ['Bump before the match', 'Long wait before activation', 'Contact bounce at the start'], 0],
      ['Must activate, and run for the 40 s match', ['Clean match'], 1], ['Must deactivate immediately when the circuit opens', ['Track dropout mid-match'], 2], ['Must reactivate and run normally again', ['Second match, no reset'], null]];
    const run = code => {
      const T = window.TrainerTests, st = T.competitionStatic(code); if (st.checks.length === 1 && !st.checks[0].ok) return st;
      const one = T.competitionRun(code), stress = H.stress(code), checks = [];
      for (const [label, names, k] of REQ) {
        const rs = names.map(n => stress.find(x => x.name === n)).filter(Boolean), own = k != null ? one.checks[k] : null;
        const bad = rs.filter(x => x.status === 'flag' || x.status === 'error'), ok = !bad.length && (!own || own.ok) && (rs.some(x => x.status === 'pass') || (own && own.ok));
        checks.push({ ok, text: `**${label}.** ` + (ok ? (own ? own.text + ' ' : '') + `Stress tests passed: ${rs.filter(x => x.status === 'pass').map(x => x.name).join(', ') || 'none applied'}.` : [own && !own.ok ? own.text : '', ...bad.map(x => `${x.name}: ${x.summary}`)].filter(Boolean).join(' ')) });
      }
      checks.push({ ok: st.checks[1].ok, text: '**At least three states.** ' + st.checks[1].text }, { ok: st.checks[0].ok && st.checks[2].ok && st.checks[3].ok, text: '**Safety features.** ' + [st.checks[0], st.checks[2], st.checks[3]].map(c => c.text).join(' ') });
      return { pass: checks.every(c => c.ok), checks };
    };
    return h('div', { class: 'trsupport' }, h('h4', null, 'Start here'), stepsList([
      ['Name the states and what each one drives.', h('p', { html: md('Decide the states first, on paper: the outputs in each state and the condition that ends it. The starter diagram has WAITING, ACTIVE and RESETTING and the first arrow. Rename the states, add outputs, and draw the remaining arrows. The diagram is also the state diagram deliverable.') }),
        h('div', { class: 'obrow' }, h('button', { type: 'button', class: 'tqbtn', onclick: () => H.openDiagram(starter()) }, 'Open a three-state starter in the State Builder'))],
      ['Check it against the requirements.', h('p', { html: md('Each requirement below is tested in the simulator: a clean 40 s match, a bump before the match, a 3 minute wait, contact bounce, a track dropout and a second match with no reset.') }),
        checkBtn('Check the requirements', run, 't4')],
      ['Run the shakedown on a track.', h('p', { html: md('The simulator tests the logic, not the wiring. Follow the shakedown test below with no laptop connected, and record every attempt.') })],
    ]), h('p', { class: 'obhint' }, 'The check runs on whichever is active in the sandbox: the State Builder diagram or the Code page. It looks for an enum to count states. The graders accept any clear structure.'));
  }
  function openView() {
    const v = h('div', { class: 'opn' });
    const doc = h('article', { class: 'trdoc' });
    doc.append(h('h2', null, 'Tasks 3 and 4'), h('p', { class: 'trlead', html: md('The Logic Sandbox is open: **State Builder**, **Code** and **Analysis** in the top bar. Build Tasks 3 and 4 there, test them in the simulator, then on the kit.') }));
    for (const id of ['t3', 't4']) {
      const t = TC.tasks.find(x => x.id === id), b = t.brief;
      const sec = h('section', { class: 'trsec' }, h('h3', null, `Task ${t.num}: ${t.title}`), h('p', { html: md(t.sum) }));
      if (t.warn) sec.append(h('p', { class: 'trwarn', html: md(t.warn) }));
      sec.append(id === 't3' ? supportT3() : supportT4(), h('h4', { class: 'trasg' }, 'The assignment'));
      const list = (title, items) => h('div', null, h('h4', null, title), h('ul', null, items.map(x => h('li', { html: md(x) }))));
      sec.append(list('Hardware', b.hardware), list('Requirements', b.requirements));
      if (b.think) sec.append(h('details', null, h('summary', null, 'How to think about this problem'), h('ul', null, b.think.map(x => h('li', { html: md(x) })))));
      if (b.shakedown) sec.append(list('Shakedown test', b.shakedown));
      sec.append(list('Deliverables', b.deliverables), list('Working in the Logic Sandbox', b.tips));
      sec.append(h('div', { class: 'obrow' }, h('button', { type: 'button', class: 'tpbtn', onclick: () => H.setPage('builder') }, 'Open the State Builder'), h('button', { type: 'button', class: 'tqbtn', onclick: () => H.setPage('code') }, 'Open the Code page')));
      doc.append(sec);
    }
    doc.append(h('section', { class: 'trsec' }, h('h3', null, 'Tasks 0 to 2'), h('p', null, 'Log notes for the Mechatronics Log:'), h('div', { class: 'obrow' }, logBtn(0), logBtn(1), logBtn(2)),
      h('p', { class: 'obhint' }, 'Progress is stored in this browser only. Save it to a file to continue on another computer.'), progressBtns(),
      h('p', { class: 'obhint' }, 'To return to the trainer sketch, upload ME2110_Trainer.ino again.'), h('div', { class: 'obrow' }, WIDGETS.firmware().el)));
    v.append(doc);
    return v;
  }

  // ================================================================== render
  let rq = 0;
  function tick() {
    if (rq) return;
    rq = requestAnimationFrame(() => {
      rq = 0;
      if (phase() === 'onboard') tickOnboard();
      if (phase() === 'build') { const m = root.querySelector('.bdmanualw'); if (m && m._upd) m._upd(); if (curMeas && curMeas.el.isConnected && curMeas.ready !== S.ready && curMeas.redraw) curMeas.redraw(); }
    });
  }
  function render() {
    stopWidget();
    if (phase() !== 'build') stopSim();
    ob = null; boardSvg = null;
    root.innerHTML = '';
    const ph = phase();
    view = ph === 'onboard' ? onboardView() : ph === 'build' ? buildView() : openView();
    root.append(view);
    renderPill(); tickOnboard();
    const t = root.querySelector('.obtitle, h2'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
    if (ph === 'onboard') applyMode();
  }

  TR.mount = function (hooks) {
    H = hooks;
    P = Object.assign(fresh(), H.store.get('trainer2', {}));
    root = document.getElementById('trainview');
    makeLink();
    root.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.target.closest('input, textarea, button')) return;
      const c = root.querySelector('.obfoot .tpbtn'); if (c && !c.disabled) { e.preventDefault(); c.click(); }
    });
    setLocked();
    render();
  };
  TR.locked = () => !P || !P.done.t2;
  TR.shown = () => { if (P) render(); };
  // automated tests: drive the Trainer with a JavaScript stand-in for the Teensy
  TR.useFake = handler => { makeLink(handler); renderPill(); };
  TR.state = () => ({ S, P });
  TR.reset = () => { P = fresh(); save(); setLocked(); render(); };
  TR.connect = () => connect();
  // demo and review builds: start at a task without working through the earlier ones
  TR.jump = where => {
    P = fresh();
    if (where === 't1' || where === 't2' || where === 'open') { P.done.t0 = true; P.screen = 't1hello'; }
    if (where === 't2' || where === 'open') P.done.t1 = true;
    if (where === 'open') P.done.t2 = true;
    save(); stopWidget(); stopSim(); send('MODE IDLE'); setLocked(); render(); applyMode();
    if (H && H.setPage) H.setPage('train');
  };
})();
