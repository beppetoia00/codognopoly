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
    /* 0 */ { t: 'start', n: 'LE POSTE', d: 'Passi di qui e ritiri la pensione della nonna. Che lei lo sappia o no.', e: '📮' },
    /* 1 */ st('Maiocca', 'A', 60, 'Tre case, un cane, zero campo. Se muori ti trovano a primavera.'),
    /* 2 */ st('La Cucca', 'A', 60, 'Frazione vera, nome vero. Smettila di ridere.'),
    /* 3 */ card('voc'),
    /* 4 */ st('Triulza', 'A', 80, 'Est o ovest? Non lo sa nemmeno chi ci abita.'),
    /* 5 */ sup('Lidl di via Da Vinci', 'Entri per il pane, esci con una saldatrice.'),
    /* 6 */ { t: 'tax', n: 'TARI', amt: 100, d: 'Paghi i rifiuti. I rifiuti restano. Come i parenti dopo il funerale.', e: '🗑️' },
    /* 7 */ st('Via Borsa', 'B', 100, 'Quotata in Borsa solo di nome.'),
    /* 8 */ st('Il Sottopasso al Buio', 'B', 100, 'Lampadine fulminate da dieci anni. Entri in due, esci quando ti ritrovano.'),
    /* 9 */ st('Oltre la Ferrovia', 'B', 120, 'Villaggio San Biagio: oltre i binari c\'è vita. Dicono.'),
    /* 10 */ { t: 'jail', n: 'ZONA ROSSA', d: 'Solo di passaggio (con autocertificazione).', e: '🚧' },
    /* 11 */ st('Via Ugo Bassi', 'C', 140, 'Chiesa e casa di riposo a venti metri: per il funerale non serve nemmeno la macchina.'),
    /* 12 */ card('imp'),
    /* 13 */ st('Via Galiverta 27', 'C', 140, 'Il civico più famoso del Villaggio. Citofonare ore pasti.'),
    /* 14 */ st('Via Belloni', 'C', 160, 'San Giorgio ha ucciso il drago. La noia è sopravvissuta.'),
    /* 15 */ bar('Bar Sport', 'Bianchino alle 8, verità assolute alle 9, cirrosi con calma.'),
    /* 16 */ sup('Conad', 'Il posto dove incontri tutti quelli che volevi evitare. Anche quelli che credevi morti.'),
    /* 17 */ st('Viale Trivulzio', 'D', 180, 'Buio e deserto dopo il tramonto. Ideale per ripensare ai propri errori, o per commetterne di nuovi.'),
    /* 18 */ st('La Stazione', 'D', 180, 'Treno per Milano: in ritardo dal 1860.'),
    /* 19 */ st('Quartiere Fiera', 'D', 200, 'Viale Medaglie d\'Oro. Le vacche vincono premi. Tu no.'),
    /* 20 */ { t: 'free', n: 'LA PANCHINA DEL RE', d: 'Chi si siede accanto al Re prende tutto il cappello.', e: '👑' },
    /* 21 */ st('Viale Marconi', 'E', 220, 'Sirene di ambulanza incluse nel prezzo. Se si spengono a metà viale, è peggio.'),
    /* 22 */ st('Ospedale Civico', 'E', 220, 'Entri per un\'unghia, esci dopo 9 ore. In orizzontale.'),
    /* 23 */ card('voc'),
    /* 24 */ st('Il Cimitero', 'E', 240, 'L\'unico quartiere dove i vicini non si lamentano mai. Prima o poi ci compri casa anche tu.'),
    /* 25 */ sup('Super di viale Aldo Moro', 'Carrello con la ruota storta, di serie.'),
    /* 26 */ st('Viale Gandolfi', 'F', 260, 'Strisce pedonali puramente decorative. Come i fiori che ti portano dopo.'),
    /* 27 */ card('imp'),
    /* 28 */ st('Via Cabrini', 'F', 280, 'Santa Cabrini è partita da qui per l\'America. Un motivo ci sarà.'),
    /* 29 */ Object.assign(bar('Pizzeria Il Tramontino', 'Tony impasta, inforna e ti guarda finché non finisci anche il cornicione. Si esce rotolando.'), { e: '🍕' }),
    /* 30 */ { t: 'gojail', n: 'POSTO DI BLOCCO', d: '«Dove sta andando?» Dritto in Zona Rossa.', e: '🚔' },
    /* 31 */ st('Via Vittorio Emanuele', 'G', 300, 'Passeggio, vetrine e sguardi che ti giudicano.'),
    /* 32 */ st('Via Roma', 'G', 300, 'ZTL: la telecamera ti ha già visto.'),
    /* 33 */ card('voc'),
    /* 34 */ st('Parco delle Rimembranze', 'G', 320, 'Panchine, piccioni e pensionati che ricordano tutto. Soprattutto i fatti tuoi, e li diranno al tuo funerale.'),
    /* 35 */ sup('Il Mercato in Piazza', 'Tre mutande, cinque reni. Un affare.'),
    /* 36 */ { t: 'tax', n: 'MULTA ZTL', amt: 150, d: 'Via Roma ti ha fotografato. Sei venuto male.', e: '📸' },
    /* 37 */ st('Piazza XX Settembre', 'H', 360, 'Bellissima. Attenzione al soffiatore.'),
    /* 38 */ card('imp'),
    /* 39 */ st('Villa Biancardi', 'H', 400, 'Liberty del Coppedè. Ti ci sposi una volta, la paghi per sempre.'),
  ];

  // Effetti carta: cash v | move v | to v | jail | free | repair h,e | each v (+ incassi da tutti, - paghi a tutti) | super | cashpot v,pot
  //   speciali: swap (scambio di posto) | allto v (tutti su una casella) | allpay v (tutti pagano nel cappello) | tele (casella a caso)
  //   steal v (dal più ricco a te) | robin v (dal più ricco al più povero) | potpoor (il cappello al più povero) | pct v (% dei tuoi reni)
  //   lotto v,lose | ruspa v (via una casetta; v = premio se non ne hai) | inherit (una proprietà libera gratis)
  // Le carte nuove vanno aggiunte IN FONDO: l'ordine conta per le partite salvate.
  const cards = {
    imp: [
      { x: 'La Signora del Soffiatore ti punta in piazza: voli indietro di 3 caselle insieme alle foglie e a un piccione che non ce l\'ha fatta.', k: 'move', v: -3, a: 'blow' },
      { x: 'Nebbia in Val Padana: non vedi il posto di blocco e lo centri in pieno. Dritto in Zona Rossa.', k: 'jail' },
      { x: 'Il treno per Milano è soppresso. Di nuovo. Paghi 50 reni di taxi: il tassista è tuo cugino e ti fa il prezzo da turista.', k: 'cash', v: -50 },
      { x: 'Autovelox sulla Mantovana: sorridi! È la foto più bella che hai, la useranno per la lapide. Paghi 100 reni.', k: 'cash', v: -100 },
      { x: 'Le zanzare della Bassa ti prosciugano. L\'AVIS ti rimborsa 50 reni per la donazione involontaria.', k: 'cash', v: 50 },
      { x: 'Giovanni Mastronardo, il Bestemmiatore, tira un moccolo così potente («#@%&!») che il bancomat si spaventa e sputa banconote. Incassi 150 reni.', k: 'cash', v: 150, a: 'curse' },
      { x: 'Autocertificazione valida! Tienila: ti fa uscire gratis dalla Zona Rossa.', k: 'free' },
      { x: 'Ti rubano la Graziella in stazione. La ricompri (è la tua) al mercatino: paghi 40 reni.', k: 'cash', v: -40 },
      { x: 'Vai al Cimitero. Tranquillo, per ora solo in visita: intanto prendi le misure. Se passi dalle Poste ritiri la pensione.', k: 'to', v: 24 },
      { x: 'Perizia del geometra: le tue case sono «leggermente abusive». Paghi 40 reni per ogni casetta e 115 per ogni ecomostro.', k: 'repair', h: 40, e: 115 },
      { x: 'Fiera di Codogno: la tua vacca vince il concorso bovini. Incassi 100 reni. La vacca non incassa niente e domani è cotoletta.', k: 'cash', v: 100 },
      { x: 'Il Re della Panchina ti guarda, scuote la testa e ti dice una verità sulla tua vita. Vai alla sua Panchina a riflettere.', k: 'to', v: 20, a: 'king' },
      { x: 'Ti imbuchi a un matrimonio a Villa Biancardi e scommetti con lo zio dello sposo su quanto dura. Lui dice sei mesi. Vai a Villa Biancardi.', k: 'to', v: 39 },
      { x: 'Hai fatto il bagno in roggia. Ti cresce un terzo capezzolo. Paghi 80 reni di antibiotici.', k: 'cash', v: -80 },
      { x: 'Hai finito il gorgonzola: corri al supermercato più vicino.', k: 'super' },
      { x: 'Muore il prozio Arturo. Al funerale piangi fortissimo, poi il notaio legge il testamento e smetti di colpo. Erediti 120 reni.', k: 'cash', v: 120 },
      { x: 'La nonna vuole la sua pensione. In contanti. Subito. Torna alle Poste.', k: 'to', v: 0 },
      { x: 'Scambio di salma all\'obitorio: per un errore delle pompe funebri ti ritrovi al posto di un altro giocatore, e lui al tuo. Nessuno nota la differenza.', k: 'swap' },
      { x: 'Funerale del secolo: è morto quello che doveva soldi a mezza Codogno. TUTTI al Cimitero, a controllare che sia morto davvero.', k: 'allto', v: 24 },
      { x: 'Sagra della cotenna, il maiale era «quasi fresco»: gastroenterite di massa. TUTTI pagano 30 reni di Imodium, che finiscono nel cappello del Re.', k: 'allpay', v: 30 },
      { x: 'Hai bevuto il «vino del contadino». Ti risvegli in un posto a caso, senza una scarpa e senza dignità.', k: 'tele' },
      { x: 'Arriva la ruspa del Comune: una tua casetta abusiva torna polvere, come il nonno. Se non hai case, incassi 50 reni per onestà involontaria.', k: 'ruspa', v: 50 },
      { x: 'Lo zio d\'America muore solo come un cane. Sei l\'unico parente che ha risposto al notaio: erediti una proprietà libera a caso.', k: 'inherit' },
      { x: 'Gratta e Vinci comprato con la pensione della nonna: o vinci 200 reni o ne perdi 100. Lei intanto cena a pane e cipolla.', k: 'lotto', v: 200, lose: 100 },
      { x: 'Ti svegli in una vasca piena di ghiaccio all\'Ospedale Civico. Ti manca un rene, ma sul comodino ce ne sono 250. Affarone.', k: 'cash', v: 250 },
      { x: 'Sbagli funerale: piangi per un\'ora uno sconosciuto in prima fila. Per l\'imbarazzo lasci 60 reni alla vedova.', k: 'cash', v: -60 },
      { x: 'Tony del Tramontino ti vede sciupato: «Tu non mangi abbastanza». Ti siede di peso e non ti alzi finché non finisci una pizza grande come un tombino. Vai alla Pizzeria Il Tramontino.', k: 'to', v: 29, a: 'tony' },
      { x: 'Tony sbaglia le dosi e sforna una pizza da un metro e mezzo: non passa dalla porta. La mangiate sul marciapiede: TUTTI pagano 20 reni alla romana, e la mancia finisce nel cappello del Re.', k: 'allpay', v: 20, a: 'tony' },
      { x: 'Parcheggi il SUV sul posto disabili «solo cinque minuti». Torni dopo due ore: il carro attrezzi se l\'è portato via e un signore in carrozzina ti saluta col dito medio. Paghi 120 reni. Te li meriti tutti, stronzo.', k: 'cash', v: -120 },
      { x: 'La Finanza scopre il falso cieco del paese: guidava il motorino e arbitrava a calcetto. Purtroppo sei tu. Vai in Zona Rossa, e stavolta la strada la trovi benissimo.', k: 'jail' },
      { x: 'Il Comune rifà il marciapiede e si dimentica lo scivolo. Di nuovo. Per la figura di merda TUTTI pagano 25 reni di multa europea, che finiscono nel cappello del Re.', k: 'allpay', v: 25 },
      { x: 'Tuo nonno muore durante l\'ora d\'aria con la badante. Se n\'è andato col sorriso e col conto vuoto: paghi 90 reni di funerale. La bara non si chiudeva.', k: 'cash', v: -90 },
      { x: 'Ti beccano a pisciare contro il monumento ai Caduti alle tre di notte. I Caduti non possono reagire, i vigili sì: 80 reni di multa.', k: 'cash', v: -80 },
      { x: 'Vendi su internet le foto dei tuoi piedi. Qualcuno le compra davvero: incassi 150 reni e perdi il rispetto di tua madre.', k: 'cash', v: 150 },
      { x: 'Al funerale dello zio ti scappa da ridere, poi una scoreggia, poi da ridere di nuovo. Paghi 20 reni a ogni giocatore per comprarti il loro silenzio.', k: 'each', v: -20 },
      { x: 'Il dottore guarda le analisi, guarda te, riguarda le analisi e chiede: «Ha già fatto testamento?». Dallo spavento scappi a caso per il paese, cagandoti addosso.', k: 'tele' },
      { x: 'Scopri che il «massaggio thailandese» dietro la stazione non era thailandese e nemmeno un massaggio. Paghi 80 reni e non ne parli mai più. Mai.', k: 'cash', v: -80 },
      { x: 'Il cinema parrocchiale proietta per sbaglio il filmino che avevi sul telefono. Sala piena, c\'era anche tua suocera. TUTTI al Cimitero: tu dalla vergogna, gli altri dal ridere.', k: 'allto', v: 24 },
      /* personaggi: i buoni agiscono subito, i cattivi (k: 'hire') si pagano per mandarli da un avversario */
      { x: 'LA NONNA CON LA BUSTA ti blocca per strada, ti infila 150 reni nel taschino e sussurra: «Non dirlo a tua madre. E mangia, che sei uno stecchino».', k: 'cash', v: 150, ce: '👵', who: 'La Nonna con la Busta' },
      { x: 'IL GEOMETRA AMICO passa dal Comune «a salutare» e torna con un\'autocertificazione firmata in bianco. Tienila: vale un\'uscita gratis dalla Zona Rossa.', k: 'free', ce: '📐', who: 'Il Geometra Amico' },
      { x: 'LA SUORA ULTRÀ fa il giro del tavolo col cestino e uno sguardo che non ammette discussioni: ogni giocatore ti versa 30 reni «per le missioni».', k: 'each', v: 30, ce: '🙏', who: 'La Suora Ultrà' },
      { x: 'IL MAGO DEL MERCATO ti legge la mano, sbianca e ti vende una busta «portafortuna»: dentro ci sono 200 reni, oppure una cambiale da 100.', k: 'lotto', v: 200, lose: 100, ce: '🔮', who: 'Il Mago del Mercato' },
      { x: 'LO SPACCIATORE DELLA STAZIONE ti fa l\'occhiolino: per 60 reni offre «un assaggio» a un tuo avversario, che resta in botta e salta il prossimo turno.', k: 'hire', fee: 60, job: 'skip', a: 'tox', ce: '💊', who: 'Lo Spacciatore della Stazione' },
      { x: 'I BALORDI DEL PARCHETTO cercano spicci «per il panino»: per 40 reni scippano fino a 120 reni a un avversario a tua scelta e te li portano ancora caldi.', k: 'hire', fee: 40, job: 'rob', v: 120, ce: '🧟', who: 'I Balordi del Parchetto' },
      { x: 'IL TOSSICO DEL RAME ha un piede di porco e un sogno: per 50 reni smonta una casetta a un tuo avversario e si rivende le grondaie. Se non ha case, gli svuota 80 reni dal portafoglio: finiscono nel cappello del Re.', k: 'hire', fee: 50, job: 'wreck', v: 80, a: 'tox', ce: '🔧', who: 'Il Tossico del Rame' },
      { x: 'LA VICINA IMPICCIONA sa tutto di tutti. Per 70 reni fa una telefonata anonima ai Carabinieri: un avversario a tua scelta finisce dritto in Zona Rossa.', k: 'hire', fee: 70, job: 'jail', ce: '👁️', who: 'La Vicina Impicciona' },
    ],
    voc: [
      { x: 'In paese si dice che hai fatto i soldi «in modo strano». Ogni giocatore ti paga 20 reni per farti stare zitto.', k: 'each', v: 20 },
      { x: 'La perpetua ha saputo TUTTO. Per comprare il silenzio offri da bere: paghi 25 reni a ogni giocatore.', k: 'each', v: -25 },
      { x: 'Tua nonna ti allunga 50 reni «per il gelato». Hai 34 anni e vivi ancora con lei.', k: 'cash', v: 50 },
      { x: 'È morta la zia Pina. Finalmente. Eredità: 200 reni e un gatto che ti odia quanto ti odiava lei.', k: 'cash', v: 200 },
      { x: 'L\'INPS versa ancora la pensione del nonno, morto nel 1998. Il nonno è in freezer, tu sei in banca. Incassi 150 reni.', k: 'cash', v: 150 },
      { x: 'Pronto Soccorso, codice bianco: 9 ore di attesa. Quello davanti a te era entrato vivo. Paghi 60 reni di ticket.', k: 'cash', v: -60 },
      { x: 'Offerta in chiesa: il parroco ti fissa finché non metti la banconota. Paghi 30 reni. Dio vede, il parroco conta.', k: 'cash', v: -30 },
      { x: 'Tombola dell\'oratorio: vinci il secondo premio. Un salame e 40 reni. Il primo premio era un loculo.', k: 'cash', v: 40 },
      { x: 'Trovi per terra un\'autocertificazione già firmata. Tienila: ti fa uscire dalla Zona Rossa.', k: 'free' },
      { x: 'Ti hanno visto uscire dal bar alle 9 di mattina. In Zona Rossa, a smaltire.', k: 'jail' },
      { x: 'Il dentista «senza fattura» ti fa lo sconto. Paghi comunque 100 reni e ti sveglia a schiaffi.', k: 'cash', v: -100 },
      { x: 'Vendi online l\'argenteria della nonna. La nonna è ancora viva, ma per fortuna non ci vede più. Incassi 90 reni.', k: 'cash', v: 90 },
      { x: 'La Signora del Soffiatore ti scambia per una foglia secca: ti soffia avanti di 2 caselle.', k: 'move', v: 2, a: 'blow' },
      { x: 'È il tuo compleanno! Ogni giocatore ti regala 10 reni e ti ricorda che ti resta poco.', k: 'each', v: 10 },
      { x: 'Giovanni Mastronardo, il Bestemmiatore, ti «benedice» la macchina a modo suo: BIP! BIP! BIIIP! Dallo spavento passa la revisione senza freni. Risparmi 70 reni.', k: 'cash', v: 70, a: 'curse' },
      { x: 'Il Re della Panchina ti dà un consiglio finanziario migliore di quello del tuo commercialista. Incassi 100 reni e ne lasci 10 nel suo cappello.', k: 'cashpot', v: 90, pot: 10, a: 'king' },
      { x: 'Assemblea di condominio: 4 ore per scegliere il colore del cancello. Uno muore di noia, non se ne accorge nessuno. Paghi 15 reni per casetta e 60 per ecomostro.', k: 'repair', h: 15, e: 60 },
      { x: 'In paese gira voce che il più ricco del tavolo «ha l\'amante a Casale». Per il tuo silenzio ti allunga 80 reni.', k: 'steal', v: 80 },
      { x: 'Patrimoniale a sorpresa: il più ricco del tavolo versa 100 reni al più povero. Il povero ringrazia, il ricco gli augura un malanno.', k: 'robin', v: 100 },
      { x: 'Il Re della Panchina guarda il più povero del tavolo, si commuove e gli rovescia in testa il cappello con tutte le monete.', k: 'potpoor', a: 'king' },
      { x: 'Ti arriva una cartella esattoriale intestata a tuo padre, morto da dieci anni. I debiti si ereditano: paghi il 10% dei tuoi reni.', k: 'pct', v: 10 },
      { x: 'Colletta per la corona di fiori del vicino. Non lo sopportava nessuno, ma TUTTI pagano 20 reni: l\'occhio della gente vuole la sua parte.', k: 'allpay', v: 20 },
      { x: 'Il giornale pubblica per errore il TUO necrologio. Arrivano corone e buste: incassi 130 reni e scopri cosa pensavano davvero di te.', k: 'cash', v: 130 },
      { x: 'Il medico ti dà sei mesi di vita. Poi guarda meglio: era la cartella di un altro. Per festeggiare paghi 15 reni a ogni giocatore.', k: 'each', v: -15 },
      { x: 'Tuo cugino apre un\'impresa di pompe funebri e ti fa socio: «è l\'unico settore dove il cliente non reclama». Incassi 110 reni.', k: 'cash', v: 110 },
      { x: 'Scambio di culle scoperto dopo quarant\'anni: non sei chi credevi di essere. Ti scambi di posto con un altro giocatore, e pure di madre.', k: 'swap' },
      { x: 'Tony il pizzaiolo ti abbraccia per salutarti: sparisci per dieci secondi dentro la barba. Quando riemergi hai in tasca 80 reni e un trancio di margherita.', k: 'cash', v: 80, a: 'tony' },
      { x: 'Al Tramontino Tony ti dice «offre la casa». Poi scopri che la casa eri tu: paghi 15 reni di pizza a ogni giocatore.', k: 'each', v: -15, a: 'tony' },
      { x: 'In paese si sa che hai il pass disabili della nonna sul cruscotto. La nonna è morta nel 2011. Paghi 100 reni di multa e passi per quello che sei: una merda.', k: 'cash', v: -100 },
      { x: 'Scoppia lo scandalo dei falsi invalidi: il medico compiacente eri tu. Paghi il 10% dei tuoi reni e ti radiano pure dalla bocciofila.', k: 'pct', v: 10 },
      { x: 'La vedova del terzo piano ha «consolato» mezzo paese. Tu eri nell\'altra metà, quella che paga: 15 reni a ogni giocatore perché non lo sappia tua moglie.', k: 'each', v: -15 },
      { x: 'Si viene a sapere che al bar ti chiamano «Tre Secondi». Non c\'entra il calcio. Dalla vergogna ti scambi di posto con un altro giocatore.', k: 'swap' },
      { x: 'Tua zia muore e ti lascia tutto. «Tutto» sono quattordici gatti, un rosario e una proprietà: erediti una casella libera a caso. I gatti te li tieni.', k: 'inherit' },
      { x: 'Il prete dal pulpito fa i nomi di chi non ha dato l\'offerta. Il tuo lo dice due volte, scandendo. Paghi 60 reni e ti becchi pure la penitenza.', k: 'cash', v: -60 },
      { x: 'Il becchino ha sbagliato buca: tuo nonno riposa da tre anni abbracciato all\'amante di tuo padre. Per il danno morale incassi 140 reni. La nonna vuole i nomi.', k: 'cash', v: 140 },
      { x: 'Gira voce che tu sia morto. Nessuno ha pianto, due hanno brindato e uno si è già preso il tuo parcheggio. Per dispetto resusciti: incassi 20 reni da ogni giocatore.', k: 'each', v: 20 },
      { x: 'L\'ASL sbaglia indirizzo: adesso tutto il condominio sa delle tue emorroidi. TUTTI pagano 15 reni per regalarti la ciambella, e il resto finisce nel cappello del Re.', k: 'allpay', v: 15 },
      { x: 'Ti scappa il messaggio sbagliato nel gruppo della parrocchia. Con foto. Il più ricco del tavolo versa 100 reni al più povero: tu paghi in dignità, che tanto era finita.', k: 'robin', v: 100 },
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
