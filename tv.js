/* CODOGNOPOLY — schermo TV: tabellone, animazioni e arbitro della partita. */
(function () {
  const D = CDATA, E = CENGINE, U = CU, $ = U.$, Snd = U.Snd;
  const qs = new URLSearchParams(location.search);
  const SAVE = 'cdp_host';
  let S = null, keys = {}, room = '', net = null, busyUntil = 0, pubSeq = 0, lastFx = 0;
  const aids = new Set();
  let shownPos = [], shownCash = [], fxQ = [], fxRunning = false, cells = [], dice = [], shownH = {}, lastBid = -1;

  /* ---------- geometria ---------- */
  function cellRC(i) { if (i <= 10) return [11, 11 - i]; if (i <= 20) return [11 - (i - 10), 1]; if (i <= 30) return [1, 1 + (i - 20)]; return [1 + (i - 30), 11]; }
  const sideOf = (i) => (i % 10 === 0 ? 'corner' : i < 10 ? 'sb' : i < 20 ? 'sl' : i < 30 ? 'st' : 'sr');
  let xyCache = null;
  function cellXY(i) {
    if (!xyCache) { const br = $('#board').getBoundingClientRect(); xyCache = cells.map((c) => { const r = c.getBoundingClientRect(); return [(r.left + r.width / 2 - br.left) / br.width * 100, (r.top + r.height / 2 - br.top) / br.height * 100]; }); }
    return xyCache[i];
  }
  window.addEventListener('resize', () => { xyCache = null; if (S) placeTokens(); });
  // Posti per più pedine sulla stessa casella (fino a 8), in unità del tabellone (em) dal centro della casella.
  const SLOTS = {
    corner: [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6], [-7.6, -2.6], [7.6, -2.6], [-7.6, 2.6], [7.6, 2.6]],
    tall: [[-2.1, -1.2], [2.1, -1.2], [-2.1, 3.3], [2.1, 3.3], [-6, -1.2], [6, -1.2], [-6, 3.3], [6, 3.3]],
    wide: [[-2.3, -1.9], [2.3, -1.9], [-2.3, 1.9], [2.3, 1.9], [-6.9, -1.9], [6.9, -1.9], [-6.9, 1.9], [6.9, 1.9]],
  };
  const slotsFor = (pos) => { const sd = sideOf(pos); return sd === 'corner' ? SLOTS.corner : (sd === 'sb' || sd === 'st' ? SLOTS.tall : SLOTS.wide); };

  function buildBoard() {
    const board = $('#board');
    D.spaces.forEach((sp, i) => {
      const [r, c] = cellRC(i), el = document.createElement('div');
      el.style.gridRow = r; el.style.gridColumn = c;
      const tail = '<div class="ow"></div><div class="owTok"></div>';
      if (sp.t === 'street') {
        el.className = 'cell street';
        el.innerHTML = `<div class="band" style="background:${D.groups[sp.g].c}"><span class="hs"></span></div><div class="bd"><div class="nm">${U.esc(sp.n)}</div><div class="pr">${U.M(sp.price)}</div></div>${tail}`;
      } else if (sp.t === 'super' || sp.t === 'bar') {
        el.className = 'cell sp ' + sp.t;
        el.innerHTML = `<div class="bd"><div class="ic">${U.spIcon(sp)}</div><div class="nm">${U.esc(sp.n)}</div><div class="pr">${U.M(sp.price)}</div></div>${tail}`;
      } else if (sp.t === 'card') {
        el.className = 'cell card ' + sp.deck;
        el.innerHTML = `<div class="bd"><div class="ic">${U.spIcon(sp)}</div><div class="nm">${U.esc(sp.n)}</div></div>`;
      } else if (sp.t === 'tax') {
        el.className = 'cell tax';
        el.innerHTML = `<div class="bd"><div class="ic">${sp.e}</div><div class="nm">${U.esc(sp.n)}</div><div class="pr">−${U.M(sp.amt)}</div></div>`;
      } else {
        el.className = 'cell';
        el.innerHTML = `<div class="bd"><div class="ic">${sp.e}</div><div class="nm">${U.esc(sp.n)}</div>${i === 0 ? `<div class="pr">+${U.M(D.SALARY)}</div>` : ''}</div>`;
      }
      el.classList.add(sideOf(i)); if (el.querySelector('.ic')) el.classList.add('hasIc');
      board.appendChild(el); cells[i] = el;
    });
    const db = $('#diceBox'); dice = [U.makeDie(), U.makeDie()]; dice.forEach((d) => db.insertBefore(d, $('#diceSum'))); U.setDie(dice[0], 6); U.setDie(dice[1], 6);
    if (D.LOGO) { const img = new Image(); img.onload = () => { const l = $('#logo'); l.innerHTML = ''; l.appendChild(img); }; img.src = D.LOGO; }
  }

  /* ---------- rendering ---------- */
  function renderBoard() {
    D.spaces.forEach((sp, i) => {
      if (!E.isProp(i)) return;
      const el = cells[i], o = S.own[i];
      el.classList.toggle('owned', !!o); el.classList.toggle('mort', !!(o && o.m));
      if (o) { const pl = S.players[o.o]; el.style.setProperty('--oc', pl.color); el.querySelector('.ow').style.background = pl.color; el.querySelector('.owTok').textContent = U.tokE(pl.tok); }
      else { el.querySelector('.ow').style.background = 'transparent'; el.querySelector('.owTok').textContent = ''; }
      const hs = el.querySelector('.hs'); if (hs) { const h = shownH[i] != null ? shownH[i] : (o ? o.h : 0); if (hs.dataset.h !== String(h)) { hs.dataset.h = h; hs.innerHTML = h >= 5 ? '<i>🏭</i>' : '<i>🏠</i>'.repeat(h); } }
    });
    $('#pot').innerHTML = U.M(S.pot);
  }
  function chipsFor(p) {
    let h = '';
    D.spaces.forEach((sp, i) => { const o = S.own[i]; if (!o || o.o !== p) return;
      const c = sp.t === 'street' ? D.groups[sp.g].c : (sp.t === 'super' ? '#e0e0e0' : '#90caf9');
      h += `<span class="chip${o.m ? ' m' : ''}" style="background:${c}">${sp.t === 'street' ? (o.h >= 5 ? 'E' : (o.h || '')) : (sp.t === 'super' ? 'S' : 'B')}</span>`; });
    return h;
  }
  function renderPlayers() {
    const box = $('#players'); box.classList.toggle('many', S.players.length > 6);
    box.innerHTML = S.players.map((pl, i) => `<div class="pc${i === S.turn && S.phase === 'play' ? ' cur' : ''}${pl.out ? ' out' : ''}" data-p="${i}" style="--pc:${pl.color}">
      <div class="r1"><span class="tk">${pl.out ? '⚰️' : U.tokE(pl.tok)}</span><span class="nmn">${U.esc(pl.name)}</span><span class="cash">${pl.out ? 'FALLITO' : U.M(shownCash[i] != null ? shownCash[i] : pl.cash)}</span></div>
      <div class="r2">${chipsFor(i)}${pl.jail ? '<span class="bdg">🚧 Zona Rossa</span>' : ''}${pl.jailCards ? `<span class="bdg">📄×${pl.jailCards}</span>` : ''}</div></div>`).join('');
  }
  function setCash(c) {
    if (!c) return;
    c.forEach((v, i) => {
      const old = shownCash[i]; shownCash[i] = v;
      if (old != null && old !== v) {
        const pc = document.querySelector(`.pc[data-p="${i}"]`); if (!pc) return;
        const ce = pc.querySelector('.cash'); if (ce && !S.players[i].out) ce.innerHTML = U.M(v);
        const d = document.createElement('div'); d.className = 'delta ' + (v > old ? 'pos' : 'neg'); d.innerHTML = (v > old ? '+' : '−') + U.fmt(Math.abs(v - old)); pc.appendChild(d); setTimeout(() => d.remove(), 1500);
      }
    });
  }
  function placeTokens(flyP) {
    const layer = $('#tokens'), per = {};
    S.players.forEach((pl, i) => {
      let el = layer.querySelector(`[data-p="${i}"]`);
      if (!el) { el = document.createElement('div'); el.className = 'tok'; el.dataset.p = i; el.innerHTML = '<div class="tIn"></div>'; layer.appendChild(el); }
      el.style.setProperty('--pc', pl.color); el.firstChild.textContent = U.tokE(pl.tok);
      const pos = shownPos[i] != null ? shownPos[i] : pl.pos; (per[pos] = per[pos] || []).push(i);
      el.classList.toggle('out', !!pl.out); el.classList.toggle('jailed', pl.jail > 0 && pos === D.JAIL && !fxRunning);
      el.classList.toggle('cur', i === S.turn && S.phase === 'play' && !fxRunning);
      el.classList.toggle('fly', Array.isArray(flyP) ? flyP.includes(i) : flyP === i);
    });
    layer.querySelectorAll('.tok').forEach((el) => { if (+el.dataset.p >= S.players.length) el.remove(); });
    for (const pos in per) per[pos].forEach((i, k) => {
      const [x, y] = cellXY(+pos), sl = slotsFor(+pos), o = per[pos].length === 1 ? [0, 0.5] : sl[k % sl.length];
      const el = layer.querySelector(`[data-p="${i}"]`); el.style.left = `calc(${x.toFixed(3)}% + ${o[0]}em)`; el.style.top = `calc(${y.toFixed(3)}% + ${o[1]}em)`;
    });
  }
  function whoTag(i) { const pl = S.players[i]; return `<span class="who" style="background:${pl.color}">${U.tokE(pl.tok)} ${U.esc(pl.name)}</span>`; }
  function renderStatus() {
    const st = $('#status'), au = $('#auction');
    au.classList.add('hidden');
    if (S.phase !== 'play') { st.innerHTML = ''; return; }
    const sub = S.sub, cur = S.players[S.turn];
    let t = '';
    if (sub === 'roll') t = `Tocca a ${whoTag(S.turn)}<small>${cur.jail ? 'È in Zona Rossa: doppio, multa o autocertificazione' : (S.again ? 'Doppio! Rilancia i dadi dal telefono' : 'Lancia i dadi dal telefono')}</small>`;
    else if (sub === 'buy') t = `${whoTag(S.turn)} è su <b>${U.esc(D.spaces[cur.pos].n)}</b><small>Compra per ${U.fmt(D.spaces[cur.pos].price)} reni o manda all'asta?</small>`;
    else if (sub === 'end') t = `${whoTag(S.turn)} sta facendo i conti<small>Può costruire, scambiare o passare il turno</small>`;
    else if (sub === 'debt' && S.debt) t = `${whoTag(S.debt.p)} deve ${U.M(S.debt.amt)}<small>Vende, ipoteca… o fallisce</small>`;
    else if (sub === 'auction' && S.auction) {
      const a = S.auction, sp = D.spaces[a.pos];
      t = ''; au.classList.remove('hidden'); if (a.bid !== lastBid) { if (a.lead >= 0) Snd.bid(); lastBid = a.bid; }
      au.innerHTML = `<div class="aT">ASTA GIUDIZIARIA</div><div class="aP">${U.esc(sp.n)}</div><div class="aB">${a.lead >= 0 ? U.M(a.bid) : '—'}</div>
        <div style="font-size:2em;margin-bottom:.4em">${a.lead >= 0 ? 'Vince ' + whoTag(a.lead) : 'Nessuna offerta. Offrite dal telefono!'}</div><div class="bar"><i id="aBar"></i></div>`;
    }
    st.innerHTML = t;
  }
  function renderTrade() {
    const b = $('#tradeBox'), tr = S.trade;
    if (!tr || S.phase !== 'play') { b.classList.add('hidden'); return; }
    const side = (x) => [x.cash ? U.fmt(x.cash) + ' reni' : '', ...x.props.map((i) => D.spaces[i].n), x.cards ? `${x.cards} autocert.` : ''].filter(Boolean).join(', ') || 'niente';
    b.classList.remove('hidden');
    b.innerHTML = `🤝 <b>${U.esc(S.players[tr.from].name)}</b> offre <i>${U.esc(side(tr.g))}</i> a <b>${U.esc(S.players[tr.to].name)}</b> in cambio di <i>${U.esc(side(tr.r))}</i>`;
  }
  function renderLog() { $('#log').innerHTML = S.log.slice(-7).map((l) => `<div>${U.esc(l)}</div>`).join(''); }
  function renderLobby() {
    const lob = $('#lobby');
    lob.classList.toggle('hidden', S.phase !== 'lobby');
    $('#lobPlayers').innerHTML = S.players.map((pl) => `<div class="lp" style="--pc:${pl.color}"><span>${U.tokE(pl.tok)}</span>${U.esc(pl.name)}</div>`).join('');
    $('#lobPlayers').classList.toggle('many', S.players.length > 6);
    const b = $('#bStart'); b.disabled = S.players.length < 2;
    b.textContent = S.players.length < 2 ? (S.players.length ? 'SERVE ALMENO UN ALTRO GIOCATORE' : 'IN ATTESA DI GIOCATORI…') : `INIZIA LA PARTITA (${S.players.length} giocatori)`;
  }
  function renderWinner() {
    const w = $('#winner'); if (S.phase !== 'over') { w.classList.add('hidden'); return; }
    const rank = S.players.map((pl, i) => ({ pl, w: pl.out ? -1 : E.netWorth(S, i) })).sort((a, b) => b.w - a.w);
    const win = S.winner >= 0 ? S.players[S.winner] : null;
    $('#winIn').innerHTML = `<div class="wt">IL PADRONE DI CODOGNO È</div><div class="wn creep">${win ? U.tokE(win.tok) + ' ' + U.esc(win.name) : 'Nessuno'}</div>`
      + rank.map((r, k) => `<div class="wr">${k + 1}. ${U.tokE(r.pl.tok)} ${U.esc(r.pl.name)} — ${r.w < 0 ? 'fallito ⚰️' : U.M(r.w)}</div>`).join('');
    w.classList.remove('hidden');
  }
  function renderAll() {
    shownPos = S.players.map((p) => p.pos); shownCash = S.players.map((p) => p.cash); shownH = {};
    renderBoard(); renderPlayers(); placeTokens(); renderStatus(); renderTrade(); renderLog(); renderLobby(); renderWinner();
    if (S.dice[0] && !fxRunning) { U.setDie(dice[0], S.dice[0]); U.setDie(dice[1], S.dice[1]); }
  }

  /* ---------- effetti ---------- */
  let banT = 0;
  function banner(html, cls, ms) { const b = $('#banner'); b.className = 'show ' + (cls || ''); b.innerHTML = `<span>${html}</span>`; clearTimeout(banT); banT = setTimeout(() => { b.className = ''; }, ms || 1500); }
  function floatAt(pos, html, cls) { const [x, y] = cellXY(pos), f = document.createElement('div'); f.className = 'float ' + cls; f.innerHTML = html; f.style.left = x + '%'; f.style.top = y + '%'; $('#fxLayer').appendChild(f); setTimeout(() => f.remove(), 1500); }
  function leaves(pos) { const [x, y] = cellXY(pos); for (let i = 0; i < 14; i++) { const l = document.createElement('div'); l.className = 'leaf'; l.textContent = ['🍂', '🍃', '🍁', '💨'][i % 4]; l.style.left = x + '%'; l.style.top = y + '%';
    l.style.setProperty('--dx', (Math.random() * 60 - 30) + 'em'); l.style.setProperty('--dy', (Math.random() * 40 - 30) + 'em'); l.style.animationDelay = (i * 0.05) + 's'; $('#fxLayer').appendChild(l); setTimeout(() => l.remove(), 2600); } }
  function big(emoji, title, sub, ms) { const b = $('#bigFx'); b.innerHTML = `<div class="bE">${emoji}</div><div class="bT">${title}</div><div class="bS">${sub || ''}</div>`; b.classList.remove('hidden'); setTimeout(() => b.classList.add('hidden'), ms); }
  const pct = (el) => { const br = $('#board').getBoundingClientRect(), r = el.getBoundingClientRect(); return [(r.left + r.width / 2 - br.left) / br.width * 100, (r.top + r.height / 2 - br.top) / br.height * 100]; };
  function burst(x, y, items, n, spread, cls) { for (let i = 0; i < n; i++) { const l = document.createElement('div'); l.className = 'leaf ' + (cls || ''); l.textContent = items[i % items.length]; l.style.left = x + '%'; l.style.top = y + '%';
    l.style.setProperty('--dx', ((Math.random() * 2 - 1) * spread) + 'em'); l.style.setProperty('--dy', ((Math.random() * 1.4 - 1) * spread) + 'em'); l.style.animationDelay = (i * 0.03) + 's'; $('#fxLayer').appendChild(l); setTimeout(() => l.remove(), 2600); } }
  function ring(pos, color) { const [x, y] = cellXY(pos), r = document.createElement('div'); r.className = 'ring'; r.style.left = x + '%'; r.style.top = y + '%'; r.style.borderColor = color; $('#fxLayer').appendChild(r); setTimeout(() => r.remove(), 800); }
  function flyTo(fromEl, pos, emoji) { const [x0, y0] = pct(fromEl), [x1, y1] = cellXY(pos), f = document.createElement('div'); f.className = 'flyH'; f.textContent = emoji; f.style.left = x0 + '%'; f.style.top = y0 + '%'; $('#fxLayer').appendChild(f);
    void f.offsetWidth; f.style.left = x1 + '%'; f.style.top = y1 + '%'; f.style.transform = 'translate(-50%, -50%) scale(.28) rotate(360deg)'; setTimeout(() => f.remove(), 560); }
  function quake(ms) { const b = $('#board'); b.classList.add('quake'); setTimeout(() => b.classList.remove('quake'), ms); }

  /* Il cantiere: una scena grande al centro del tabellone, poi la casa vola sulla sua casella. */
  async function buildScene(f) {
    const sp = D.spaces[f.pos], g = D.groups[sp.g], before = f.up ? f.h - 1 : f.h + 1, eco = f.up && f.h === 5, site = $('#site');
    const land = () => { shownH[f.pos] = f.h; renderBoard(); const hs = cells[f.pos].querySelector('.hs'); if (hs) { hs.classList.remove('pop'); void hs.offsetWidth; hs.classList.add('pop'); } flash(f.pos); };
    const old = before >= 5 ? '<i class="h big old">🏭</i>' : '<i class="h old">🏠</i>'.repeat(before);
    const title = f.up ? (eco ? 'ECOMOSTRO IN ARRIVO' : 'CANTIERE ABUSIVO') : 'DEMOLIZIONE';
    const foot = f.up ? (eco ? 'Cinque piani, zero permessi. Il Comune finge di non vedere.' : `Casetta n. ${f.h} di 4 · il geometra è un amico`) : `Si recuperano ${g.cost / 2} reni di materiale`;
    site.innerHTML = `<div class="siteIn"><div class="siteHead" style="background:${g.c}"><small>${title}</small><b>${U.esc(sp.n)}</b></div>
      <div class="scene"><span class="crane">🏗️</span><div class="lot">${old}${f.up && !eco ? '<i class="h new">🏠<span class="hammer">🔨</span></i>' : ''}</div>${eco ? '<i class="h big ecoNew">🏭</i>' : ''}<div class="ground"></div></div>
      <div class="siteFoot">${U.esc(foot)}</div></div>`;
    site.classList.remove('hidden', 'bye'); Snd.duck(E.dur(f));
    const olds = [...site.querySelectorAll('.old')], dust = ['💨', '☁️', '🌫️'];
    if (f.up && !eco) {
      const nw = site.querySelector('.new');
      Snd.saw(0, 0.3); Snd.creak(0.3, 0.7); await U.sleep(1000);
      nw.classList.add('landed'); Snd.thud(); const [x, y] = pct(nw); burst(x, y + 2, dust, 7, 9, 'dust');
      [0.12, 0.34, 0.56].forEach((t) => { Snd.hammer(t); setTimeout(() => { const [hx, hy] = pct(nw); burst(hx + 2, hy - 2, ['✨', '⭐'], 2, 5, 'dust'); }, t * 1000); });
      await U.sleep(800); Snd.ding(); flyTo(nw, f.pos, '🏠'); nw.style.opacity = 0; site.classList.add('bye');
      await U.sleep(520); land(); Snd.coin();
    } else if (eco) {
      const en = site.querySelector('.ecoNew');
      Snd.rumble(0.1, 1.8); olds.forEach((o) => o.classList.add('shake')); quake(1900); await U.sleep(700);
      olds.forEach((o) => { const [x, y] = pct(o); burst(x, y, dust, 4, 8, 'dust'); o.classList.remove('shake'); o.classList.add('sink'); });
      await U.sleep(250); en.classList.add('rise'); Snd.sting(0.1); await U.sleep(1050);
      Snd.thud(); { const [x, y] = pct(en); burst(x + 2, y - 9, ['☁️', '💨', '☁️'], 6, 7, 'smoke'); burst(x, y + 5, dust, 8, 12, 'dust'); }
      await U.sleep(700); flyTo(en, f.pos, '🏭'); en.style.opacity = 0; site.classList.add('bye');
      await U.sleep(520); land(); Snd.crash(); quake(350);
    } else {
      const last = olds[olds.length - 1]; Snd.saw(0, 0.3); await U.sleep(380);
      if (last) { const [x, y] = pct(last); burst(x, y, ['💥', '🧱', '💨', '🧱'], 9, 10, 'dust'); last.classList.add('fall'); }
      Snd.crash(); quake(300); await U.sleep(520);
      if (before >= 5) { site.querySelector('.lot').innerHTML = '<i class="h old popIn">🏠</i>'.repeat(4); }
      await U.sleep(380); land(); site.classList.add('bye');
    }
    setTimeout(() => { if (site.classList.contains('bye')) site.classList.add('hidden'); }, 450);
  }
  function curse() { const items = ['#@%&!', '🤬', 'BIP!', '§#!!', '💢', '⚡', '@#$%', '🔔']; burst(50, 46, items, 16, 34, 'curse'); [0, 0.32, 0.64].forEach((t, i) => Snd.bleep(t, i === 2 ? 0.55 : 0.25)); quake(700); }
  function flash(pos) { const c = cells[pos]; c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); }

  async function playFx(f) {
    const d = E.dur(f), pl = S.players[f.p], nmH = pl ? `<b style="color:${pl.color}">${U.tokE(pl.tok)} ${U.esc(pl.name)}</b>` : '';
    const t0 = Date.now(), rest = () => U.sleep(Math.max(0, d - (Date.now() - t0)));
    switch (f.t) {
      case 'roll': { Snd.dice(); $('#cardBox').classList.add('hidden'); U.setDie(dice[0], f.d[0], true); U.setDie(dice[1], f.d[1], true);
        const ds = $('#diceSum'), dbl = f.d[0] === f.d[1]; ds.className = ''; ds.textContent = f.d[0] + f.d[1];
        setTimeout(() => { void ds.offsetWidth; ds.className = 'show' + (dbl ? ' dbl' : ''); if (dbl) Snd.ding(); }, 1380);
        setTimeout(() => banner(`${nmH} tira <b>${f.d[0]} + ${f.d[1]}</b>${f.d[0] === f.d[1] ? ' — DOPPIO!' : ''}`, f.d[0] === f.d[1] ? 'good' : '', 1200), 1300); break; }
      case 'move': {
        const el = document.querySelector(`.tok[data-p="${f.p}"]`), step = f.n > 0 ? 1 : -1;
        for (let k = 0; k < Math.abs(f.n); k++) {
          shownPos[f.p] = ((shownPos[f.p] + step) % D.N + D.N) % D.N; placeTokens();
          if (el) { el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); } Snd.step(k); await U.sleep(240);
        }
        shownPos[f.p] = f.to; placeTokens(); flash(f.to); ring(f.to, pl.color); Snd.land(); if (el) { el.classList.remove('hop'); el.classList.add('squash'); setTimeout(() => el.classList.remove('squash'), 400); } break;
      }
      case 'jail': Snd.jail(); Snd.duck(d); big('🚧', 'ZONA ROSSA', `${U.esc(pl.name)} è in quarantena. Senza autocertificazione.`, d - 300); await U.sleep(450); shownPos[f.p] = D.JAIL; placeTokens(f.p); break;
      case 'card': {
        Snd.card(); Snd.duck(d); const cb = $('#cardBox'), ci = cb.querySelector('.cardIn'); ci.className = 'cardIn ' + f.deck;
        cb.querySelector('.cardDeck').textContent = U.deckName(f.deck); cb.querySelector('.cardTxt').textContent = U.cardText(f.deck, f.i); cb.querySelector('.cardWho').textContent = `pescata da ${pl.name}`;
        cb.classList.remove('hidden'); void ci.offsetWidth;
        if (f.a === 'blow') setTimeout(() => { Snd.blow(); leaves(shownPos[f.p]); }, 1600);
        if (f.a === 'curse') setTimeout(curse, 1500);
        if (f.a === 'king') setTimeout(() => { Snd.king(); floatAt(D.POT, '👑', 'pos'); flash(D.POT); }, 1600);
        await rest(); cb.classList.add('hidden'); break;
      }
      case 'rent': { const to = S.players[f.to]; Snd.bad(); setTimeout(() => Snd.coin(), 500);
        banner(`${nmH} paga ${U.M(-f.amt)} a <b style="color:${to.color}">${U.tokE(to.tok)} ${U.esc(to.name)}</b>`, 'bad', d); floatAt(shownPos[f.p], '−' + U.fmt(-f.amt), 'neg'); break; }
      case 'cash': if (f.amt >= 0) { Snd.coin(); banner(`${nmH} incassa ${U.M(f.amt)}${f.why ? ' · ' + U.esc(f.why) : ''}`, 'good', d + 300); floatAt(shownPos[f.p], '+' + U.fmt(f.amt), 'pos'); }
        else { Snd.bad(); banner(`${nmH} paga ${U.M(-f.amt)}${f.why ? ' · ' + U.esc(f.why) : ''}`, 'bad', d + 300); floatAt(shownPos[f.p], '−' + U.fmt(-f.amt), 'neg'); } break;
      case 'pot': Snd.win(); banner(`👑 ${nmH} si prende il cappello del Re: ${U.M(f.amt)}`, 'good', d); floatAt(D.POT, '+' + U.fmt(f.amt), 'pos'); break;
      case 'swap': { const q = S.players[f.q]; Snd.blow(); quake(350); shownPos[f.p] = f.b; shownPos[f.q] = f.a; placeTokens([f.p, f.q]); setTimeout(() => { flash(f.a); flash(f.b); ring(f.a, q.color); ring(f.b, pl.color); Snd.land(); }, 900);
        banner(`🔀 ${nmH} e <b style="color:${q.color}">${U.tokE(q.tok)} ${U.esc(q.name)}</b> si scambiano di posto`, '', d); break; }
      case 'gather': { [0, 0.75, 1.5].forEach((t) => Snd.bell(t)); f.who.forEach((x) => { shownPos[x] = f.pos; }); placeTokens(f.who); setTimeout(() => { flash(f.pos); quake(400); Snd.thud(); }, 900);
        banner(`⚰️ TUTTI a <b>${U.esc(D.spaces[f.pos].n)}</b>`, 'bad', d); break; }
      case 'all': Snd.bad(); S.players.forEach((x, i) => { if (!x.out) floatAt(shownPos[i], '−' + U.fmt(f.amt), 'neg'); }); setTimeout(() => { Snd.coin(); floatAt(D.POT, '👑', 'pos'); flash(D.POT); renderBoard(); }, 700);
        banner(`💸 TUTTI pagano ${U.M(f.amt)}: finiscono nel cappello del Re`, 'bad', d); break;
      case 'jump': Snd.blow(); shownPos[f.p] = f.to; placeTokens(f.p); setTimeout(() => { flash(f.to); ring(f.to, pl.color); Snd.land(); }, 850);
        banner(`🥴 ${nmH} si risveglia a <b>${U.esc(D.spaces[f.to].n)}</b>`, '', d); break;
      case 'buy': if (f.gift) { Snd.bell(0); setTimeout(() => Snd.coin(), 500); renderBoard(); flash(f.pos); banner(`⚰️ ${nmH} eredita <b>${U.esc(D.spaces[f.pos].n)}</b>. Gratis, a parte il lutto.`, 'good', d); break; }
        if (f.auc) { Snd.gavel(); setTimeout(() => Snd.coin(), 450); } else Snd.register(); renderBoard(); flash(f.pos); banner(`${nmH} ${f.auc ? 'vince l\'asta:' : 'compra'} <b>${U.esc(D.spaces[f.pos].n)}</b> per ${U.M(f.amt)}`, 'good', d); break;
      case 'build': {
        banner(f.up ? (f.h === 5 ? `🏭 ${nmH} tira su un ECOMOSTRO in ${U.esc(D.spaces[f.pos].n)}` : `🏠 ${nmH}: abuso edilizio in ${U.esc(D.spaces[f.pos].n)}`) : `🔨 ${nmH} demolisce in ${U.esc(D.spaces[f.pos].n)}`, f.up ? 'good' : '', d); await buildScene(f); break; }
      case 'toast': if (f.bad) Snd.bad(); banner(U.esc(f.x), f.bad ? 'bad' : '', d + 400); break;
      case 'trade': Snd.coin(); renderBoard(); banner(`🤝 Affare fatto tra ${nmH} e <b>${U.esc(S.players[f.to].name)}</b>`, 'good', d); break;
      case 'turn': Snd.turn(); renderPlayers(); break;
      case 'bankrupt': Snd.doom(); Snd.duck(d); big('⚰️', 'FALLITO', `${U.esc(pl.name)} lascia Codogno con una Graziella e tanti rimpianti.`, d - 300); break;
      case 'win': Snd.win(); break;
    }
    setCash(f.c);
    await rest();
  }
  async function runFx() {
    if (fxRunning) return; fxRunning = true;
    while (fxQ.length) { const f = fxQ.shift(); try { await playFx(f); } catch (e) { console.error(e); } }
    fxRunning = false; renderAll();
  }
  function afterApply() {
    const nf = S.fx.filter((f) => f.id > lastFx); lastFx = S.fxSeq;
    nf.forEach((f) => { if (f.t === 'build' && shownH[f.pos] == null) shownH[f.pos] = f.up ? f.h - 1 : f.h + 1; });
    if (nf.length) { fxQ.push(...nf); runFx(); renderStatusLight(); } else if (!fxRunning) renderAll(); else { renderLobby(); }
  }
  function renderStatusLight() { renderTrade(); renderLog(); renderLobby(); if (!fxRunning) { renderStatus(); } else { $('#status').innerHTML = ''; $('#auction').classList.add('hidden'); } }

  /* ---------- rete / arbitro ---------- */
  function publish() {
    const now = Date.now();
    const o = JSON.parse(JSON.stringify(S, (k, v) => (k[0] === '_' ? undefined : v)));
    o.busy = Math.max(0, busyUntil - now); if (S.auction) o.rem = Math.max(0, S.auction.ends - now); o.seq = ++pubSeq;
    if (net) net.pub('s', o, true);
    try { localStorage.setItem(SAVE, JSON.stringify({ ts: now, room, keys, S: o })); } catch (e) { /* pieno */ }
  }
  const note = (id, msg) => { if (net && msg) net.pub('n', { id, msg, n: Date.now() }); };
  function act(p, a) {
    const now = Date.now(), r = E.apply(S, p, a, now);
    if (r.ok) { busyUntil = Math.max(now, busyUntil) + (S._busy || 0); afterApply(); publish(); }
    return r;
  }
  function onAction(m) {
    if (!m || !m.k || !m.a || !m.aid || aids.has(m.aid)) return;
    aids.add(m.aid); if (aids.size > 600) aids.clear();
    const a = m.a, id = U.pubId(m.k), now = Date.now();
    if (a.t === 'hello') { publish(); return; }
    if (a.t === 'join') {
      if (keys[m.k] != null) { publish(); return; }
      const r = E.apply(S, -1, a, now);
      if (r.ok) { const i = S.players.length - 1; keys[m.k] = i; S.players[i].id = id; Snd.join(); afterApply(); publish(); } else note(id, r.err);
      return;
    }
    const p = keys[m.k]; if (p == null) { note(id, 'Non sei a questo tavolo'); return; }
    if (['start', 'endgame', 'kick', 'rematch'].includes(a.t) && p !== 0) { note(id, 'Solo il capotavola può farlo'); return; }
    if (a.t === 'rematch') { rematch(); return; }
    if (now < busyUntil - 200 && a.t !== 'setme') { note(id, 'Un attimo…'); return; }
    const r = act(a.t === 'start' || a.t === 'endgame' || a.t === 'kick' ? -1 : p, a);
    if (!r.ok) note(id, r.err);
  }
  function rematch() {
    const old = S; S = E.newState(room); busyUntil = 0; fxQ = [];
    old.players.forEach((pl) => { E.apply(S, -1, { t: 'join', name: pl.name, tok: pl.tok }); S.players[S.players.length - 1].id = pl.id; });
    lastFx = S.fxSeq; renderAll(); publish();
  }
  function newGame() {
    const L = 'ABCDEFGHJKLMNPRSTUVZ'; room = ''; for (let i = 0; i < 4; i++) room += L[Math.floor(Math.random() * L.length)];
    if (CNET.LOCAL) room = CNET.LOCAL.room;
    S = E.newState(room); keys = {}; busyUntil = 0; lastFx = 0; fxQ = [];
  }
  function showJoin() {
    const u = new URL('play.html', location.href); u.search = ''; u.searchParams.set('r', room);
    if (net) { if (typeof net.ref === 'number') u.searchParams.set('b', net.ref); else if (net.ref !== 'local') u.searchParams.set('bu', net.ref); }
    const qr = qrcode(0, 'M'); qr.addData(u.toString()); qr.make();
    const svg = qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
    $('#qrBig').innerHTML = svg; $('#qrSmall').innerHTML = svg; $('#roomBig').textContent = room; $('#roomSmall').textContent = room;
    $('#joinUrl').textContent = u.toString(); window.__joinUrl = u.toString();
  }
  async function connect() {
    showJoin();
    try {
      net = await CNET.open({ room, host: true, broker: qs.get('broker'), onMsg: (k, o) => { if (k === 'a') onAction(o); },
        onStatus: (on) => { $('#net').textContent = on ? '● online' : '○ riconnessione…'; if (on) publish(); } });
      $('#net').textContent = '● online'; $('#lobNet').textContent = CNET.LOCAL ? 'Anteprima: i telefoni sono qui sotto (il QR funziona nella versione online).' : 'Tavolo aperto. Inquadrate il QR!';
      showJoin(); publish();
    } catch (e) {
      $('#lobNet').textContent = 'Collegamento non riuscito. Controlla internet e ricarica la pagina.'; $('#net').textContent = '✕ offline';
    }
  }
  setInterval(() => {
    if (!S || S.phase !== 'play') return;
    const now = Date.now();
    if (S.sub === 'auction' && S.auction) {
      const bar = $('#aBar'); if (bar) bar.style.width = Math.max(0, Math.min(100, (S.auction.ends - now) / 90)) + '%';
      if (now >= S.auction.ends && now >= busyUntil) act(-1, { t: 'tick' });
    }
  }, 200);

  /* ---------- avvio ---------- */
  function boot(resume) {
    $('#resume').classList.add('hidden');
    if (resume) { S = resume.S; keys = resume.keys; room = resume.room; lastFx = S.fxSeq; delete S.busy; delete S.rem; delete S.seq; }
    else newGame();
    renderAll(); connect();
  }
  buildBoard(); U.wakeLock();
  document.addEventListener('click', () => Snd.init());
  document.addEventListener('keydown', () => Snd.init());
  $('#bStart').onclick = () => { Snd.init(); act(-1, { t: 'start' }); };
  const audioUi = () => { $('#bSound').textContent = Snd.on ? '🔊' : '🔇'; $('#bSound').classList.toggle('off', !Snd.on); $('#bMusic').classList.toggle('off', !Snd.musOn); $('#vol').value = Math.round(Snd.vol * 100); };
  $('#bSound').onclick = () => { Snd.setSfx(!Snd.on); audioUi(); };
  $('#bMusic').onclick = () => { Snd._want = true; Snd.setMusic(!Snd.musOn); audioUi(); };
  $('#vol').oninput = () => Snd.setVol(+$('#vol').value / 100);
  audioUi();
  // L'audio parte solo dopo un tocco sulla TV: finché non c'è, lo diciamo.
  setInterval(() => { const ok = Snd.ready(); $('#audioHint').classList.toggle('hidden', ok || !S || (S.phase !== 'lobby' && S.phase !== 'play')); if (ok) Snd.musicStart(); else if (Snd.ctx) Snd.init(); }, 700);
  $('#bFull').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); };
  let newArm = 0;
  $('#bNew').onclick = () => {
    if (Date.now() - newArm > 3500) { newArm = Date.now(); $('#bNew').textContent = 'Sicuro? Clicca ancora'; setTimeout(() => { $('#bNew').textContent = 'Nuova partita'; }, 3500); return; }
    if (net) { net.clear('s'); net.close(); net = null; } try { localStorage.removeItem(SAVE); } catch (e) { /* ok */ } location.reload();
  };
  $('#bRematch').onclick = () => rematch();
  let saved = null; try { saved = JSON.parse(localStorage.getItem(SAVE) || 'null'); } catch (e) { saved = null; }
  if (saved && saved.S && saved.S.players.length && saved.S.phase !== 'over' && Date.now() - saved.ts < 12 * 3600e3 && !qs.get('fresh') && !CNET.LOCAL) {
    $('#resume').classList.remove('hidden'); $('#lobby').classList.add('hidden');
    $('#bResume').onclick = () => boot(saved); $('#bFresh').onclick = () => { try { localStorage.removeItem(SAVE); } catch (e) { /* ok */ } boot(null); };
  } else boot(null);
  window.__tv = { get S() { return S; }, act, publish, renderAll };
})();
