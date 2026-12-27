const { chromium } = require('playwright');
const SH = '/tmp/claude-0/s/194074681208/scratchpad/shots/';
(async () => {
  const br = await chromium.launch(); const errs = [];
  const tv = await (await br.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
  tv.on('pageerror', (e) => errs.push('TV ' + e.message)); tv.on('console', (m) => { if (m.type() === 'error') errs.push('TV ' + m.text()); });
  await tv.goto('http://localhost:8080/tv.html?broker=ws://localhost:9001&fresh=1');
  await tv.waitForFunction(() => document.querySelector('#lobNet').textContent.includes('aperto'));
  const url = await tv.evaluate(() => window.__joinUrl); const ph = [];
  const names = ['Giuseppe', 'La Nonna', 'Ginetto', 'Il Geometra', 'Suor Pina', 'Er Kebabbaro', 'Don Luigi', 'La Perpetua', 'Il Nono'];
  for (let i = 0; i < 9; i++) {
    const p = await (await br.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true })).newPage();
    p.on('pageerror', (e) => errs.push('PH' + i + ' ' + e.message));
    await p.goto(url);
    if (i < 8) { await p.waitForSelector('#joinForm:not(.hidden) #inName'); await p.fill('#inName', names[i]); await p.click('#bJoin'); await p.waitForSelector('#game:not(.hidden)'); }
    else { await p.waitForTimeout(1500); console.log('nono giocatore:', (await p.textContent('#joinMsg')).trim(), '| form nascosto:', await p.$('#joinForm.hidden') !== null); }
    ph.push(p);
  }
  await tv.waitForTimeout(600); await tv.screenshot({ path: SH + 'tv_lobby8.png' });
  await ph[0].click('[data-a="start"]'); await tv.waitForTimeout(1800);
  await tv.screenshot({ path: SH + 'tv_start8.png' });
  const t0 = Date.now(); let n = 0;
  while (Date.now() - t0 < 50000) {
    for (let i = 0; i < 8; i++) {
      const acts = await ph[i].$$eval('#view [data-a]:not([disabled])', (els) => els.map((e) => e.dataset.a));
      const a = ['paydebt', 'buy', 'pass', 'roll', 'end'].find((x) => acts.includes(x)) || (acts.includes('apass') ? 'apass' : null);
      if (a) { n++; await ph[i].locator(`#view [data-a="${a}"]:not([disabled])`).first().click().catch(() => {}); }
    }
    await tv.waitForTimeout(200);
  }
  await tv.evaluate(() => { const S = window.__tv.S; S.players.forEach((p, i) => { if (i < 5) p.pos = 13; }); window.__tv.renderAll(); });
  await tv.waitForTimeout(500); await tv.screenshot({ path: SH + 'tv_mid8.png' });
  const st = await tv.evaluate(() => { const s = window.__tv.S; return { n: s.players.length, phase: s.phase, round: s.round, owned: Object.keys(s.own).length }; });
  console.log(JSON.stringify(st), 'actions', n, 'errors', errs.length, errs.slice(0, 5));
  await br.close();
})();
