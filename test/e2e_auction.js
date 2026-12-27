// Asta in tempo reale: TV + due telefoni. Le offerte devono vedersi subito sulla TV, anche mentre gira il messaggio "va all'asta".
const { chromium } = require('playwright');
const SH = '/tmp/claude-0/s/194074681208/scratchpad/shots/';
const fails = []; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };
(async () => {
  const br = await chromium.launch(); const errs = [];
  const tv = await (await br.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
  const hook = (pg, n) => { pg.on('console', (m) => { if (m.type() === 'error') errs.push(n + ': ' + m.text()); }); pg.on('pageerror', (e) => errs.push(n + ' pageerror: ' + e.message)); };
  hook(tv, 'TV');
  await tv.goto('http://localhost:8080/tv.html?broker=ws://localhost:9001&fresh=1' + (process.argv[2] || ''));
  await tv.waitForFunction(() => document.querySelector('#lobNet').textContent.includes('aperto'));
  const url = await tv.evaluate(() => window.__joinUrl); const ph = [];
  for (let i = 0; i < 3; i++) { const c = await br.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const p = await c.newPage(); hook(p, 'PH' + i); await p.goto(url); await p.waitForSelector('#joinForm:not(.hidden) #inName'); await p.fill('#inName', ['Mario', 'Luisa', 'Gino'][i]); await p.click('#bJoin'); await p.waitForSelector('#game:not(.hidden)'); ph.push(p); }
  await tv.evaluate(() => window.__tv.act(-1, { t: 'start' })); await tv.waitForTimeout(1800);
  await tv.screenshot({ path: SH + 'cam_turno.png' });
  const near0 = await tv.evaluate(() => document.querySelector('#hud').classList.contains('near'));
  ok(near0, 'al turno la telecamera è vicina alla pedina');
  // Mario tira 1+2 e arriva su una proprietà libera
  const LOT = await tv.evaluate(() => { const t = window.__tv, S = t.S, lot = CDATA.spaces.findIndex((x, i) => i > 3 && x.price && x.g != null); S.turn = 0; S.players[0].pos = lot - 3; t.renderAll(); t.publish(); return lot; });
  await tv.evaluate(() => { const t = window.__tv, r = Math.random, q = [0.01, 0.2]; Math.random = () => q.length ? q.shift() : r(); t.act(0, { t: 'roll' }); Math.random = r; });
  await tv.waitForTimeout(900); await tv.screenshot({ path: SH + 'cam_lancio.png' });
  ok(!(await tv.evaluate(() => document.querySelector('#hud').classList.contains('near'))), 'dal lancio si vede tutto il tabellone');
  await tv.waitForTimeout(1500); await tv.screenshot({ path: SH + 'cam_mossa.png' });
  ok(await tv.evaluate(() => document.querySelector('#diceSum').classList.contains('show') && document.querySelector('#diceSum').textContent === '3'), 'somma dei dadi in vista mentre la pedina si muove');
  ok(!(await tv.evaluate(() => document.querySelector('#hud').classList.contains('near'))), 'durante il movimento si vede tutto il tabellone');
  await ph[0].waitForSelector('[data-a="pass"]:not([disabled])', { timeout: 15000 });
  const S = () => tv.evaluate(() => JSON.parse(JSON.stringify(window.__tv.S, (k, v) => k[0] === '_' ? undefined : v)));
  await ph[0].click('[data-a="pass"]');
  // Luisa offre appena vede l'asta: niente attese
  const t0 = Date.now(); await ph[1].waitForSelector('[data-a="bid"]:not([disabled])', { timeout: 4000 }); const tSee = Date.now() - t0;
  await ph[1].click('[data-a="bid"][data-amt="10"]'); const t1 = Date.now();
  await tv.waitForFunction(() => window.__tv.S.auction && window.__tv.S.auction.bid === 10, null, { timeout: 3000 }); const tBid = Date.now() - t1;
  const vis = await tv.evaluate(() => { const a = document.querySelector('#auction'), r = a.getBoundingClientRect(); return { hid: a.classList.contains('hidden'), txt: a.querySelector('.aB').textContent.trim(), in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, w: Math.round(r.width), h: Math.round(r.height) }; });
  ok(tSee < 1200, `i telefoni vedono l'asta e possono offrire dopo ${tSee} ms`);
  ok(tBid < 600, `l'offerta arriva sulla TV in ${tBid} ms`);
  ok(!vis.hid && vis.in && vis.txt.startsWith('10'), `riquadro asta visibile e aggiornato (${JSON.stringify(vis)})`);
  await tv.screenshot({ path: SH + 'asta_tv1.png' });
  await ph[2].click('[data-a="bid"][data-amt="60"]'); await ph[0].waitForFunction(() => document.querySelector('.auc .aB').textContent.trim().startsWith('60'), null, { timeout: 3000 });
  await ph[2].click('[data-a="bid"]:nth-child(1)'); await ph[2].click('[data-a="bid"]:nth-child(1)'); // due rilanci di fila, senza blocchi
  await tv.waitForFunction(() => window.__tv.S.auction.bid === 80, null, { timeout: 3000 }); ok(true, 'rilanci consecutivi immediati: 80');
  await ph[1].screenshot({ path: SH + 'asta_ph.png' }); await ph[1].click('[data-a="apass"]'); await tv.waitForTimeout(400); await tv.screenshot({ path: SH + 'asta_tv2.png' });
  const sec = await tv.evaluate(() => document.querySelector('#aSec').textContent); ok(+sec > 0 && +sec <= 9, 'conto alla rovescia sulla TV: ' + sec);
  await ph[0].click('[data-a="apass"]'); await tv.waitForTimeout(700);
  let s = await S(); ok(!s.auction && s.own[LOT] && s.own[LOT].o === 2 && s.players[2].cash === 1500 - 80, 'tutti passano: Gino si aggiudica la proprietà per 80');
  ok(await tv.evaluate(() => document.querySelector('#auction').classList.contains('hidden')), 'riquadro asta chiuso');
  await tv.waitForTimeout(1600); await tv.screenshot({ path: SH + 'asta_tv3.png' });
  console.log('errors', errs.length, errs.slice(0, 5)); console.log(fails.length ? 'FALLITI: ' + fails.length : 'TUTTO OK'); await br.close(); process.exit(fails.length || errs.length ? 1 : 0);
})();
