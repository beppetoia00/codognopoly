/* CODOGNOPOLY — schermo TV: tabellone, animazioni e arbitro della partita. */
(function () {
  const D = CDATA, E = CENGINE, U = CU, $ = U.$, Snd = U.Snd, IMG = U.IMG;
  const qs = new URLSearchParams(location.search);
  const SAVE = 'cdp_host';
  let S = null, keys = {}, room = '', net = null, busyUntil = 0, pubSeq = 0, lastFx = 0;
  const aids = new Set();
  let shownPos = [], shownCash = [], fxQ = [], fxRunning = false, cells = [], dice = [], shownH = {}, lastBid = -1;

  /* ---------- geometria ---------- */
  function cellRC(i) { if (i <= 10) return [11, 11 - i]; if (i <= 20) return [11 - (i - 10), 1]; if (i <= 30) return [1, 1 + (i - 20)]; return [1 + (i - 30), 11]; }
  const sideOf = (i) => (i % 10 === 0 ? 'corner' : i < 10 ? 'sb' : i < 20 ? 'sl' : i < 30 ? 'st' : 'sr');
  // Le misure si leggono dall'impaginazione (non dallo schermo), così valgono anche col tabellone in prospettiva.
  let xyCache = null, unit = 10, d3 = false;
  function cellXY(i) {
    if (!xyCache) { const b = $('#board'); unit = parseFloat(getComputedStyle(b).fontSize) || 10; xyCache = cells.map((c) => [(c.offsetLeft + c.offsetWidth / 2) / b.clientWidth * 100, (c.offsetTop + c.offsetHeight / 2) / b.clientHeight * 100]); }
    return xyCache[i];
  }
  const cellEm = (i) => { cellXY(i); const b = $('#board'), c = cells[i]; return [(b.clientLeft + c.offsetLeft + c.offsetWidth / 2) / unit, (b.clientTop + c.offsetTop + c.offsetHeight / 2) / unit]; };
  function relayout() {
    xyCache = null; cellXY(0);
    const gap = document.querySelector('.diceGap'), b = $('#board'); let y = 0, e = gap; while (e && e !== b) { y += e.offsetTop; e = e.offsetParent; }
    $('#diceBox').style.top = (y / unit + (d3 ? 4.5 : 0)) + 'em'; $('#builds').innerHTML = '';
    if (S) { renderBoard(); placeTokens(); } camOver(0); camDirect(0);
  }
  window.addEventListener('resize', relayout);

  /* ---------- telecamera (solo vista 3D) ---------- */
  const CAM = { over: { tilt: 33, z: -18, fy: -5 }, near: { tilt: 40, z: 46, fy: 8 }, dice: { tilt: 40, z: 56, fy: 4 } };
  let camFree = 0, camDT = 0;
  function camSet(px, py, o, spin, ms, ease) {
    const c = $('#cam'); if (!d3) { c.style.transform = ''; return; }
    c.style.transitionDuration = ms + 'ms'; c.style.transitionTimingFunction = ease || ''; $('#hud').classList.toggle('near', o !== CAM.over);
    c.style.transform = `translate3d(${o.fx || 0}em, ${o.fy}em, ${o.z}em) rotateX(${o.tilt}deg) rotateZ(${spin}deg) translate3d(${(-px).toFixed(2)}em, ${(-py).toFixed(2)}em, 0)`;
  }
  function camOver(ms) { const b = $('#board'); cellXY(0); camSet(b.offsetWidth / unit / 2, b.offsetHeight / unit / 2, CAM.over, 0, ms == null ? 1100 : ms); }
  // Avvicina la telecamera a una casella.
  // Il punto in cui sta una pedina da sola sulla casella (in em del tabellone): è lì che guarda la telecamera.
  function spotEm(pos) {
    const c = cells[pos], art = slotsFor(pos) !== SLOTS.corner ? c.querySelector('.art') : null; if (!art) return cellEm(pos);
    cellXY(pos); const b = $('#board');
    return [(b.clientLeft + c.offsetLeft + c.clientLeft + art.offsetLeft + art.offsetWidth / 2) / unit, (b.clientTop + c.offsetTop + c.clientTop + art.offsetTop + art.offsetHeight * 0.8) / unit];
  }
  // Avvicina la telecamera a una casella: inquadratura sempre uguale, con la pedina al centro dello schermo. "ease" lineare per seguirla passo passo.
  function camOn(pos, ms, ease) {
    if (!d3) return;
    // si guarda un po' verso il centro del tabellone, così non resta mezzo schermo di tavolo vuoto; lo spostamento cambia con continuità, senza scatti agli angoli
    const [x, y] = spotEm(pos), b = $('#board'), cx = b.offsetWidth / unit / 2, cy = b.offsetHeight / unit / 2; camSet(x + (cx - x) * 0.16, y + (cy - y) * 0.1, CAM.near, 0, ms, ease);
  }
  function camDice() { if (!d3) return; const b = $('#board'); cellXY(0); camSet(b.offsetWidth / unit / 2, parseFloat($('#diceBox').style.top) + 6, CAM.dice, 0, 650); }
  // Regia: la telecamera si avvicina alla pedina solo quando tocca a lei (in attesa del lancio); dal lancio dei dadi in poi si vede tutto il tabellone.
  function camDirect(ms) {
    clearTimeout(camDT); if (!d3 || !S) return;
    const wait = camFree - Date.now(); if (wait > 0) { camDT = setTimeout(() => { if (!fxRunning) camDirect(); }, wait + 30); return; }
    if (S.phase === 'play' && S.sub === 'roll' && S.players[S.turn] && !S.players[S.turn].out) { camOn(shownPos[S.turn] != null ? shownPos[S.turn] : S.players[S.turn].pos, ms == null ? 1100 : ms); return; }
    camOver(ms == null ? 900 : ms);
  }
  function set3d(on) {
    d3 = on; $('#app').classList.toggle('d3', on); $('#b3d').classList.toggle('on', on); try { localStorage.setItem('cdp_3d', on ? '1' : '0'); } catch (e) { /* ok */ }
    relayout();
  }
  // Posti per più pedine sulla stessa casella (fino a 8), in unità del tabellone (em) dal centro della casella.
  const SLOTS = {
    corner: [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6], [-7.6, -2.6], [7.6, -2.6], [-7.6, 2.6], [7.6, 2.6]],
    tall: [[-2.1, -1.2], [2.1, -1.2], [-2.1, 3.3], [2.1, 3.3], [-6, -1.2], [6, -1.2], [-6, 3.3], [6, 3.3]],
    art: [[-2, -0.4], [2, 0.4], [-4.4, 1.2], [4.4, 1.6], [0, 2.4], [-2.6, 3.2], [2.6, 3.6], [0, -2]],
    wide: [[-2.3, -1.9], [2.3, -1.9], [-2.3, 1.9], [2.3, 1.9], [-6.9, -1.9], [6.9, -1.9], [-6.9, 1.9], [6.9, 1.9]],
  };
  const slotsFor = (pos) => { const sd = sideOf(pos); return sd === 'corner' ? SLOTS.corner : (sd === 'sb' || sd === 'st' ? SLOTS.tall : SLOTS.wide); };

  function buildBoard() {
    const board = $('#board');
    D.spaces.forEach((sp, i) => {
      const [r, c] = cellRC(i), el = document.createElement('div');
      el.style.gridRow = r; el.style.gridColumn = c;
      const tail = '<div class="ow"></div><div class="owTok"></div>';
      const src = sp.t === 'card' ? IMG.cardCell[sp.deck] : IMG.cell[i], art = src ? U.pic(src, 'art') : '', ic = (e) => art || `<div class="ic">${e}</div>`;
      if (sp.t === 'street') {
        el.className = 'cell street';
        el.innerHTML = `<div class="band" style="background:${D.groups[sp.g].c}"><span class="hs"></span></div><div class="bd">${art}<div class="nm">${U.esc(sp.n)}</div><div class="pr">${U.M(sp.price)}</div></div>${tail}`;
      } else if (sp.t === 'super' || sp.t === 'bar') {
        el.className = 'cell sp ' + sp.t;
        el.innerHTML = `<div class="bd">${ic(U.spIcon(sp))}<div class="nm">${U.esc(sp.n)}</div><div class="pr">${U.M(sp.price)}</div></div>${tail}`;
      } else if (sp.t === 'card') {
        el.className = 'cell card ' + sp.deck;
        el.innerHTML = `<div class="bd">${ic(U.spIcon(sp))}<div class="nm">${U.esc(sp.n)}</div></div>`;
      } else if (sp.t === 'tax') {
        el.className = 'cell tax';
        el.innerHTML = `<div class="bd">${ic(sp.e)}<div class="nm">${U.esc(sp.n)}</div><div class="pr">−${U.M(sp.amt)}</div></div>`;
      } else {
        el.className = 'cell';
        el.innerHTML = `<div class="bd">${ic(sp.e)}<div class="nm">${U.esc(sp.n)}</div>${i === 0 ? `<div class="pr">+${U.M(D.SALARY)}</div>` : ''}</div>`;
      }
      el.classList.add(sideOf(i)); if (el.querySelector('.ic')) el.classList.add('hasIc'); if (art) el.classList.add('hasArt');
      board.appendChild(el); cells[i] = el;
    });
    const db = $('#diceBox'); dice = [U.makeDie(), U.makeDie()]; dice.forEach((d) => db.insertBefore(d, $('#diceSum'))); U.setDie(dice[0], 6); U.setDie(dice[1], 6);
    const logo = D.LOGO || IMG.logo;
    if (logo) { const img = new Image(); img.decoding = 'sync'; img.onload = () => { const l = $('#logo'); l.innerHTML = ''; l.appendChild(img); l.classList.add('im'); relayout();
      const ll = document.querySelector('.lobL'); ll.querySelectorAll('.logoTxt, .tag').forEach((e) => e.remove()); const i2 = new Image(); i2.src = logo; i2.className = 'lobLogo'; ll.insertBefore(i2, ll.firstChild); }; img.src = logo; }
    if (IMG.center) $('#center').style.backgroundImage = `linear-gradient(#0005, #0005), url(${IMG.center})`;
    if (IMG.lobby) $('#lobby').style.backgroundImage = `linear-gradient(90deg, #07070ae6 0%, #07070ab3 55%, #07070a66 100%), url(${IMG.lobby})`;
    ['imp', 'voc'].forEach((k) => { if (IMG.back[k]) { const dk = document.querySelector('.deck.' + k); dk.classList.add('im'); dk.insertAdjacentHTML('afterbegin', U.pic(IMG.back[k], 'dkImg')); } });
  }

  /* ---------- rendering ---------- */
  function renderBoard() {
    D.spaces.forEach((sp, i) => {
      if (!E.isProp(i)) return;
      const el = cells[i], o = S.own[i];
      el.classList.toggle('owned', !!o); el.classList.toggle('mort', !!(o && o.m));
      if (o) { const pl = S.players[o.o]; el.style.setProperty('--oc', pl.color); el.querySelector('.ow').style.background = pl.color; el.querySelector('.owTok').innerHTML = U.tokE(pl.tok); }
      else { el.querySelector('.ow').style.background = 'transparent'; el.querySelector('.owTok').textContent = ''; }
      const hs = el.querySelector('.hs'); if (hs) { const h = shownH[i] != null ? shownH[i] : (o ? o.h : 0); if (hs.dataset.h !== String(h)) { hs.dataset.h = h; hs.innerHTML = h >= 5 ? `<i>${U.houseStr(5)}</i>` : `<i>${U.houseStr(1)}</i>`.repeat(h); } if (d3) builds3d(i, h); }
    });
    $('#pot').innerHTML = U.M(S.pot);
  }
  // Casette ed ecomostri in rilievo, allineati sulla fascia colorata della casella.
  let popPos = -1;
  function builds3d(i, h) {
    const layer = $('#builds'); let g = layer.querySelector(`[data-pos="${i}"]`);
    if (!h) { if (g) g.remove(); return; }
    if (!g) { g = document.createElement('div'); g.dataset.pos = i; layer.appendChild(g); g.style.cssText = 'position:absolute;left:0;top:0;transform-style:preserve-3d'; }
    if (g.dataset.h === String(h)) return;
    const grew = +g.dataset.h < h || g.dataset.h == null; g.dataset.h = h;
    cellXY(0); const c = cells[i], b = c.querySelector('.band');
    const bx = (c.offsetLeft + c.clientLeft + b.offsetLeft) / unit, by = (c.offsetTop + c.clientTop + b.offsetTop) / unit, bw = b.offsetWidth / unit, bh = b.offsetHeight / unit, hor = bw > bh;
    const n = h >= 5 ? 1 : h, step = hor ? Math.min(bw / 4, 3.3) : Math.min(bh / 4, 2.6), walls = '<i class="s"></i><i class="n"></i><i class="e"></i><i class="w"></i>';
    let html = '';
    if (IMG.house && IMG.eco) { for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * step, x = bx + bw / 2 + (hor ? o : 0), y = by + bh / 2 + (hor ? 0 : o) + 1;
      html += `<div class="hb${h >= 5 ? ' eco' : ''}${grew && popPos === i && k === n - 1 ? ' pop' : ''}" style="left:${x.toFixed(2)}em;top:${y.toFixed(2)}em">${U.pic(h >= 5 ? IMG.eco : IMG.house, '')}</div>`; } }
    else for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * step, x = bx + bw / 2 + (hor ? o : 0), y = by + bh / 2 + (hor ? 0 : o);
      html += `<div class="hz${h >= 5 ? ' eco' : ''}${grew && popPos === i && k === n - 1 ? ' pop' : ''}" style="left:${x.toFixed(2)}em;top:${y.toFixed(2)}em">${walls}${h >= 5 ? '<i class="t"></i>' : '<i class="rs"></i><i class="rn"></i>'}</div>`; }
    g.innerHTML = html;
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
    $('#hudPl').classList.toggle('many', S.players.length > 5);
    box.innerHTML = S.players.map((pl, i) => `<div class="pc${i === S.turn && S.phase === 'play' ? ' cur' : ''}${pl.out ? ' out' : ''}" data-p="${i}" style="--pc:${pl.color}">
      <div class="r1"><span class="tk">${pl.out ? '⚰️' : U.tokE(pl.tok)}</span><span class="nmn">${U.esc(pl.name)}</span><span class="cash">${pl.out ? 'FALLITO' : U.M(shownCash[i] != null ? shownCash[i] : pl.cash)}</span></div>
      <div class="r2">${chipsFor(i)}${pl.jail ? '<span class="bdg">🚧 Zona Rossa</span>' : ''}${pl.jailCards ? `<span class="bdg">📄×${pl.jailCards}</span>` : ''}</div></div>`).join('');
  }
  function renderHudPl() {
    $('#hudPl').innerHTML = S.phase !== 'play' ? '' : S.players.map((pl, i) => `<div class="hp${i === S.turn ? ' cur' : ''}${pl.out ? ' out' : ''}" data-p="${i}" style="--pc:${pl.color}">${pl.out ? '⚰️' : U.tokE(pl.tok)}<b>${U.esc(pl.name)}</b><span class="cash">${pl.out ? '—' : U.M(shownCash[i] != null ? shownCash[i] : pl.cash)}</span></div>`).join('');
  }
  function setCash(c) {
    if (!c) return;
    c.forEach((v, i) => {
      const old = shownCash[i]; shownCash[i] = v;
      if (old != null && old !== v) {
        const pc = document.querySelector(`.pc[data-p="${i}"]`); if (!pc) return;
        const ce = pc.querySelector('.cash'); if (ce && !S.players[i].out) ce.innerHTML = U.M(v);
        const hc = document.querySelector(`.hp[data-p="${i}"] .cash`); if (hc && !S.players[i].out) { hc.innerHTML = U.M(v); hc.classList.remove('chg'); void hc.offsetWidth; hc.classList.add('chg'); }
        const d = document.createElement('div'); d.className = 'delta ' + (v > old ? 'pos' : 'neg'); d.innerHTML = (v > old ? '+' : '−') + U.fmt(Math.abs(v - old)); pc.appendChild(d); setTimeout(() => d.remove(), 1500);
      }
    });
  }
  function placeTokens(flyP) {
    const layer = $('#tokens'), per = {};
    S.players.forEach((pl, i) => {
      let el = layer.querySelector(`[data-p="${i}"]`);
      if (!el) { el = document.createElement('div'); el.className = 'tok'; el.dataset.p = i; el.innerHTML = '<div class="tIn"></div>'; layer.appendChild(el); }
      el.style.setProperty('--pc', pl.color); if (el.dataset.tok !== String(pl.tok)) { el.dataset.tok = pl.tok; el.firstChild.innerHTML = U.tokE(pl.tok); el.classList.toggle('im', !!IMG.tok[pl.tok]); }
      const pos = shownPos[i] != null ? shownPos[i] : pl.pos; (per[pos] = per[pos] || []).push(i);
      el.classList.toggle('out', !!pl.out); el.classList.toggle('jailed', pl.jail > 0 && pos === D.JAIL && !fxRunning);
      el.classList.toggle('cur', i === S.turn && S.phase === 'play' && !fxRunning);
      el.classList.toggle('fly', Array.isArray(flyP) ? flyP.includes(i) : flyP === i);
    });
    layer.querySelectorAll('.tok').forEach((el) => { if (+el.dataset.p >= S.players.length) el.remove(); });
    for (const pos in per) per[pos].forEach((i, k) => {
      let [x, y] = cellXY(+pos), sl = slotsFor(+pos), o = per[pos].length === 1 ? [0, 0.5] : sl[k % sl.length], dy = d3 ? (sl === SLOTS.wide ? 1.6 : 2.4) : 0;
      const art = d3 && sl !== SLOTS.corner ? cells[+pos].querySelector('.art') : null;
      if (art) { const b = $('#board'), e = spotEm(+pos); x = (e[0] * unit - b.clientLeft) / b.clientWidth * 100; y = (e[1] * unit - b.clientTop) / b.clientHeight * 100; dy = 0; o = per[pos].length === 1 ? [0, 0] : SLOTS.art[k % 8]; }
      const el = layer.querySelector(`[data-p="${i}"]`); el.style.left = `calc(${x.toFixed(3)}% + ${o[0]}em)`; el.style.top = `calc(${y.toFixed(3)}% + ${o[1] + dy}em)`;
    });
  }
  // Riscrive un riquadro solo se il contenuto è cambiato: così le figurine non vengono ricaricate (e non spariscono) a ogni aggiornamento.
  function setH(el, h) { if (el._h !== h) { el._h = h; el.innerHTML = h; } }
  function whoTag(i) { const pl = S.players[i]; return `<span class="who" style="background:${pl.color}">${U.tokE(pl.tok)}<span>${U.esc(pl.name)}</span></span>`; }
  function renderStatus() {
    const st = $('#status'); renderAuction();
    if (S.phase !== 'play') { setH(st, ''); return; }
    const sub = S.sub, cur = S.players[S.turn];
    let t = '';
    if (sub === 'roll') t = `Tocca a ${whoTag(S.turn)}<small>${cur.jail ? 'È in Zona Rossa: doppio, multa o autocertificazione' : (S.again ? 'Doppio! Rilancia i dadi dal telefono' : 'Lancia i dadi dal telefono')}</small>`;
    else if (sub === 'buy') t = `${whoTag(S.turn)} è su <b>${U.esc(D.spaces[cur.pos].n)}</b><small>Compra per ${U.fmt(D.spaces[cur.pos].price)} reni o manda all'asta?</small>`;
    else if (sub === 'hire' && S.hire) { const hc = D.cards[S.hire.deck][S.hire.i]; t = `${whoTag(S.turn)} tratta con <b>${hc.ce} ${U.esc(hc.who)}</b><small>Paga ${S.hire.fee} reni per mandarlo da un avversario?</small>`; }
    else if (sub === 'end') t = `${whoTag(S.turn)} sta facendo i conti<small>Può costruire, scambiare o passare il turno</small>`;
    else if (sub === 'debt' && S.debt) t = `${whoTag(S.debt.p)} deve ${U.M(S.debt.amt)}<small>Vende, ipoteca… o fallisce</small>`;
    else if (sub === 'auction' && S.auction) {
      t = '';
    }
    setH(st, t);
  }
  // L'asta sta in primo piano sullo schermo e si aggiorna a ogni offerta, anche mentre girano altre animazioni.
  let aucKey = '';
  function renderAuction() {
    const au = $('#auction'), a = S && S.phase === 'play' && S.sub === 'auction' ? S.auction : null;
    if (!a) { if (aucKey) { au.classList.add('hidden'); aucKey = ''; } lastBid = -1; return; }
    const key = [a.pos, a.bid, a.lead, a.out.join('.')].join('|'); if (key === aucKey) return;
    const sp = D.spaces[a.pos], g = sp.g != null && D.groups[sp.g], fresh = !aucKey, up = a.bid !== lastBid && a.lead >= 0; aucKey = key; lastBid = a.bid;
    if (up) { Snd.bid(); emote(a.lead, '💰'); say(`${S.players[a.lead].name}, ${a.bid}!`); }
    const chips = S.players.map((x, i) => x.out ? '' : `<span class="aC${i === a.lead ? ' lead' : ''}${a.out.includes(i) ? ' out' : ''}" style="--pc:${x.color}">${U.tokE(x.tok)} ${U.esc(x.name)}${i === a.lead ? ' 👑' : (a.out.includes(i) ? ' ✖' : '')}</span>`).join('');
    au.innerHTML = `<div class="aT">⚖️ ASTA GIUDIZIARIA</div>
      <div class="aRow">${IMG.cell[a.pos] ? U.pic(IMG.cell[a.pos], 'aArt') : ''}<div><div class="aP"${g ? ` style="border-color:${g.c || g.color || '#fff'}"` : ''}>${U.esc(sp.n)}</div><div class="aV">valore ${U.fmt(sp.price)} reni</div></div></div>
      <div class="aB${up ? ' pop' : ''}">${a.lead >= 0 ? U.M(a.bid) : '—'}</div>
      <div class="aL">${a.lead >= 0 ? 'Vince ' + whoTag(a.lead) : 'Nessuna offerta. Offrite dal telefono!'}</div>
      <div class="aCs">${chips}</div>
      <div class="aTime"><b id="aSec"></b><div class="bar"><i id="aBar"></i></div></div>`;
    au.classList.remove('hidden'); if (fresh) { au.classList.remove('in'); void au.offsetWidth; au.classList.add('in'); } aucClock();
  }
  function aucClock() {
    if (!S || S.sub !== 'auction' || !S.auction) return;
    const rem = Math.max(0, S.auction.ends - Date.now()), bar = $('#aBar'), sec = $('#aSec');
    if (bar) { bar.style.width = Math.min(100, rem / 90) + '%'; bar.classList.toggle('hot', rem < 3500); }
    if (sec) { const n = Math.ceil(rem / 1000); if (sec.textContent !== String(n)) { sec.textContent = n; sec.classList.toggle('hot', n <= 3); if (n <= 3 && n > 0) Snd.tick && Snd.tick(); } }
  }
  function renderTrade() {
    const b = $('#tradeBox'), tr = S.trade;
    if (!tr || S.phase !== 'play') { b.classList.add('hidden'); return; }
    const side = (x) => [x.cash ? U.fmt(x.cash) + ' reni' : '', ...x.props.map((i) => D.spaces[i].n), x.cards ? `${x.cards} autocert.` : ''].filter(Boolean).join(', ') || 'niente';
    b.classList.remove('hidden');
    b.innerHTML = `🤝 <b>${U.esc(S.players[tr.from].name)}</b> offre <i>${U.esc(side(tr.g))}</i> a <b>${U.esc(S.players[tr.to].name)}</b> in cambio di <i>${U.esc(side(tr.r))}</i>`;
  }
  function renderLog() { $('#log').innerHTML = S.log.slice(d3 ? -9 : -7).map((l) => `<div>${U.esc(l)}</div>`).join(''); }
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
    renderBoard(); renderPlayers(); renderHudPl(); placeTokens(); renderStatus(); renderTrade(); renderLog(); renderLobby(); renderWinner();
    if (S.dice[0] && !fxRunning) { U.setDie(dice[0], S.dice[0]); U.setDie(dice[1], S.dice[1]); }
    if (!fxRunning) camDirect();
  }

  /* ---------- effetti ---------- */
  let banT = 0;
  function banner(html, cls, ms) { const b = $('#banner'); b.className = 'show ' + (cls || ''); b.innerHTML = `<span>${html}</span>`; clearTimeout(banT); banT = setTimeout(() => { b.className = ''; }, ms || 1500); }
  function floatAt(pos, html, cls) { const [x, y] = cellXY(pos), f = document.createElement('div'); f.className = 'float ' + cls; f.innerHTML = html; f.style.left = x + '%'; f.style.top = y + '%'; $('#fxLayer').appendChild(f); setTimeout(() => f.remove(), 1500); }
  function leaves(pos) { const [x, y] = cellXY(pos); for (let i = 0; i < 14; i++) { const l = document.createElement('div'); l.className = 'leaf'; l.textContent = ['🍂', '🍃', '🍁', '💨'][i % 4]; l.style.left = x + '%'; l.style.top = y + '%';
    l.style.setProperty('--dx', (Math.random() * 60 - 30) + 'em'); l.style.setProperty('--dy', (Math.random() * 40 - 30) + 'em'); l.style.animationDelay = (i * 0.05) + 's'; $('#fxLayer').appendChild(l); setTimeout(() => l.remove(), 2600); } }
  function big(emoji, title, sub, ms) { const b = $('#bigFx'); b.innerHTML = `<div class="bE">${emoji}</div><div class="bT">${title}</div><div class="bS">${sub || ''}</div>`; b.classList.remove('hidden'); setTimeout(() => b.classList.add('hidden'), ms); }
  // Posizione di un elemento sullo strato a schermo (vale anche per le caselle viste in prospettiva).
  const pct = (el) => { const br = $('#hud').getBoundingClientRect(), r = el.getBoundingClientRect(); return [(r.left + r.width / 2 - br.left) / br.width * 100, (r.top + r.height / 2 - br.top) / br.height * 100]; };
  function burst(x, y, items, n, spread, cls) { for (let i = 0; i < n; i++) { const l = document.createElement('div'); l.className = 'leaf ' + (cls || ''); l.textContent = items[i % items.length]; l.style.left = x + '%'; l.style.top = y + '%';
    l.style.setProperty('--dx', ((Math.random() * 2 - 1) * spread) + 'em'); l.style.setProperty('--dy', ((Math.random() * 1.4 - 1) * spread) + 'em'); l.style.animationDelay = (i * 0.03) + 's'; $('#hudFx').appendChild(l); setTimeout(() => l.remove(), 2600); } }
  function coins(pos, n) { if (!IMG.coin) return; const [x, y] = cellXY(pos); for (let i = 0; i < n; i++) { const l = document.createElement('div'); l.className = 'leaf coin'; l.innerHTML = U.pic(IMG.coin, ''); l.style.left = x + '%'; l.style.top = y + '%';
    l.style.setProperty('--dx', ((Math.random() * 2 - 1) * 9) + 'em'); l.style.setProperty('--dy', ((Math.random() * 2 - 1) * 9) + 'em'); l.style.animationDelay = (i * 0.05) + 's'; $('#fxLayer').appendChild(l); setTimeout(() => l.remove(), 1700); } }
  function ring(pos, color) { const [x, y] = cellXY(pos), r = document.createElement('div'); r.className = 'ring'; r.style.left = x + '%'; r.style.top = y + '%'; r.style.borderColor = color; $('#fxLayer').appendChild(r); setTimeout(() => r.remove(), 800); }
  function flyTo(fromEl, pos, emoji) { const [x0, y0] = pct(fromEl), [x1, y1] = pct(cells[pos]), f = document.createElement('div'); f.className = 'flyH'; f.innerHTML = emoji; f.style.left = x0 + '%'; f.style.top = y0 + '%'; $('#hudFx').appendChild(f);
    void f.offsetWidth; f.style.left = x1 + '%'; f.style.top = y1 + '%'; f.style.transform = 'translate(-50%, -50%) scale(.28) rotate(360deg)'; setTimeout(() => f.remove(), 560); }
  function quake(ms) { const b = $('#board'); b.classList.add('quake'); setTimeout(() => b.classList.remove('quake'), ms); }

  /* Il cantiere: una scena grande al centro del tabellone, poi la casa vola sulla sua casella. */
  async function buildScene(f) {
    const sp = D.spaces[f.pos], g = D.groups[sp.g], before = f.up ? f.h - 1 : f.h + 1, eco = f.up && f.h === 5, site = $('#site');
    camOver(700);
    const land = () => { shownH[f.pos] = f.h; popPos = f.pos; renderBoard(); popPos = -1; const hs = cells[f.pos].querySelector('.hs'); if (hs) { hs.classList.remove('pop'); void hs.offsetWidth; hs.classList.add('pop'); } flash(f.pos); };
    const H1 = U.houseStr(1), H5 = U.houseStr(5), old = before >= 5 ? `<i class="h big old">${H5}</i>` : `<i class="h old">${H1}</i>`.repeat(before);
    const title = f.up ? (eco ? 'ECOMOSTRO IN ARRIVO' : 'CANTIERE ABUSIVO') : 'DEMOLIZIONE';
    const foot = f.up ? (eco ? 'Cinque piani, zero permessi. Il Comune finge di non vedere.' : `Casetta n. ${f.h} di 4 · il geometra è un amico`) : `Si recuperano ${g.cost / 2} reni di materiale`;
    site.innerHTML = `<div class="siteIn"><div class="siteHead" style="background:${g.c}"><small>${title}</small><b>${U.esc(sp.n)}</b></div>
      <div class="scene"><span class="crane">${IMG.crane ? U.pic(IMG.crane, '') : '🏗️'}</span><div class="lot">${old}${f.up && !eco ? `<i class="h new">${H1}<span class="hammer">🔨</span></i>` : ''}</div>${eco ? `<i class="h big ecoNew">${H5}</i>` : ''}<div class="ground"></div></div>
      <div class="siteFoot">${U.esc(foot)}</div></div>`;
    site.classList.remove('hidden', 'bye'); Snd.duck(E.dur(f));
    const olds = [...site.querySelectorAll('.old')], dust = ['💨', '☁️', '🌫️'];
    if (f.up && !eco) {
      const nw = site.querySelector('.new');
      Snd.saw(0, 0.3); Snd.creak(0.3, 0.7); await U.sleep(1000);
      nw.classList.add('landed'); Snd.thud(); const [x, y] = pct(nw); burst(x, y + 2, dust, 7, 9, 'dust');
      [0.12, 0.34, 0.56].forEach((t) => { Snd.hammer(t); setTimeout(() => { const [hx, hy] = pct(nw); burst(hx + 2, hy - 2, ['✨', '⭐'], 2, 5, 'dust'); }, t * 1000); });
      await U.sleep(800); Snd.ding(); flyTo(nw, f.pos, H1); nw.style.opacity = 0; site.classList.add('bye');
      await U.sleep(520); land(); Snd.coin();
    } else if (eco) {
      const en = site.querySelector('.ecoNew');
      Snd.rumble(0.1, 1.8); olds.forEach((o) => o.classList.add('shake')); quake(1900); await U.sleep(700);
      olds.forEach((o) => { const [x, y] = pct(o); burst(x, y, dust, 4, 8, 'dust'); o.classList.remove('shake'); o.classList.add('sink'); });
      await U.sleep(250); en.classList.add('rise'); Snd.sting(0.1); await U.sleep(1050);
      Snd.thud(); { const [x, y] = pct(en); burst(x + 2, y - 9, ['☁️', '💨', '☁️'], 6, 7, 'smoke'); burst(x, y + 5, dust, 8, 12, 'dust'); }
      await U.sleep(700); flyTo(en, f.pos, H5); en.style.opacity = 0; site.classList.add('bye');
      await U.sleep(520); land(); Snd.crash(); quake(350);
    } else {
      const last = olds[olds.length - 1]; Snd.saw(0, 0.3); await U.sleep(380);
      if (last) { const [x, y] = pct(last); burst(x, y, ['💥', '🧱', '💨', '🧱'], 9, 10, 'dust'); last.classList.add('fall'); }
      Snd.crash(); quake(300); await U.sleep(520);
      if (before >= 5) { site.querySelector('.lot').innerHTML = `<i class="h old popIn">${H1}</i>`.repeat(4); }
      await U.sleep(380); land(); site.classList.add('bye');
    }
    setTimeout(() => { if (site.classList.contains('bye')) site.classList.add('hidden'); }, 450);
  }
  function curse() { const items = ['#@%&!', '🤬', 'BIP!', '§#!!', '💢', '⚡', '@#$%', '🔔']; burst(50, 46, items, 16, 34, 'curse'); [0, 0.32, 0.64].forEach((t, i) => Snd.bleep(t, i === 2 ? 0.55 : 0.25)); quake(700); }
  function flash(pos) { const c = cells[pos]; c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); }

  /* Voce e faccine */
  const V = U.Voice, say = (t, o) => V.say(t, o), any = (a) => a[Math.floor(Math.random() * a.length)]; let greeted = false;
  const CHARV = {
    tony: { x: 'Uè! Mamma mia, come sei sciupato!', pitch: 0.7, rate: 1 },
    curse: { x: 'Ma porco… bip! Bip, bip, bip!', pitch: 0.45, rate: 1.2 },
    king: { x: 'Fate largo al Re della Panchina.', pitch: 0.55, rate: 0.9 },
    blow: { x: 'Largo! Passa il soffiatore!', pitch: 1.3, rate: 1.25 },
  };
  function emote(p, e) {
    const el = document.querySelector(`.tok[data-p="${p}"] .tIn`); if (!el) return;
    el.querySelectorAll('.emo').forEach((x) => x.remove()); const b = document.createElement('i'); b.className = 'emo'; b.textContent = e; el.appendChild(b); setTimeout(() => b.remove(), 1900);
  }
  // La somma dei dadi resta in vista sopra i dadi finché la pedina non è arrivata.
  let sumT = 0;
  function sumHide(ms) { clearTimeout(sumT); sumT = setTimeout(() => { const ds = $('#diceSum'); if (ds.classList.contains('show')) { ds.classList.remove('show'); ds.classList.add('bye'); } }, ms); }
  async function playFx(f) {
    const d = E.dur(f), pl = S.players[f.p], nmH = pl ? `<b style="color:${pl.color}">${U.tokE(pl.tok)} ${U.esc(pl.name)}</b>` : '';
    const t0 = Date.now(), rest = () => U.sleep(Math.max(0, d - (Date.now() - t0)));
    switch (f.t) {
      case 'roll': { camOver(800); Snd.dice(); $('#cardBox').classList.add('hidden'); U.setDie(dice[0], f.d[0], true); U.setDie(dice[1], f.d[1], true);
        const ds = $('#diceSum'), dbl = f.d[0] === f.d[1]; clearTimeout(sumT); ds.className = ''; ds.textContent = f.d[0] + f.d[1]; sumHide(1380 + 3200);
        setTimeout(() => { void ds.offsetWidth; ds.className = 'show' + (dbl ? ' dbl' : ''); if (dbl) { Snd.ding(); emote(f.p, '🔥'); } say(`${f.d[0] + f.d[1]}${dbl ? '. Doppio! ' + any(['Che culo.', 'Culo sfacciato.', 'Tira ancora, raccomandato.']) : ''}`); }, 1380);
        setTimeout(() => banner(`${nmH} tira <b>${f.d[0]} + ${f.d[1]}</b>${f.d[0] === f.d[1] ? ' — DOPPIO!' : ''}`, f.d[0] === f.d[1] ? 'good' : '', 1200), 1300); break; }
      case 'move': {
        const el = document.querySelector(`.tok[data-p="${f.p}"]`), step = f.n > 0 ? 1 : -1;
        camOver(700); if ($('#diceSum').classList.contains('show')) clearTimeout(sumT);
        for (let k = 0; k < Math.abs(f.n); k++) {
          shownPos[f.p] = ((shownPos[f.p] + step) % D.N + D.N) % D.N; placeTokens();
          { const c = cells[shownPos[f.p]]; c.classList.add('pass'); setTimeout(() => c.classList.remove('pass'), 420); }
          if (el) { el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); } Snd.step(k); await U.sleep(240);
        }
        shownPos[f.p] = f.to; placeTokens(); flash(f.to); ring(f.to, pl.color); Snd.land(); sumHide(1100); { const c = cells[f.to]; c.classList.remove('landed'); void c.offsetWidth; c.classList.add('landed'); if (D.spaces[f.to].t !== 'card') say(D.spaces[f.to].n); } if (el) { el.classList.remove('hop'); el.classList.add('squash'); setTimeout(() => el.classList.remove('squash'), 400); } break;
      }
      case 'jail': camOver(900); Snd.jail(); Snd.duck(d); emote(f.p, '😱'); say(`Zona rossa! ${pl.name} va in quarantena. ` + any(['Ciao ciao, stronzo.', 'E non piangere.', 'Portati la saponetta.', 'Era ora.']), { pri: 1 }); big('🚧', 'ZONA ROSSA', `${U.esc(pl.name)} è in quarantena. Senza autocertificazione.`, d - 300); await U.sleep(450); shownPos[f.p] = D.JAIL; placeTokens(f.p); break;
      case 'card': {
        Snd.card(); Snd.duck(d); const cb = $('#cardBox'), ci = cb.querySelector('.cardIn'), bk = cb.querySelector('.cardBack'), ch = cb.querySelector('.cardChar'), chSrc = IMG.char[f.a];
        ci.className = 'cardIn ' + f.deck + (IMG.back[f.deck] ? ' flip' : '') + (chSrc ? ' hasChar' : ''); bk.className = 'cardBack' + (IMG.back[f.deck] ? ' on' : ''); bk.style.backgroundImage = IMG.back[f.deck] ? `url(${IMG.back[f.deck]})` : '';
        const cd = D.cards[f.deck][f.i]; if (!chSrc && cd.ce) ci.classList.add('hasChar');
        ch.innerHTML = chSrc ? U.pic(chSrc, '') : (cd.ce ? `<span class="chE">${cd.ce}</span>` : ''); if (IMG.back[f.deck]) setTimeout(() => Snd.card(), 520);
        cb.querySelector('.cardDeck').textContent = U.deckName(f.deck); cb.querySelector('.cardTxt').textContent = U.cardText(f.deck, f.i); cb.querySelector('.cardWho').textContent = `pescata da ${pl.name}`;
        cb.classList.remove('hidden'); void ci.offsetWidth; emote(f.p, f.deck === 'imp' ? '❗' : '👂');
        say([f.deck === 'imp' ? 'Imprevisto!' : 'Voci di paese!'].concat(CHARV[f.a] ? [CHARV[f.a]] : [], [U.cardText(f.deck, f.i)]), { pri: 1 });
        if (f.a === 'blow') setTimeout(() => { Snd.blow(); leaves(shownPos[f.p]); }, 1600);
        if (f.a === 'curse') setTimeout(curse, 1500);
        if (f.a === 'king') setTimeout(() => { Snd.king(); floatAt(D.POT, '👑', 'pos'); flash(D.POT); }, 1600);
        if (f.a === 'tox') setTimeout(() => { Snd.ding(); burst(50, 50, ['🍄', '🌀', '⭐', '🦋', '💊'], 14, 36, 'curse'); }, 1700);
        if (f.a === 'tony') setTimeout(() => { Snd.ding(); burst(50, 50, ['🍕', '🍕', '🧀', '🍅', '🍕'], 14, 36, 'curse'); }, 1700);
        await rest(); cb.classList.add('hidden'); break;
      }
      case 'rent': { const to = S.players[f.to]; Snd.bad(); setTimeout(() => Snd.coin(), 500); emote(f.p, '😭'); emote(f.to, '🤑');
        say(`${pl.name} paga ${U.fmt(-f.amt)} reni a ${to.name}.` + (Math.random() < 0.45 ? ' ' + any(['Paga e taci, pezzente.', 'Che inculata.', 'Ti ha aperto come una cozza.', 'Grazie, coglione. Torna presto.', 'Un rene in meno. Te ne resta uno.', 'Si chiama affitto. Più o meno.', 'E adesso piangi pure.']) : ''));
        banner(`${nmH} paga ${U.M(-f.amt)} a <b style="color:${to.color}">${U.tokE(to.tok)} ${U.esc(to.name)}</b>`, 'bad', d); floatAt(shownPos[f.p], '−' + U.fmt(-f.amt), 'neg'); coins(shownPos[f.p], 5); break; }
      case 'cash': emote(f.p, f.amt >= 0 ? '🤑' : '😤'); say(`${pl.name} ${f.amt >= 0 ? 'incassa' : 'paga'} ${U.fmt(Math.abs(f.amt))} reni.` + (Math.random() < 0.4 ? ' ' + any(f.amt >= 0 ? ['Culo sfacciato.', 'Soldi sporchi, ma sempre soldi.', 'Chissà chi ha fregato.'] : ['Che botta.', 'Soldi buttati nel cesso.', 'Ti sta bene.', 'Anche oggi si mangia domani.']) : '')); coins(shownPos[f.p], Math.min(9, 3 + Math.round(Math.abs(f.amt) / 40))); if (f.amt >= 0) { Snd.coin(); banner(`${nmH} incassa ${U.M(f.amt)}${f.why ? ' · ' + U.esc(f.why) : ''}`, 'good', d + 300); floatAt(shownPos[f.p], '+' + U.fmt(f.amt), 'pos'); }
        else { Snd.bad(); banner(`${nmH} paga ${U.M(-f.amt)}${f.why ? ' · ' + U.esc(f.why) : ''}`, 'bad', d + 300); floatAt(shownPos[f.p], '−' + U.fmt(-f.amt), 'neg'); } break;
      case 'pot': Snd.win(); emote(f.p, '👑'); say(`${pl.name} si prende il cappello del Re! Che culo schifoso.`); banner(`👑 ${nmH} si prende il cappello del Re: ${U.M(f.amt)}`, 'good', d); floatAt(D.POT, '+' + U.fmt(f.amt), 'pos'); break;
      case 'swap': { camOver(600); const q = S.players[f.q]; Snd.blow(); say('Scambio di posto!'); quake(350); shownPos[f.p] = f.b; shownPos[f.q] = f.a; placeTokens([f.p, f.q]); setTimeout(() => { flash(f.a); flash(f.b); ring(f.a, q.color); ring(f.b, pl.color); Snd.land(); }, 900);
        banner(`🔀 ${nmH} e <b style="color:${q.color}">${U.tokE(q.tok)} ${U.esc(q.name)}</b> si scambiano di posto`, '', d); break; }
      case 'gather': { camOver(600); say(`Tutti a ${D.spaces[f.pos].n}!`); [0, 0.75, 1.5].forEach((t) => Snd.bell(t)); f.who.forEach((x) => { shownPos[x] = f.pos; }); placeTokens(f.who); setTimeout(() => { flash(f.pos); quake(400); Snd.thud(); }, 900);
        banner(`⚰️ TUTTI a <b>${U.esc(D.spaces[f.pos].n)}</b>`, 'bad', d); break; }
      case 'all': camOver(600); Snd.bad(); say('Pagano tutti!'); S.players.forEach((x, i) => { if (!x.out) floatAt(shownPos[i], '−' + U.fmt(f.amt), 'neg'); }); setTimeout(() => { Snd.coin(); floatAt(D.POT, '👑', 'pos'); flash(D.POT); renderBoard(); }, 700);
        banner(`💸 TUTTI pagano ${U.M(f.amt)}: finiscono nel cappello del Re`, 'bad', d); break;
      case 'jump': camOver(600); Snd.blow(); emote(f.p, '🥴'); say(`${pl.name} si risveglia a ${D.spaces[f.to].n}.`); shownPos[f.p] = f.to; placeTokens(f.p); setTimeout(() => { flash(f.to); ring(f.to, pl.color); Snd.land(); }, 850);
        banner(`🥴 ${nmH} si risveglia a <b>${U.esc(D.spaces[f.to].n)}</b>`, '', d); break;
      case 'buy': emote(f.p, '😎'); say(f.gift ? `${pl.name} eredita ${D.spaces[f.pos].n}.` : f.auc ? `Aggiudicato a ${pl.name}!` : `${pl.name} compra ${D.spaces[f.pos].n}.` + (Math.random() < 0.35 ? ' ' + any(['Bell\'affare di merda.', 'Un altro pezzo di Codogno in mano a un incapace.', 'Riciclaggio fatto bene.', 'Con che soldi, poi.']) : '')); if (f.gift) { Snd.bell(0); setTimeout(() => Snd.coin(), 500); renderBoard(); flash(f.pos); banner(`⚰️ ${nmH} eredita <b>${U.esc(D.spaces[f.pos].n)}</b>. Gratis, a parte il lutto.`, 'good', d); break; }
        if (f.auc) { Snd.gavel(); setTimeout(() => Snd.coin(), 450); } else Snd.register(); renderBoard(); flash(f.pos); banner(`${nmH} ${f.auc ? 'vince l\'asta:' : 'compra'} <b>${U.esc(D.spaces[f.pos].n)}</b> per ${U.M(f.amt)}`, 'good', d); break;
      case 'build': { say(f.up ? (f.h === 5 ? 'Ecomostro! Che schifo meraviglioso.' : any(['Abuso edilizio! Tanto arriva il condono.', 'Un\'altra casetta abusiva. Il geometra è un amico.', 'Cemento e bustarelle.'])) : 'Demolizione.');
        banner(f.up ? (f.h === 5 ? `🏭 ${nmH} tira su un ECOMOSTRO in ${U.esc(D.spaces[f.pos].n)}` : `🏠 ${nmH}: abuso edilizio in ${U.esc(D.spaces[f.pos].n)}`) : `🔨 ${nmH} demolisce in ${U.esc(D.spaces[f.pos].n)}`, f.up ? 'good' : '', d); await buildScene(f); break; }
      case 'hire': { const q = S.players[f.q]; Snd.blow(); setTimeout(() => Snd.bad(), 600); setTimeout(() => { emote(f.q, f.ce); flash(shownPos[f.q]); quake(300); }, 700); emote(f.p, '😈');
        banner(`${f.ce} ${nmH} paga ${U.M(f.fee)} e manda <b>${U.esc(f.who)}</b> da <b style="color:${q.color}">${U.tokE(q.tok)} ${U.esc(q.name)}</b>`, 'bad', d); say(`${pl.name} manda ${f.who} da ${q.name}. ` + any(['Che infame.', 'Che carogna.', 'Bella gente.', 'Complimenti, merda.'])); break; }
      case 'toast': if (f.bad) Snd.bad(); say(f.x); banner(U.esc(f.x), f.bad ? 'bad' : '', d + 400); break;
      case 'trade': Snd.coin(); say('Affare fatto.'); renderBoard(); banner(`🤝 Affare fatto tra ${nmH} e <b>${U.esc(S.players[f.to].name)}</b>`, 'good', d); break;
      case 'turn': camOn(shownPos[f.p], 1100); Snd.turn(); renderPlayers(); renderHudPl(); setTimeout(() => emote(f.p, '👋'), 700);
        if (!greeted) { greeted = true; say('Benvenuti a Codognopoly. La Bassa non perdona. E nemmeno io.', { pri: 1 }); } say(`Tocca a ${pl.name}.` + (Math.random() < 0.3 ? ' ' + any(['Muoviti, che non abbiamo tutta la notte.', 'Vediamo che cazzata fai stavolta.', 'Sveglia!', 'Dai, che la morte non aspetta.']) : '')); break;
      case 'bankrupt': Snd.doom(); Snd.duck(d); emote(f.p, '💀'); say(`${pl.name} è fallito. ` + any(['Condoglianze. No, scherzo: ce ne freghiamo.', 'Può sempre vendere l\'altro rene.', 'Un minuto di silenzio. Anzi, no.', 'Finalmente.']), { pri: 1 }); big('⚰️', 'FALLITO', `${U.esc(pl.name)} lascia Codogno con una Graziella e tanti rimpianti.`, d - 300); break;
      case 'win': Snd.win(); greeted = false; if (pl) say(`Vince ${pl.name}! Codogno è sua. Gli altri possono andare a cagare.`, { pri: 1 }); break;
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
    renderAuction();
    if (nf.length) { fxQ.push(...nf); runFx(); renderStatusLight(); } else if (!fxRunning) renderAll(); else { renderLobby(); }
  }
  function renderStatusLight() { renderTrade(); renderLog(); renderLobby(); if (!fxRunning) { renderStatus(); } else { setH($('#status'), ''); } }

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
    if (now < busyUntil - 200 && a.t !== 'setme' && a.t !== 'bid' && a.t !== 'apass') { note(id, 'Un attimo…'); return; }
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
      aucClock();
      if (now >= S.auction.ends && now >= busyUntil) act(-1, { t: 'tick' });
    }
  }, 100);

  /* ---------- avvio ---------- */
  function boot(resume) {
    $('#resume').classList.add('hidden');
    if (resume) { S = resume.S; keys = resume.keys; room = resume.room; lastFx = S.fxSeq; delete S.busy; delete S.rem; delete S.seq; }
    else newGame();
    renderAll(); connect();
  }
  buildBoard(); U.wakeLock();
  // Se la TV non ce la fa con la vista 3D (pochi fotogrammi al secondo per un po'), si passa da soli a quella piatta.
  if (!navigator.webdriver && window.requestAnimationFrame) {
    let n = 0, t0 = performance.now(), slow = 0;
    const tick = (t) => { n++; if (t - t0 >= 3000) { const fps = n * 1000 / (t - t0); n = 0; t0 = t;
      if (d3 && S && S.phase === 'play' && !document.hidden) { slow = fps < 14 ? slow + 1 : 0; if (slow >= 3) { slow = 0; set3d(false); banner('📺 Questa TV fatica con la vista 3D: passo a quella piatta. Per riprovare, tasto 3D.', '', 6000); } } else slow = 0; }
      requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  { let want = qs.get('flat') ? '0' : null; try { want = want || localStorage.getItem('cdp_3d'); } catch (e) { /* ok */ } set3d(want !== '0'); }
  $('#b3d').onclick = () => set3d(!d3);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  document.addEventListener('click', () => Snd.init());
  document.addEventListener('keydown', () => Snd.init());
  $('#bStart').onclick = () => { Snd.init(); act(-1, { t: 'start' }); };
  const audioUi = () => { $('#bSound').textContent = Snd.on ? '🔊' : '🔇'; $('#bSound').classList.toggle('off', !Snd.on); $('#bMusic').classList.toggle('off', !Snd.musOn); $('#bVoice').classList.toggle('off', !V.on); $('#vol').value = Math.round(Snd.vol * 100); };
  $('#bSound').onclick = () => { Snd.setSfx(!Snd.on); audioUi(); };
  $('#bMusic').onclick = () => { Snd._want = true; Snd.setMusic(!Snd.musOn); audioUi(); };
  $('#bVoice').onclick = () => { Snd.init(); V.setOn(!V.on); audioUi(); if (V.on && !V.say('Voce accesa.', { pri: 1 })) banner(V.has() ? '🗣️ Voce accesa' : '🗣️ Su questo dispositivo manca una voce italiana', V.has() ? 'good' : 'bad', 2600); };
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
  window.__tv = { get S() { return S; }, act, publish, renderAll, camOn, camOver, camDirect, set3d };
})();
