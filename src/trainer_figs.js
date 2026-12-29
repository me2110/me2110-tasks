// ME2110 Mechatronics Trainer: wiring figures.
// Built on the Logic Sandbox's own driver board drawing (SandboxBoard, board.js), so every
// figure and the live board in Task 2 look exactly like the board students see in the simulator.
// This file adds the kit parts and their wires on top, highlights the connector in focus, and
// crops to it so the lettering stays large (the ME1670 rule: legible when cropped onto a page).
'use strict';
(function () {
  const TF = window.TrainerFigs = {};
  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#1a1a1a', FILL = '#f3f5f7', GREY = '#555', NAVY = '#003057', GOOD = '#1F9D55', ON = '#EAAA00';
  const W = { pwr: '#c0392b', gnd: '#222', sig: '#27ae60', a: '#2f6db5', b: '#e08a00', c: '#8e44ad', d: '#27ae60' };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-family="${o.mono ? 'Roboto Mono, ui-monospace, Menlo, monospace' : 'Roboto, system-ui, Arial, sans-serif'}" font-size="${o.size || 11}" font-weight="${o.weight || 500}" fill="${o.color || NAVY}" text-anchor="${o.anchor || 'start'}" class="tflbl">${esc(s)}</text>`;

  // ------------------------------------------------------------------ the board's pins (board.js coordinates)
  // Each pin is the end of its wire stub: the point a wire attaches to, and the side it leaves from.
  const PINS = {}, BLOCKS = {};
  function side(id, x0, y0, names, dir) {
    const n = names.length;
    names.forEach((nm, i) => {
      const cx = dir === 'L' || dir === 'R' ? x0 + 11 : x0 + 11 + i * 16, cy = dir === 'L' || dir === 'R' ? y0 + 11 + i * 16 : y0 + 11;
      const p = dir === 'L' ? [x0 - 18, cy] : dir === 'R' ? [x0 + 22 + 18, cy] : dir === 'T' ? [cx, y0 - 18] : [cx, y0 + 22 + 18];
      PINS[id + '.' + nm] = { x: p[0], y: p[1], dir };
    });
    const v = dir === 'L' || dir === 'R';
    BLOCKS[id] = { dir, x: x0, y: y0, w: v ? 22 : n * 16 + 6, h: v ? n * 16 + 6 : 22 };
  }
  side('#9', 140, 112, ['3.3V', 'TRIG', 'ECHO', 'GND'], 'L');
  side('#10', 140, 186, ['3.3V', 'GND', 'IRDAT'], 'L');
  side('#11', 140, 244, ['A0', 'GND', 'A1'], 'L');
  side('#12', 140, 302, ['GND', 'A2', '3.3V'], 'L');
  side('#13', 140, 360, ['3.3V', 'SDA', 'SCL'], 'L');
  side('#6', 518, 112, ['DO1+', 'DO1-', 'DO2+', 'DO2-', 'DO3+', 'DO3-', 'DO4+', 'DO4-'], 'R');
  side('#7', 518, 252, ['GND', 'ENCB', 'ENCA', '3.3V'], 'R');
  side('#8', 518, 330, ['SCK1', 'MOSI1', 'MISO1', 'CS1'], 'R');
  side('#4M1', 196, 70, ['a', 'b'], 'T'); side('#4M2', 236, 70, ['a', 'b'], 'T');
  side('#2', 300, 70, ['12V', 'GND'], 'T');
  side('#1', 180, 420, ['GND', 'D37'], 'B');
  BLOCKS['#4'] = { dir: 'T', x: 196, y: 70, w: 62, h: 22 };
  BLOCKS['#3'] = { dir: 'T', x: 352, y: 66, w: 46, h: 28 };
  BLOCKS['#5'] = { dir: 'B', x: 400, y: 418, w: 44, h: 22 };
  // the area each connector's labels cover, for cropping
  function region(id) {
    const b = BLOCKS[id];
    if (id === '#3') return [330, 8, 420, 100];
    if (id === '#5') return [380, 405, 470, 470];
    if (b.dir === 'L') return [16, b.y - 12, b.x + b.w + 8, b.y + b.h + 12];
    if (b.dir === 'R') return [b.x - 8, b.y - 22, 680, b.y + b.h + 12];
    if (b.dir === 'T') return [b.x - 26, 8, b.x + b.w + 26, b.y + b.h + 10];
    return [b.x - 20, b.y - 2, b.x + b.w + 36, 506];
  }

  // ------------------------------------------------------------------ parts, in board units (pin pitch 16)
  function edge(x, y, hw, hh, face, names, gap = 16) {
    const out = {}, n = names.length;
    names.forEach((nm, i) => { const k = (i - (n - 1) / 2) * gap; out[nm] = face === 'L' ? [x - hw, y + k] : face === 'R' ? [x + hw, y + k] : face === 'T' ? [x + k, y - hh] : [x + k, y + hh]; });
    return out;
  }
  const box = (x, y, w, h, fill, r = 5) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${r}" fill="${fill || FILL}" stroke="${INK}" stroke-width="1.6"/>`;
  const PARTS = {
    // the kit pushbutton: plunger on top, three solder lugs underneath: NO (normally open), COM
    // (common, in the center) and NC (normally closed). o.order lists the lugs left to right, so a
    // figure can turn the switch to keep its wires from crossing. face says which way the lugs point:
    // 'B' (default, upright: wires come around from below), or 'L', 'R', 'T' to face the connector.
    button(x, y, o) {
      const pr = !!o.closed, face = o.face || 'B', ang = { B: 0, L: 90, R: -90, T: 180 }[face] || 0;
      const order = o.order || ['NO', 'COM', 'NC'], DX = [-13, 0, 13];
      const lug = lx => `<rect x="${lx - 3.5}" y="${y + 10}" width="7" height="14" rx="1.2" fill="#e9ecef" stroke="${INK}" stroke-width="1.2"/><circle cx="${lx}" cy="${y + 19}" r="1.8" fill="#fff" stroke="${INK}" stroke-width="1"/>`;
      const tag = (lx, s) => `<text x="${lx}" y="${y + 7}" text-anchor="middle" font-family="Roboto Mono, monospace" font-size="6.5" font-weight="600" fill="#fff">${s === 'COM' ? 'C' : s}</text>`;
      const body = DX.map(d => lug(x + d)).join('') + `<rect x="${x - 22}" y="${y - 11}" width="44" height="22" rx="6" fill="#5f6368" stroke="${INK}" stroke-width="1.6"/>` +
        DX.map((d, i) => tag(x + d, order[i])).join('') +
        `<rect x="${x - 7}" y="${y - 11 - (pr ? 3 : 9)}" width="14" height="${pr ? 3 : 9}" rx="2" fill="${pr ? GOOD : '#c0392b'}" stroke="${INK}" stroke-width="1.2"/>`;
      const rot = (dx, dy) => { const a = ang * Math.PI / 180, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)); return [x + dx * c - dy * s, y + dx * s + dy * c]; };
      const pins = {}; order.forEach((n, i) => pins[n] = rot(DX[i], 24));
      const bb = face === 'B' ? [x - 26, y - 24, x + 26, y + 26] : face === 'T' ? [x - 26, y - 26, x + 26, y + 24] : face === 'L' ? [x - 26, y - 26, x + 24, y + 26] : [x - 24, y - 26, x + 26, y + 26];
      return { svg: ang ? `<g transform="rotate(${ang} ${x} ${y})">${body}</g>` : body, pins, under: face === 'B', bbox: bb };
    },
    // a limit switch: lever (roller or long arm) on top, three solder lugs underneath, labeled on the body
    limit(x, y, o) {
      const pr = !!o.closed, arm = o.style === 'arm' ? 50 : 30, ty = y - 12 - (pr ? 2 : 13);
      const L = [['COM', x - 14], ['NO', x + 2], ['NC', x + 18]];
      const lug = lx => `<rect x="${lx - 3.5}" y="${y + 10}" width="7" height="16" rx="1.2" fill="#e9ecef" stroke="${INK}" stroke-width="1.2"/><circle cx="${lx}" cy="${y + 20}" r="1.8" fill="#fff" stroke="${INK}" stroke-width="1"/>`;
      return { svg: L.map(([, lx]) => lug(lx)).join('') + box(x, y, 50, 24) +
          `<line x1="${x - 18}" y1="${y - 12}" x2="${x - 18 + arm}" y2="${ty}" stroke="${INK}" stroke-width="1.8"/>` + (o.style === 'arm' ? '' : `<circle cx="${x - 18 + arm}" cy="${ty}" r="5" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`) +
          L.map(([n, lx]) => `<text x="${lx}" y="${y + 6}" text-anchor="middle" font-family="Roboto Mono, monospace" font-size="6.5" font-weight="600" fill="${GREY}">${n === 'COM' ? 'C' : n}</text>`).join(''),
        pins: { COM: [x - 14, y + 26], NO: [x + 2, y + 26], NC: [x + 18, y + 26] }, under: true, bbox: [x - 28, y - 34, x + 40, y + 30] };
    },
    pot(x, y, o) {
      const a = ((o.value == null ? 512 : o.value) / 1023 * 300 - 150) * Math.PI / 180;
      return { svg: box(x, y, 44, 56) + `<circle cx="${x}" cy="${y}" r="13" fill="#fff" stroke="${INK}" stroke-width="1.4"/><line x1="${x}" y1="${y}" x2="${(x + 12 * Math.sin(a)).toFixed(1)}" y2="${(y - 12 * Math.cos(a)).toFixed(1)}" stroke="${INK}" stroke-width="2"/>`,
        pins: edge(x, y, 22, 28, o.face || 'R', ['GND', 'A2', '3.3V']), bbox: [x - 26, y - 32, x + 26, y + 32] };
    },
    encoder(x, y, o) {
      return { svg: box(x, y, 44, 60) + `<circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="${INK}" stroke-width="1.4"/><path d="M${x - 14} ${y - 16} a 20 20 0 0 1 28 0" fill="none" stroke="${GREY}" stroke-width="1.4" marker-end="url(#tfArr)"/>`,
        pins: edge(x, y, 22, 30, o.face || 'L', ['GND', 'ENCB', 'ENCA']), bbox: [x - 26, y - 34, x + 26, y + 34] };
    },
    // The two distance sensors are drawn from the front with their printed labels. The header is on the left,
    // as on the real parts. Rows use the board's 16 unit pin pitch, so the sensors are not to scale with the board.
    ultrasonic(x, y, o) {
      const N = [['Vcc', 'Vcc', W.pwr], ['TRIG', 'Trig', W.a], ['ECHO', 'Echo', W.d], ['GND', 'GND', W.gnd]], lx = x - 41;
      const can = cy => `<circle cx="${x + 3}" cy="${cy}" r="31" fill="#d3d8de" stroke="${INK}" stroke-width="1.4"/><circle cx="${x + 3}" cy="${cy}" r="24" fill="#7d858e" stroke="${INK}" stroke-width="1"/><circle cx="${x + 3}" cy="${cy}" r="24" fill="url(#tfMesh)"/><circle cx="${x + 3}" cy="${cy}" r="6" fill="#aab1b9"/>`;
      const silk = (sx, sy, t, z = 9) => `<text x="${sx}" y="${sy}" font-family="Roboto Mono, monospace" font-size="${z}" font-weight="600" fill="#fff">${t}</text>`;
      return { svg: `<rect x="${lx}" y="${y - 98}" width="82" height="196" rx="3" fill="#1f5fa8" stroke="${INK}" stroke-width="1.6"/>` +
          [[-34, -91], [34, -91], [-34, 91], [34, 91]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="3.6" fill="#fff" stroke="${INK}" stroke-width="1"/>`).join('') +
          silk(lx + 4, y - 74, 'T', 11) + silk(lx + 4, y + 82, 'R', 11) + can(y - 60) + can(y + 60) +
          N.map(([, t, c], i) => { const r = y - 24 + i * 16, e = lx + 13 + t.length * 5.5 + 3; return `<rect x="${lx - 7}" y="${r - 1.5}" width="12" height="3" fill="#c9a227"/><circle cx="${lx + 7}" cy="${r}" r="3.4" fill="#e6c65a" stroke="${INK}" stroke-width=".8"/>` + silk(lx + 13, r + 3.2, t) + `<path d="M${e + 2} ${r} L${x + 41} ${r}" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`; }).join(''),
        pins: edge(x, y, 41, 98, o.face || 'R', N.map(n => n[0])), bbox: [x - 50, y - 100, x + 43, y + 100] };
    },
    lidar(x, y, o) {
      const N = ['VCC', 'GND', 'SCL', 'SDA', 'GPIO1', 'XSHUT'], lx = x - 36, row = i => y - 35 + i * 14, pins = {};
      N.forEach((n, i) => pins[n] = [lx + 7, row(i)]);
      const ear = s => `<path d="M${x - 13} ${y + s * 45} L${x - 13} ${y + s * 54} A13 13 0 0 ${s < 0 ? 1 : 0} ${x + 13} ${y + s * 54} L${x + 13} ${y + s * 45}" fill="#5b3a8c" stroke="${INK}" stroke-width="1.6"/><circle cx="${x}" cy="${y + s * 54}" r="6.5" fill="#fff" stroke="#c9a227" stroke-width="2.4"/>`;
      return { svg: ear(-1) + ear(1) + `<rect x="${lx}" y="${y - 46}" width="72" height="92" rx="2" fill="#5b3a8c" stroke="${INK}" stroke-width="1.6"/><rect x="${x - 12.2}" y="${y - 47.5}" width="24.4" height="4" fill="#5b3a8c"/><rect x="${x - 12.2}" y="${y + 43.5}" width="24.4" height="4" fill="#5b3a8c"/>` +
          N.map((n, i) => `<circle cx="${lx + 7}" cy="${row(i)}" r="3.6" fill="#e6c65a" stroke="${INK}" stroke-width=".8"/><text x="${lx + 13}" y="${row(i) + 3}" font-family="Roboto Mono, monospace" font-size="8.5" font-weight="600" fill="#fff">${n}</text>`).join('') +
          `<rect x="${x + 9}" y="${y - 13}" width="13" height="24" rx="1.5" fill="#16181b" stroke="#c9a227" stroke-width="1"/><circle cx="${x + 15.5}" cy="${y - 6}" r="2" fill="#5c636b"/><circle cx="${x + 15.5}" cy="${y + 4}" r="2.8" fill="#5c636b"/>` +
          `<text transform="translate(${x + 26} ${y}) rotate(90)" text-anchor="middle" font-family="Roboto Mono, monospace" font-size="8" font-weight="600" fill="#fff">CJVL53L0XV2</text>`,
        pins, bbox: [x - 38, y - 69, x + 38, y + 69] };
    },
    motor(x, y, o) {
      const sp = o.speed || 0;
      return { svg: box(x - 6, y, 56, 34, '#d7dade', 6) + `<rect x="${x + 22}" y="${y - 11}" width="12" height="22" rx="2" fill="${FILL}" stroke="${INK}" stroke-width="1.4"/><rect x="${x + 34}" y="${y - 3}" width="12" height="6" fill="${INK}"/>` +
        (sp ? `<path d="M${x + 52} ${y - 12} a 12 12 0 0 ${sp > 0 ? 1 : 0} 0 24" fill="none" stroke="${GOOD}" stroke-width="2.4" marker-end="url(#tfArrG)"/>` : ''),
        pins: edge(x - 6, y, 28, 17, o.face || 'B', ['a', 'b']), bbox: [x - 36, y - 20, x + 66, y + 20] };
    },
    solenoid(x, y, o) {
      const on = !!o.on;
      return { svg: box(x, y, 44, 26, '#cfd3d8') + `<rect x="${x + 22}" y="${y - 4}" width="${on ? 8 : 20}" height="8" fill="${FILL}" stroke="${INK}" stroke-width="1.2"/>`,
        pins: edge(x, y, 22, 13, o.face || 'L', ['+', '-']), bbox: [x - 24, y - 15, x + 44, y + 15] };
    },
    lamp(x, y, o) {
      return { svg: `<circle cx="${x}" cy="${y}" r="11" fill="${o.on ? ON : '#fff'}" stroke="${INK}" stroke-width="1.6"/>` + (o.on ? `<circle cx="${x}" cy="${y}" r="16" fill="none" stroke="${ON}" stroke-width="2" opacity=".6"/>` : ''),
        pins: edge(x, y, 11, 11, o.face || 'L', ['+', '-'], 12), bbox: [x - 18, y - 18, x + 18, y + 18] };
    },
    plugs(x, y, o) {
      return { svg: `<rect x="${x - 26}" y="${y - 8}" width="18" height="30" rx="4" fill="#222"/><rect x="${x + 8}" y="${y - 8}" width="18" height="30" rx="4" fill="#c0392b"/>` + (o.closed ? `<line x1="${x - 17}" y1="${y + 26}" x2="${x + 17}" y2="${y + 26}" stroke="${GOOD}" stroke-width="3"/>` : ''),
        pins: { GND: [x - 17, y - 8], D37: [x + 17, y - 8] }, bbox: [x - 28, y - 10, x + 28, y + 30] };
    },
    meter(x, y, o) {
      return { svg: box(x, y, 84, 56) + `<rect x="${x - 34}" y="${y - 20}" width="68" height="26" rx="3" fill="#fff" stroke="${INK}" stroke-width="1"/>` + T(x, y - 1, o.text || '12.0 V', { size: 15, weight: 700, mono: true, anchor: 'middle', color: INK }) + T(x, y + 22, 'meter', { size: 9, color: GREY, anchor: 'middle' }),
        pins: edge(x, y, 42, 28, o.face || 'L', ['+', '-']), bbox: [x - 44, y - 30, x + 44, y + 30] };
    },
  };

  // ------------------------------------------------------------------ wiring: out from the stub to a lane, across, into the part
  function route(a, b, lane, drop) {
    const out = 8 + lane * 9;
    if (drop != null) {   // into a solder lug from below
      const yb = a[1] + drop;
      if (b.dir === 'L' || b.dir === 'R') { const xm = b.x + (b.dir === 'L' ? -out : out); return `M${b.x} ${b.y} L${xm} ${b.y} L${xm} ${yb} L${a[0]} ${yb} L${a[0]} ${a[1]}`; }
      return `M${b.x} ${b.y} L${b.x} ${yb} L${a[0]} ${yb} L${a[0]} ${a[1]}`;
    }
    if (b.dir === 'L' || b.dir === 'R') { const xm = b.x + (b.dir === 'L' ? -out : out); return `M${b.x} ${b.y} L${xm} ${b.y} L${xm} ${a[1]} L${a[0]} ${a[1]}`; }
    const ym = b.y + (b.dir === 'T' ? -out : out); return `M${b.x} ${b.y} L${b.x} ${ym} L${a[0]} ${ym} L${a[0]} ${a[1]}`;
  }

  // ------------------------------------------------------------------ build a figure as a DOM <svg>
  // spec: { focus: ['#7'], parts: [{ kind, x, y, opts, label, lx, ly, wires: [[partPin, 'con.pin', color, lane]] }], crop: 'auto' | 'board' | [x0,y0,x1,y1], leds: bool, live: bool, alt }
  TF.create = function (spec) {
    const svg = document.createElementNS(NS, 'svg');
    window.SandboxBoard.build(svg);
    svg.classList.add('tfig');
    if (!spec.live) { const v = svg.querySelector('.virtual'); if (v) v.remove(); }
    const g = svg.querySelector('g');
    // labels go on top of the wires, with a white halo
    const texts = [...g.querySelectorAll('text')];
    const top = document.createElementNS(NS, 'g'); top.setAttribute('class', 'tflabels');
    // focus bands sit right above the PCB
    const bands = document.createElementNS(NS, 'g');
    g.insertBefore(bands, g.children[2] || null);
    for (const id of spec.focus || []) {
      const b = BLOCKS[id]; if (!b) continue;
      bands.insertAdjacentHTML('beforeend', `<rect x="${b.x - 7}" y="${b.y - 7}" width="${b.w + 14}" height="${b.h + 14}" rx="7" fill="${ON}" opacity=".55"/>`);
    }
    if (spec.leds) svg.querySelectorAll('.led').forEach(l => { if (/^PWR|TRACK/.test(l.dataset.led)) l.classList.add('on'); });
    const wires = document.createElementNS(NS, 'g'), partsG = document.createElementNS(NS, 'g');
    partsG.setAttribute('class', 'tfparts');
    svg.append(wires, partsG);
    texts.forEach(t => {
      if (t.classList.contains('pinlbl')) {
        const w = t.textContent.length * 6 + 4, x = +t.getAttribute('x'), y = +t.getAttribute('y'), an = t.getAttribute('text-anchor');
        top.insertAdjacentHTML('beforeend', `<rect x="${an === 'end' ? x - w + 2 : an === 'start' ? x - 2 : x - w / 2}" y="${y - 9}" width="${w}" height="12" fill="#fff"/>`);
      }
      top.appendChild(t);
    });
    svg.append(top);
    svg.insertAdjacentHTML('afterbegin', `<defs><pattern id="tfMesh" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H4M0 0V4" stroke="#3a4149" stroke-width="1"/></pattern><marker id="tfArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="${GREY}"/></marker><marker id="tfArrG" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${GOOD}"/></marker></defs>`);
    const bb = [Infinity, Infinity, -Infinity, -Infinity];
    const grow = (a) => { bb[0] = Math.min(bb[0], a[0]); bb[1] = Math.min(bb[1], a[1]); bb[2] = Math.max(bb[2], a[2]); bb[3] = Math.max(bb[3], a[3]); };
    const W2 = [];
    (spec.parts || []).forEach(pt => {
      const r = PARTS[pt.kind](pt.x, pt.y, pt.opts || {});
      grow(r.bbox);
      if (pt.label) { const ly = pt.ly != null ? pt.ly : r.bbox[1] - 7, lx = pt.lx != null ? pt.lx : pt.x; grow([lx - 52, ly - 13, lx + 52, ly + 3]); }
      // a part with lugs underneath: the wire from the column farther away takes the far lug and
      // runs lower, so the two wires never cross
      const drops = {};
      if (r.under && (pt.wires || []).length) {
        const ws = pt.wires.map(([pp, ref, col, lane], k) => { const b = PINS[ref], ln = lane == null ? k : lane; const cx = b.dir === 'L' ? b.x - (8 + ln * 9) : b.dir === 'R' ? b.x + (8 + ln * 9) : b.x; return { pp, cx }; });
        ws.sort((p, q) => Math.abs(p.cx - pt.x) - Math.abs(q.cx - pt.x)).forEach((w, i) => { drops[w.pp] = 10 + i * 10; });
      }
      (pt.wires || []).forEach(([pp, ref, col, lane], k) => {
        const a = r.pins[pp], b = PINS[ref]; if (!a || !b) throw new Error('wire ' + pp + ' ' + ref);
        // a list of points in place of a lane number is an exact path from the part to the board
        const via = Array.isArray(lane) ? lane : null, d = via ? 'M' + [a, ...via, [b.x, b.y]].map(q => q.join(' ')).join(' L') : route(a, b, lane == null ? k : lane, drops[pp]);
        if (via) via.forEach(q => grow([q[0] - 4, q[1] - 4, q[0] + 4, q[1] + 4]));
        if (drops[pp] != null) grow([a[0] - 4, a[1], a[0] + 4, a[1] + drops[pp] + 4]);
        W2.push(`<path d="${d}" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${W[col] || col}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`);
        grow([Math.min(a[0], b.x) - 4, Math.min(a[1], b.y) - 4, Math.max(a[0], b.x) + 4, Math.max(a[1], b.y) + 4]);
      });
    });
    wires.innerHTML = W2.join('');
    for (const id of spec.focus || []) if (BLOCKS[id]) grow(region(id));
    svg._spec = spec;
    TF.update(svg, spec.state || {});
    let vb;
    if (Array.isArray(spec.crop)) vb = spec.crop;
    else if (spec.crop === 'board' || !isFinite(bb[0])) vb = [0, 0, 690, 510];
    else { const m = 12; vb = [bb[0] - m, bb[1] - m, bb[2] + m, bb[3] + m]; }
    svg.setAttribute('viewBox', `${vb[0]} ${vb[1]} ${vb[2] - vb[0]} ${vb[3] - vb[1]}`);
    svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', spec.alt || '');
    return svg;
  };
  // redraw the parts with a new state: { parts: { index: opts } } merges into each part's opts
  TF.update = function (svg, state) {
    const spec = svg._spec, g = svg.querySelector('.tfparts'); if (!spec || !g) return;
    const out = [];
    (spec.parts || []).forEach((pt, i) => {
      const opts = Object.assign({}, pt.opts || {}, (state.parts || {})[i] || {});
      const r = PARTS[pt.kind](pt.x, pt.y, opts);
      out.push(r.svg);
      if (pt.label) out.push(T(pt.lx != null ? pt.lx : pt.x, pt.ly != null ? pt.ly : r.bbox[1] - 7, pt.label, { size: 11, weight: 700, mono: /\(/.test(pt.label), anchor: 'middle' }));
      if (opts.note) out.push(T(pt.x, r.bbox[3] + 14, opts.note, { size: 11, weight: 700, color: opts.noteColor || GOOD, anchor: 'middle' }));
    });
    g.innerHTML = out.join('');
  };

  // ------------------------------------------------------------------ the figures, by key
  const btn = (n, x, y, sig, gnd, col, lanes, face) => ({ kind: 'button', x, y, label: `readButton(${n})`, lx: x + ((face || 'L') === 'L' ? 1 : -1) * 82, ly: y + 5, opts: { face: face || 'L' }, wires: [['NO', sig, col, lanes[0]], ['COM', gnd, 'gnd', lanes[1]]] });
  TF.figs = {
    board: { alt: 'The ME2110 driver board. Sensor connectors 9 to 13 on the left, outputs 6, encoder 7 and SPI 8 on the right, motors 4, the 12 V input 2 and the #3 Power Switch at the top, the track input 1 at the bottom. Switch 5 beside the Teensy USB port is disconnected and not used.', crop: 'board' },
    pw3: { alt: 'The #3 Power Switch at the top of the board, beside the 12 V input number 2 and the motor outputs number 4.', focus: ['#3'], crop: [180, 0, 440, 112] },
    pw5: { alt: 'Switch number 5 at the bottom of the board, beside the Teensy USB port. It is disconnected and does nothing.', focus: ['#5'], crop: [280, 380, 500, 472] },
    power: { alt: 'The #3 Power Switch at the top of the board, and switch number 5 at the bottom beside the Teensy USB port, which is disconnected and not used.', focus: ['#3', '#5'], crop: 'board' },
    track: { alt: 'A pushbutton on connector 1, the track input: COM, the center lug, to GND, and NO to D37.', focus: ['#1'],
      parts: [{ kind: 'button', x: 290, y: 520, label: 'readButton(1)', opts: { order: ['NO', 'COM', 'NC'] }, wires: [['NO', '#1.D37', 'a', 2], ['COM', '#1.GND', 'gnd', 1]] }] },
    tracknc: { alt: 'The pushbutton on connector 1 wired to its normally closed contact: COM to GND, and NC to D37.', focus: ['#1'],
      parts: [{ kind: 'button', x: 290, y: 520, label: 'readButton(1)', opts: { order: ['NC', 'COM', 'NO'] }, wires: [['NC', '#1.D37', 'a', 2], ['COM', '#1.GND', 'gnd', 1]] }] },
    plugs: { alt: 'Banana plugs on connector 1, the track input. Touching them together closes the circuit.', focus: ['#1'],
      parts: [{ kind: 'plugs', x: 199, y: 540, wires: [['D37', '#1.D37', 'pwr', 2], ['GND', '#1.GND', 'gnd', 1]] }] },
    switch23: { alt: 'Two switches on connector 7, the encoder port. readButton(2) on ENCA, readButton(3) on ENCB, both to GND.', focus: ['#7'],
      parts: [btn(2, 740, 232, '#7.ENCA', '#7.GND', 'c', [5, 1]), btn(3, 740, 330, '#7.ENCB', '#7.GND', 'b', [3, 1])] },
    switch47: { alt: 'Four switches on connector 8, the SPI port: SCK1 is input 4, MOSI1 input 5, MISO1 input 6, CS1 input 7. All return to GND on connector 7.', focus: ['#8', '#7'],
      parts: [btn(4, 760, 300, '#8.SCK1', '#7.GND', 'c', [2, 8]), btn(5, 760, 355, '#8.MOSI1', '#7.GND', 'a', [3, 8]), btn(6, 760, 410, '#8.MISO1', '#7.GND', 'b', [4, 8]), btn(7, 760, 465, '#8.CS1', '#7.GND', 'd', [5, 8])] },
    switch89: { alt: 'Two switches on connector 11, the analog port. A0 is input 8, A1 is input 9, both to GND.', focus: ['#11'],
      parts: [btn(8, -60, 228, '#11.A0', '#11.GND', 'c', [4, 1], 'R'), btn(9, -60, 310, '#11.A1', '#11.GND', 'b', [3, 1], 'R')] },
    switches3: { alt: 'The three switches in the kit: the pushbutton, the roller limit switch and the long arm limit switch, each with COM, NO and NC terminals.', crop: [40, 590, 330, 680],
      parts: [{ kind: 'button', x: 80, y: 640, label: 'Pushbutton', opts: { face: 'B' } }, { kind: 'limit', x: 175, y: 640, label: 'Roller', ly: 608 }, { kind: 'limit', x: 275, y: 640, label: 'Long arm', ly: 608, opts: { style: 'arm' } }] },
    pot: { alt: 'Potentiometer on connector 12, straight across: GND to GND, the wiper to A2, 3.3 V to 3.3 V.', focus: ['#12'],
      parts: [{ kind: 'pot', x: -40, y: 329, label: 'readPOT()', wires: [['GND', '#12.GND', 'gnd', 0], ['A2', '#12.A2', 'c', 0], ['3.3V', '#12.3.3V', 'pwr', 0]] }] },
    encoder: { alt: 'Rotary encoder on connector 7: GND at the top, then ENCB and ENCA.', focus: ['#7'],
      parts: [{ kind: 'encoder', x: 720, y: 279, label: 'encoderCount()', wires: [['GND', '#7.GND', 'gnd', 0], ['ENCB', '#7.ENCB', 'b', 0], ['ENCA', '#7.ENCA', 'd', 0]] }] },
    ultrasonic: { alt: 'RCWL-1601 ultrasonic sensor seen from the front, with its printed labels Vcc, Trig, Echo and GND. They connect straight across to 3.3V, TRIG, ECHO and GND on connector 9.', focus: ['#9'],
      parts: [{ kind: 'ultrasonic', x: -60, y: 147, label: 'readUltrasonic()', wires: [['Vcc', '#9.3.3V', 'pwr', 0], ['TRIG', '#9.TRIG', 'a', 0], ['ECHO', '#9.ECHO', 'd', 0], ['GND', '#9.GND', 'gnd', 0]] }] },
    lidar: { alt: 'VL53L0X LIDAR board marked CJVL53L0XV2, with its printed labels VCC, GND, SCL, SDA, GPIO1 and XSHUT. VCC connects to 3.3V, SCL to SCL and SDA to SDA on connector 13. GND connects to any GND, here on connector 12. GPIO1 and XSHUT are not connected.', focus: ['#13', '#12'],
      parts: [{ kind: 'lidar', x: -60, y: 390, label: 'readLIDAR()', ly: 292, wires: [
        ['VCC', '#13.3.3V', 'pwr', [[-108, 355], [-108, 314], [-10, 314], [-10, 371]]], ['GND', '#12.GND', 'gnd', [[-118, 369], [-118, 304], [4, 304], [4, 313]]],
        ['SCL', '#13.SCL', 'a', [[-118, 383], [-118, 476], [0, 476], [0, 403]]], ['SDA', '#13.SDA', 'd', [[-108, 397], [-108, 466], [-10, 466], [-10, 387]]]] }] },
    motor: { alt: 'A DC motor on output M1 of connector 4. Swapping its two leads reverses it.', focus: ['#4'],
      parts: [{ kind: 'motor', x: 221, y: -30, label: 'moveMotor(1, ...)', ly: -58, wires: [['a', '#4M1.a', 'pwr', 0], ['b', '#4M1.b', 'gnd', 0]] }] },
    motor2: { alt: 'A DC motor on output M2 of connector 4.', focus: ['#4'],
      parts: [{ kind: 'motor', x: 261, y: -30, label: 'moveMotor(2, ...)', ly: -58, wires: [['a', '#4M2.a', 'pwr', 0], ['b', '#4M2.b', 'gnd', 0]] }] },
    solenoid: { alt: 'A solenoid on output DO1 of connector 6: plus to DO1+, minus to DO1-.', focus: ['#6'],
      parts: [{ kind: 'solenoid', x: 700, y: 131, label: 'digital(1, ...)', wires: [['+', '#6.DO1+', 'pwr', 0], ['-', '#6.DO1-', 'gnd', 0]] }] },
    outputs: { alt: 'Connector 6 with four outputs, DO1 to DO4, each with a plus and a minus terminal. A meter across DO1 reads 12 V while the output is on.', focus: ['#6'],
      parts: [{ kind: 'meter', x: 720, y: 131, wires: [['+', '#6.DO1+', 'pwr', 0], ['-', '#6.DO1-', 'gnd', 0]] }] },
    valves: { alt: 'Two pneumatic valves, one on DO1 and one on DO2 of connector 6.', focus: ['#6'],
      parts: [{ kind: 'solenoid', x: 700, y: 120, label: 'Valve 1', wires: [['+', '#6.DO1+', 'pwr', 0], ['-', '#6.DO1-', 'gnd', 0]] },
        { kind: 'solenoid', x: 700, y: 190, label: 'Valve 2', wires: [['+', '#6.DO2+', 'pwr', 2], ['-', '#6.DO2-', 'gnd', 1]] }] },
    leds: { alt: 'The board with every status LED lit, as it looks with the main power switch on and every fuse good.', crop: [130, 80, 560, 470], leds: true },
  };
  TF.PARTS = PARTS; TF.PINS = PINS; TF.BLOCKS = BLOCKS;

  // pneumatics: a schematic of its own, same style
  TF.pneumatic = function () {
    const box = (x, y, w, h, t, sub) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${FILL}" stroke="${INK}" stroke-width="3.2"/>` + T(x + w / 2, y + h / 2 + 7, t, { size: 26, weight: 600, anchor: 'middle' }) + (sub ? T(x + w / 2, y + h + 26, sub, { size: 21, color: GREY, anchor: 'middle' }) : '');
    const tube = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 420" role="img" class="tfig" aria-label="Pneumatic system: pump to tank with 4 mm tube, tank to the valve port 1 with 6 mm tube, valve port 2 to the cylinder. The valve's wires go to a DO output.">` +
      `<rect width="1100" height="420" fill="#fff"/>` +
      box(40, 150, 140, 80, 'Pump') + tube('M180 190 L300 190', '#23282e') + T(240, 176, '4 mm', { size: 21, color: GREY, anchor: 'middle' }) +
      box(300, 140, 220, 100, 'Tank', 'pressurize, then check for leaks') + tube('M520 190 L640 190', '#2e8fd6') + T(580, 176, '6 mm', { size: 21, color: GREY, anchor: 'middle' }) +
      `<rect x="640" y="140" width="130" height="100" rx="8" fill="#fff" stroke="${INK}" stroke-width="3.2"/>` + T(670, 200, '1', { size: 28, weight: 700, anchor: 'middle' }) + T(740, 200, '2', { size: 28, weight: 700, anchor: 'middle' }) +
      `<rect x="660" y="80" width="90" height="60" rx="6" fill="${INK}"/>` + T(648, 118, 'Valve', { size: 24, weight: 600, anchor: 'end' }) +
      `<path d="M690 80 L690 40 L900 40" fill="none" stroke="${W.pwr}" stroke-width="5"/><path d="M720 80 L720 52 L900 52" fill="none" stroke="${W.gnd}" stroke-width="5"/>` + T(910, 52, 'to DO1+ and DO1-', { size: 21, color: GREY }) +
      tube('M770 190 L860 190 L860 320 L800 320', '#2e8fd6') +
      `<rect x="420" y="290" width="380" height="60" rx="8" fill="${FILL}" stroke="${INK}" stroke-width="3.2"/><rect x="330" y="312" width="90" height="16" fill="${INK}"/>` + T(610, 328, 'Cylinder', { size: 26, weight: 600, anchor: 'middle' }) +
      T(610, 395, 'Powered: air flows 1 to 2 and the rod extends. Unpowered: the spring returns it.', { size: 21, color: GREY, anchor: 'middle' }) + '</svg>';
  };

  // a figure by key, as a DOM node ready to insert
  TF.node = key => {
    if (key === 'pneumatic') { const d = document.createElement('div'); d.innerHTML = TF.pneumatic(); return d.firstChild; }
    return TF.create(TF.figs[key]);
  };
})();
