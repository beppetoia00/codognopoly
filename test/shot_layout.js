// Fotografa il tabellone con una partita "piena" per controllare l'impaginazione.
const { chromium } = require('playwright');
const SH = process.env.SHOTS || '/tmp/claude-0/s/194074681208/scratchpad/shots/';
const N = +(process.argv[2] || 8), W = +(process.argv[3] || 1920), H = +(process.argv[4] || 1080);
(async () => {
  const br = await chromium.launch(); const errs = [];
  const tv = await (await br.newContext({ viewport: { width: W, height: H } })).newPage();
  tv.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); tv.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  await tv.goto('http://localhost:8080/tv.html?broker=ws://localhost:9001&fresh=1');
  await tv.waitForFunction(() => document.querySelector('#lobNet').textContent.includes('aperto'));
  await tv.evaluate((n) => { const t = window.__tv; ['Mario', 'Luisa', 'Gino', 'La Nonna', 'Peppino', 'Samantha', 'Don Piero', 'Il Geometra'].slice(0, n).forEach((x, i) => t.act(-1, { t: 'join', name: x, tok: i })); t.act(-1, { t: 'start' }); }, N);
  await tv.waitForTimeout(1200);
  await tv.evaluate(() => { const S = window.__tv.S, n = S.players.length; let k = 0;
    CDATA.spaces.forEach((sp, i) => { if (['street', 'super', 'bar'].includes(sp.t) && i % 4 !== 3) S.own[i] = { o: k++ % n, h: sp.t === 'street' ? (i % 6) : 0, m: i % 9 === 8 }; });
    S.players.forEach((p, i) => { p.pos = [0, 0, 0, 10, 13, 13, 24, 24][i]; p.cash = 1500 - i * 137; }); if (S.players[3]) S.players[3].jail = 1; S.pot = 350;
    S.trade = { from: 0, to: 1, g: { cash: 100, props: [1], cards: 0 }, r: { cash: 0, props: [5], cards: 0 } };
    window.__tv.renderAll(); });
  await tv.waitForTimeout(2600);
  await tv.screenshot({ path: SH + `near_${N}_${W}.png` });
  await tv.evaluate(() => window.__tv.camOver(0)); await tv.waitForTimeout(500);
  await tv.screenshot({ path: SH + `layout_${N}_${W}.png` });
  const over = await tv.evaluate(() => [...document.querySelectorAll('.cell')].map((c, i) => { const b = c.querySelector('.bd'); return b && (b.scrollHeight > b.clientHeight + 2 || b.scrollWidth > b.clientWidth + 2) ? i + ':' + c.querySelector('.nm').textContent : null; }).filter(Boolean));
  const side = await tv.evaluate(() => ['#players', '#right'].map((q) => { const e = document.querySelector(q); return q + ' ' + e.scrollHeight + '/' + e.clientHeight; }));
  console.log('caselle che sbordano:', over.length ? over : 'nessuna', '|', side.join(' '), '| errors', errs.length, errs.slice(0, 3));
  await br.close();
})();
