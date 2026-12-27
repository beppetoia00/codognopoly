const { chromium } = require('playwright');
const SH = '/tmp/claude-0/s/194074681208/scratchpad/shots/';
const fails = []; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };
(async () => {
  const br = await chromium.launch(); const errs = [];
  const tvCtx = await br.newContext({ viewport: { width: 1920, height: 1080 } });
  let tv = await tvCtx.newPage();
  const hook = (pg, n) => { pg.on('console', (m) => { if (m.type() === 'error') errs.push(n + ': ' + m.text()); }); pg.on('pageerror', (e) => errs.push(n + ' pageerror: ' + e.message)); };
  hook(tv, 'TV');
  await tv.goto('http://localhost:8080/tv.html?broker=ws://localhost:9001&fresh=1');
  await tv.waitForFunction(() => document.querySelector('#lobNet').textContent.includes('aperto'));
  const url = await tv.evaluate(() => window.__joinUrl);
  const ph = [];
  for (let i = 0; i < 2; i++) {
    const c = await br.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const p = await c.newPage(); hook(p, 'PH' + i); await p.goto(url);
    await p.waitForSelector('#joinForm:not(.hidden) #inName'); await p.fill('#inName', ['Mario', 'Luisa'][i]); await p.click('#bJoin'); await p.waitForSelector('#game:not(.hidden)'); ph.push(p);
  }
  const S = () => tv.evaluate(() => JSON.parse(JSON.stringify(window.__tv.S, (k, v) => k[0] === '_' ? undefined : v)));
  const mut = (fn, arg) => tv.evaluate(([f, a]) => { (new Function('S', 'a', f))(window.__tv.S, a); window.__tv.renderAll(); window.__tv.publish(); }, [fn, arg]);
  const tap = async (p, sel) => { await p.waitForSelector(sel + ':not([disabled])', { timeout: 8000 }); await p.click(sel); };
  const tab = (p, t) => p.click(`nav [data-tab="${t}"]`);
  // token change in lobby
  await tap(ph[1], '#view [data-tok="5"]'); await tv.waitForTimeout(600);
  ok((await S()).players[1].tok === 5, 'cambio pedina in lobby');
  await tap(ph[0], '[data-a="start"]'); await tv.waitForTimeout(1800);
  ok((await S()).phase === 'play', 'partita avviata dal telefono');

  // --- costruzione ---
  await mut(`S.turn=0;S.sub='roll';S.own[1]={o:0,h:0,m:false};S.own[2]={o:0,h:0,m:false};S.own[4]={o:0,h:0,m:false};S.own[5]={o:0,h:0,m:false};S.own[7]={o:1,h:0,m:false};`);
  await tab(ph[0], 'props'); await tap(ph[0], '[data-a="sheet"][data-pos="1"]');
  await tap(ph[0], '#sheet [data-a="build"]'); await tv.waitForTimeout(1500);
  let s = await S();
  ok(s.own[1].h === 1 && await ph[0].$('#sheet [data-a="build"][disabled]') !== null, 'costruzione uniforme: dopo 1 casetta a Maiocca il tasto si blocca finché Triulza non pareggia');
  for (const q of [2, 4]) { await ph[0].click('[data-a="close"]'); await tap(ph[0], `[data-a="sheet"][data-pos="${q}"]`); await tap(ph[0], '#sheet [data-a="build"]'); await tv.waitForTimeout(1300); }
  await tap(ph[0], '#sheet [data-a="build"]'); await tv.waitForTimeout(600);
  await tv.screenshot({ path: SH + 'tv_build.png' }); await tv.waitForTimeout(800);
  s = await S(); ok(s.own[4].h === 2 && s.players[0].cash === 1500 - 200, `case costruite e reni scalati: h=${s.own[4].h} cash=${s.players[0].cash}`);
  await ph[0].screenshot({ path: SH + 'ph_sheet2.png' });
  // ipoteca bloccata con case
  ok(await ph[0].$('#sheet [data-a="mort"][disabled]') !== null, 'ipoteca disabilitata con case nel gruppo');
  await ph[0].click('[data-a="close"]');

  // --- scambio ---
  await tab(ph[0], 'trade'); await ph[0].waitForSelector('[data-c="tprop"][data-side="g"][data-pos="5"]');
  await ph[0].check('[data-c="tprop"][data-side="g"][data-pos="5"]'); await ph[0].check('[data-c="tprop"][data-side="r"][data-pos="7"]');
  await ph[0].click('[data-a="tcash"][data-side="g"][data-d="50"]');
  await ph[0].screenshot({ path: SH + 'ph_trade2.png' });
  await tap(ph[0], '[data-a="tsend"]'); await tv.waitForTimeout(1600);
  ok((await S()).trade !== null, 'proposta di scambio registrata');
  await tv.screenshot({ path: SH + 'tv_trade.png' });
  await ph[1].waitForSelector('[data-a="tyes"]'); await ph[1].screenshot({ path: SH + 'ph_tradein.png' });
  await tap(ph[1], '[data-a="tyes"]'); await tv.waitForTimeout(2200);
  s = await S(); ok(s.own[5].o === 1 && s.own[7].o === 0 && s.players[1].cash === 1550 && s.trade === null, 'scambio eseguito (proprietà e reni)');

  // --- asta ---
  await mut(`S.turn=0;S.players[0].pos=11;S.sub='buy';`);
  await tab(ph[0], 'game'); await tap(ph[0], '[data-a="pass"]'); await tv.waitForTimeout(1700);
  await tap(ph[1], '[data-a="bid"][data-amt="50"]'); await tv.waitForTimeout(500);
  await tap(ph[0], '[data-a="bid"][data-amt="60"]'); await tv.waitForTimeout(700);
  await tv.screenshot({ path: SH + 'tv_auction.png' }); await ph[1].screenshot({ path: SH + 'ph_auction.png' });
  await tap(ph[1], '[data-a="apass"]'); await tv.waitForTimeout(1800);
  s = await S(); ok(s.own[11] && s.own[11].o === 0 && s.auction === null && s.sub === 'end', `asta chiusa: Via Ugo Bassi a Mario per 60 (sub=${s.sub})`);
  // asta che scade a tempo
  await mut(`S.turn=0;S.players[0].pos=13;S.sub='buy';`);
  await tap(ph[0], '[data-a="pass"]'); await tv.waitForTimeout(1700); await tap(ph[1], '[data-a="bid"][data-amt="10"]');
  await tv.waitForTimeout(10500);
  s = await S(); ok(s.own[13] && s.own[13].o === 1 && s.auction === null, 'asta scaduta a tempo: Via Galiverta 27 a Luisa per 10');

  // --- affitto con case + Zona Rossa ---
  await mut(`S.turn=1;S.sub='roll';S.players[1].pos=10;S.players[1].jail=1;`);
  await ph[1].waitForSelector('[data-a="jailpay"]'); await ph[1].screenshot({ path: SH + 'ph_jail.png' });
  const c1 = (await S()).players[1].cash; await tap(ph[1], '[data-a="jailpay"]'); await tv.waitForTimeout(1200);
  s = await S(); ok(s.players[1].jail === 0 && s.players[1].cash === c1 - 50 && s.pot >= 50, 'multa Zona Rossa pagata, finisce nel cappello');
  await tap(ph[1], '[data-a="roll"]'); await tv.waitForTimeout(600); await ph[1].screenshot({ path: SH + 'ph_rolling.png' });
  await tv.waitForTimeout(6000); s = await S(); ok(s.players[1].pos !== 10 && s.dice[0] > 0, 'lancio dadi e movimento dopo la Zona Rossa: pos=' + s.players[1].pos);

  // --- ricarica della TV a metà partita ---
  await tv.goto('http://localhost:8080/tv.html?broker=ws://localhost:9001');
  await tv.waitForSelector('#resume:not(.hidden)'); await tv.click('#bResume'); await tv.waitForTimeout(2500);
  const s2 = await S(); ok(s2.phase === 'play' && s2.players.length === 2 && s2.own[4].h === 2, 'TV ricaricata: partita ripresa');
  // --- debito e fallimento ---
  await mut(`S.turn=1;S.sub='debt';S.players[1].cash=5;S.debt={p:1,amt:900,to:0,why:'affitto Villa Biancardi',per:0};`);
  await tab(ph[1], 'game'); await ph[1].waitForSelector('[data-a="bankrupt"]'); await ph[1].screenshot({ path: SH + 'ph_debt.png' });
  ok(await ph[1].$('[data-a="paydebt"][disabled]') !== null, 'PAGA disabilitato senza reni');
  await tap(ph[1], '[data-a="bankrupt"]'); await ph[1].waitForTimeout(300); await tap(ph[1], '[data-a="bankrupt"]'); await tv.waitForTimeout(1200); await tv.screenshot({ path: SH + 'tv_bankrupt.png' }); await tv.waitForTimeout(3500);
  s = await S(); ok(s.phase === 'over' && s.winner === 0 && s.own[5].o === 0, 'fallimento: beni al creditore, Mario vince');
  await tv.screenshot({ path: SH + 'tv_winner.png' }); await ph[0].screenshot({ path: SH + 'ph_win.png' });
  await tap(ph[0], '[data-a="rematch"]'); await tv.waitForTimeout(1200);
  s = await S(); ok(s.phase === 'lobby' && s.players.length === 2 && s.players[1].cash === 1500, 'rivincita: si torna in lobby con gli stessi giocatori');
  console.log('errors', errs.length); errs.slice(0, 10).forEach((e) => console.log('  ', e));
  console.log(fails.length ? 'FALLITI: ' + fails.length : 'TUTTO OK');
  await br.close();
})().catch((e) => { console.error('CRASH', e.message); process.exit(1); });
