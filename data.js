/* CODOGNOPOLY — dati del tabellone, carte, pedine.
   Tutto quello che vuoi cambiare (nomi, battute, prezzi) sta in questo file. */
(function (root) {
  const N = 40;
  const JAIL = 10, POT = 20, GOJAIL = 30;
  const SALARY = 200, START_CASH = 1500, JAIL_FINE = 50;

  const groups = {
    A: { n: 'Le Frazioni', c: '#a1887f', cost: 50 },
    B: { n: 'Villaggio San Biagio', c: '#26c6da', cost: 50 },
    C: { n: 'Villaggio San Giorgio', c: '#ec407a', cost: 100 },
    D: { n: 'Zona Stazione', c: '#ff9800', cost: 100 },
    E: { n: 'Ultima Fermata', c: '#ef5350', cost: 150 },
    F: { n: 'Il Passeggio', c: '#ffee58', cost: 150 },
    G: { n: 'Il Centro', c: '#5fd68a', cost: 200 },
    H: { n: 'Codogno Bene', c: '#b388ff', cost: 200 },
  };

  function rents(price) {
    const b = Math.max(2, Math.round(price * 0.04) * 2);
    const r10 = (x) => Math.round(x / 10) * 10;
    return [b, r10(b * 5), r10(b * 14), r10(b * 36), r10(b * 46), r10(b * 56)];
  }
  const st = (n, g, price, d) => ({ t: 'street', n, g, price, d, r: rents(price) });
  const sup = (n, d) => ({ t: 'super', n, price: 200, d });
  const bar = (n, d) => ({ t: 'bar', n, price: 150, d });
  const card = (deck) => ({ t: 'card', deck, n: deck === 'imp' ? 'Imprevisto' : 'Voci di Paese' });

  const spaces = [
    /* 0 */ { t: 'start', n: 'LE POSTE', d: 'Passi di qui e ritiri la pensione della nonna.', e: '📮' },
    /* 1 */ st('Maiocca', 'A', 60, 'Tre case, un cane, zero campo. Il cane sta meglio di te.'),
    /* 2 */ st('La Cucca', 'A', 60, 'Frazione vera, nome vero. Smettila di ridere.'),
    /* 3 */ card('voc'),
    /* 4 */ st('Triulza', 'A', 80, 'Est o ovest? Non lo sa nemmeno chi ci abita.'),
    /* 5 */ sup('Lidl di via Da Vinci', 'Entri per il pane, esci con una saldatrice.'),
    /* 6 */ { t: 'tax', n: 'TARI', amt: 100, d: 'Paghi i rifiuti. I rifiuti restano.', e: '🗑️' },
    /* 7 */ st('Via Borsa', 'B', 100, 'Quotata in Borsa solo di nome.'),
    /* 8 */ st('Il Sottopasso al Buio', 'B', 100, 'Lampadine fulminate da dieci anni. Atmosfera garantita.'),
    /* 9 */ st('Oltre la Ferrovia', 'B', 120, 'Villaggio San Biagio: oltre i binari c\'è vita. Dicono.'),
    /* 10 */ { t: 'jail', n: 'ZONA ROSSA', d: 'Solo di passaggio (con autocertificazione).', e: '🚧' },
    /* 11 */ st('Via Ugo Bassi', 'C', 140, 'Chiesa di San Giorgio e casa di riposo: comodo, tutto vicino.'),
    /* 12 */ card('imp'),
    /* 13 */ st('Via Galiverta 27', 'C', 140, 'Il civico più famoso del Villaggio. Citofonare ore pasti.'),
    /* 14 */ st('Via Belloni', 'C', 160, 'San Giorgio ha ucciso il drago. La noia è sopravvissuta.'),
    /* 15 */ bar('Bar Sport', 'Bianchino alle 8, verità assolute alle 9.'),
    /* 16 */ sup('Conad', 'Il posto dove incontri tutti quelli che volevi evitare.'),
    /* 17 */ st('Viale Trivulzio', 'D', 180, 'Buio e deserto dopo il tramonto. Ideale per ripensare ai propri errori.'),
    /* 18 */ st('La Stazione', 'D', 180, 'Treno per Milano: in ritardo dal 1860.'),
    /* 19 */ st('Quartiere Fiera', 'D', 200, 'Viale Medaglie d\'Oro. Le vacche vincono premi. Tu no.'),
    /* 20 */ { t: 'free', n: 'LA PANCHINA DEL RE', d: 'Chi si siede accanto al Re prende tutto il cappello.', e: '👑' },
    /* 21 */ st('Viale Marconi', 'E', 220, 'Sirene di ambulanza incluse nel prezzo.'),
    /* 22 */ st('Ospedale Civico', 'E', 220, 'Entri per un\'unghia, esci dopo 9 ore con un\'altra malattia.'),
    /* 23 */ card('voc'),
    /* 24 */ st('Il Cimitero', 'E', 240, 'L\'unico quartiere dove i vicini non si lamentano mai.'),
    /* 25 */ sup('Super di viale Aldo Moro', 'Carrello con la ruota storta, di serie.'),
    /* 26 */ st('Viale Gandolfi', 'F', 260, 'Strisce pedonali puramente decorative.'),
    /* 27 */ card('imp'),
    /* 28 */ st('Via Cabrini', 'F', 280, 'Santa Cabrini è partita da qui per l\'America. Un motivo ci sarà.'),
    /* 29 */ bar('Trattoria della Bassa', 'Cotechino a luglio. Il cardiologo ringrazia.'),
    /* 30 */ { t: 'gojail', n: 'POSTO DI BLOCCO', d: '«Dove sta andando?» Dritto in Zona Rossa.', e: '🚔' },
    /* 31 */ st('Via Vittorio Emanuele', 'G', 300, 'Passeggio, vetrine e sguardi che ti giudicano.'),
    /* 32 */ st('Via Roma', 'G', 300, 'ZTL: la telecamera ti ha già visto.'),
    /* 33 */ card('voc'),
    /* 34 */ st('Parco delle Rimembranze', 'G', 320, 'Panchine, piccioni e pensionati che ricordano tutto. Soprattutto i fatti tuoi.'),
    /* 35 */ sup('Il Mercato in Piazza', 'Tre mutande, cinque reni. Un affare.'),
    /* 36 */ { t: 'tax', n: 'MULTA ZTL', amt: 150, d: 'Via Roma ti ha fotografato. Sei venuto male.', e: '📸' },
    /* 37 */ st('Piazza XX Settembre', 'H', 360, 'Bellissima. Attenzione al soffiatore.'),
    /* 38 */ card('imp'),
    /* 39 */ st('Villa Biancardi', 'H', 400, 'Liberty del Coppedè. Ti ci sposi una volta, la paghi per sempre.'),
  ];

  // Effetti carta: cash v | move v | to v | jail | free | repair h,e | each v (+ incassi da tutti, - paghi a tutti) | super | cashpot v,pot
  const cards = {
    imp: [
      { x: 'La Signora del Soffiatore ti punta in piazza: voli indietro di 3 caselle insieme alle foglie.', k: 'move', v: -3, a: 'blow' },
      { x: 'Nebbia in Val Padana: non vedi il cartello e finisci dritto in Zona Rossa.', k: 'jail' },
      { x: 'Il treno per Milano è soppresso. Di nuovo. Paghi 50 reni di taxi (il tassista è tuo cugino, non fa sconti).', k: 'cash', v: -50 },
      { x: 'Autovelox sulla Mantovana: sorridi! Paghi 100 reni.', k: 'cash', v: -100 },
      { x: 'Le zanzare della Bassa ti prosciugano. L\'AVIS ti rimborsa 50 reni per la donazione involontaria.', k: 'cash', v: 50 },
      { x: 'Giovanni Mastronardo, il Bestemmiatore, tira un moccolo così potente («#@%&!») che il bancomat si spaventa e sputa banconote. Incassi 150 reni.', k: 'cash', v: 150, a: 'curse' },
      { x: 'Autocertificazione valida! Tienila: ti fa uscire gratis dalla Zona Rossa.', k: 'free' },
      { x: 'Ti rubano la Graziella in stazione. La ricompri (è la tua) al mercatino: paghi 40 reni.', k: 'cash', v: -40 },
      { x: 'Vai al Cimitero. No, non in quel senso: solo in visita. Se passi dalle Poste ritiri la pensione.', k: 'to', v: 24 },
      { x: 'Perizia del geometra: le tue case sono «leggermente abusive». Paghi 40 reni per ogni casetta e 115 per ogni ecomostro.', k: 'repair', h: 40, e: 115 },
      { x: 'Fiera di Codogno: la tua vacca vince il concorso bovini. Incassi 100 reni. La vacca non incassa niente.', k: 'cash', v: 100 },
      { x: 'Il Re della Panchina ti guarda, scuote la testa e ti dice una verità sulla tua vita. Vai alla sua Panchina a riflettere.', k: 'to', v: 20, a: 'king' },
      { x: 'C\'è un matrimonio a Villa Biancardi e tu ti imbuchi. Vai a Villa Biancardi.', k: 'to', v: 39 },
      { x: 'Hai fatto il bagno in roggia. Paghi 80 reni di antibiotici.', k: 'cash', v: -80 },
      { x: 'Hai finito il gorgonzola: corri al supermercato più vicino.', k: 'super' },
      { x: 'Funerale del prozio: scopri di essere nel testamento. Erediti 120 reni. Piangi lo stesso (di gioia).', k: 'cash', v: 120 },
      { x: 'La nonna vuole la sua pensione. In contanti. Torna alle Poste.', k: 'to', v: 0 },
    ],
    voc: [
      { x: 'In paese si dice che hai fatto i soldi «in modo strano». Ogni giocatore ti paga 20 reni per farti stare zitto.', k: 'each', v: 20 },
      { x: 'La perpetua ha saputo TUTTO. Per comprare il silenzio offri da bere: paghi 25 reni a ogni giocatore.', k: 'each', v: -25 },
      { x: 'Tua nonna ti allunga 50 reni «per il gelato». Hai 34 anni.', k: 'cash', v: 50 },
      { x: 'È morta la zia Pina. Eredità: 200 reni e un gatto che ti odia.', k: 'cash', v: 200 },
      { x: 'L\'INPS ti accredita la pensione di uno morto nel 1998. Stai zitto e incassa 150 reni.', k: 'cash', v: 150 },
      { x: 'Pronto Soccorso: 9 ore di attesa per un\'unghia incarnita. Paghi 60 reni di ticket.', k: 'cash', v: -60 },
      { x: 'Offerta in chiesa: il parroco ti fissa finché non metti la banconota. Paghi 30 reni.', k: 'cash', v: -30 },
      { x: 'Tombola dell\'oratorio: vinci il secondo premio. Un salame e 40 reni.', k: 'cash', v: 40 },
      { x: 'Trovi per terra un\'autocertificazione già firmata. Tienila: ti fa uscire dalla Zona Rossa.', k: 'free' },
      { x: 'Ti hanno visto uscire dal bar alle 9 di mattina. In Zona Rossa, a smaltire.', k: 'jail' },
      { x: 'Il dentista «senza fattura» ti fa lo sconto. Paghi comunque 100 reni.', k: 'cash', v: -100 },
      { x: 'Vendi online l\'argenteria della nonna (che è ancora viva). Incassi 90 reni.', k: 'cash', v: 90 },
      { x: 'La Signora del Soffiatore ti scambia per una foglia secca: ti soffia avanti di 2 caselle.', k: 'move', v: 2, a: 'blow' },
      { x: 'È il tuo compleanno! Ogni giocatore ti regala 10 reni e un biglietto riciclato.', k: 'each', v: 10 },
      { x: 'Giovanni Mastronardo, il Bestemmiatore, ti «benedice» la macchina a modo suo: BIP! BIP! BIIIP! Dallo spavento passa la revisione senza freni. Risparmi 70 reni.', k: 'cash', v: 70, a: 'curse' },
      { x: 'Il Re della Panchina ti dà un consiglio finanziario migliore di quello del tuo commercialista. Incassi 100 reni e ne lasci 10 nel suo cappello.', k: 'cashpot', v: 90, pot: 10, a: 'king' },
      { x: 'Assemblea di condominio: 4 ore per scegliere il colore del cancello. Paghi 15 reni per casetta e 60 per ecomostro.', k: 'repair', h: 15, e: 60 },
    ],
  };

  const tokens = [
    { e: '⚰️', n: 'La Bara' }, { e: '💀', n: 'Il Teschio' }, { e: '🐀', n: 'La Pantegana' },
    { e: '🚜', n: 'Il Trattore' }, { e: '🦟', n: 'La Zanzara' }, { e: '🐄', n: 'La Vacca' },
    { e: '🧟', n: 'Lo Zombie' }, { e: '👻', n: 'Il Fantasma della Nebbia' }, { e: '🚲', n: 'La Graziella Rubata' },
    { e: '🦴', n: 'L\'Osso' },
  ];
  const colors = ['#ff4d6d', '#4cc9f0', '#ffd166', '#80ed99', '#c77dff', '#ff9f1c', '#f4f4f6', '#3a86ff'];
  const MAX_PLAYERS = 8;

  const D = { MAX_PLAYERS, N, JAIL, POT, GOJAIL, SALARY, START_CASH, JAIL_FINE, groups, spaces, cards, tokens, colors, NAME: 'CODOGNOPOLY', TAG: 'La Bassa non perdona',
    LOGO: '' /* metti qui 'logo.png' (e il file nella cartella) per usare un logo-immagine al centro del tabellone */ };
  if (typeof module !== 'undefined' && module.exports) module.exports = D; else root.CDATA = D;
})(typeof self !== 'undefined' ? self : this);
