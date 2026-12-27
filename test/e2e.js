const { chromium } = require('playwright');
const SH = '/tmp/claude-0/s/194074681208/scratchpad/shots/';
const DUR = +process.argv[2] || 70000;
(async () => {
  const br = await chromium.launch();
  const errs = [];
  const tvCtx = await br.newContext({ viewport: { width: 1920, height: 1080 } });
  const tv = await tvCtx.newPage();
  tv.on('console', (m) => { if (m.type() === 'error') errs.push('TV: ' + m.text()); }); tv.on('pageerror', (e) => errs.push('TV pageerror: ' + e.message));
  await tv.goto('http://localhost:8080/tv.html?broker=ws://localhost:9001&fresh=1');
  await tv.waitForFunction(() => document.querySelector('#lobNet').textContent.includes('aperto'), null, { timeout: 15000 });
  const url = await tv.evaluate(() => window.__joinUrl);
  console.log('join url', url);
  const names = ['Giuseppe', 'La Nonna', 'Ginetto'];
  const phones = [];
  for (let i = 0; i < names.length; i++) {
    const c = await br.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const p = await c.newPage();
    p.on('console', (m) => { if (m.type() === 'error') errs.push(`PH${i}: ` + m.text()); }); p.on('pageerror', (e) => errs.push(`PH${i} pageerror: ` + e.message));
    p.on('dialog', (d) => d.accept());
    await p.goto(url);
    await p.waitForSelector('#joinForm:not(.hidden) #inName', { timeout: 10000 });
    if (i === 0) await p.screenshot({ path: SH + 'ph_join.png' });
    await p.fill('#inName', names[i]);
    await p.locator('#tokPick button:not(.taken)').nth(i + 1).click();
    await p.click('#bJoin');
    await p.waitForSelector('#game:not(.hidden)', { timeout: 8000 });
    phones.push(p);
  }
  await tv.waitForTimeout(800);
  await tv.screenshot({ path: SH + 'tv_lobby.png' });
  await phones[0].screenshot({ path: SH + 'ph_lobby.png' });
  await phones[0].click('[data-a="start"]');
  await tv.waitForTimeout(1500);
  const t0 = Date.now(); let shots = {}, n = 0;
  const snap = async (key, page, file) => { if (shots[key]) return; shots[key] = 1; await page.screenshot({ path: SH + file }); console.log('shot', file); };
  while (Date.now() - t0 < DUR) {
    for (let i = 0; i < phones.length; i++) {
      const p = phones[i];
      const acts = await p.$$eval('#view [data-a]:not([disabled])', (els) => els.map((e) => e.dataset.a));
      if (acts.includes('roll')) await snap('roll', p, 'ph_roll.png');
      if (acts.includes('buy')) await snap('buy', p, 'ph_buy.png');
      if (await p.$('.auc')) await snap('auc', p, 'ph_auction.png');
      if (await tv.$('#cardBox:not(.hidden)')) await snap('card', tv, 'tv_card.png');
      if (await tv.$('#auction:not(.hidden)')) await snap('tvauc', tv, 'tv_auction.png');
      if (await tv.$('#bigFx:not(.hidden)')) await snap('big', tv, 'tv_big.png');
      const order = ['tyes', 'paydebt', 'bankrupt', 'buy', 'pass', 'roll', 'end'];
      let a = order.find((x) => acts.includes(x));
      if (a === 'buy' && n % 5 === 4) a = 'pass';
      if (!a && acts.includes('bid') && Math.random() < 0.3) a = 'bid';
      if (!a && acts.includes('apass') && Math.random() < 0.15) a = 'apass';
      if (a) { n++; await p.locator(`#view [data-a="${a}"]:not([disabled])`).first().click().catch(() => {}); }
    }
    await tv.waitForTimeout(250);
    if (Date.now() - t0 > 25000) await snap('tvmid', tv, 'tv_mid.png');
  }
  await tv.screenshot({ path: SH + 'tv_end.png' });
  for (let i = 0; i < phones.length; i++) { await phones[i].click('nav [data-tab="props"]'); }
  await phones[0].waitForTimeout(300);
  await phones[0].screenshot({ path: SH + 'ph_props.png' });
  const row = await phones[0].$('[data-a="sheet"]'); if (row) { await row.click(); await phones[0].waitForTimeout(400); await phones[0].screenshot({ path: SH + 'ph_sheet.png' }); await phones[0].click('[data-a="close"]'); }
  await phones[1].click('nav [data-tab="trade"]'); await phones[1].waitForTimeout(300); await phones[1].screenshot({ path: SH + 'ph_trade.png', fullPage: false });
  await phones[2].click('nav [data-tab="menu"]'); await phones[2].waitForTimeout(300); await phones[2].screenshot({ path: SH + 'ph_menu.png' });
  const st = await tv.evaluate(() => { const s = window.__tv.S; return { phase: s.phase, round: s.round, sub: s.sub, players: s.players.map((p) => [p.name, p.cash, p.pos, p.out]), owned: Object.keys(s.own).length, pot: s.pot, log: s.log.slice(-6) }; });
  console.log(JSON.stringify(st, null, 1));
  console.log('actions', n, 'errors', errs.length); errs.slice(0, 15).forEach((e) => console.log(' ', e));
  await br.close();
})();
