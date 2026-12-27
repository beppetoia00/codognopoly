const E = require('../engine.js'), D = require('../data.js');
let seed = +process.argv[2] || 1;
const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = (a) => a[Math.floor(rng() * a.length)];
let games = 0, steps = 0, stats = { over: 0, bankrupt: 0, builds: 0, trades: 0, auctions: 0, cards: 0, maxSteps: 0, stuck: 0 };
for (let g = 0; g < 400; g++) {
  const s = E.newState('TEST'); const n = 2 + Math.floor(rng() * 7); let now = 1000;
  for (let i = 0; i < n; i++) { const r = E.apply(s, -1, { t: 'join', name: 'P' + i, tok: i }, now, rng); if (!r.ok) throw new Error('join ' + r.err); }
  if (!E.apply(s, -1, { t: 'start' }, now, rng).ok) throw new Error('start');
  let k = 0, lastFx = 0;
  while (s.phase === 'play' && k < 6000) {
    k++; now += 500;
    const cur = s.turn, pl = s.players[cur]; let r;
    // invarianti
    for (const p of s.players) { if (p.cash < 0) throw new Error('cash negativo ' + JSON.stringify(p)); if (!Number.isFinite(p.cash) || p.cash % 1) throw new Error('cash non intero ' + p.cash); }
    if (pl.out) throw new Error('turno a giocatore fallito');
    for (const key in s.own) { const o = s.own[key]; if (s.players[o.o].out) throw new Error('proprietà di un fallito'); if (o.h < 0 || o.h > 5) throw new Error('case'); if (o.m && o.h) throw new Error('ipoteca con case'); }
    // gestione casuale da parte di un giocatore qualsiasi
    if (rng() < 0.35 && ['roll', 'end', 'debt'].includes(s.sub)) {
      const p = pick(E.active(s)), mine = Object.keys(s.own).filter((x) => s.own[x].o === p).map(Number);
      if (mine.length) { const t = pick(['build', 'build', 'build', 'sell', 'mort', 'unmort']); r = E.apply(s, p, { t, pos: pick(mine) }, now, rng); if (r.ok && t === 'build') stats.builds++; }
      if (rng() < 0.15 && !s.trade) { const o = pick(E.active(s).filter((x) => x !== p).concat([p])); const theirs = Object.keys(s.own).filter((x) => s.own[x].o === o).map(Number);
        r = E.apply(s, p, { t: 'trade', to: o, give: { cash: Math.floor(rng() * 100), props: mine.length && rng() < .5 ? [pick(mine)] : [] }, get: { cash: 0, props: theirs.length ? [pick(theirs)] : [] } }, now, rng); }
    }
    if (s.trade && rng() < 0.7) { r = E.apply(s, s.trade.to, { t: rng() < 0.6 ? 'tyes' : 'tno' }, now, rng); if (r.ok) stats.trades++; }
    if (s.phase !== 'play') break;
    const c2 = s.turn, p2 = s.players[c2];
    switch (s.sub) {
      case 'roll': if (p2.jail && rng() < .3) E.apply(s, c2, { t: p2.jailCards ? 'jailcard' : 'jailpay' }, now, rng); r = E.apply(s, c2, { t: 'roll' }, now, rng); if (!r.ok) throw new Error('roll rifiutato: ' + r.err); break;
      case 'buy': r = E.apply(s, c2, { t: rng() < 0.75 ? 'buy' : 'pass' }, now, rng); if (!r.ok) { r = E.apply(s, c2, { t: 'pass' }, now, rng); if (!r.ok) throw new Error('pass'); } if (s.sub === 'auction') stats.auctions++; break;
      case 'auction': { const a = s.auction; const p = pick(E.active(s)); const x = rng();
        if (x < 0.5) E.apply(s, p, { t: 'bid', amt: a.bid + pick([10, 50, 100]) }, now, rng); else if (x < 0.8) E.apply(s, p, { t: 'apass' }, now, rng); else { now += 20000; E.apply(s, -1, { t: 'tick' }, now, rng); } break; }
      case 'hire': { const o = E.active(s).filter((x) => x !== c2); r = rng() < 0.7 ? E.apply(s, c2, { t: 'hire', to: pick(o) }, now, rng) : { ok: false }; if (!r.ok) { r = E.apply(s, c2, { t: 'nohire' }, now, rng); if (!r.ok) throw new Error('nohire'); } stats.hires = (stats.hires || 0) + 1; break; }
      case 'end': r = E.apply(s, c2, { t: 'end' }, now, rng); if (!r.ok) throw new Error('end'); break;
      case 'debt': { const d = s.debt; if (d.p !== c2) throw new Error('debitore diverso dal turno');
        const mine = Object.keys(s.own).filter((x) => s.own[x].o === c2).map(Number);
        for (const pos of mine) { while (s.own[pos] && s.own[pos].h > 0 && p2.cash < d.amt) { let any = false; for (const q of mine) if (E.apply(s, c2, { t: 'sell', pos: q }, now, rng).ok) any = true; if (!any) break; } }
        for (const pos of mine) if (p2.cash < d.amt) E.apply(s, c2, { t: 'mort', pos }, now, rng);
        r = E.apply(s, c2, { t: 'paydebt' }, now, rng); if (!r.ok) { r = E.apply(s, c2, { t: 'bankrupt' }, now, rng); if (!r.ok) throw new Error('bankrupt'); stats.bankrupt++; } break; }
      default: throw new Error('sub inattesa ' + s.sub);
    }
    if (s.fxSeq < lastFx) throw new Error('fx'); lastFx = s.fxSeq;
    JSON.stringify(s);
  }
  if (s.phase === 'over') { stats.over++; if (s.winner < 0) throw new Error('nessun vincitore'); } else stats.stuck++;
  stats.maxSteps = Math.max(stats.maxSteps, k); games++; steps += k;
}
console.log('OK', { games, steps, ...stats });
