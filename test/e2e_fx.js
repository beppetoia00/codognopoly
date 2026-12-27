// Collaudo visivo: cantiere (casetta, ecomostro, demolizione), dadi, carta del Bestemmiatore, audio.
const { chromium } = require('playwright');
const SH = process.env.SHOTS || '/tmp/claude-0/s/194074681208/scratchpad/shots/';
(async () => {
  const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  const tv = await (await br.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
  tv.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); tv.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  await tv.goto('http://localhost:8080/tv.html?broker=ws://localhost:9001&fresh=1');
  await tv.waitForFunction(() => document.querySelector('#lobNet').textContent.includes('aperto'));
  await tv.evaluate(() => { const t = window.__tv; ['Mario', 'Luisa', 'Gino'].forEach((n, i) => t.act(-1, { t: 'join', name: n, tok: i })); t.act(-1, { t: 'start' }); });
  await tv.mouse.click(900, 500); await tv.waitForTimeout(1500);
  const audio = await tv.evaluate(() => ({ ready: CU.Snd.ready(), music: !!CU.Snd._mt, bar: CU.Snd._bar, hint: !document.querySelector('#audioHint').classList.contains('hidden') }));
  console.log('audio', JSON.stringify(audio));
  const set = (code) => tv.evaluate((c) => { (new Function('S', c))(window.__tv.S); window.__tv.renderAll(); }, code);
  const shot = (n) => tv.screenshot({ path: SH + n + '.png' });
  await set(`S.turn=0;S.sub='roll';[37,39].forEach(i=>S.own[i]={o:0,h:2,m:false});S.own[1]={o:1,h:0,m:false};S.players[0].cash=5000;`);
  // casetta
  await tv.evaluate(() => window.__tv.act(0, { t: 'build', pos: 39 }));
  await tv.waitForTimeout(700); await shot('fx_house_1drop');
  await tv.waitForTimeout(550); await shot('fx_house_2hammer');
  await tv.waitForTimeout(750); await shot('fx_house_3fly');
  await tv.waitForTimeout(900); await shot('fx_house_4done');
  console.log('h39', await tv.evaluate(() => document.querySelectorAll('.cell')[39].querySelector('.hs').dataset.h));
  // ecomostro
  await set(`S.own[37].h=4;S.own[39].h=4;`);
  await tv.waitForTimeout(300); await tv.evaluate(() => window.__tv.act(0, { t: 'build', pos: 39 }));
  await tv.waitForTimeout(500); await shot('fx_eco_1shake');
  await tv.waitForTimeout(1100); await shot('fx_eco_2rise');
  await tv.waitForTimeout(800); await shot('fx_eco_3smoke');
  await tv.waitForTimeout(1500); await shot('fx_eco_4done');
  // demolizione
  await tv.evaluate(() => window.__tv.act(0, { t: 'sell', pos: 39 }));
  await tv.waitForTimeout(650); await shot('fx_demo_1');
  await tv.waitForTimeout(1500);
  console.log('h39 after', await tv.evaluate(() => document.querySelectorAll('.cell')[39].querySelector('.hs').dataset.h), 'site hidden', await tv.evaluate(() => document.querySelector('#site').classList.contains('hidden')));
  // dadi + movimento
  await tv.evaluate(() => window.__tv.act(0, { t: 'roll' }));
  await tv.waitForTimeout(450); await shot('fx_dice_1throw');
  await tv.waitForTimeout(1300); await shot('fx_dice_2sum');
  await tv.waitForTimeout(1500); await shot('fx_move'); await tv.waitForTimeout(3500);
  // carta del Bestemmiatore
  await set(`S.turn=1;S.sub='roll';S.again=false;S.dbl=0;S.players[1].pos=10;S.players[1].jail=0;S.decks.imp=[5,5,5];`);
  await tv.evaluate(() => { const r = Math.random; Math.random = () => 0; window.__tv.act(1, { t: 'roll' }); Math.random = r; });
  await tv.waitForTimeout(1900 + 1380 + 500); await shot('fx_card_back'); await tv.waitForTimeout(2100); await shot('fx_curse');
  console.log('card', JSON.stringify(await tv.evaluate(() => window.__tv.S.card)));
  // imprevisti speciali: tutti al Cimitero, scambio di posto
  const special = async (k, name, waits) => {
    await tv.waitForTimeout(6200);
    await tv.evaluate((kk) => { const S = window.__tv.S, i = CDATA.cards.imp.findIndex((c) => c.k === kk || c.a === kk); S.turn = 1; S.sub = 'roll'; S.again = false; S.dbl = 0; S.players[1].pos = 10; S.players[1].jail = 0; S.decks.imp = [i, i]; S.card = null; window.__tv.renderAll();
      const r = Math.random; Math.random = () => 0; window.__tv.act(1, { t: 'roll' }); Math.random = r; }, k);
    for (const [ms, tag] of waits) { await tv.waitForTimeout(ms); await shot('fx_' + name + tag); }
  };
  await special('allto', 'gather', [[1900 + 1380 + 2300, '_card'], [3700, '_fly']]);
  await special('swap', 'swap', [[1900 + 1380 + 4900 + 1100, '']]);
  await special('tony', 'tony', [[1900 + 1380 + 2500, '_card'], [4200, '_arrivo']]);
  console.log('Mario dopo Tony è in', await tv.evaluate(() => CDATA.spaces[window.__tv.S.players[1].pos].n));
  console.log('posizioni dopo lo scambio', JSON.stringify(await tv.evaluate(() => window.__tv.S.players.map((p) => p.pos))));
  console.log('errors', errs.length, errs.slice(0, 5));
  await br.close();
})();
