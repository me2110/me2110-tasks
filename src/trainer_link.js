// ME2110 Mechatronics Trainer: USB serial link to the trainer firmware (trainer/firmware).
// One line per command and per report. Sends a heartbeat every 200 ms while connected, which the
// firmware's watchdog needs to keep any output on. Reconnects on its own after an upload.
// Events: on.status(state, detail), on.line(text). States: idle, unsupported, cancelled, opening,
// waiting (port open, no HELLO yet), ready (HELLO received), lost, busy.
// TrainerLink.fake(handler) returns a link driven by a JavaScript stand-in, for automated tests.
'use strict';
(function () {
  const VID = 0x16C0;   // PJRC (Teensy)
  class TrainerLink {
    constructor(on) { this.on = on; this.state = 'idle'; this.port = null; this.buf = ''; this.hb = 0; this.closing = false; this.hello = null;
      if (TrainerLink.supported()) {
        navigator.serial.addEventListener('connect', e => { if (this.state === 'lost') { this.port = e.target; this.open(); } });
        navigator.serial.addEventListener('disconnect', e => { if (this.port && e.target === this.port && this.state !== 'idle') this.set('lost', 'The Teensy disconnected. It reconnects on its own after an upload or when plugged back in.'); });
      }
    }
    static supported() { return typeof navigator !== 'undefined' && 'serial' in navigator; }
    set(st, detail) { this.state = st; this.on.status(st, detail); }
    async connect() {
      if (!TrainerLink.supported()) { this.set('unsupported'); return; }
      try {
        const known = await navigator.serial.getPorts();
        this.port = known.find(p => (p.getInfo ? p.getInfo() : {}).usbVendorId === VID) || await navigator.serial.requestPort({ filters: [{ usbVendorId: VID }] });
      } catch (e) { this.set('cancelled', e && e.message); return; }
      await this.open();
    }
    async open() {
      this.set('opening');
      try { await this.port.open({ baudRate: 115200 }); }
      catch (e) { if (!/already open/i.test(String(e && e.message))) { this.set('busy', e && e.message); return; } }
      try { await this.port.setSignals({ dataTerminalReady: true }); } catch (_) { }
      this.closing = false; this.buf = ''; this.hello = null;
      this.set('waiting');
      this.read();
      clearInterval(this.hb);
      this.hb = setInterval(() => this.send(this.state === 'ready' ? 'HB' : '?'), 200);
    }
    async read() {
      const port = this.port, dec = new TextDecoder();
      while (port && port.readable && !this.closing) {
        let r; try { r = port.readable.getReader(); } catch (_) { break; }
        try {
          for (;;) { const { value, done } = await r.read(); if (done) break; if (value) this.feed(dec.decode(value, { stream: true })); }
        } catch (_) { if (!this.closing) this.set('lost', 'The connection to the Teensy dropped.'); }
        finally { try { r.releaseLock(); } catch (_) { } }
        if (this.closing) break;
      }
    }
    feed(s) {
      for (const ch of s) {
        if (ch === '\n') { const l = this.buf.trim(); this.buf = ''; if (l) this.lineIn(l); }
        else if (ch !== '\r') { this.buf += ch; if (this.buf.length > 300) this.buf = ''; }
      }
    }
    lineIn(l) {
      if (/^HELLO ME2110-TRAINER/.test(l)) { const first = this.state !== 'ready'; this.hello = l; this.set('ready'); if (!first) this.on.status('ready', 'restarted'); }
      this.on.line(l);
    }
    async send(cmd) {
      if (this.fakeSend) { this.fakeSend(cmd); return; }
      if (!this.port || !this.port.writable) return;
      let w = null;
      try { w = this.port.writable.getWriter(); await w.write(new TextEncoder().encode(cmd + '\n')); } catch (_) { }
      finally { if (w) try { w.releaseLock(); } catch (_) { } }
    }
    async disconnect() {
      clearInterval(this.hb);
      try { await this.send('MODE IDLE'); } catch (_) { }
      this.closing = true;
      try { await this.port.close(); } catch (_) { }
      this.set('idle');
    }
  }
  // A link with a JavaScript stand-in for the Teensy: handler(cmd, reply) answers each command.
  TrainerLink.fake = function (on, handler) {
    const L = new TrainerLink(on);
    L.fakeSend = cmd => handler(cmd, line => L.lineIn(line));
    L.connect = async () => { L.set('waiting'); L.hb = setInterval(() => L.send(L.state === 'ready' ? 'HB' : '?'), 200); };
    L.disconnect = async () => { clearInterval(L.hb); L.set('idle'); };
    return L;
  };
  window.TrainerLink = TrainerLink;
})();
