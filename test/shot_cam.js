// Fotografa la telecamera vicina su quattro lati del tabellone.
const { chromium } = require('playwright');
const SH = '/tmp/claude-0/s/194074681208/scratchpad/shots/';
(async () => { const br = await chromium.launch(); const errs = [];
  const tv = await (await br.newContext({ viewport: { width: 1920, height: 1080 } })).newPage(); tv.on('pageerror', (e) => errs.push(e.message));
  await tv.goto('http://localhost:8080/tv.html?broker=ws://localhost:9001&fresh=1'); await tv.waitForFunction(() => document.querySelector('#lobNet').textContent.includes('aperto'));
  await tv.evaluate(() => { const t = window.__tv; ['Mario', 'Luisa', 'Gino', 'La Nonna'].forEach((x, i) => t.act(-1, { t: 'join', name: x, tok: [0, 3, 5, 8][i] })); t.act(-1, { t: 'start' }); document.querySelector('#audioHint').style.display = 'none'; });
  await tv.waitForTimeout(800);
  for (const pos of (process.argv[2] || '5,15,24,35,0').split(',').map(Number)) {
    await tv.evaluate((pos) => { const S = window.__tv.S; S.turn = 0; S.sub = 'roll'; S.players[0].pos = pos; S.players[1].pos = pos; S.players[2].pos = (pos + 1) % 40; CDATA.spaces.forEach((sp, i) => { if (sp.t === 'street') S.own[i] = { o: i % 4, h: i % 6, m: false }; }); window.__tv.renderAll(); }, pos);
    await tv.waitForTimeout(1700); await tv.screenshot({ path: SH + `cam_${pos}.png` });
  }
  console.log('errors', errs); await br.close(); })();
