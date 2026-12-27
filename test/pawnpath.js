// A velocità reale, registra ogni 60 ms su quale casella è disegnata ogni pedina e stampa i percorsi.
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8080', TURNS = +(process.argv[3] || 6), N = +(process.argv[4] || 4);
(async () => { const br = await chromium.launch(); const errs = [];
  const tv = await (await br.newContext({ viewport: { width: 1920, height: 1080 } })).newPage(); tv.on('pageerror', (e) => errs.push(e.message));
  await tv.goto(BASE + '/tv.html?broker=ws://localhost:9001&fresh=1'); await tv.waitForFunction(() => document.querySelector('#lobNet').textContent.includes('aperto'));
  await tv.evaluate((n) => { const t = window.__tv; for (let i = 0; i < n; i++) t.act(-1, { t: 'join', name: 'G' + i, tok: i }); t.act(-1, { t: 'start' });
    window.__path = {}; const cells = [...document.querySelectorAll('#board .cell')];
    setInterval(() => { document.querySelectorAll('.tok').forEach((el) => { const L = el.offsetLeft + el.offsetWidth / 2, T = el.offsetTop + el.offsetHeight / 2; let best = -1, bd = 1e9;
      cells.forEach((c, j) => { const dx = Math.max(c.offsetLeft - L, 0, L - c.offsetLeft - c.offsetWidth), dy = Math.max(c.offsetTop - T, 0, T - c.offsetTop - c.offsetHeight), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = j; } });
      const a = window.__path[el.dataset.p] = window.__path[el.dataset.p] || []; if (a[a.length - 1] !== best) a.push(best); }); }, 60); }, N);
  await tv.waitForTimeout(2000);
  for (let k = 0; k < TURNS; k++) {
    const st = await tv.evaluate(() => { const t = window.__tv, S = t.S, p = S.turn; if (S.sub === 'roll') { t.act(p, { t: 'roll' }); return 'roll ' + p + ' ' + t.S.dice.join('+') + ' -> ' + t.S.players[p].pos; }
      if (S.sub === 'buy') { t.act(p, { t: 'buy' }); return 'buy'; } if (S.sub === 'debt') { t.act(S.debt.p, { t: 'paydebt' }); return 'debt'; } t.act(p, { t: 'end' }); return 'end'; });
    console.log(k, st); await tv.waitForTimeout(st.startsWith('roll') ? 9500 : 3000);
  }
  console.log(JSON.stringify(await tv.evaluate(() => ({ path: window.__path, pos: window.__tv.S.players.map((p) => p.pos) })))); console.log('errors', errs); await br.close(); })();
