/* CODOGNOPOLY — controller sul telefono. */
(function () {
  const D = CDATA, E = CENGINE, U = CU, $ = U.$, Snd = U.Snd;
  const qs = new URLSearchParams(location.search);
  const LOCAL = CNET.LOCAL;
  const room = LOCAL ? LOCAL.room : (qs.get('r') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  const KEY = 'cdp_k_' + room;
  let k = null; try { k = localStorage.getItem(KEY); if (!k) { k = U.rid(18); localStorage.setItem(KEY, k); } } catch (e) { k = U.rid(18); }
  if (LOCAL) k = 'demo-key-' + LOCAL.id;
  let autoJoined = false, armed = { key: '', t: 0 };
  const sure = (key) => { if (armed.key === key && Date.now() - armed.t < 3500) { armed = { key: '', t: 0 }; return true; } armed = { key, t: Date.now() }; toast('Sicuro? Tocca di nuovo per confermare'); return false; };
  const myId = U.pubId(k);
  const SUSP = ['roll', 'move', 'card', 'jail', 'rent', 'pot', 'bankrupt', 'swap', 'gather', 'all', 'jump', 'hire'];
  const MANAGE = ['roll', 'end', 'debt'];
  let net = null, S = null, me = -1, tab = 'game', pendT = 0, waiting = false, lockUntil = 0, lastFx = -1, aucEnd = 0, pickTok = -1, sheetPos = -1, lastCash = null, wasMyTurn = false, gotState = false;
  const draft = { to: -1, g: { cash: 0, props: [], cards: 0 }, r: { cash: 0, props: [], cards: 0 } };
  const pd = [U.makeDie(), U.makeDie()]; U.setDie(pd[0], 5); U.setDie(pd[1], 2);

  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600); };
  const vib = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* no */ } };
  const locked = () => waiting || Date.now() < lockUntil;
  let viewKey = '', enterT = 0, wasMine = false;
  function send(a, quick) {
    if (!net) return;
    net.pub('a', { k, aid: U.rid(10), a });
    if (quick) return; // offerte all'asta: nessuna attesa, si può rilanciare subito
    lockUntil = Math.max(lockUntil, Date.now() + 700); setTimeout(render, 720);
    document.querySelectorAll('#view button, #sheet button').forEach((b) => { if (!b.dataset.nolock) b.disabled = true; });
  }

  /* ---------- ricezione stato ---------- */
  function onState(s) {
    gotState = true;
    const first = S === null, idx = s.players.findIndex((p) => p.id === myId);
    const nf = first || lastFx < 0 ? [] : s.fx.filter((f) => f.id > lastFx); lastFx = s.fxSeq;
    const busy = first ? 0 : Math.min(s.busy || 0, 20000);
    if (s.auction) s._aucEnd = Date.now() + (s.rem || 0);
    const myRoll = nf.find((f) => f.t === 'roll' && f.p === idx);
    if (myRoll) { U.setDie(pd[0], myRoll.d[0], true); U.setDie(pd[1], myRoll.d[1], true); vib(60); Snd.dice(); }
    clearTimeout(pendT); lockUntil = Date.now() + busy;
    const commit = () => { const prev = S; S = s; me = idx; waiting = false; aucEnd = s._aucEnd || 0; render(); notify(prev, nf); };
    if ((waiting || nf.some((f) => SUSP.includes(f.t))) && busy > 0) {
      waiting = true; document.querySelectorAll('#view button').forEach((b) => { b.disabled = true; });
      pendT = setTimeout(commit, busy);
    } else { commit(); if (busy > 0) setTimeout(render, busy + 40); }
  }
  function notify(prev, nf) {
    if (me < 0) return;
    nf.forEach((f) => {
      if (f.t === 'rent' && f.to === me) { toast(`💰 ${S.players[f.p].name} ti paga ${U.fmt(-f.amt)} reni`); Snd.coin(); }
      if (f.t === 'rent' && f.p === me) { vib([80, 40, 80]); Snd.bad(); }
      if (f.t === 'bankrupt' && f.p === me) { vib(600); Snd.doom(); }
      if (f.p !== me) return;
      if (f.t === 'buy') Snd.register();
      if (f.t === 'build') { vib([40, 60, 40, 60, 40]); if (f.up) Snd.build(); else Snd.crash(); }
      if (f.t === 'cash') { if (f.amt >= 0) Snd.coin(); else Snd.bad(); }
      if (f.t === 'pot') Snd.win();
      if (f.t === 'jail') Snd.jail();
    });
    const myTurn = S.phase === 'play' && S.turn === me && S.sub === 'roll';
    if (myTurn && !wasMyTurn) { vib([120, 60, 120]); Snd.turn(); if (tab !== 'game' && sheetPos < 0) { /* resta dove sei, ma segnala */ } }
    wasMyTurn = S.phase === 'play' && S.turn === me;
  }

  /* ---------- pezzi di interfaccia ---------- */
  const B = (a, label, cls, extra, dis) => `<button class="${cls || 'big'}" data-a="${a}" ${extra || ''} ${dis || locked() ? 'disabled' : ''}>${label}</button>`;
  function deed(pos) {
    const sp = D.spaces[pos], o = S.own[pos];
    let rows = '', head = '', hc = '#ddd';
    if (sp.t === 'street') {
      const g = D.groups[sp.g]; hc = g.c; head = g.n;
      const full = o && E.ownsGroup(S, o.o, sp.g), cur = o ? (o.h > 0 ? o.h + 1 : (full ? 1 : 0)) : -1;
      const L = ['Affitto', 'Con tutto il gruppo', '1 casetta abusiva', '2 casette', '3 casette', '4 casette', 'Ecomostro 🏭'];
      const V = [sp.r[0], sp.r[0] * 2, sp.r[1], sp.r[2], sp.r[3], sp.r[4], sp.r[5]];
      rows = L.map((l, i) => `<tr class="${i === cur ? 'now' : ''}"><td>${l}</td><td>${U.M(V[i])}</td></tr>`).join('')
        + `<tr><td>Costo casetta</td><td>${U.M(g.cost)}</td></tr>`;
    } else if (sp.t === 'super') {
      head = 'Supermercato'; const n = o ? E.countType(S, o.o, 'super') : 0;
      rows = [25, 50, 100, 200].map((v, i) => `<tr class="${n === i + 1 ? 'now' : ''}"><td>Con ${i + 1} supermercat${i ? 'i' : 'o'}</td><td>${U.M(v)}</td></tr>`).join('');
    } else {
      head = 'Bar & Trattorie'; const n = o ? E.countType(S, o.o, 'bar') : 0;
      rows = `<tr class="${n === 1 ? 'now' : ''}"><td>Con 1 locale</td><td>4 × dadi</td></tr><tr class="${n === 2 ? 'now' : ''}"><td>Con 2 locali</td><td>10 × dadi</td></tr>`;
    }
    rows += `<tr><td>Valore ipoteca</td><td>${U.M(sp.price / 2)}</td></tr>`;
    return `<div class="deed"><div class="dh" style="background:${hc}"><small>${U.esc(head)}</small>${U.esc(sp.n)}</div><div class="db">${U.IMG.cell[pos] ? U.pic(U.IMG.cell[pos], 'dart') : ''}<div class="dq">«${U.esc(sp.d)}»</div><table>${rows}</table></div></div>`;
  }
  function tradeSide(x) {
    const a = [x.cash ? `${U.fmt(x.cash)} reni` : '', ...x.props.map((i) => D.spaces[i].n), x.cards ? `${x.cards} autocertificazion${x.cards > 1 ? 'i' : 'e'}` : ''].filter(Boolean);
    return a.length ? a.map(U.esc).join(', ') : 'niente';
  }
  function tradeBox() {
    const tr = S.trade; if (!tr || (tr.from !== me && tr.to !== me)) return '';
    if (tr.to === me) return `<div class="box" style="border-color:var(--acid)"><h3>🤝 Proposta di ${U.esc(S.players[tr.from].name)}</h3>
      <div class="tradeSide"><b>Ti dà:</b> ${tradeSide(tr.g)}<br><b>Vuole:</b> ${tradeSide(tr.r)}</div>
      <div class="btnRow" style="margin-top:12px">${B('tyes', 'ACCETTA', 'big ok')}${B('tno', 'RIFIUTA', 'big alt')}</div></div>`;
    return `<div class="box"><h3>🤝 In attesa di ${U.esc(S.players[tr.to].name)}</h3><div class="tradeSide"><b>Dai:</b> ${tradeSide(tr.g)}<br><b>Ricevi:</b> ${tradeSide(tr.r)}</div>
      <div style="margin-top:12px">${B('tcancel', 'ANNULLA PROPOSTA', 'big alt')}</div></div>`;
  }
  function cardBox() {
    if (!S.card) return ''; const c = S.card;
    return `<div class="pcard ${c.deck}"><b>${U.deckName(c.deck)}</b><span>${U.esc(U.cardText(c.deck, c.i))}</span></div>`;
  }
  function auctionBox() {
    const a = S.auction, sp = D.spaces[a.pos], pl = S.players[me], passed = a.out.includes(me), lead = a.lead === me;
    const bb = (inc) => { const amt = Math.max(a.bid + inc, 10); return `<button class="big gold" data-a="bid" data-amt="${amt}" ${passed || pl.out || amt > pl.cash ? 'disabled' : ''}>+${inc}<small>${amt}</small></button>`; };
    return `<div class="box auc"><h3>⚖️ Asta giudiziaria</h3><div style="font-size:22px;font-weight:700">${U.esc(sp.n)}</div>
      <div class="aB">${a.lead >= 0 ? U.M(a.bid) : '—'}</div><div>${a.lead >= 0 ? (lead ? '<span class="mine">Stai vincendo tu!</span>' : 'Vince ' + U.esc(S.players[a.lead].name)) : 'Nessuna offerta'}</div>
      <div class="aTime"><b id="aSec"></b><div class="bar"><i id="aBar"></i></div></div>
      ${pl.out ? '' : `<div class="btnRow">${bb(10)}${bb(50)}${bb(100)}</div><div style="margin-top:12px"><button class="big alt" data-a="apass" ${passed || lead ? 'disabled' : ''}>${passed ? 'HAI PASSATO' : 'PASSO'}</button></div>`}</div>`;
  }

  /* ---------- viste ---------- */
  function vGame() {
    const pl = S.players[me]; let h = '';
    if (S.phase === 'lobby') {
      h += `<div class="box"><div class="turnMsg">Sei al tavolo! 🪑<small>Guarda la TV. Tavolo <b>${room}</b> · ${S.players.length} giocator${S.players.length === 1 ? 'e' : 'i'}</small></div></div>`;
      h += `<div class="box"><h3>Cambia pedina</h3><div id="tokPick">${D.tokens.map((t, i) => `<button data-a="settok" data-tok="${i}" class="${pl.tok === i ? 'on' : (S.players.some((x) => x.tok === i) ? 'taken' : '')}">${U.tokE(i)}</button>`).join('')}</div><div class="mut" style="text-align:center;margin-top:8px">${U.esc(D.tokens[pl.tok].n)}</div></div>`;
      if (me === 0) h += B('start', S.players.length < 2 ? 'SERVONO ALMENO 2 GIOCATORI' : 'INIZIA LA PARTITA', 'big', '', S.players.length < 2);
      else h += `<div class="wait">Il capotavola (${U.esc(S.players[0].name)}) fa partire la partita…</div>`;
      return h;
    }
    if (S.phase === 'over') {
      const w = S.winner >= 0 ? S.players[S.winner] : null;
      h += `<div class="box"><div class="turnMsg">${S.winner === me ? '🏆 HAI VINTO! Codogno è tua.' : `🏆 Vince ${w ? U.esc(w.name) : 'nessuno'}`}<small>${S.winner === me ? 'Adesso tocca pagare l\'IMU.' : 'Puoi sempre emigrare a Casale.'}</small></div></div>`;
      if (me === 0) h += B('rematch', 'RIVINCITA', 'big');
      return h;
    }
    if (pl.out) return `<div class="box"><div class="turnMsg">⚰️ Sei fallito<small>Ti resta la Graziella. Goditi le disgrazie altrui sulla TV.</small></div></div>`;
    h += S.trade && S.trade.to === me ? tradeBox() : '';
    if (S.sub === 'auction' && S.auction) return h + auctionBox();
    const cur = S.players[S.turn];
    if (S.turn !== me) {
      h += `<div class="box"><div class="turnMsg">Tocca a ${U.tokE(cur.tok)} ${U.esc(cur.name)}<small>Tu sei su: ${U.esc(D.spaces[pl.pos].n)}${pl.jail ? ' (in quarantena)' : ''}</small></div>${U.IMG.cell[pl.pos] ? U.pic(U.IMG.cell[pl.pos], 'hereArt') : ''}</div>`;
      h += cardBox();
      h += `<div class="mut" style="text-align:center">Intanto puoi costruire o proporre scambi dalle schede qui sotto.</div>`;
      return h;
    }
    if (S.sub !== 'buy') h += '<div id="pDice"></div>';
    if (S.sub === 'roll') {
      if (pl.jail) {
        h += `<div class="box"><div class="turnMsg">🚧 Sei in Zona Rossa<small>Tentativo ${pl.jail} di 3: esci con un doppio, pagando la multa o con l'autocertificazione.</small></div></div>`;
        h += B('roll', '🎲 TENTA IL DOPPIO');
        h += `<div class="btnRow">${B('jailpay', `PAGA ${D.JAIL_FINE} RENI`, 'big alt', '', pl.cash < D.JAIL_FINE)}${pl.jailCards ? B('jailcard', '📄 AUTOCERT.', 'big alt') : ''}</div>`;
      } else {
        h += `<div class="turnMsg mine">${S.again ? 'Doppio! Tira ancora' : 'Tocca a te!'}</div>`;
        h += B('roll', '🎲 LANCIA I DADI');
      }
    } else if (S.sub === 'buy') {
      const sp = D.spaces[pl.pos];
      h += deed(pl.pos);
      h += B('buy', `COMPRA · ${U.fmt(sp.price)} reni`, 'big ok', '', pl.cash < sp.price);
      h += B('pass', 'NO, ALL\'ASTA', 'big alt');
      if (pl.cash < sp.price) h += `<div class="mut" style="text-align:center">Non hai abbastanza reni: va all'asta.</div>`;
    } else if (S.sub === 'hire' && S.hire) {
      const hc = D.cards[S.hire.deck][S.hire.i];
      h += cardBox();
      h += `<div class="box" style="border-color:var(--red)"><div class="turnMsg">${hc.ce} ${U.esc(hc.who)}<small>Costa ${U.fmt(S.hire.fee)} reni. Da chi lo mandi?</small></div><div class="col" style="margin-top:10px">`
        + S.players.map((x, i) => (i === me || x.out) ? '' : `<button class="big hireB" data-a="hire" data-to="${i}" style="--pc:${x.color}" ${locked() || (hc.job === 'jail' && x.jail) ? 'disabled' : ''}>${U.tokE(x.tok)} ${U.esc(x.name)}</button>`).join('') + '</div></div>';
      h += B('nohire', 'NO, MANDALO VIA', 'big alt');
    } else if (S.sub === 'end') {
      h += cardBox();
      h += `<div class="turnMsg">Sei su ${U.esc(D.spaces[pl.pos].n)}<small>Puoi costruire o scambiare, poi passa il turno.</small></div>`;
      h += B('end', 'FINE TURNO ➜');
    } else if (S.sub === 'debt' && S.debt) {
      const d = S.debt, to = typeof d.to === 'number' && d.to >= 0 ? S.players[d.to].name : (d.to === 'each' ? 'tutti gli altri' : 'il cappello del Re');
      h += cardBox();
      h += `<div class="box" style="border-color:var(--red)"><div class="turnMsg">💸 Devi ${U.M(d.amt)}<small>a ${U.esc(to)} (${U.esc(d.why)}). Hai ${U.fmt(pl.cash)} reni: ti mancano ${U.fmt(Math.max(0, d.amt - pl.cash))}.<br>Vai su «Proprietà» per ipotecare o demolire, o proponi uno scambio.</small></div></div>`;
      h += B('paydebt', 'PAGA IL DEBITO', 'big ok', '', pl.cash < d.amt);
      h += B('bankrupt', '⚰️ DICHIARA FALLIMENTO', 'big alt');
    }
    return h;
  }
  function propRow(i, extra) {
    const sp = D.spaces[i], o = S.own[i], c = sp.t === 'street' ? D.groups[sp.g].c : (sp.t === 'super' ? '#e0e0e0' : '#90caf9');
    const sub = o.m ? 'IPOTECATA' : (sp.t === 'street' ? D.groups[sp.g].n : (sp.t === 'super' ? 'Supermercato' : 'Bar & Trattorie'));
    return `<div class="prow${o.m ? ' m' : ''}" style="--gc:${c}" ${extra || ''}><div class="pn">${U.esc(sp.n)}<small>${U.esc(sub)}</small></div><div class="ph">${U.houseStr(o.h)}</div>`;
  }
  const propsOf = (p) => D.spaces.map((x, i) => i).filter((i) => S.own[i] && S.own[i].o === p);
  function vProps() {
    if (S.phase === 'lobby') return '<div class="empty">Le proprietà arrivano quando si comincia. Per ora sei povero.</div>';
    const mine = propsOf(me);
    if (!mine.length) return '<div class="empty">Non possiedi niente.<br>Come nella vita vera.</div>';
    return `<div class="mut" style="text-align:center">Tocca una proprietà per costruire o ipotecare</div>` + mine.map((i) => propRow(i, `data-a="sheet" data-pos="${i}"`) + '<div>›</div></div>').join('');
  }
  function vTrade() {
    if (S.phase !== 'play' || S.players[me].out) return '<div class="empty">Gli scambi si aprono a partita in corso.</div>';
    const tb = tradeBox(); if (tb) return tb;
    if (S.trade) return `<div class="empty">C'è già uno scambio in corso tra ${U.esc(S.players[S.trade.from].name)} e ${U.esc(S.players[S.trade.to].name)}.<br>Aspetta il tuo turno di fregare qualcuno.</div>`;
    const others = S.players.map((p, i) => i).filter((i) => i !== me && !S.players[i].out);
    if (!others.includes(draft.to)) { draft.to = others.length === 1 ? others[0] : -1; draft.r = { cash: 0, props: [], cards: 0 }; }
    let h = `<div class="box"><h3>Con chi vuoi trattare?</h3><div class="chips">${others.map((i) => `<button data-a="tsel" data-to="${i}" data-nolock="1" class="${draft.to === i ? 'on' : ''}" style="--pc:${S.players[i].color}">${U.tokE(S.players[i].tok)} ${U.esc(S.players[i].name)}</button>`).join('')}</div></div>`;
    if (draft.to < 0) return h;
    const side = (key, who, title) => {
      const pl = S.players[who], d = draft[key]; d.props = d.props.filter((i) => S.own[i] && S.own[i].o === who); d.cash = Math.min(d.cash, pl.cash); d.cards = Math.min(d.cards, pl.jailCards);
      let s = `<div class="box col"><h3>${title}</h3>`;
      const ps = propsOf(who);
      s += ps.length ? ps.map((i) => propRow(i) + `<input type="checkbox" data-c="tprop" data-side="${key}" data-pos="${i}" ${d.props.includes(i) ? 'checked' : ''}></div>`).join('') : '<div class="mut">Nessuna proprietà</div>';
      s += `<div class="cashIn"><button data-a="tcash" data-side="${key}" data-d="-50" data-nolock="1">−50</button><input type="number" inputmode="numeric" min="0" data-c="tcashv" data-side="${key}" value="${d.cash}"><button data-a="tcash" data-side="${key}" data-d="50" data-nolock="1">+50</button></div><div class="mut" style="text-align:center">reni (max ${U.fmt(pl.cash)})</div>`;
      if (pl.jailCards) s += `<label class="prow" style="--gc:#fff"><div class="pn">📄 Autocertificazione<small>ne ha ${pl.jailCards}</small></div><input type="checkbox" data-c="tcard" data-side="${key}" ${d.cards ? 'checked' : ''}></label>`;
      return s + '</div>';
    };
    h += side('g', me, 'Tu dai') + side('r', draft.to, `${U.esc(S.players[draft.to].name)} ti dà`);
    h += B('tsend', 'PROPONI SCAMBIO 🤝', 'big', '', !MANAGE.includes(S.sub));
    return h;
  }
  function vMenu() {
    let h = `<div class="box"><h3>Come si gioca</h3><ul class="rules">
      <li>Lanci i dadi dal telefono, la pedina si muove sulla TV.</li>
      <li>La moneta è il <b>Rene</b> <i class="rn"></i>: a Codogno tutto costa un rene.</li>
      <li>Passi dalle <b>Poste</b>: ritiri la pensione della nonna (+${D.SALARY}).</li>
      <li>Con tutto un gruppo di colore l'affitto raddoppia e puoi costruire <b>casette abusive</b> (fino a 4) e poi l'<b>ecomostro</b>.</li>
      <li>Tasse e multe finiscono nel <b>cappello del Re della Panchina</b>: chi si ferma sulla Panchina prende tutto.</li>
      <li><b>Zona Rossa</b>: esci con un doppio, pagando ${D.JAIL_FINE} reni o con un'autocertificazione.</li>
      <li>Se non compri, la proprietà va all'<b>asta</b> tra tutti.</li>
      <li>Vince l'ultimo che non è fallito.</li></ul></div>`;
    h += `<div class="box mut">Tavolo <b style="color:var(--acid)">${room}</b></div>`;
    if (!LOCAL) h += `<button class="sm" data-a="sfx" data-nolock="1">${Snd.on ? '🔊 Suoni del telefono: ACCESI' : '🔇 Suoni del telefono: SPENTI'}</button>`;
    if (S.phase === 'play' && me === 0) {
      h += `<div class="box col"><h3>Capotavola</h3>${B('endgame', 'CHIUDI PARTITA: VINCE IL PIÙ RICCO', 'sm')}`;
      S.players.forEach((p, i) => { if (i !== me && !p.out) h += B('kick', `Espelli ${U.esc(p.name)} (se n'è andato)`, 'sm red', `data-who="${i}"`); });
      h += '</div>';
    }
    if (S.phase === 'play' && !S.players[me].out) h += B('quit', 'ABBANDONA LA PARTITA', 'sm red');
    return h;
  }
  function renderSheet() {
    const sh = $('#sheet');
    if (sheetPos < 0 || !S.own[sheetPos] || S.own[sheetPos].o !== me) { sheetPos = -1; sh.classList.add('hidden'); return; }
    const o = S.own[sheetPos], sp = D.spaces[sheetPos], pl = S.players[me], ok = MANAGE.includes(S.sub);
    let b = '';
    if (sp.t === 'street') {
      const cost = D.groups[sp.g].cost, gp = E.groupProps(sp.g), full = E.ownsGroup(S, me, sp.g);
      const canB = ok && full && !gp.some((i) => S.own[i].m) && o.h < 5 && o.h <= Math.min(...gp.map((i) => S.own[i].h)) && pl.cash >= cost;
      const canS = ok && o.h > 0 && o.h >= Math.max(...gp.map((i) => S.own[i].h));
      b += `<div class="btnRow">${B('build', o.h === 4 ? `🏭 ECOMOSTRO −${cost}` : `🏠 COSTRUISCI −${cost}`, 'big ok', `data-pos="${sheetPos}"`, !canB)}${B('sell', `🔨 DEMOLISCI +${cost / 2}`, 'big alt', `data-pos="${sheetPos}"`, !canS)}</div>`;
      if (!full) b += `<div class="mut" style="text-align:center">Per costruire ti serve tutto il gruppo «${U.esc(D.groups[sp.g].n)}».</div>`;
    }
    b += o.m ? B('unmort', `RISCATTA L'IPOTECA −${E.unmortCost(sheetPos)}`, 'big gold', `data-pos="${sheetPos}"`, !ok || pl.cash < E.unmortCost(sheetPos))
      : B('mort', `IPOTECA +${E.mortValue(sheetPos)}`, 'big alt', `data-pos="${sheetPos}"`, !ok || (sp.t === 'street' && E.groupProps(sp.g).some((i) => S.own[i] && S.own[i].o === me && S.own[i].h > 0)));
    sh.querySelector('.shIn').innerHTML = deed(sheetPos) + `<div style="text-align:center;font-size:20px">${o.m ? '⛓️ IPOTECATA' : (U.houseStr(o.h) || 'Nessuna costruzione')}</div>` + b + '<button class="sm" data-a="close" data-nolock="1">CHIUDI</button>';
    sh.classList.remove('hidden');
  }

  function render() {
    if (!S) return;
    if (me < 0) return renderJoin();
    $('#join').classList.add('hidden'); $('#game').classList.remove('hidden');
    const pl = S.players[me];
    document.querySelector('header').style.setProperty('--pc', pl.color);
    $('#hTok').innerHTML = pl.out ? '⚰️' : U.tokE(pl.tok); $('#hName').textContent = pl.name;
    const hc = $('#hCash'); hc.innerHTML = U.M(pl.cash);
    if (lastCash != null && lastCash !== pl.cash) { const dl = document.createElement('i'), up = pl.cash > lastCash; dl.className = 'delta ' + (up ? 'up' : 'dn'); dl.textContent = (up ? '+' : '−') + U.fmt(Math.abs(pl.cash - lastCash)); document.querySelector('header').appendChild(dl); setTimeout(() => dl.remove(), 1500); hc.classList.add('bump'); hc.style.color = pl.cash > lastCash ? 'var(--acid)' : '#ff6b81'; setTimeout(() => { hc.classList.remove('bump'); hc.style.color = ''; }, 600); }
    lastCash = pl.cash;
    $('#others').innerHTML = S.players.map((p, i) => i === me ? '' : `<div class="o${i === S.turn && S.phase === 'play' ? ' cur' : ''}${p.out ? ' out' : ''}" style="--pc:${p.color}">${p.out ? '⚰️' : U.tokE(p.tok)} ${U.esc(p.name)} · ${U.fmt(p.cash)}</div>`).join('');
    document.querySelectorAll('nav button').forEach((b) => {
      b.classList.toggle('on', b.dataset.tab === tab);
      const dot = (b.dataset.tab === 'game' && tab !== 'game' && S.phase === 'play' && (S.turn === me || S.sub === 'auction' || (S.trade && S.trade.to === me)));
      b.classList.toggle('dot', !!dot);
    });
    const ae = document.activeElement, v = $('#view');
    if (!(ae && ae.tagName === 'INPUT' && v.contains(ae))) {
      const st = v.scrollTop;
      v.innerHTML = tab === 'game' ? vGame() : tab === 'props' ? vProps() : tab === 'trade' ? vTrade() : vMenu();
      v.scrollTop = st;
      // le schede entrano con un'animazione solo quando cambia la situazione, non a ogni aggiornamento
      const key = [tab, S.phase, S.turn, S.sub, S.card ? S.card.deck + S.card.i : '', pl.pos, locked() ? 1 : 0].join('|');
      if (key !== viewKey) { viewKey = key; v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter'); clearTimeout(enterT); enterT = setTimeout(() => v.classList.remove('enter'), 700); }
      const dz = $('#pDice'); if (dz) { dz.appendChild(pd[0]); dz.appendChild(pd[1]); }
    }
    renderSheet();
    const mineNow = S.phase === 'play' && S.turn === me && S.sub === 'roll' && !pl.out && !locked();
    document.querySelector('header').classList.toggle('myTurn', mineNow);
    if (mineNow && !wasMine) { const fl = document.createElement('div'); fl.id = 'myFlash'; fl.innerHTML = `<b>${S.again ? 'DOPPIO!' : 'TOCCA A TE!'}</b><span>🎲</span>`; document.body.appendChild(fl); setTimeout(() => fl.remove(), 1300); }
    wasMine = mineNow;
  }
  function renderJoin() {
    $('#game').classList.add('hidden'); $('#join').classList.remove('hidden');
    const used = S.players.map((x) => x.tok);
    if (pickTok < 0 || used.includes(pickTok)) pickTok = D.tokens.findIndex((x, i) => !used.includes(i));
    $('#tokPick').innerHTML = D.tokens.map((t, i) => `<button data-tok="${i}" class="${i === pickTok ? 'on' : (used.includes(i) ? 'taken' : '')}">${U.tokE(i)}</button>`).join('');
    const open = S.phase === 'lobby' && S.players.length < D.MAX_PLAYERS;
    $('#joinForm').classList.toggle('hidden', !open);
    if (LOCAL && open && !autoJoined && net) { autoJoined = true; net.pub('a', { k, aid: U.rid(10), a: { t: 'join', name: LOCAL.name, tok: (+LOCAL.id || 0) + 1 } }); }
    $('#joinMsg').textContent = open ? `Tavolo ${room} · ${D.tokens[pickTok] ? D.tokens[pickTok].n : ''}` : (S.phase === 'lobby' ? 'Tavolo pieno. Sei arrivato tardi, come il treno.' : 'La partita è già iniziata. Aspetta la prossima.');
  }

  /* ---------- eventi ---------- */
  function onClick(e) {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const a = b.dataset.a, pos = +b.dataset.pos;
    switch (a) {
      case 'roll': case 'jailpay': case 'jailcard': case 'buy': case 'pass': case 'end': case 'paydebt': case 'tyes': case 'tno': case 'tcancel': case 'start': case 'rematch': send({ t: a }); break;
      case 'bid': { const amt = +b.dataset.amt, au = S.auction; send({ t: 'bid', amt }, true); vib(25);
        if (au && amt > au.bid) { au.bid = amt; au.lead = me; aucEnd = Date.now() + 9000; render(); } break; } // si vede subito, poi la TV conferma
      case 'apass': { const au = S.auction; send({ t: 'apass' }, true); if (au && !au.out.includes(me)) { au.out.push(me); render(); } break; }
      case 'hire': send({ t: 'hire', to: +b.dataset.to }); break;
      case 'nohire': send({ t: 'nohire' }); break;
      case 'bankrupt': if (sure(a)) send({ t: 'bankrupt' }); break;
      case 'quit': if (sure(a)) send({ t: 'quit' }); break;
      case 'endgame': if (sure(a)) send({ t: 'endgame' }); break;
      case 'kick': if (sure(a + b.dataset.who)) send({ t: 'kick', who: +b.dataset.who }); break;
      case 'settok': send({ t: 'setme', tok: +b.dataset.tok }); break;
      case 'sheet': sheetPos = pos; renderSheet(); break;
      case 'close': sheetPos = -1; renderSheet(); break;
      case 'sfx': Snd.setSfx(!Snd.on); if (Snd.on) Snd.turn(); render(); break;
      case 'build': case 'sell': case 'mort': case 'unmort': send({ t: a, pos }); break;
      case 'tsel': draft.to = +b.dataset.to; draft.r = { cash: 0, props: [], cards: 0 }; render(); break;
      case 'tcash': { const d = draft[b.dataset.side], max = S.players[b.dataset.side === 'g' ? me : draft.to].cash; d.cash = Math.max(0, Math.min(max, d.cash + +b.dataset.d)); render(); break; }
      case 'tsend': send({ t: 'trade', to: draft.to, give: draft.g, get: draft.r }); draft.g = { cash: 0, props: [], cards: 0 }; draft.r = { cash: 0, props: [], cards: 0 }; break;
    }
  }
  function onChange(e) {
    const t = e.target, c = t.dataset.c; if (!c) return;
    const d = draft[t.dataset.side];
    if (c === 'tprop') { const pos = +t.dataset.pos; d.props = d.props.filter((x) => x !== pos); if (t.checked) d.props.push(pos); }
    else if (c === 'tcard') d.cards = t.checked ? 1 : 0;
    else if (c === 'tcashv') { const max = S.players[t.dataset.side === 'g' ? me : draft.to].cash; d.cash = Math.max(0, Math.min(max, Math.floor(+t.value || 0))); }
  }
  $('#view').addEventListener('click', onClick); $('#sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') { sheetPos = -1; renderSheet(); } else onClick(e); });
  $('#view').addEventListener('change', onChange); $('#view').addEventListener('input', onChange);
  $('#view').addEventListener('focusout', () => setTimeout(render, 50));
  document.querySelectorAll('nav button').forEach((b) => { b.onclick = () => { tab = b.dataset.tab; $('#view').scrollTop = 0; render(); }; });
  $('#tokPick').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && S && me < 0) { pickTok = +b.dataset.tok; renderJoin(); } });
  $('#bJoin').onclick = () => {
    const name = $('#inName').value.trim(); if (!name) { $('#inName').focus(); toast('Scrivi almeno un nome. Anche falso.'); return; }
    try { localStorage.setItem('cdp_name', name); } catch (e) { /* ok */ }
    net && net.pub('a', { k, aid: U.rid(10), a: { t: 'join', name, tok: pickTok } });
    $('#joinMsg').textContent = 'Mi siedo…';
  };
  try { $('#inName').value = localStorage.getItem('cdp_name') || ''; } catch (e) { /* ok */ }
  setInterval(() => { const bar = $('#aBar'), sec = $('#aSec'); if (!aucEnd) return; const rem = Math.max(0, aucEnd - Date.now()); if (bar) bar.style.width = Math.min(100, rem / 90) + '%'; if (sec) sec.textContent = Math.ceil(rem / 1000); }, 100);

  /* ---------- avvio ---------- */
  async function start() {
    if (!room) {
      $('#joinForm').innerHTML = '<label>Codice del tavolo (lo vedi sulla TV)</label><input id="inRoom" maxlength="4" placeholder="ABCD" autocapitalize="characters"><button id="bRoom" class="big">ENTRA</button>';
      $('#bRoom').onclick = () => { const r = $('#inRoom').value.trim().toUpperCase(); if (r.length === 4) location.search = '?r=' + r; };
      $('#joinMsg').textContent = 'Oppure inquadra il QR sulla TV.'; return;
    }
    $('#joinForm').classList.add('hidden'); $('#joinMsg').textContent = 'Collegamento al tavolo ' + room + '…';
    try {
      net = await CNET.open({ room, host: false, broker: qs.get('bu') || qs.get('b'),
        onMsg: (kind, o) => { if (kind === 's') onState(o); else if (kind === 'n' && o.id === myId) { toast(o.msg); if (me < 0) $('#joinMsg').textContent = o.msg; } },
        onStatus: (on) => $('#offline').classList.toggle('hidden', on) });
      net.pub('a', { k, aid: U.rid(10), a: { t: 'hello' } });
      setTimeout(() => { if (!gotState) $('#joinMsg').textContent = 'Tavolo ' + room + ' non trovato. Controlla che la TV sia accesa e riprova a inquadrare il QR.'; }, 7000);
    } catch (e) { $('#joinMsg').textContent = 'Non riesco a collegarmi. Controlla internet e ricarica.'; }
  }
  // Nell'anteprima i telefoni stanno zitti: l'audio lo fa il tabellone.
  if (U.IMG.logo) { const j = $('#join'); j.querySelectorAll('.logoTxt, .tag').forEach((e) => e.remove()); j.insertAdjacentHTML('afterbegin', U.pic(U.IMG.logo, 'joinLogo')); }
  if (!LOCAL) ['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, () => Snd.init(), { passive: true }));
  U.wakeLock(); start();
  window.__ph = { get S() { return S; }, get me() { return me; } };
})();
