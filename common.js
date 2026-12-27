/* CODOGNOPOLY — utilità condivise tra TV e telefono */
(function (root) {
  const D = root.CDATA;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Math.round(n).toLocaleString('it-IT');
  const M = (n) => `<span class="mon">${fmt(n)}<i class="rn"></i></span>`;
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

  /* ---------- suoni sintetizzati (niente file audio) ---------- */
  const Snd = {
    ctx: null, on: true,
    init() { try { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) { /* niente audio */ } },
    tone(f, t0, d, type, vol, f2) {
      if (!this.ctx || !this.on) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02);
    },
    noise(t0, d, vol, freq) {
      if (!this.ctx || !this.on) return; const c = this.ctx, n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), ch = b.getChannelData(0);
      for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1800;
      s.buffer = b; g.gain.value = vol || 0.2; s.connect(f); f.connect(g); g.connect(c.destination); s.start(c.currentTime + t0);
    },
    dice() { for (let i = 0; i < 9; i++) this.noise(i * 0.13 + Math.random() * 0.04, 0.06, 0.25, 1200 + Math.random() * 1500); },
    step() { this.tone(520, 0, 0.07, 'triangle', 0.12, 700); },
    coin() { this.tone(1320, 0, 0.09, 'square', 0.06); this.tone(1760, 0.08, 0.25, 'square', 0.06); },
    bad() { this.tone(300, 0, 0.5, 'sawtooth', 0.1, 70); },
    card() { this.noise(0, 0.35, 0.18, 600); this.tone(880, 0.3, 0.2, 'sine', 0.1); },
    jail() { this.tone(110, 0, 0.35, 'square', 0.12); this.tone(82, 0.35, 0.7, 'square', 0.12); this.noise(1.0, 0.2, 0.3, 300); },
    build() { for (let i = 0; i < 3; i++) { this.noise(i * 0.18, 0.05, 0.4, 500); this.tone(160, i * 0.18, 0.08, 'square', 0.1); } },
    turn() { this.tone(660, 0, 0.12, 'sine', 0.1); this.tone(990, 0.1, 0.2, 'sine', 0.1); },
    blow() { this.noise(0, 1.6, 0.35, 900); },
    win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, i * 0.16, 0.3, 'square', 0.08)); },
    doom() { [392, 370, 349, 262].forEach((f, i) => this.tone(f, i * 0.4, 0.5, 'sawtooth', 0.09)); },
  };

  function wakeLock() {
    if (window.parent !== window) return; // dentro l'anteprima non serve
    const req = () => { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); } catch (e) { /* non supportato */ } };
    req(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') req(); });
  }
  const tokE = (i) => D.tokens[i] ? D.tokens[i].e : '❓';
  const cardText = (deck, i) => D.cards[deck][i].x;
  const deckName = (deck) => deck === 'imp' ? 'IMPREVISTO' : 'VOCI DI PAESE';
  const spIcon = (sp) => sp.e || ({ super: '🛒', bar: '🍷', card: sp.deck === 'imp' ? '💥' : '🗣️' }[sp.t] || '');
  const houseStr = (h) => h >= 5 ? '🏭' : '🏠'.repeat(h);

  root.CU = { esc, fmt, M, pubId, rid, $, sleep, makeDie, setDie, Snd, wakeLock, tokE, cardText, deckName, spIcon, houseStr };
})(window);
