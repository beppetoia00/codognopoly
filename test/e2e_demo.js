const { chromium } = require('playwright');
const SH = '/tmp/claude-0/s/194074681208/scratchpad/shots/';
(async () => {
  const br = await chromium.launch(); const errs = [];
  const pg = await (await br.newContext({ viewport: { width: 1280, height: 1500 } })).newPage();
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  await pg.goto('http://localhost:8080/demo.html'); await pg.waitForTimeout(2500);
  const f = (i) => pg.frames().find((x) => x.name().startsWith('cdp-local:DEMO:' + i));
  const tv = f('tv');
  console.log('players in lobby:', await tv.evaluate(() => window.__tv.S.players.map((p) => p.name)));
  await f(0).click('[data-a="start"]'); await pg.waitForTimeout(1800);
  const t0 = Date.now(); let n = 0;
  while (Date.now() - t0 < 45000) {
    for (let i = 0; i < 3; i++) {
      const acts = await f(i).$$eval('#view [data-a]:not([disabled])', (els) => els.map((e) => e.dataset.a));
      const a = ['paydebt', 'buy', 'pass', 'roll', 'end'].find((x) => acts.includes(x)) || (acts.includes('bid') && Math.random() < .3 ? 'bid' : (acts.includes('apass') && Math.random() < .2 ? 'apass' : null));
      if (a) { n++; await f(i).locator(`#view [data-a="${a}"]:not([disabled])`).first().click().catch(() => {}); }
    }
    await pg.waitForTimeout(250);
  }
  await pg.screenshot({ path: SH + 'demo.png', fullPage: true });
  const st = await tv.evaluate(() => { const s = window.__tv.S; return { phase: s.phase, round: s.round, owned: Object.keys(s.own).length, players: s.players.map((p) => [p.name, p.cash, p.pos]) }; });
  console.log(JSON.stringify(st), 'actions', n, 'errors', errs.length, errs.slice(0, 5));
  await br.close();
})();
