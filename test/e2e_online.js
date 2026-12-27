// Collaudo della versione online: TV + 3 telefoni sul sito vero, collegati dal broker MQTT pubblico.
// Uso: node e2e_online.js [https://codognopoly.vercel.app]
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'https://codognopoly.vercel.app';
const SH = process.env.SHOTS || '/tmp/claude-0/s/194074681208/scratchpad/shots/';
(async () => {
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
  const br = await chromium.launch({ proxy }); const errs = [], ws = [];
  const hook = (pg, n) => { pg.on('console', (m) => { if (m.type() === 'error') errs.push(n + ': ' + m.text()); }); pg.on('pageerror', (e) => errs.push(n + ' pageerror: ' + e.message)); pg.on('websocket', (w) => ws.push(n + ' ' + w.url())); };
  const tv = await (await br.newContext({ viewport: { width: 1920, height: 1080 } })).newPage(); hook(tv, 'TV');
  await tv.goto(BASE + '/tv.html?fresh=1');
  await tv.waitForFunction(() => /aperto|non riuscito/.test(document.querySelector('#lobNet').textContent), null, { timeout: 60000 });
  console.log('TV:', await tv.textContent('#lobNet'), '|', await tv.textContent('#net'));
  const url = await tv.evaluate(() => window.__joinUrl); console.log('QR ->', url);
  const ph = [];
  for (let i = 0; i < 3; i++) {
    const p = await (await br.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true })).newPage(); hook(p, 'PH' + i);
    await p.goto(url); await p.waitForSelector('#joinForm:not(.hidden) #inName', { timeout: 30000 });
    await p.fill('#inName', ['Mario', 'Luisa', 'Gino'][i]); await p.click('#bJoin'); await p.waitForSelector('#game:not(.hidden)', { timeout: 20000 }); ph.push(p);
  }
  console.log('seduti:', await tv.evaluate(() => window.__tv.S.players.map((p) => p.name).join(', ')));
  await ph[0].click('[data-a="start"]');
  await tv.waitForFunction(() => window.__tv.S.phase === 'play', null, { timeout: 15000 });
  let acts = 0; const t0 = Date.now();
  while (Date.now() - t0 < 75000) {
    for (const p of ph) {
      const b = await p.$('#view [data-a="roll"]:not([disabled]), #view [data-a="buy"]:not([disabled]), #view [data-a="end"]:not([disabled]), #view [data-a="apass"]:not([disabled]), #view [data-a="paydebt"]:not([disabled])');
      if (b) { await b.click().catch(() => {}); acts++; }
    }
    await tv.waitForTimeout(500);
  }
  const s = await tv.evaluate(() => { const S = window.__tv.S; return { phase: S.phase, round: S.round, owned: Object.keys(S.own).length, players: S.players.map((p) => [p.name, p.cash, p.pos]) }; });
  console.log(JSON.stringify(s), 'azioni', acts);
  const same = await ph[1].evaluate(() => window.__ph.S.players.map((p) => p.cash).join());
  console.log('telefono 2 vede gli stessi reni:', same === s.players.map((p) => p[1]).join());
  console.log('websocket:', [...new Set(ws)].join(' | '));
  await tv.screenshot({ path: SH + 'online_tv.png' }); await ph[0].screenshot({ path: SH + 'online_ph.png' });
  console.log('errors', errs.length, errs.slice(0, 6));
  await br.close();
})().catch((e) => { console.error('FALLITO', e.message); process.exit(1); });
