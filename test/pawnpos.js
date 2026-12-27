// Gioca molti turni e controlla che ogni pedina sia disegnata sulla casella in cui si trova davvero.
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8080', TURNS = +(process.argv[3] || 120), N = +(process.argv[4] || 6), SPEED = +(process.argv[5] || 8);
(async () => { const br = await chromium.launch(); const errs = [];
  const tv = await (await br.newContext({ viewport: { width: 1920, height: 1080 } })).newPage(); tv.on('pageerror', (e) => errs.push(e.message));
  await tv.goto(BASE + '/tv.html?broker=ws://localhost:9001&fresh=1&flat=' + (process.env.FLAT || '0')); await tv.waitForFunction(() => document.querySelector('#lobNet').textContent.includes('aperto'));
  await tv.evaluate(([n, sp]) => { const t = window.__tv; for (let i = 0; i < n; i++) t.act(-1, { t: 'join', name: 'G' + i, tok: i }); t.act(-1, { t: 'start' });
    const s0 = CU.sleep; CU.sleep = (ms) => s0(ms / sp); const d0 = CENGINE.dur; CENGINE.dur = (f) => d0(f) / sp; }, [N, SPEED]);
  await tv.waitForTimeout(1500);
  const hist = {}; let bad = 0, jails = 0;
  for (let k = 0; k < TURNS; k++) {
    const st = await tv.evaluate(() => { const t = window.__tv, S = t.S; if (S.phase !== 'play') return 'over';
      const p = S.turn, a = S.sub === 'roll' ? (S.players[p].jail && S.players[p].cash > 100 && Math.random() < 0.5 ? { t: 'jailpay' } : { t: 'roll' }) : S.sub === 'buy' ? (Math.random() < 0.7 ? { t: 'buy' } : { t: 'pass' }) : S.sub === 'debt' ? null : S.sub === 'auction' ? null : { t: 'end' };
      if (S.sub === 'debt') { const d = S.debt; t.act(d.p, S.players[d.p].cash >= d.amt ? { t: 'paydebt' } : { t: 'bankrupt' }); return 'debt'; }
      if (S.sub === 'auction') { const au = S.auction; S.players.forEach((x, i) => { if (!x.out && !au.out.includes(i)) t.act(i, { t: 'apass' }); }); return 'auction'; }
      t.act(p, a); return a.t; });
    if (st === 'over') break;
    await tv.waitForTimeout(st === 'roll' ? 9000 / SPEED + 500 : 3500 / SPEED + 300);
    const r = await tv.evaluate(() => { const S = window.__tv.S, cells = [...document.querySelectorAll('#board .cell')], out = [];
      S.players.forEach((pl, i) => { if (pl.out) return; const el = document.querySelector(`.tok[data-p="${i}"]`); if (!el) { out.push([i, pl.pos, 'manca']); return; }
        const L = el.offsetLeft + el.offsetWidth / 2, T = el.offsetTop + el.offsetHeight / 2; let best = -1, bd = 1e9;
        cells.forEach((c, j) => { const dx = Math.max(c.offsetLeft - L, 0, L - c.offsetLeft - c.offsetWidth), dy = Math.max(c.offsetTop - T, 0, T - c.offsetTop - c.offsetHeight), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = j; } });
        out.push([i, pl.pos, best]); });
      return { out, sub: S.sub, jail: S.players.map((p) => p.jail) }; });
    r.out.forEach(([i, pos, shown]) => { hist[pos] = (hist[pos] || 0) + (st === 'roll' ? 1 : 0); if (pos !== shown) { bad++; if (bad < 15) console.log('PEDINA FUORI POSTO: turno', k, 'giocatore', i, 'è a', pos, 'ma è disegnata a', shown, 'dopo', st, r.sub); } });
  }
  console.log('fuori posto:', bad, '| errors', errs.length, errs.slice(0, 3)); await br.close(); })();
