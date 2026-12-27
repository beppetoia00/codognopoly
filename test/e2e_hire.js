// Carte personaggio: TV + due telefoni. Chi pesca il personaggio losco sceglie dal telefono contro chi mandarlo.
const { chromium } = require('playwright');
const SH = '/tmp/claude-0/s/194074681208/scratchpad/shots/';
const fails = []; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };
(async () => {
  const br = await chromium.launch(); const errs = [];
  let tv = await (await br.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
  const hook = (pg, n) => { pg.on('console', (m) => { if (m.type() === 'error') errs.push(n + ': ' + m.text()); }); pg.on('pageerror', (e) => errs.push(n + ' pageerror: ' + e.message)); };
  hook(tv, 'TV');
  await tv.goto('http://localhost:8080/tv.html?broker=ws://localhost:9001&fresh=1');
  await tv.waitForFunction(() => document.querySelector('#lobNet').textContent.includes('aperto'));
  const url = await tv.evaluate(() => window.__joinUrl); const ph = [];
  for (let i = 0; i < 2; i++) { const c = await br.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const p = await c.newPage(); hook(p, 'PH' + i); await p.goto(url); await p.waitForSelector('#joinForm:not(.hidden) #inName'); await p.fill('#inName', ['Mario', 'Luisa'][i]); await p.click('#bJoin'); await p.waitForSelector('#game:not(.hidden)'); ph.push(p); }
  await tv.evaluate(() => window.__tv.act(-1, { t: 'start' })); await tv.waitForTimeout(1500);
  const S = () => tv.evaluate(() => JSON.parse(JSON.stringify(window.__tv.S, (k, v) => k[0] === '_' ? undefined : v)));
  const force = (job) => tv.evaluate((job) => { const t = window.__tv, S = t.S, i = CDATA.cards.imp.findIndex((c) => c.job === job || c.who === job); S.turn = 0; S.sub = 'roll'; S.again = false; S.dbl = 0; S.players[0].pos = 9; S.players[0].jail = 0; S.decks.imp = [i]; S.card = null; S.hire = null; t.renderAll(); t.publish();
    const r = Math.random, q = [0.01, 0.2]; Math.random = () => q.length ? q.shift() : r(); t.act(0, { t: 'roll' }); Math.random = r; }, job);
  await force('rob'); await tv.waitForTimeout(1900 + 1500 + 3600); await tv.screenshot({ path: SH + 'hire_tv_card.png' });
  await ph[0].waitForSelector('[data-a="hire"]:not([disabled])', { timeout: 15000 }); await ph[0].waitForTimeout(600); await ph[0].screenshot({ path: SH + 'hire_ph.png' });
  let s = await S(); ok(s.sub === 'hire' && s.hire.job === 'rob', 'la partita aspetta la scelta di Mario'); await tv.screenshot({ path: SH + 'hire_tv_wait.png' });
  ok(await ph[1].$('[data-a="hire"]') === null, 'Luisa non vede i pulsanti della trattativa');
  const c0 = s.players.map((p) => p.cash); await ph[0].click('[data-a="hire"][data-to="1"]'); await tv.waitForTimeout(1200); await tv.screenshot({ path: SH + 'hire_tv_go.png' });
  s = await S(); ok(s.players[0].cash === c0[0] - 40 + 120 && s.players[1].cash === c0[1] - 120 && s.pot >= 40 && !s.hire, `balordi: Mario ${c0[0]}→${s.players[0].cash}, Luisa ${c0[1]}→${s.players[1].cash}`);
  await tv.waitForTimeout(5000);
  await force('skip'); await ph[0].waitForSelector('[data-a="hire"]:not([disabled])', { timeout: 20000 }); await ph[0].click('[data-a="hire"][data-to="1"]'); await tv.waitForTimeout(4500);
  s = await S(); ok(s.players[1].skip === 1, 'spacciatore: Luisa salterà il turno'); await tap(ph[0], '[data-a="end"]'); await tv.waitForTimeout(2500);
  s = await S(); ok(s.turn === 0 && s.sub === 'roll' && !s.players[1].skip, `Luisa salta: tocca di nuovo a Mario (turno ${s.turn})`); await tv.screenshot({ path: SH + 'hire_tv_skip.png' });
  await force('La Nonna con la Busta'); await tv.waitForTimeout(1900 + 1500 + 3600); await tv.screenshot({ path: SH + 'hire_tv_good.png' });
  await tv.waitForTimeout(6000);
  await force('jail'); await ph[0].waitForSelector('[data-a="nohire"]:not([disabled])', { timeout: 20000 }); await ph[0].click('[data-a="nohire"]'); await tv.waitForTimeout(1500);
  s = await S(); ok(!s.hire && s.sub !== 'hire' && s.players[1].jail === 0, 'rifiuto: la Vicina se ne va e nessuno finisce in Zona Rossa');
  console.log('errors', errs.length, errs.slice(0, 5)); console.log(fails.length ? 'FALLITI: ' + fails.length : 'TUTTO OK'); await br.close(); process.exit(fails.length || errs.length ? 1 : 0);
  async function tap(p, sel) { await p.waitForSelector(sel + ':not([disabled])', { timeout: 12000 }); await p.click(sel); }
})();
