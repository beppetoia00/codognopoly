/* CODOGNOPOLY — utilità condivise tra TV e telefono */
(function (root) {
  const D = root.CDATA;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Math.round(n).toLocaleString('it-IT');
  // Grafiche illustrate (img/manifest.js): dove un'immagine manca resta l'emoji.
  const IMG = Object.assign({ cell: {}, tok: [], char: {}, cardCell: {}, back: {} }, root.CIMG || {});
  const pic = (src, cls) => `<img class="${cls}" src="${src}" alt="" draggable="false" decoding="sync">`;
  const M = (n) => `<span class="mon">${fmt(n)}${IMG.coin ? pic(IMG.coin, 'rn rni') : '<i class="rn"></i>'}</span>`;
  function pubId(k) { let h = 5381; for (let i = 0; i < k.length; i++) h = ((h << 5) + h + k.charCodeAt(i)) >>> 0; return h.toString(36); }
  const rid = (n) => { const c = 'abcdefghijkmnpqrstuvwxyz23456789'; let s = ''; for (let i = 0; i < n; i++) s += c[Math.floor(Math.random() * c.length)]; return s; };
  const $ = (q, el) => (el || document).querySelector(q);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- dado 3D ---------- */
  const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  const ROT = { 1: [0, 0], 2: [90, 0], 3: [0, -90], 4: [0, 90], 5: [-90, 0], 6: [0, 180] };
  function makeDie() {
    const w = document.createElement('div'); w.className = 'die';
    let h = '<div class="cube">';
    for (let f = 1; f <= 6; f++) { h += `<div class="face f${f}">`; for (let i = 1; i <= 9; i++) h += `<i class="${PIPS[f].includes(i) ? 'pip' : ''}"></i>`; h += '</div>'; }
    w.innerHTML = h + '</div>'; w._k = 0; w._v = 1;
    return w;
  }
  function setDie(w, v, animate) {
    if (!v) return;
    const cube = w.firstChild, r = ROT[v];
    if (animate) { w._k += 2 + Math.floor(Math.random() * 2); cube.style.transition = 'transform 1.5s cubic-bezier(.2,.9,.3,1)'; w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake'); }
    else cube.style.transition = 'none';
    w._v = v;
    cube.style.transform = `rotateX(${r[0] + 360 * w._k}deg) rotateY(${r[1] + 360 * w._k}deg)`;
  }

  /* ---------- suoni e musica sintetizzati (niente file audio) ---------- */
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ok */ } } };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const Snd = {
    ctx: null, on: store.get('cdp_sfx', '1') === '1', musOn: store.get('cdp_mus', '1') === '1', vol: +store.get('cdp_vol', '0.8'),
    master: null, sfx: null, mus: null, _mt: 0, _bar: 0, _next: 0,
    init() {
      try {
        if (!this.ctx) {
          const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
          const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(c.destination);
          this.master = c.createGain(); this.master.gain.value = this.vol; this.master.connect(comp);
          this.sfx = c.createGain(); this.sfx.gain.value = this.on ? 1 : 0; this.sfx.connect(this.master);
          this.mus = c.createGain(); this.mus.gain.value = 0; this.mus.connect(this.master);
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
      } catch (e) { /* niente audio */ }
      return this.ready();
    },
    ready() { return !!this.ctx && this.ctx.state === 'running'; },
    setVol(v) { this.vol = Math.max(0, Math.min(1, v)); store.set('cdp_vol', String(this.vol)); if (this.master) this.master.gain.value = this.vol; },
    setSfx(on) { this.on = !!on; store.set('cdp_sfx', on ? '1' : '0'); if (this.sfx) this.sfx.gain.value = on ? 1 : 0; },
    setMusic(on) { this.musOn = !!on; store.set('cdp_mus', on ? '1' : '0'); if (on && this._want) this.musicStart(); else this._musicHalt(); },
    tone(f, t0, d, type, vol, f2, out) {
      if (!this.ctx || (!this.on && !out)) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || 0.15, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g); g.connect(out || this.sfx); o.start(t); o.stop(t + d + 0.03);
    },
    noise(t0, d, vol, freq, f2, q) {
      if (!this.ctx || !this.on) return; const c = this.ctx, n = Math.max(1, Math.floor(c.sampleRate * d)), b = c.createBuffer(1, n, c.sampleRate), ch = b.getChannelData(0);
      for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), t = c.currentTime + t0; f.type = 'bandpass'; f.Q.value = q || 1; f.frequency.setValueAtTime(freq || 1800, t);
      if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + d);
      s.buffer = b; g.gain.value = vol || 0.2; s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t);
    },
    /* dadi: rimbalzi che rallentano, poi i due colpi sul tavolo */
    dice() { let t = 0; for (let i = 0; i < 11; i++) { this.noise(t, 0.05, 0.3, 1500 + Math.random() * 1800, 0, 3); this.tone(700 + Math.random() * 500, t, 0.04, 'triangle', 0.07, 260); t += 0.07 + i * 0.012; }
      this.tone(170, 1.22, 0.12, 'sine', 0.3, 70); this.noise(1.22, 0.07, 0.4, 900); this.tone(150, 1.36, 0.12, 'sine', 0.25, 60); this.noise(1.36, 0.06, 0.3, 700); },
    step(i) { const k = (i || 0) % 12; this.tone(440 * Math.pow(2, k / 12), 0, 0.09, 'triangle', 0.13, 660 * Math.pow(2, k / 12)); this.noise(0, 0.03, 0.12, 2400); },
    land() { this.tone(180, 0, 0.18, 'sine', 0.3, 60); this.noise(0, 0.1, 0.25, 500); },
    coin() { this.tone(1319, 0, 0.1, 'square', 0.05); this.tone(1976, 0.07, 0.4, 'square', 0.05); this.tone(2637, 0.07, 0.3, 'sine', 0.04); },
    register() { this.noise(0, 0.08, 0.3, 3000); this.noise(0.1, 0.08, 0.3, 2200); this.tone(2093, 0.22, 0.6, 'sine', 0.12); this.tone(3136, 0.22, 0.5, 'sine', 0.05); this.coin(); },
    bad() { [311, 294, 277, 196].forEach((f, i) => this.tone(f, i * 0.2, i === 3 ? 0.6 : 0.19, 'sawtooth', 0.07, i === 3 ? 150 : f * 0.97)); },
    card() { this.noise(0, 0.4, 0.2, 500, 3500, 2); this.tone(659, 0.35, 0.25, 'sine', 0.1); this.tone(622, 0.55, 0.6, 'sine', 0.1); },
    mystic() { [72, 76, 79, 84, 88, 91].forEach((m, i) => this.tone(mtof(m), i * 0.09, 0.9, 'sine', 0.07)); },
    bell(t) { [[110, 0.5], [220, 0.35], [277, 0.16], [330, 0.1], [554, 0.05]].forEach(([f, v]) => this.tone(f, t || 0, 2.2, 'sine', v * 0.4)); this.noise(t || 0, 0.05, 0.2, 900); },
    bleep(t, d) { this.tone(1000, t || 0, d || 0.3, 'sine', 0.13, 1000); },
    king() { [60, 64, 67, 72].forEach((m, i) => this.tone(mtof(m), i * 0.14, i === 3 ? 0.7 : 0.16, 'square', 0.05)); },
    jail() { for (let i = 0; i < 4; i++) this.tone(i % 2 ? 580 : 760, i * 0.22, 0.22, 'square', 0.06); this.tone(90, 0.95, 0.5, 'square', 0.14, 50); this.noise(0.95, 0.35, 0.4, 2600, 400, 4); },
    hammer(t) { this.noise(t || 0, 0.05, 0.5, 700); this.tone(210, t || 0, 0.09, 'square', 0.12, 120); this.tone(1800, t || 0, 0.05, 'triangle', 0.05); },
    saw(t, d) { const n = Math.floor((d || 0.5) / 0.11); for (let i = 0; i < n; i++) this.noise((t || 0) + i * 0.11, 0.1, 0.16, i % 2 ? 2400 : 1500, i % 2 ? 1500 : 2400, 6); },
    creak(t, d) { this.tone(95, t || 0, d || 0.6, 'sawtooth', 0.045, 150); },
    thud(t) { this.tone(120, t || 0, 0.3, 'sine', 0.4, 40); this.noise(t || 0, 0.22, 0.3, 300); },
    ding(t) { this.tone(1568, t || 0, 0.7, 'sine', 0.12); this.tone(2349, t || 0, 0.5, 'sine', 0.05); },
    rumble(t, d) { this.noise(t || 0, d || 1, 0.55, 90, 60, 0.7); this.tone(48, t || 0, d || 1, 'sawtooth', 0.12, 38); },
    sting(t) { [45, 52, 57, 60].forEach((m) => this.tone(mtof(m), t || 0, 1.3, 'sawtooth', 0.06)); },
    crash(t) { this.noise(t || 0, 0.7, 0.55, 2500, 200, 0.8); this.tone(200, t || 0, 0.5, 'square', 0.12, 40); },
    build() { this.hammer(0); this.hammer(0.18); this.hammer(0.36); },
    gavel() { this.tone(330, 0, 0.08, 'square', 0.14, 200); this.noise(0, 0.05, 0.4, 1200); this.tone(330, 0.2, 0.1, 'square', 0.16, 180); this.noise(0.2, 0.06, 0.45, 1200); },
    bid() { this.tone(988, 0, 0.07, 'square', 0.05); this.tone(1319, 0.06, 0.1, 'square', 0.05); },
    turn() { this.tone(659, 0, 0.14, 'sine', 0.1); this.tone(988, 0.11, 0.26, 'sine', 0.1); },
    join() { this.tone(523, 0, 0.1, 'triangle', 0.12); this.tone(784, 0.09, 0.1, 'triangle', 0.12); this.tone(1047, 0.18, 0.25, 'triangle', 0.12); },
    blow() { this.noise(0, 1.7, 0.4, 500, 2600, 1.5); this.noise(0.2, 1.4, 0.2, 1200, 4000, 3); },
    win() { [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.15, i === 7 ? 0.9 : 0.2, 'square', 0.07)); [262, 330, 392].forEach((f) => this.tone(f, 1.05, 0.9, 'sawtooth', 0.04)); },
    /* marcia funebre (Chopin, 1839): si♭ si♭ si♭ si♭ | re♭ do do si♭ */
    doom() { [[58, 0, 0.7], [58, 0.75, 0.5], [58, 1.3, 0.2], [58, 1.5, 0.7], [61, 2.25, 0.5], [60, 2.8, 0.2]].forEach(([m, t, d]) => { this.tone(mtof(m - 12), t, d, 'sawtooth', 0.09); this.tone(mtof(m), t, d, 'square', 0.04); }); },

    /* ---------- musica di sottofondo: valzer macabro da carillon, in la minore ---------- */
    BPM: 132,
    CH: { Am: [45, [57, 60, 64]], Dm: [50, [57, 62, 65]], E7: [40, [56, 59, 62]], F: [41, [57, 60, 65]], C: [48, [55, 60, 64]] },
    SONG: [
      ['Am', [[0, 69, 1], [1, 72, 1], [2, 76, 1]]], ['Am', [[0, 81, 3]]], ['Dm', [[0, 77, 1], [1, 76, 1], [2, 74, 1]]], ['Dm', [[0, 77, 2], [2, 74, 1]]],
      ['E7', [[0, 76, 1], [1, 80, 1], [2, 83, 1]]], ['E7', [[0, 83, 2], [2, 80, 1]]], ['Am', [[0, 81, 1], [1, 76, 1], [2, 72, 1]]], ['Am', [[0, 69, 3]]],
      ['Am', [[0, 72, 1], [1, 76, 1], [2, 81, 1]]], ['Am', [[0, 84, 2], [2, 83, 1]]], ['Dm', [[0, 81, 1], [1, 77, 1], [2, 74, 1]]], ['Dm', [[0, 77, 3]]],
      ['E7', [[0, 76, 1], [1, 77, 1], [2, 76, 1]]], ['E7', [[0, 74, 1], [1, 76, 1], [2, 68, 1]]], ['Am', [[0, 69, 2], [2, 76, 1]]], ['E7', [[0, 76, 1], [1, 75, 1], [2, 76, 1]]],
      ['F', [[0, 77, 2], [2, 81, 1]]], ['F', [[0, 84, 2], [2, 81, 1]]], ['C', [[0, 79, 2], [2, 76, 1]]], ['C', [[0, 72, 3]]],
      ['Dm', [[0, 74, 1], [1, 77, 1], [2, 81, 1]]], ['Dm', [[0, 79, 1], [1, 77, 1], [2, 74, 1]]], ['E7', [[0, 76, 2], [2, 80, 1]]], ['E7', [[0, 83, 3]]],
      ['F', [[0, 81, 1], [1, 77, 1], [2, 81, 1]]], ['F', [[0, 84, 2], [2, 81, 1]]], ['C', [[0, 79, 1], [1, 76, 1], [2, 79, 1]]], ['C', [[0, 84, 2], [2, 79, 1]]],
      ['Dm', [[0, 77, 1], [1, 76, 1], [2, 74, 1]]], ['E7', [[0, 76, 1], [1, 80, 1], [2, 83, 1]]], ['Am', [[0, 81, 2], [2, 76, 1]]], ['Am', [[0, 69, 3]]],
    ],
    _mnote(m, t, d, type, vol) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(mtof(m), t);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
      o.connect(g); g.connect(this.mus); o.start(t); o.stop(t + d + 0.05);
    },
    _schedBar(i, t) {
      const beat = 60 / this.BPM, [chn, mel] = this.SONG[i % this.SONG.length], [root, tri] = this.CH[chn];
      this._mnote(root, t, beat * 1.6, 'triangle', 0.3); this._mnote(root - 12, t, beat * 1.2, 'sine', 0.2);
      [1, 2].forEach((b) => tri.forEach((m) => this._mnote(m, t + b * beat, beat * 0.42, 'triangle', 0.055)));
      mel.forEach(([b, m, l]) => { const tt = t + b * beat, dd = Math.max(0.9, l * beat * 1.5); this._mnote(m, tt, dd, 'sine', 0.16); this._mnote(m + 12, tt, dd * 0.5, 'sine', 0.045); this._mnote(m + 19, tt, 0.12, 'sine', 0.02); });
    },
    musicStart() {
      this._want = true; if (!this.musOn || !this.ready() || this._mt) return;
      const c = this.ctx, bar = 3 * 60 / this.BPM; this._next = c.currentTime + 0.15;
      this.mus.gain.cancelScheduledValues(c.currentTime); this.mus.gain.setValueAtTime(0.0001, c.currentTime); this.mus.gain.linearRampToValueAtTime(0.5, c.currentTime + 1.2);
      const pump = () => { if (!this.ctx) return; if (this._next < c.currentTime) this._next = c.currentTime + 0.1; while (this._next < c.currentTime + 1.6) { this._schedBar(this._bar++, this._next); this._next += bar; } };
      pump(); this._mt = setInterval(pump, 200);
    },
    _musicHalt() { if (this._mt) { clearInterval(this._mt); this._mt = 0; } if (this.mus && this.ctx) { const t = this.ctx.currentTime; this.mus.gain.cancelScheduledValues(t); this.mus.gain.setValueAtTime(this.mus.gain.value, t); this.mus.gain.linearRampToValueAtTime(0.0001, t + 0.25); } },
    musicStop() { this._want = false; this._musicHalt(); },
    /* abbassa la musica per un momento (carte, grandi annunci) */
    duck(ms) { if (!this.mus || !this._mt) return; const t = this.ctx.currentTime, g = this.mus.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.14, t + 0.15); g.setValueAtTime(0.14, t + ms / 1000); g.linearRampToValueAtTime(0.5, t + ms / 1000 + 0.6); },
  };

  function wakeLock() {
    if (window.parent !== window) return; // dentro l'anteprima non serve
    const req = () => { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); } catch (e) { /* non supportato */ } };
    req(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') req(); });
  }
  // Attenzione: può essere HTML (immagine della pedina), va messo con innerHTML.
  const tokE = (i) => IMG.tok[i] ? pic(IMG.tok[i], 'tki') : (D.tokens[i] ? D.tokens[i].e : '❓');
  /* La voce: un annunciatore legge in italiano con la sintesi vocale del browser. Senza una voce italiana sul dispositivo, tace. */
  const Voice = {
    on: store.get('cdp_voice', '1') === '1', _emo: null,
    ok() { return typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined'; },
    // undefined = elenco delle voci non ancora pronto (si prova lo stesso, in italiano); null = nessuna voce italiana
    pick() {
      const all = speechSynthesis.getVoices(); if (!all.length) return undefined;
      const it = all.filter((v) => /^it([-_]|$)/i.test(v.lang || '')); if (!it.length) return null;
      const pref = ['google', 'isabella', 'elsa', 'diego', 'alice', 'federica', 'luca', 'cosimo'], rank = (v) => { const k = pref.findIndex((n) => v.name.toLowerCase().includes(n)); return k < 0 ? 99 : k; };
      return it.sort((a, b) => rank(a) - rank(b))[0];
    },
    has() { return this.ok() && this.pick() !== null; },
    setOn(on) { this.on = !!on; store.set('cdp_voice', on ? '1' : '0'); if (!on && this.ok()) speechSynthesis.cancel(); },
    clean(t) {
      if (this._emo == null) { try { this._emo = new RegExp('[\\p{Extended_Pictographic}\\uFE0F\\u200D]', 'gu'); } catch (e) { this._emo = false; } }
      let s = String(t).replace(/<[^>]+>/g, ' '); if (this._emo) s = s.replace(this._emo, ' ');
      return s.replace(/[«»"*_]/g, ' ').replace(/−/g, ' meno ').replace(/\s+/g, ' ').trim();
    },
    // o.pri: interrompe quello che si sta dicendo; senza, la frase si accoda (al massimo una in attesa, le altre si perdono)
    say(text, o) {
      o = o || {}; if (!this.on || !this.ok() || !Snd.ready()) return false;
      try {
        const ss = speechSynthesis, v = this.pick(); if (v === null) return false;
        if (o.pri) ss.cancel(); else if (ss.speaking && ss.pending) return false;
        const parts = (Array.isArray(text) ? text : [text]).map((x) => typeof x === 'string' ? { x } : x); let len = 0;
        parts.forEach((part) => {
          const x = this.clean(part.x); if (!x) return; const u = new SpeechSynthesisUtterance(x); len += x.length;
          u.lang = 'it-IT'; if (v) u.voice = v; u.rate = part.rate || o.rate || 1.08; u.pitch = part.pitch || o.pitch || 1; u.volume = Math.max(0.05, Math.min(1, Snd.vol * 1.2));
          ss.speak(u);
        });
        if (ss.paused) ss.resume(); if (len) Snd.duck(500 + len * 62);
        return len > 0;
      } catch (e) { return false; }
    },
  };
  const cardText = (deck, i) => D.cards[deck][i].x;
  const deckName = (deck) => deck === 'imp' ? 'IMPREVISTO' : 'VOCI DI PAESE';
  const spIcon = (sp) => sp.e || ({ super: '🛒', bar: '🍷', card: sp.deck === 'imp' ? '💥' : '🗣️' }[sp.t] || '');
  const houseStr = (h) => h >= 5 ? (IMG.eco ? pic(IMG.eco, 'hsi') : '🏭') : (IMG.house ? pic(IMG.house, 'hsi') : '🏠').repeat(h);

  root.CU = { esc, fmt, M, pubId, rid, $, sleep, makeDie, setDie, Snd, Voice, wakeLock, tokE, IMG, pic, cardText, deckName, spIcon, houseStr };
})(window);
