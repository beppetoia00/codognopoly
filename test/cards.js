// Collaudo delle carte speciali: forza ogni carta e controlla l'effetto sul motore.
const D = require('../data.js'), E = require('../engine.js');
const fails = []; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };
function setup(deck, idx, tweak) {
  const s = E.newState('TEST'); ['A', 'B', 'C', 'D'].forEach((n, i) => E.apply(s, -1, { t: 'join', name: n, tok: i })); E.apply(s, -1, { t: 'start' }, 1, () => 0);
  s.turn = 0; s.sub = 'roll'; s.again = false; s.dbl = 0; s.players.forEach((p, i) => { p.pos = [0, 5, 15, 25][i]; p.cash = [1000, 2000, 300, 40][i]; });
  s.players[0].pos = deck === 'imp' ? 10 : 1; s.decks[deck] = [idx]; if (tweak) tweak(s);
  return s;
}
const find = (deck, k, n) => { const a = []; D.cards[deck].forEach((c, i) => { if (c.k === k) a.push(i); }); return a[n || 0]; };
const run = (s, rng) => { const r = E.apply(s, 0, { t: 'roll' }, 1000, rng || (() => 0)); if (!r.ok) throw new Error(r.err); return s; };
const tot = (s) => s.players.reduce((a, p) => a + p.cash, 0) + s.pot;
let s, t0;
s = run(setup('imp', find('imp', 'swap'))); ok(s.players[0].pos === 5 && s.players[1].pos === 12 && s.fx.some((f) => f.t === 'swap'), `swap: A in ${s.players[0].pos}, B in ${s.players[1].pos}`);
s = run(setup('imp', find('imp', 'allto'), (x) => { x.players[3].jail = 1; x.players[3].pos = 10; })); ok(s.players.slice(0, 3).every((p) => p.pos === 24) && s.players[3].pos === 10, 'allto: tutti al Cimitero tranne chi è in Zona Rossa');
s = setup('imp', find('imp', 'allpay')); t0 = tot(s); run(s); ok(s.pot === 120 && s.players[3].cash === 10 && tot(s) === t0 + 0, `allpay 30: cappello ${s.pot}, il povero resta con ${s.players[3].cash}`);
s = setup('voc', find('voc', 'allpay'), (x) => { x.players[3].cash = 5; }); run(s); ok(s.pot === 65 && s.players[3].cash === 0, `allpay 20 con uno che ha 5 reni: cappello ${s.pot}`);
s = run(setup('imp', find('imp', 'tele'))); ok(s.players[0].pos !== 12 && s.fx.some((f) => f.t === 'jump'), `tele: finisce su «${D.spaces[s.players[0].pos].n}», fase ${s.sub}`);
s = run(setup('imp', find('imp', 'ruspa'))); ok(s.players[0].cash === 1050, 'ruspa senza case: +50');
s = run(setup('imp', find('imp', 'ruspa'), (x) => { [1, 2, 4].forEach((i) => { x.own[i] = { o: 0, h: i === 4 ? 3 : 2, m: false }; }); })); ok(s.own[4].h === 2 && s.own[1].h === 2 && s.players[0].cash === 1000, 'ruspa: toglie una casetta dalla via più costruita, senza rimborso');
s = run(setup('imp', find('imp', 'inherit'))); { const mine = Object.keys(s.own).filter((k) => s.own[k].o === 0); ok(mine.length === 1 && s.players[0].cash === 1000, `inherit: eredita «${D.spaces[mine[0]].n}» gratis`); }
s = run(setup('imp', find('imp', 'inherit'), (x) => { D.spaces.forEach((sp, i) => { if (E.isProp(i)) x.own[i] = { o: 1, h: 0, m: false }; }); })); ok(s.players[0].cash === 1100, 'inherit senza proprietà libere: +100');
s = run(setup('imp', find('imp', 'lotto'))); ok(s.players[0].cash === 1200, 'lotto vinto: +200');
{ let n = 0; const seq = [0, 0, 0.9]; s = run(setup('imp', find('imp', 'lotto')), () => seq[Math.min(n++, 2)]); ok(s.players[0].cash === 900 && s.pot === 100, `lotto perso: −100 nel cappello (cash ${s.players[0].cash})`); }
s = run(setup('voc', find('voc', 'steal'))); ok(s.players[0].cash === 1080 && s.players[1].cash === 1920, 'steal: 80 reni dal più ricco');
s = run(setup('voc', find('voc', 'robin'))); ok(s.players[1].cash === 1900 && s.players[3].cash === 140, 'robin: il più ricco versa 100 al più povero');
s = run(setup('voc', find('voc', 'potpoor'), (x) => { x.pot = 333; })); ok(s.pot === 0 && s.players[3].cash === 373, 'potpoor: il cappello va al più povero');
s = run(setup('voc', find('voc', 'potpoor'))); ok(s.pot === 0 && s.players[3].cash === 40, 'potpoor con cappello vuoto: niente');
s = run(setup('voc', find('voc', 'pct'))); ok(s.players[0].cash === 900 && s.pot === 100, 'pct: paga il 10%');
s = run(setup('voc', find('voc', 'swap'))); ok(s.players[0].pos === 5 && s.players[1].pos === 3, 'swap (Voci di Paese)');
// ogni carta di entrambi i mazzi si risolve senza errori né reni negativi
let bad = 0; ['imp', 'voc'].forEach((deck) => D.cards[deck].forEach((c, i) => { [() => 0, () => 0.99].forEach((rng) => { const x = setup(deck, i); x.players[0].pos = deck === 'imp' ? (rng() ? 0 : 10) : (rng() ? 11 : 1); try { run(x, rng); if (x.players.some((p) => p.cash < 0 || !Number.isInteger(p.cash))) { bad++; console.log('reni negativi', deck, i); } } catch (e) { bad++; console.log('errore', deck, i, e.message); } }); }));
ok(bad === 0, `tutte le ${D.cards.imp.length + D.cards.voc.length} carte si risolvono senza errori`);
console.log(fails.length ? 'FALLITI: ' + fails.length : 'TUTTO OK'); process.exit(fails.length ? 1 : 0);
