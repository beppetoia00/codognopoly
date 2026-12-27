/* CODOGNOPOLY — motore di gioco (gira sulla TV, che fa da arbitro). */
(function (root) {
  const D = (typeof module !== 'undefined' && module.exports) ? require('./data.js') : root.CDATA;
  const N = D.N;

  const DUR = { roll: 1900, jump: 1000, card: 4900, rent: 1500, cash: 900, buy: 1300, build: 1000, jail: 1700, toast: 1300, bankrupt: 3200, win: 500, pot: 1800, turn: 700, trade: 1800, swap: 1900, gather: 2400, all: 1700, hire: 2000 };
  function dur(f) {
    if (f.t === 'move') return Math.abs(f.n) * 240 + 900;
    if (f.t === 'card') return Math.max(DUR.card, Math.min(8200, 3200 + D.cards[f.deck][f.i].x.length * 32)); // il tempo di leggerla (e di sentirla)
    if (f.t === 'build') return f.up ? (f.h === 5 ? 3500 : 2600) : 1800; // il cantiere si deve vedere
    return DUR[f.t] || 0;
  }

  function newState(room) {
    return { v: 1, room, phase: 'lobby', players: [], own: {}, turn: 0, sub: 'roll', dice: [0, 0], dbl: 0, again: false, pot: 0,
      decks: { imp: [], voc: [] }, auction: null, trade: null, debt: null, card: null, log: [], fx: [], fxSeq: 0, winner: -1, round: 1, tseq: 0 };
  }

  const P = (s, p) => s.players[p];
  const SP = (pos) => D.spaces[pos];
  const active = (s) => s.players.map((x, i) => i).filter((i) => !s.players[i].out);
  function fx(s, o) { o.id = ++s.fxSeq; o.c = s.players.map((x) => x.cash); s.fx.push(o); if (s.fx.length > 18) s.fx.splice(0, s.fx.length - 18); s._busy = (s._busy || 0) + dur(o); }
  function log(s, t) { s.log.push(t); if (s.log.length > 40) s.log.shift(); }
  const nm = (s, p) => P(s, p).name;

  function groupProps(g) { const r = []; D.spaces.forEach((x, i) => { if (x.t === 'street' && x.g === g) r.push(i); }); return r; }
  function ownsGroup(s, p, g) { return groupProps(g).every((i) => s.own[i] && s.own[i].o === p); }
  function countType(s, p, t) { let n = 0; D.spaces.forEach((x, i) => { if (x.t === t && s.own[i] && s.own[i].o === p) n++; }); return n; }
  function isProp(pos) { const t = SP(pos).t; return t === 'street' || t === 'super' || t === 'bar'; }

  function rentFor(s, pos, diceSum) {
    const sp = SP(pos), o = s.own[pos];
    if (!o || o.m) return 0;
    if (sp.t === 'street') { if (o.h > 0) return sp.r[o.h]; return ownsGroup(s, o.o, sp.g) ? sp.r[0] * 2 : sp.r[0]; }
    if (sp.t === 'super') return 25 * Math.pow(2, countType(s, o.o, 'super') - 1);
    if (sp.t === 'bar') return diceSum * (countType(s, o.o, 'bar') >= 2 ? 10 : 4);
    return 0;
  }
  function netWorth(s, p) {
    let w = P(s, p).cash;
    for (const k in s.own) { const o = s.own[k]; if (o.o !== p) continue; const sp = SP(+k); w += o.m ? sp.price / 2 : sp.price; if (o.h) w += o.h * D.groups[sp.g].cost; }
    return w;
  }
  const mortValue = (pos) => SP(pos).price / 2;
  const unmortCost = (pos) => Math.ceil(SP(pos).price / 2 * 1.1);

  function credit(s, to, amt, per) {
    if (to === 'each') { active(s).forEach((i) => { if (i !== s.turn) P(s, i).cash += per; }); }
    else if (to >= 0) P(s, to).cash += amt; else s.pot += amt;
  }
  // Addebita; se non ha abbastanza reni apre la fase "debito".
  function charge(s, p, amt, to, why, per) {
    if (amt <= 0) return true;
    const pl = P(s, p);
    if (pl.cash >= amt) {
      pl.cash -= amt; credit(s, to, amt, per);
      fx(s, { t: to >= 0 ? 'rent' : 'cash', p, to, amt: -amt, why });
      return true;
    }
    s.debt = { p, amt, to, why, per: per || 0 }; s.sub = 'debt';
    log(s, `${pl.name} deve ${amt} reni (${why}) e non li ha. Si mette male.`);
    fx(s, { t: 'toast', p, x: `${pl.name} non ha ${amt} reni. Si vende qualcosa… o un organo.`, bad: 1 });
    return false;
  }
  function gain(s, p, amt, why) { P(s, p).cash += amt; fx(s, { t: 'cash', p, amt, why }); }

  function movePlayer(s, p, n) {
    const pl = P(s, p), from = pl.pos;
    const to = ((from + n) % N + N) % N;
    pl.pos = to;
    fx(s, { t: 'move', p, from, to, n });
    if (n > 0 && from + n >= N) { pl.cash += D.SALARY; fx(s, { t: 'cash', p, amt: D.SALARY, why: 'Pensione della nonna' }); log(s, `${pl.name} passa dalle Poste e ritira la pensione della nonna (+${D.SALARY}).`); }
  }
  function sendJail(s, p) {
    const pl = P(s, p), from = pl.pos;
    pl.pos = D.JAIL; pl.jail = 1; s.again = false;
    fx(s, { t: 'jail', p, from }); log(s, `${pl.name} finisce in ZONA ROSSA. Senza autocertificazione.`);
  }

  function land(s, p, diceSum, depth) {
    const pl = P(s, p), pos = pl.pos, sp = SP(pos);
    if (isProp(pos)) {
      const o = s.own[pos];
      if (!o) { s.sub = 'buy'; return; }
      if (o.o === p) { log(s, `${pl.name} si ferma a casa sua: ${sp.n}.`); return; }
      if (o.m) { log(s, `${sp.n} è ipotecata: ${pl.name} non paga niente. Fortuna dei poveri.`); fx(s, { t: 'toast', p, x: `${sp.n} è ipotecata: gratis!` }); return; }
      const r = rentFor(s, pos, diceSum);
      log(s, `${pl.name} paga ${r} reni a ${nm(s, o.o)} per ${sp.n}.`);
      charge(s, p, r, o.o, `affitto ${sp.n}`);
      return;
    }
    if (sp.t === 'card') return draw(s, p, sp.deck, diceSum, depth || 0);
    if (sp.t === 'tax') { log(s, `${pl.name}: ${sp.n}, ${sp.amt} reni. ${sp.d}`); charge(s, p, sp.amt, -1, sp.n); return; }
    if (sp.t === 'gojail') return sendJail(s, p);
    if (sp.t === 'free') {
      if (s.pot > 0) { const a = s.pot; s.pot = 0; pl.cash += a; fx(s, { t: 'pot', p, amt: a }); log(s, `${pl.name} si siede sulla Panchina del Re e si prende il cappello: +${a} reni.`); }
      else log(s, `${pl.name} si siede sulla Panchina del Re. Il cappello è vuoto. Il Re ride.`);
    }
  }

  function shuffle(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function draw(s, p, deck, diceSum, depth) {
    if (!s.decks[deck].length) s.decks[deck] = shuffle(D.cards[deck].map((x, i) => i), s._rng);
    const i = s.decks[deck].pop(), c = D.cards[deck][i], pl = P(s, p);
    s.card = { deck, i, p };
    fx(s, { t: 'card', deck, i, p, a: c.a || '' });
    log(s, `${pl.name} pesca: «${c.x}»`);
    switch (c.k) {
      case 'cash': if (c.v > 0) gain(s, p, c.v, 'carta'); else charge(s, p, -c.v, -1, 'carta'); break;
      case 'cashpot': pl.cash += c.v; s.pot += c.pot; fx(s, { t: 'cash', p, amt: c.v, why: 'carta' }); break;
      case 'move': movePlayer(s, p, c.v); if (depth < 3) land(s, p, diceSum, depth + 1); break;
      case 'to': { const n = ((c.v - pl.pos) % N + N) % N; if (n) movePlayer(s, p, n); if (depth < 3) land(s, p, diceSum, depth + 1); break; }
      case 'super': { let n = 1; while (SP((pl.pos + n) % N).t !== 'super') n++; movePlayer(s, p, n); land(s, p, diceSum, depth + 1); break; }
      case 'jail': sendJail(s, p); break;
      case 'free': pl.jailCards++; break;
      case 'repair': {
        let h = 0, e = 0; for (const k in s.own) { const o = s.own[k]; if (o.o === p) { if (o.h === 5) e++; else h += o.h; } }
        const tot = h * c.h + e * c.e;
        if (tot > 0) charge(s, p, tot, -1, 'carta'); else fx(s, { t: 'toast', p, x: `${pl.name} non ha case: non paga niente. Povero ma libero.` });
        break;
      }
      case 'each': {
        const others = active(s).filter((x) => x !== p);
        if (c.v > 0) { let tot = 0; others.forEach((o) => { const a = Math.min(P(s, o).cash, c.v); P(s, o).cash -= a; tot += a; }); pl.cash += tot; fx(s, { t: 'cash', p, amt: tot, why: 'carta' }); }
        else charge(s, p, -c.v * others.length, 'each', 'carta', -c.v);
        break;
      }
      /* ---- imprevisti speciali ---- */
      case 'swap': {
        const cand = active(s).filter((x) => x !== p && !P(s, x).jail);
        if (!cand.length) { fx(s, { t: 'toast', p, x: 'Nessuno con cui scambiarsi: sono tutti in Zona Rossa.' }); break; }
        const q = cand[Math.floor(s._rng() * cand.length)], a = pl.pos, b = P(s, q).pos;
        pl.pos = b; P(s, q).pos = a; fx(s, { t: 'swap', p, q, a, b }); log(s, `${pl.name} e ${nm(s, q)} si scambiano di posto.`);
        break;
      }
      case 'allto': {
        const who = active(s).filter((x) => !P(s, x).jail); who.forEach((x) => { P(s, x).pos = c.v; });
        fx(s, { t: 'gather', p, pos: c.v, who }); log(s, `Tutti a: ${SP(c.v).n}.`);
        break;
      }
      case 'allpay': {
        let tot = 0; active(s).forEach((x) => { const a = Math.min(P(s, x).cash, c.v); P(s, x).cash -= a; tot += a; }); s.pot += tot;
        fx(s, { t: 'all', p, amt: c.v }); log(s, `Tutti pagano ${c.v} reni: ${tot} finiscono nel cappello del Re.`);
        break;
      }
      case 'tele': {
        const ok = []; D.spaces.forEach((x, i) => { if (i !== pl.pos && x.t !== 'card' && x.t !== 'gojail') ok.push(i); });
        pl.pos = ok[Math.floor(s._rng() * ok.length)]; fx(s, { t: 'jump', p, to: pl.pos }); log(s, `${pl.name} si risveglia a: ${SP(pl.pos).n}.`);
        if (depth < 3) land(s, p, diceSum, depth + 1);
        break;
      }
      case 'steal': case 'robin': case 'potpoor': {
        const act = active(s), by = (dir, list) => list.slice().sort((x, y) => dir * (P(s, x).cash - P(s, y).cash))[0];
        if (c.k === 'steal') {
          const rich = by(-1, act.filter((x) => x !== p)); if (rich == null) break;
          const a = Math.min(P(s, rich).cash, c.v); P(s, rich).cash -= a; pl.cash += a;
          fx(s, { t: 'rent', p: rich, to: p, amt: -a, why: 'carta' }); log(s, `${nm(s, rich)} allunga ${a} reni a ${pl.name}.`);
        } else if (c.k === 'robin') {
          const rich = by(-1, act), poor = by(1, act);
          if (rich === poor || P(s, rich).cash === P(s, poor).cash) { fx(s, { t: 'toast', p, x: 'Siete tutti poveri uguali: non paga nessuno.' }); break; }
          const a = Math.min(P(s, rich).cash, c.v); P(s, rich).cash -= a; P(s, poor).cash += a;
          fx(s, { t: 'rent', p: rich, to: poor, amt: -a, why: 'patrimoniale' }); log(s, `Patrimoniale: ${nm(s, rich)} versa ${a} reni a ${nm(s, poor)}.`);
        } else {
          const poor = by(1, act);
          if (s.pot > 0) { const a = s.pot; s.pot = 0; P(s, poor).cash += a; fx(s, { t: 'pot', p: poor, amt: a }); log(s, `Il Re rovescia il cappello in testa a ${nm(s, poor)}: +${a} reni.`); }
          else fx(s, { t: 'toast', p, x: 'Il cappello del Re è vuoto. Il Re si commuove lo stesso.' });
        }
        break;
      }
      case 'pct': {
        const a = Math.floor(pl.cash * c.v / 1000) * 10;
        if (a > 0) charge(s, p, a, -1, 'carta'); else fx(s, { t: 'toast', p, x: `${pl.name} non ha niente da farsi pignorare.` });
        break;
      }
      case 'lotto': if (s._rng() < 0.5) gain(s, p, c.v, 'Gratta e Vinci'); else charge(s, p, c.lose, -1, 'Gratta e Vinci'); break;
      case 'hire': { // un personaggio losco: chi pesca decide dal telefono se pagarlo e contro chi mandarlo
        if (!active(s).some((x) => x !== p)) break;
        if (pl.cash < c.fee) { fx(s, { t: 'toast', p, x: `${pl.name} non ha ${c.fee} reni: ${c.who} se ne va schifato.` }); log(s, `${pl.name} non può permettersi ${c.who}.`); break; }
        s.hire = { p, deck, i, fee: c.fee, job: c.job }; s.sub = 'hire';
        break;
      }
      case 'ruspa': {
        let best = -1; for (const k in s.own) { const o = s.own[k]; if (o.o === p && o.h > 0 && (best < 0 || o.h > s.own[best].h)) best = +k; }
        if (best < 0) { gain(s, p, c.v, 'onestà involontaria'); break; }
        s.own[best].h--; fx(s, { t: 'build', p, pos: best, h: s.own[best].h, up: 0 }); log(s, `La ruspa del Comune demolisce in ${SP(best).n}.`);
        break;
      }
      case 'inherit': {
        const free = []; D.spaces.forEach((x, i) => { if (isProp(i) && !s.own[i]) free.push(i); });
        if (!free.length) { gain(s, p, 100, 'eredità in contanti'); break; }
        const pos = free[Math.floor(s._rng() * free.length)]; s.own[pos] = { o: p, h: 0, m: false };
        fx(s, { t: 'buy', p, pos, amt: 0, gift: 1 }); log(s, `${pl.name} eredita ${SP(pos).n}. Gratis, a parte il lutto.`);
        break;
      }
    }
  }

  function finish(s) {
    if (s.phase !== 'play') return;
    if (s.sub === 'buy' || s.sub === 'debt' || s.sub === 'auction' || s.sub === 'hire') return;
    const cur = P(s, s.turn);
    if (cur.out) return nextTurn(s);
    s.sub = (s.again && cur.jail === 0) ? 'roll' : 'end';
  }
  function nextTurn(s) {
    s.dbl = 0; s.again = false; s.debt = null; s.hire = null;
    const n = s.players.length;
    for (let g = 0; g < 3 * n + 3; g++) {
      s.turn = (s.turn + 1) % n; if (s.turn === 0) s.round++;
      const q = P(s, s.turn); if (q.out) continue;
      // chi è «in botta» (carta dello Spacciatore) salta il turno
      if (q.skip > 0 && active(s).length > 1) { q.skip--; fx(s, { t: 'toast', p: s.turn, bad: 1, x: `${q.name} è ancora in botta: salta il turno.` }); log(s, `${q.name} è ancora in botta e salta il turno.`); continue; }
      break;
    }
    s.sub = 'roll';
    fx(s, { t: 'turn', p: s.turn });
  }
  function checkWin(s) {
    const a = active(s);
    if (a.length <= 1 && s.phase === 'play') { s.phase = 'over'; s.winner = a.length ? a[0] : -1; s.sub = 'over'; s.auction = null; s.trade = null; s.debt = null;
      fx(s, { t: 'win', p: s.winner }); if (a.length) log(s, `${nm(s, a[0])} VINCE. Codogno è sua. Gli altri possono emigrare.`); return true; }
    return false;
  }
  function doBankrupt(s, p, to) {
    const pl = P(s, p);
    const toPl = (typeof to === 'number' && to >= 0 && !P(s, to).out) ? P(s, to) : null;
    let extra = 0;
    for (const k in s.own) {
      const o = s.own[k]; if (o.o !== p) continue;
      const sp = SP(+k);
      if (o.h) { extra += o.h * D.groups[sp.g].cost / 2; o.h = 0; }
      if (toPl) o.o = to; else delete s.own[k];
    }
    if (toPl) { toPl.cash += Math.max(0, pl.cash) + extra; toPl.jailCards += pl.jailCards; }
    pl.cash = 0; pl.jailCards = 0; pl.out = true; pl.jail = 0;
    if (s.trade && (s.trade.from === p || s.trade.to === p)) s.trade = null;
    fx(s, { t: 'bankrupt', p, to: toPl ? to : -1 });
    log(s, `${pl.name} FALLISCE.${toPl ? ' Tutto passa a ' + toPl.name + '.' : ' Il Comune si riprende tutto.'} Resta solo la Graziella.`);
    if (checkWin(s)) return;
    if (s.hire && s.hire.p === p) s.hire = null;
    if (p === s.turn) { s.debt = null; s.auction = null; nextTurn(s); }
  }

  function validTrade(s, tr) {
    const a = P(s, tr.from), b = P(s, tr.to);
    if (!a || !b || a.out || b.out || tr.from === tr.to) return 'Scambio non valido';
    const chk = (side, who, pl) => {
      if (!Number.isInteger(side.cash) || side.cash < 0 || side.cash > pl.cash) return 'Reni insufficienti';
      if (!Number.isInteger(side.cards) || side.cards < 0 || side.cards > pl.jailCards) return 'Autocertificazioni insufficienti';
      if (!Array.isArray(side.props)) return 'Scambio non valido';
      for (const pos of side.props) {
        const o = s.own[pos]; if (!o || o.o !== who) return 'Proprietà non più disponibile';
        const sp = SP(pos); if (sp.t === 'street' && groupProps(sp.g).some((i) => s.own[i] && s.own[i].h > 0)) return `Prima demolisci le case del gruppo ${D.groups[sp.g].n}`;
      }
      return null;
    };
    const e = chk(tr.g, tr.from, a) || chk(tr.r, tr.to, b); if (e) return e;
    if (!tr.g.cash && !tr.g.cards && !tr.g.props.length && !tr.r.cash && !tr.r.cards && !tr.r.props.length) return 'Scambio vuoto';
    return null;
  }

  const MANAGE = ['roll', 'end', 'debt'];

  /* apply: p = indice giocatore (o -1 per l'host). Ritorna {ok, err}. */
  function apply(s, p, a, now, rng) {
    s._busy = 0; s._rng = rng || Math.random; now = now || Date.now();
    const R = (err) => ({ ok: false, err });
    const OK = { ok: true };
    const d6 = () => 1 + Math.floor(s._rng() * 6);

    if (a.t === 'join') {
      if (s.phase !== 'lobby') return R('La partita è già iniziata');
      if (s.players.length >= D.MAX_PLAYERS) return R(`Tavolo pieno (max ${D.MAX_PLAYERS})`);
      let tok = +a.tok || 0; const used = s.players.map((x) => x.tok);
      if (used.includes(tok) || !D.tokens[tok]) tok = D.tokens.findIndex((x, i) => !used.includes(i));
      const name = String(a.name || '').trim().slice(0, 14) || D.tokens[tok].n;
      s.players.push({ name, tok, color: D.colors[s.players.length], cash: D.START_CASH, pos: 0, jail: 0, jailCards: 0, out: false });
      log(s, `${name} si siede al tavolo con ${D.tokens[tok].n}.`);
      return OK;
    }
    if (a.t === 'setme') { // cambio nome/pedina in lobby
      if (s.phase !== 'lobby' || !P(s, p)) return R('No');
      const used = s.players.filter((x, i) => i !== p).map((x) => x.tok);
      if (a.tok != null && D.tokens[a.tok] && !used.includes(+a.tok)) P(s, p).tok = +a.tok;
      if (a.name) P(s, p).name = String(a.name).trim().slice(0, 14) || P(s, p).name;
      return OK;
    }
    if (a.t === 'start') {
      if (s.phase !== 'lobby') return R('Già iniziata');
      if (s.players.length < 2) return R('Servono almeno 2 giocatori');
      s.phase = 'play'; s.turn = Math.floor(s._rng() * s.players.length); s.sub = 'roll'; s.round = 1;
      s.decks.imp = shuffle(D.cards.imp.map((x, i) => i), s._rng); s.decks.voc = shuffle(D.cards.voc.map((x, i) => i), s._rng);
      log(s, `Si comincia! Inizia ${nm(s, s.turn)}. Che vinca il meno onesto.`);
      fx(s, { t: 'toast', p: s.turn, x: `Si comincia! Tocca a ${nm(s, s.turn)}` });
      return OK;
    }
    if (a.t === 'endgame') {
      if (s.phase !== 'play') return R('No');
      let best = -1, bw = -1; active(s).forEach((i) => { const w = netWorth(s, i); if (w > bw) { bw = w; best = i; } });
      s.phase = 'over'; s.sub = 'over'; s.winner = best; s.auction = null; s.trade = null; s.debt = null;
      fx(s, { t: 'win', p: best }); log(s, `Partita chiusa: vince ${nm(s, best)} con un patrimonio di ${bw} reni.`);
      return OK;
    }
    if (s.phase !== 'play') return R('Partita non in corso');

    if (a.t === 'tick') {
      if (s.sub === 'auction' && s.auction && now >= s.auction.ends) { endAuction(s); return OK; }
      return R('');
    }
    if (a.t === 'kick') { // l'host espelle un giocatore
      const k = +a.who; if (!P(s, k) || P(s, k).out) return R('No');
      if (s.sub === 'auction' || s.sub === 'buy') return R('Aspetta la fine dell\'asta');
      doBankrupt(s, k, -1); return OK;
    }

    const pl = P(s, p);
    if (!pl || pl.out) return R('Non sei in partita');
    const mine = p === s.turn;

    switch (a.t) {
      case 'roll': {
        if (!mine || s.sub !== 'roll') return R('Non tocca a te');
        const d1 = d6(), d2 = d6(), sum = d1 + d2, dbl = d1 === d2;
        s.dice = [d1, d2]; s.card = null;
        fx(s, { t: 'roll', p, d: [d1, d2] });
        s.sub = 'res';
        if (pl.jail > 0) {
          s.again = false;
          if (dbl) { pl.jail = 0; log(s, `${pl.name} fa doppio ${d1} ed evade dalla Zona Rossa!`); movePlayer(s, p, sum); land(s, p, sum, 0); }
          else if (pl.jail >= 3) {
            pl.jail = 0; log(s, `${pl.name}: terzo tentativo fallito. Paga la multa e esce.`);
            if (charge(s, p, D.JAIL_FINE, -1, 'multa Zona Rossa')) { movePlayer(s, p, sum); land(s, p, sum, 0); }
          } else { pl.jail++; log(s, `${pl.name} tira ${d1}+${d2}: niente doppio, resta in Zona Rossa.`); fx(s, { t: 'toast', p, x: `Niente doppio: ${pl.name} resta in Zona Rossa` }); s.sub = 'end'; return OK; }
        } else {
          if (dbl) {
            s.dbl++;
            if (s.dbl >= 3) { log(s, `${pl.name}: tre doppi di fila. Troppa fortuna è sospetta.`); sendJail(s, p); s.sub = 'end'; return OK; }
            s.again = true;
          } else s.again = false;
          log(s, `${pl.name} tira ${d1}+${d2}${dbl ? ' (doppio!)' : ''}.`);
          movePlayer(s, p, sum); land(s, p, sum, 0);
        }
        if (s.sub === 'res') finish(s);
        return OK;
      }
      case 'jailpay': {
        if (!mine || s.sub !== 'roll' || pl.jail === 0) return R('No');
        if (pl.cash < D.JAIL_FINE) return R('Non hai abbastanza reni');
        pl.cash -= D.JAIL_FINE; s.pot += D.JAIL_FINE; pl.jail = 0;
        fx(s, { t: 'cash', p, amt: -D.JAIL_FINE, why: 'multa' }); log(s, `${pl.name} paga ${D.JAIL_FINE} reni di multa ed esce dalla Zona Rossa.`);
        return OK;
      }
      case 'jailcard': {
        if (!mine || s.sub !== 'roll' || pl.jail === 0 || pl.jailCards < 1) return R('No');
        pl.jailCards--; pl.jail = 0; fx(s, { t: 'toast', p, x: `${pl.name} sventola l'autocertificazione ed esce!` }); log(s, `${pl.name} usa l'autocertificazione ed esce dalla Zona Rossa.`);
        return OK;
      }
      case 'buy': {
        if (!mine || s.sub !== 'buy') return R('No');
        const sp = SP(pl.pos); if (pl.cash < sp.price) return R('Non hai abbastanza reni');
        pl.cash -= sp.price; s.own[pl.pos] = { o: p, h: 0, m: false };
        fx(s, { t: 'buy', p, pos: pl.pos, amt: sp.price }); log(s, `${pl.name} compra ${sp.n} per ${sp.price} reni.`);
        s.sub = 'res'; finish(s); return OK;
      }
      case 'pass': {
        if (!mine || s.sub !== 'buy') return R('No');
        s.auction = { pos: pl.pos, bid: 0, lead: -1, out: [], ends: now + 15000 }; s.sub = 'auction';
        fx(s, { t: 'toast', p, x: `${pl.name} rinuncia: ${SP(pl.pos).n} va ALL'ASTA!` }); log(s, `${pl.name} non compra ${SP(pl.pos).n}: asta!`);
        return OK;
      }
      case 'bid': {
        const au = s.auction; if (s.sub !== 'auction' || !au) return R('Nessuna asta');
        if (au.out.includes(p)) return R('Hai già passato');
        const amt = +a.amt; if (!Number.isInteger(amt) || amt <= au.bid || amt < 10) return R('Offerta troppo bassa');
        if (amt > pl.cash) return R('Non hai abbastanza reni');
        au.bid = amt; au.lead = p; au.ends = now + 9000;
        return OK;
      }
      case 'apass': {
        const au = s.auction; if (s.sub !== 'auction' || !au) return R('Nessuna asta');
        if (au.lead === p) return R('Stai vincendo tu!');
        if (!au.out.includes(p)) au.out.push(p);
        if (active(s).every((i) => i === au.lead || au.out.includes(i))) endAuction(s);
        return OK;
      }
      case 'hire': {
        const h = s.hire; if (!mine || s.sub !== 'hire' || !h) return R('No');
        const c = D.cards[h.deck][h.i], q = +a.to, t = P(s, q);
        if (!t || t.out || q === p) return R('Scegli un avversario');
        if (pl.cash < c.fee) return R('Non hai abbastanza reni');
        if (c.job === 'jail' && t.jail) return R(`${t.name} è già in Zona Rossa`);
        pl.cash -= c.fee; s.pot += c.fee; s.hire = null; s.sub = 'res';
        fx(s, { t: 'hire', p, q, ce: c.ce, who: c.who, fee: c.fee }); log(s, `${pl.name} paga ${c.fee} reni a ${c.who} e lo manda da ${t.name}.`);
        if (c.job === 'skip') { t.skip = (t.skip || 0) + 1; fx(s, { t: 'toast', p: q, bad: 1, x: `${t.name} è in botta: salterà il prossimo turno.` }); log(s, `${t.name} salterà il prossimo turno.`); }
        else if (c.job === 'rob') { const m = Math.min(Math.max(0, t.cash), c.v); t.cash -= m; pl.cash += m; fx(s, { t: 'rent', p: q, to: p, amt: -m, why: 'scippo' }); log(s, `${c.who} scippano ${m} reni a ${t.name} e li portano a ${pl.name}.`); }
        else if (c.job === 'wreck') {
          let best = -1; for (const k in s.own) { const o = s.own[k]; if (o.o === q && o.h > 0 && (best < 0 || o.h > s.own[best].h)) best = +k; }
          if (best >= 0) { s.own[best].h--; fx(s, { t: 'build', p: q, pos: best, h: s.own[best].h, up: 0 }); log(s, `${c.who} smonta una costruzione di ${t.name} in ${SP(best).n}.`); }
          else { const m = Math.min(Math.max(0, t.cash), c.v); t.cash -= m; s.pot += m; fx(s, { t: 'cash', p: q, amt: -m, why: c.who }); log(s, `${c.who} alleggerisce ${t.name} di ${m} reni: finiscono nel cappello del Re.`); }
        } else if (c.job === 'jail') { const ag = s.again; sendJail(s, q); s.again = ag; }
        finish(s); return OK;
      }
      case 'nohire': {
        const h = s.hire; if (!mine || s.sub !== 'hire' || !h) return R('No');
        const c = D.cards[h.deck][h.i]; s.hire = null; s.sub = 'res';
        fx(s, { t: 'toast', p, x: `${pl.name} manda via ${c.who}. Che persona per bene.` }); log(s, `${pl.name} manda via ${c.who}.`);
        finish(s); return OK;
      }
      case 'end': {
        if (!mine || s.sub !== 'end') return R('No');
        nextTurn(s); return OK;
      }
      case 'paydebt': {
        const d = s.debt; if (s.sub !== 'debt' || !d || d.p !== p) return R('No');
        if (pl.cash < d.amt) return R('Non hai ancora abbastanza reni');
        pl.cash -= d.amt; credit(s, d.to, d.amt, d.per);
        fx(s, { t: d.to >= 0 ? 'rent' : 'cash', p, to: d.to, amt: -d.amt, why: d.why }); log(s, `${pl.name} salda il debito di ${d.amt} reni.`);
        s.debt = null; s.sub = 'res'; finish(s); return OK;
      }
      case 'bankrupt': {
        const d = s.debt; if (s.sub !== 'debt' || !d || d.p !== p) return R('No');
        if (typeof d.to === 'number' && d.to >= 0) P(s, d.to).cash += 0;
        doBankrupt(s, p, d.to); return OK;
      }
      case 'quit': {
        if (s.sub === 'auction' || s.sub === 'buy') return R('Aspetta un attimo');
        doBankrupt(s, p, (s.debt && s.debt.p === p) ? s.debt.to : -1); return OK;
      }
      case 'build': case 'sell': case 'mort': case 'unmort': {
        if (!MANAGE.includes(s.sub)) return R('Adesso non si può');
        const pos = +a.pos, o = s.own[pos], sp = SP(pos); if (!o || o.o !== p) return R('Non è tua');
        if (a.t === 'build' || a.t === 'sell') {
          if (sp.t !== 'street') return R('Qui non si costruisce');
          const gp = groupProps(sp.g), cost = D.groups[sp.g].cost;
          if (a.t === 'build') {
            if (!ownsGroup(s, p, sp.g)) return R('Ti serve tutto il gruppo');
            if (gp.some((i) => s.own[i].m)) return R('C\'è un\'ipoteca nel gruppo');
            if (o.h >= 5) return R('Più di un ecomostro non si può');
            if (o.h > Math.min(...gp.map((i) => s.own[i].h))) return R('Costruisci in modo uniforme');
            if (pl.cash < cost) return R('Non hai abbastanza reni');
            pl.cash -= cost; o.h++;
            fx(s, { t: 'build', p, pos, h: o.h, up: 1 }); log(s, o.h === 5 ? `${pl.name} tira su un ECOMOSTRO in ${sp.n}. Il Comune finge di non vedere.` : `${pl.name} costruisce una casetta abusiva in ${sp.n}.`);
          } else {
            if (o.h < 1) return R('Niente da demolire');
            if (o.h < Math.max(...gp.map((i) => s.own[i].h))) return R('Demolisci in modo uniforme');
            o.h--; pl.cash += cost / 2;
            fx(s, { t: 'build', p, pos, h: o.h, up: 0 }); log(s, `${pl.name} demolisce in ${sp.n} e recupera ${cost / 2} reni.`);
          }
        } else if (a.t === 'mort') {
          if (o.m) return R('Già ipotecata');
          if (sp.t === 'street' && groupProps(sp.g).some((i) => s.own[i] && s.own[i].o === p && s.own[i].h > 0)) return R('Prima demolisci le case del gruppo');
          o.m = true; pl.cash += mortValue(pos);
          fx(s, { t: 'cash', p, amt: mortValue(pos), why: 'ipoteca' }); log(s, `${pl.name} ipoteca ${sp.n}. La banca si lecca i baffi.`);
        } else {
          if (!o.m) return R('Non è ipotecata');
          const c = unmortCost(pos); if (pl.cash < c) return R('Non hai abbastanza reni');
          o.m = false; pl.cash -= c;
          fx(s, { t: 'cash', p, amt: -c, why: 'riscatto' }); log(s, `${pl.name} riscatta ${sp.n}.`);
        }
        return OK;
      }
      case 'trade': {
        if (!MANAGE.includes(s.sub)) return R('Adesso non si può');
        if (s.trade) return R('C\'è già uno scambio in corso');
        const cl = (x) => ({ cash: Math.max(0, Math.floor(+((x || {}).cash) || 0)), cards: Math.max(0, Math.floor(+((x || {}).cards) || 0)), props: [...new Set((((x || {}).props) || []).map(Number))] });
        const tr = { id: ++s.tseq, from: p, to: +a.to, g: cl(a.give), r: cl(a.get) };
        const e = validTrade(s, tr); if (e) return R(e);
        s.trade = tr;
        fx(s, { t: 'toast', p, x: `${pl.name} propone uno scambio a ${nm(s, tr.to)} 🤝` }); log(s, `${pl.name} propone uno scambio a ${nm(s, tr.to)}.`);
        return OK;
      }
      case 'tyes': {
        const tr = s.trade; if (!tr || tr.to !== p) return R('No');
        if (!MANAGE.includes(s.sub)) return R('Aspetta un attimo');
        const e = validTrade(s, tr); if (e) { s.trade = null; return R(e); }
        const A = P(s, tr.from), B = P(s, tr.to);
        A.cash += tr.r.cash - tr.g.cash; B.cash += tr.g.cash - tr.r.cash;
        A.jailCards += tr.r.cards - tr.g.cards; B.jailCards += tr.g.cards - tr.r.cards;
        tr.g.props.forEach((i) => { s.own[i].o = tr.to; }); tr.r.props.forEach((i) => { s.own[i].o = tr.from; });
        s.trade = null;
        fx(s, { t: 'trade', p: tr.from, to: tr.to }); log(s, `Affare fatto tra ${A.name} e ${B.name}. Uno dei due si pentirà.`);
        return OK;
      }
      case 'tno': case 'tcancel': {
        const tr = s.trade; if (!tr || (a.t === 'tno' ? tr.to !== p : tr.from !== p)) return R('No');
        s.trade = null;
        if (a.t === 'tno') { fx(s, { t: 'toast', p, x: `${pl.name} rifiuta lo scambio. Con disprezzo.` }); log(s, `${pl.name} rifiuta lo scambio.`); }
        return OK;
      }
    }
    return R('Azione sconosciuta');
  }

  function endAuction(s) {
    const au = s.auction; if (!au) return;
    const sp = SP(au.pos);
    if (au.lead >= 0) {
      const w = P(s, au.lead); w.cash -= au.bid; s.own[au.pos] = { o: au.lead, h: 0, m: false };
      fx(s, { t: 'buy', p: au.lead, pos: au.pos, amt: au.bid, auc: 1 }); log(s, `${w.name} si aggiudica ${sp.n} all'asta per ${au.bid} reni.`);
    } else { fx(s, { t: 'toast', p: s.turn, x: `Nessuno vuole ${sp.n}. Nemmeno regalata.` }); log(s, `Asta deserta per ${sp.n}.`); }
    s.auction = null; s.sub = 'res'; finish(s);
  }

  const E = { newState, apply, rentFor, netWorth, groupProps, ownsGroup, countType, isProp, mortValue, unmortCost, validTrade, active, dur, DUR };
  if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.CENGINE = E;
})(typeof self !== 'undefined' ? self : this);
