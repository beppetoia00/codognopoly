// Registra un breve video: tre turni di gioco con la telecamera 3D che segue le pedine.
const { chromium } = require('playwright');
const OUT = process.argv[2];
(async () => { const br = await chromium.launch(); const errs = [];
  const ctx = await br.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: OUT, size: { width: 1280, height: 720 } } });
  const tv = await ctx.newPage(); tv.on('pageerror', (e) => errs.push(e.message));
  await tv.goto('http://localhost:8080/tv.html?broker=ws://localhost:9001&fresh=1'); await tv.waitForFunction(() => document.querySelector('#lobNet').textContent.includes('aperto'));
  await tv.evaluate(() => { const t = window.__tv; ['Mario', 'Luisa', 'Gino', 'La Nonna'].forEach((x, i) => t.act(-1, { t: 'join', name: x, tok: [3, 5, 6, 8][i] })); t.act(-1, { t: 'start' }); document.querySelector('#audioHint').style.display = 'none'; });
  const t0 = Date.now(); await tv.waitForTimeout(2500);
  const idle = () => tv.waitForFunction(() => !document.querySelector('#cardBox:not(.hidden)') && window.__tv.S.sub !== 'res' || true, null, { timeout: 1000 }).catch(() => {});
  for (let k = 0; k < 4; k++) {
    const dur = await tv.evaluate(() => { const t = window.__tv, S = t.S, p = S.turn; t.act(p, { t: 'roll' }); return (t.S.fx || []).length; });
    await tv.waitForTimeout(9000);
    for (let j = 0; j < 4; j++) {
      const sub = await tv.evaluate(() => { const t = window.__tv, S = t.S, p = S.turn; if (S.sub === 'buy') { t.act(p, { t: 'buy' }); return 'buy'; } if (S.sub === 'debt') { t.act(S.debt.p, { t: 'paydebt' }); return 'debt'; } if (S.sub === 'roll') return 'roll'; if (S.sub === 'res' || S.sub === 'end') { t.act(p, { t: 'end' }); return 'end'; } return S.sub; });
      console.log(k, sub); await tv.waitForTimeout(sub === 'buy' ? 3200 : 2600); if (sub === 'end' || sub === 'roll') break;
    }
  }
  await tv.waitForTimeout(1500);
  console.log('secondi', (Date.now() - t0) / 1000, 'errors', errs); const v = tv.video(); await ctx.close(); console.log(await v.path()); await br.close(); })();
