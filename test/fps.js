// Misura i fotogrammi (intervalli tra requestAnimationFrame) durante i primi lanci.
const { chromium } = require('playwright');
(async () => { const br = await chromium.launch(); const errs = [];
  const tv = await (await br.newContext({ viewport: { width: 1920, height: 1080 } })).newPage(); tv.on('pageerror', (e) => errs.push(e.message));
  await tv.goto('http://localhost:8080/tv.html?broker=ws://localhost:9001&fresh=1' + (process.argv[2] || '')); await tv.waitForFunction(() => document.querySelector('#lobNet').textContent.includes('aperto'));
  await tv.evaluate(() => { const t = window.__tv; for (let i = 0; i < 4; i++) t.act(-1, { t: 'join', name: 'G' + i, tok: i }); t.act(-1, { t: 'start' });
    window.__gaps = []; let last = performance.now(); const f = (t) => { window.__gaps.push(Math.round(t - last)); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await tv.waitForTimeout(2500);
  const rep = async (tag) => { const g = await tv.evaluate(() => { const g = window.__gaps; window.__gaps = []; return g; }); const s = g.slice().sort((a, b) => b - a); console.log(tag, 'fotogrammi', g.length, 'fps medi', (g.length * 1000 / g.reduce((a, b) => a + b, 0)).toFixed(1), 'peggiori ms', s.slice(0, 6).join(',')); };
  await rep('attesa   ');
  for (let k = 0; k < 3; k++) { await tv.evaluate(() => { const t = window.__tv; t.act(t.S.turn, { t: 'roll' }); }); await tv.waitForTimeout(7000); await rep('lancio ' + (k + 1));
    await tv.evaluate(() => { const t = window.__tv, S = t.S; if (S.sub === 'buy') t.act(S.turn, { t: 'pass' }); S.players.forEach((x, i) => t.act(i, { t: 'apass' })); }); await tv.waitForTimeout(2500); await tv.evaluate(() => { const t = window.__tv; t.act(t.S.turn, { t: 'end' }); }); await tv.waitForTimeout(2500); await rep('  cambio ' + (k + 1)); }
  console.log('errors', errs); await br.close(); })();
