// ME2110 Mechatronics Trainer, demo build only: a stand-in Teensy running the trainer sketch,
// with a panel to press switches, set sensors and see the outputs. Lets the whole Trainer be
// clicked through with no hardware. Speaks the same line protocol as trainer/firmware.
'use strict';
(function () {
  const TR = window.SandboxTrainer;
  if (!TR || !TR.useFake) return;
  const F = { mode: 'IDLE', deb: 0, count: 0, out: { M1: 0, M2: 0, D1: 0, D2: 0, D3: 0, D4: 0 }, reply: null, enc: 0, pot: 512, us: 60, li: 300, b: Array(10).fill(0), sens: [0, 0], lastCmd: 0 };
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  TR.useFake((cmd, reply) => {
    F.reply = reply; F.lastCmd = Date.now();
    let m;
    if (cmd === '?') reply('HELLO ME2110-TRAINER 1');
    else if ((m = /^MODE (\w+)/.exec(cmd))) { allOff(); F.mode = m[1]; F.count = 0; reply('OK MODE ' + m[1]); }
    else if ((m = /^DEB (\d+)/.exec(cmd))) { F.deb = +m[1]; reply('OK DEB ' + F.deb); }
    else if (cmd === 'RESTART') reply('HELLO ME2110-TRAINER 1');
    else if (cmd === 'ZERO') { F.count = 0; reply('C 0'); }
    else if ((m = /^M (\d) (\d) (\d+)/.exec(cmd))) F.out['M' + m[1]] = (m[2] === '2' ? -1 : 1) * +m[3];
    else if ((m = /^D (\d) (\d)/.exec(cmd))) F.out['D' + m[1]] = +m[2];
    else if ((m = /^SENS (\d) (\d)/.exec(cmd))) F.sens = [+m[1], +m[2]];
    paintOut();
  });
  function allOff() { Object.keys(F.out).forEach(k => F.out[k] = 0); paintOut(); }

  // the firmware's periodic reports and its watchdog. A real ultrasonic sensor reads a few cm
  // either way even when nothing moves, so the stand-in does too.
  const usNow = () => Math.max(3, Math.round(F.us + (Math.random() * 2 - 1) * 4));
  setInterval(() => {
    if (!F.reply) return;
    if (F.mode === 'KIT') F.reply(`S ${F.pot} ${F.enc} ${F.sens[0] ? usNow() : '-'} ${F.sens[1] ? F.li : '-'}`);
    if (F.mode === 'BRIDGE') F.reply(`F ${F.b.slice(1).join('')} ${F.pot} ${F.enc} ${F.sens[0] ? usNow() : '-'} ${F.sens[1] ? F.li : '-'} ${Date.now() % 1000000}`);
    if (Date.now() - F.lastCmd > 600 && Object.values(F.out).some(v => v)) { allOff(); F.reply('WD'); }
  }, 50);

  function setBtn(n, v) {
    if (F.b[n] === v) return;
    F.b[n] = v;
    if (!F.reply) return;
    if (F.mode === 'BOUNCE' && n === 1) { F.reply(`B ${v ? 'CLOSE' : 'OPEN'} ${rnd(2, 9)} ${rnd(150, 4800)}`); return; }
    if (F.mode === 'KIT' || F.mode === 'BRIDGE') F.reply(`E ${n} ${v}`);
    if (F.mode === 'COUNT' && n === 1 && v) {
      // without a debounce window, a real switch often counts two or three times per press
      const k = F.deb >= 5 ? 1 : rnd(1, 3);
      for (let i = 0; i < k; i++) { F.count++; F.out.D1 = F.out.D1 ? 0 : 1; F.reply('C ' + F.count); }
      paintOut();
    }
  }

  // ---------------------------------------------------------------- panel
  const css = `
#demob{position:fixed;top:0;right:0;bottom:0;z-index:900;width:300px;background:#fff;color:#1E2329;border-left:1px solid #D9DDE3;font:13px/1.4 'Roboto Flex',Roboto,system-ui,sans-serif;display:flex;flex-direction:column;padding-right:env(safe-area-inset-right,0px)}
@media (min-width:1000px){#app{margin-right:300px}}
@media (max-width:999px){#demob{top:auto;left:0;max-height:62vh;border-left:0;border-top:1px solid #D9DDE3;box-shadow:0 -6px 24px rgba(30,35,41,.14);padding-bottom:env(safe-area-inset-bottom,0px);width:auto}#demob.min{left:auto;right:12px;bottom:84px;border:1px solid #D9DDE3;border-radius:99px;box-shadow:0 4px 16px rgba(30,35,41,.18)}}
#demob .dh{background:#fff;color:#1E2329;height:auto;display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #E6E9ED;cursor:pointer;user-select:none}
#demob .dh b{font-weight:650;font-size:14px;flex:1}
#demob .dh span{color:#5E6773}
#demob.min .db,#demob.min .hint{display:none}#demob.min header{border-bottom:0}
#demob .db{padding:12px;display:grid;gap:14px;align-content:start;overflow:auto;flex:1}
#demob .dl{color:#5E6773;font-size:12px;margin-bottom:4px}
#demob .keys{display:grid;grid-template-columns:repeat(9,1fr);gap:4px}
#demob .keys button{height:34px;border:1px solid #C9CED6;border-radius:6px;background:#F4F5F7;font:600 13px 'Roboto Flex',system-ui;color:#1E2329;touch-action:none}
#demob .keys button.on{background:#1E2329;color:#fff;border-color:#1E2329}
#demob .rng{display:grid;grid-template-columns:64px 1fr 52px;align-items:center;gap:6px}
#demob .rng input{width:100%;accent-color:#1E2329}
#demob .rng output{text-align:right;font-variant-numeric:tabular-nums}
#demob .enc{display:flex;gap:6px;align-items:center}
#demob .enc button,#demob .row button,#demob select{height:30px;border:1px solid #C9CED6;border-radius:6px;background:#fff;font:500 13px 'Roboto Flex',system-ui;color:#1E2329;padding:0 10px}
#demob .enc output{flex:1;text-align:center;font-variant-numeric:tabular-nums}
#demob .outs{display:flex;flex-wrap:wrap;gap:4px}
#demob .outs span{padding:3px 8px;border-radius:99px;background:#F4F5F7;color:#5E6773;font-variant-numeric:tabular-nums}
#demob .outs span.on{background:#E3F4EA;color:#1F7A45}
#demob .row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
#demob select{flex:1}
#demob .note{color:#5E6773;font-size:12px}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);
  const box = document.createElement('div'); box.id = 'demob';
  box.innerHTML = `<div class="dh"><b>Demo board</b><span id="dbmode">not connected</span><span class="hint" aria-hidden="true">Hide</span></div>
<div class="db">
  <div class="note">No Teensy needed. This panel stands in for the board and the trainer sketch. Connect on the Connect screen, then use it wherever a screen waits for the board.</div>
  <div><div class="dl">Inputs (hold to press). 1 is the track input.</div><div class="keys">${[1,2,3,4,5,6,7,8,9].map(n => `<button type="button" data-n="${n}" aria-label="Input ${n}">${n}</button>`).join('')}</div></div>
  <div class="rng"><span>Pot</span><input id="dbpot" aria-label="Potentiometer" type="range" min="0" max="1023" value="512"><output id="dbpotv">512</output></div>
  <div class="rng"><span>Ultrasonic</span><input id="dbus" aria-label="Ultrasonic distance" type="range" min="3" max="200" value="60"><output id="dbusv">60 cm</output></div>
  <div class="rng"><span>LIDAR</span><input id="dbli" aria-label="LIDAR distance" type="range" min="30" max="1200" value="300"><output id="dbliv">300 mm</output></div>
  <div class="enc"><span>Encoder</span><button type="button" data-e="-12">Turn back</button><output id="dbenc">0</output><button type="button" data-e="12">Turn forward</button></div>
  <div><div class="dl">Outputs the Trainer is driving</div><div class="outs" id="dbouts"></div></div>
  <div class="row"><select id="dbjump" aria-label="Jump to a task"><option value="">Jump to…</option><option value="t0">Task 0 start</option><option value="t1">Task 1</option><option value="t2">Task 2 builder</option><option value="open">Tasks 3 and 4 (unlocked)</option></select><button type="button" id="dbgo">Go</button></div>
</div>`;
  document.body.append(box);
  const $ = s => box.querySelector(s);
  const hd = box.querySelector('.dh');
  hd.setAttribute('role', 'button'); hd.tabIndex = 0;
  const tog = () => { box.classList.toggle('min'); hd.setAttribute('aria-expanded', String(!box.classList.contains('min'))); };
  hd.addEventListener('click', tog); hd.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
  // the side column holds it on wide screens; on narrow ones it starts folded so the page stays usable
  if (window.innerWidth < 1000) box.classList.add('min');
  box.querySelectorAll('.keys button').forEach(b => {
    const n = +b.dataset.n;
    const on = v => { setBtn(n, v); b.classList.toggle('on', !!v); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture && b.setPointerCapture(e.pointerId); on(1); });
    ['pointerup', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => on(0)));
    b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); on(1); } });
    b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') on(0); });
  });
  const rng = (id, key, unit) => { const i = $('#' + id), o = $('#' + id + 'v'); i.addEventListener('input', () => { F[key] = +i.value; o.textContent = i.value + unit; }); };
  rng('dbpot', 'pot', ''); rng('dbus', 'us', ' cm'); rng('dbli', 'li', ' mm');
  box.querySelectorAll('[data-e]').forEach(b => b.addEventListener('click', () => { F.enc += +b.dataset.e; $('#dbenc').textContent = F.enc; }));
  $('#dbgo').addEventListener('click', async () => {
    const w = $('#dbjump').value; if (!w) return;
    if (w !== 't0') { try { await TR.connect(); } catch (_) { } }
    TR.jump(w);
    $('#dbjump').value = '';
  });
  function paintOut() {
    const o = $('#dbouts'); if (!o) return;
    const lab = { M1: 'M1', M2: 'M2', D1: 'DO1', D2: 'DO2', D3: 'DO3', D4: 'DO4' };
    o.innerHTML = Object.keys(lab).map(k => { const v = F.out[k]; const t = k[0] === 'M' ? `${lab[k]} ${v > 0 ? 'fwd ' + v : v < 0 ? 'rev ' + (-v) : 'off'}` : `${lab[k]} ${v ? 'on' : 'off'}`; return `<span class="${v ? 'on' : ''}">${t}</span>`; }).join('');
    $('#dbmode').textContent = F.reply ? ({ IDLE: 'idle', KIT: 'kit check', COUNT: 'counting', BOUNCE: 'bounce timing', BRIDGE: 'live mirror' }[F.mode] || F.mode) : 'not connected';
  }
  paintOut();
  // returning to saved progress past the Connect screen: connect the stand-in right away
  try {
    const P = TR.state().P, early = ['hello', 'need', 'board', 'sw3', 'sw5', 'ide', 'teensy', 'libs', 'upload', 'connect'];
    if (P && (P.done.t1 || P.done.t0 || (P.screen && !early.includes(P.screen)))) setTimeout(() => TR.connect(), 300);
  } catch (_) { }
})();
