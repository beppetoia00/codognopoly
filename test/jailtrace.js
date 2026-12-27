// Manda il giocatore 0 al Posto di Blocco e segue dove viene disegnato nei turni successivi.
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8080';
(async () => { const br = await chromium.launch(); const errs = [];
  const tv = await (await br.newContext({ viewport: { width: 1920, height: 1080 } })).newPage(); tv.on('pageerror', (e) => errs.push(e.message));
  await tv.goto(BASE + '/tv.html?broker=ws://localhost:9001&fresh=1'); await tv.waitForFunction(() => document.querySelector('#lobNet').textContent.includes('aperto'));
  await tv.evaluate(() => { const t = window.__tv; for (let i = 0; i < 3; i++) t.act(-1, { t: 'join', name: 'G' + i, tok: i }); t.act(-1, { t: 'start' }); });
  await tv.waitForTimeout(1500);
  const drawn = () => tv.evaluate(() => { const cells = [...document.querySelectorAll('#board .cell')]; return [...document.querySelectorAll('.tok')].map((el) => { const L = el.offsetLeft + el.offsetWidth / 2, T = el.offsetTop + el.offsetHeight / 2; let best = -1, bd = 1e9;
    cells.forEach((c, j) => { const dx = Math.max(c.offsetLeft - L, 0, L - c.offsetLeft - c.offsetWidth), dy = Math.max(c.offsetTop - T, 0, T - c.offsetTop - c.offsetHeight), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = j; } }); return best; }); });
  const roll = (a, b) => tv.evaluate(([a, b]) => { const t = window.__tv, S = t.S, r = Math.random, q = [(a - 1) / 6 + 0.01, (b - 1) / 6 + 0.01]; Math.random = () => q.length ? q.shift() : r(); const p = S.turn; t.act(p, { t: 'roll' }); Math.random = r; return `G${p} tira ${t.S.dice.join('+')} -> pos ${t.S.players[p].pos} jail ${t.S.players[p].jail} sub ${t.S.sub}`; }, [a, b]);
  const settle = async () => { for (let j = 0; j < 6; j++) { const s = await tv.evaluate(() => { const t = window.__tv, S = t.S, p = S.turn; if (S.sub === 'buy') { t.act(p, { t: 'pass' }); return 'pass'; } if (S.sub === 'auction') { S.players.forEach((x, i) => t.act(i, { t: 'apass' })); return 'apass'; } if (S.sub === 'debt') { t.act(S.debt.p, { t: 'paydebt' }); return 'debt'; } if (S.sub === 'end' || S.sub === 'res') { t.act(p, { t: 'end' }); return 'end'; } return S.sub; }); await tv.waitForTimeout(2500); if (s === 'roll' || s === 'end') break; } };
  await tv.evaluate(() => { const S = window.__tv.S; S.turn = 0; S.sub = 'roll'; S.players[0].pos = 28; window.__tv.renderAll(); });
  const seq = [[1, 1], [2, 3], [1, 2], [2, 3], [4, 1], [3, 5], [1, 2], [2, 4], [6, 2], [1, 3], [2, 2], [3, 1]];
  for (const [a, b] of seq) { console.log(await roll(a, b)); await tv.waitForTimeout(8000); console.log('   disegnate:', JSON.stringify(await drawn()), 'vere:', JSON.stringify(await tv.evaluate(() => window.__tv.S.players.map((p) => p.pos)))); await settle(); }
  console.log('errors', errs); await br.close(); })();
