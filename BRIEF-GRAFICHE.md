# CODOGNOPOLY — brief per le grafiche

Documento da dare a ChatGPT (o a un grafico) per produrre tutte le immagini del gioco.
Generato da `data.js` con `node tools/brief.js`: se cambiano nomi o caselle nel gioco, si rigenera.

## 1. Cos'è

CODOGNOPOLY è un gioco da tavolo digitale di compravendita ambientato a **Codogno (Lodi)**, in chiave **dark humor**.
Il tabellone si vede sulla TV, ogni giocatore usa il telefono. La moneta è il **Rene** («a Codogno tutto costa un rene»).
Sottotitolo: *La Bassa non perdona*.

## 2. Stile (vale per TUTTE le immagini)

- **Mood**: horror-comico da fumetto, tra un cartone animato macabro e un manifesto di sagra di paese. Fa ridere, non fa paura.
- **Ambientazione**: Bassa lodigiana — nebbia, campi di mais, cascine, portici, zanzare, biciclette, vecchietti. Gli abitanti sono spesso **scheletri simpatici** vestiti da gente di paese.
- **Tratto**: contorni neri spessi, forme semplici, poche ombre nette. Deve leggersi bene anche **piccolissimo** (una casella sulla TV è larga circa 120 pixel).
- **Palette**: fondo molto scuro `#0b0b10` / `#15151d`; accenti **rosso neon** `#ff2d46`, **verde acido** `#c6ff3d`, **oro** `#ffcf4d`; carta color crema `#fdf6e3` per le carte.
- **Coerenza**: stesso tratto, stessa palette e stessa luce in tutte le immagini, come se fossero dello stesso illustratore.

### Regole da rispettare

1. **Niente scritte dentro le immagini** (tranne il logo e dove indicato): nomi e prezzi li aggiunge il gioco sopra l'immagine.
2. **Sfondo trasparente** (PNG) dove indicato; soggetto centrato, con un po' di margine intorno.
3. **Gioco originale**: nessun richiamo grafico ad altri giochi da tavolo esistenti (niente omino col cilindro e baffi, niente loro loghi, colori o impaginazione).
4. **Nessun marchio reale**: supermercati, auto, treni e forze dell'ordine vanno disegnati generici, senza loghi né stemmi veri.
5. **Personaggi di fantasia**: le figure umane sono caricature inventate, non ritratti di persone reali.
6. **Niente bestemmie scritte**: per «il Bestemmiatore» usare solo simboli da fumetto (`#@%&!`, fulmini, teschietti, «BIP!»).

## 3. Elenco dei file da produrre

| Cosa | Quanti | Formato | Cartella / nome |
|---|---|---|---|
| Logo | 1 | PNG trasparente 1536×1024 | `logo.png` |
| Sfondo del centro tabellone | 1 | PNG o JPG 1024×1024 | `tabellone-centro.png` |
| Illustrazioni delle caselle | 34 | PNG trasparente 1024×1024 | `caselle/NN-nome.png` (vedi tabella) |
| Caselle carta (Imprevisto, Voci di Paese) | 2 | PNG trasparente 1024×1024 | `caselle/carta-imprevisto.png`, `caselle/carta-voci.png` |
| Dorso dei due mazzi | 2 | PNG 1536×1024 | `carte/dorso-imprevisti.png`, `carte/dorso-voci.png` |
| Personaggi delle carte | 4 | PNG trasparente 1024×1024 | `carte/soffiatore.png`, `carte/bestemmiatore.png`, `carte/re-della-panchina.png`, `carte/tony.png` |
| Pedine | 10 | PNG trasparente 1024×1024 | `pedine/NN-nome.png` |
| Moneta «Rene» | 1 | PNG trasparente 1024×1024 | `moneta-rene.png` |
| Casetta abusiva, ecomostro, gru | 3 | PNG trasparente 1024×1024 | `edifici/casetta.png`, `edifici/ecomostro.png`, `edifici/gru.png` |
| Sfondo schermata d'ingresso | 1 | JPG 1536×1024 | `sfondo-lobby.jpg` |

### Logo

Scritta **CODOGNOPOLY** con lettering horror-comico che cola, rosso neon con contorno nero; la prima **O** è un teschio simpatico.
Sotto, più piccolo e in verde acido: **LA BASSA NON PERDONA**. Leggermente inclinato. Sfondo trasparente. È l'unica immagine con del testo.

### Sfondo del centro tabellone

Veduta notturna e nebbiosa della campagna della Bassa: sagoma di un paese con campanile all'orizzonte, campi, un filare di pioppi, luna.
Molto scuro e poco contrastato (sopra ci vanno logo, dadi e carte): niente elementi forti al centro.

### Moneta «Rene»

Moneta d'oro con inciso un **rene** stilizzato (rosso scuro), bordo zigrinato, un riflesso. Versione semplice, leggibile a 20 pixel.

### Edifici

- **Casetta abusiva**: casetta storta tirata su di notte, tetto di lamiera, antenna, un pezzo di ponteggio ancora attaccato.
- **Ecomostro**: palazzone di cemento grigio non finito, ferri che spuntano dal tetto, una finestra accesa. (Vale come «albergo»: si costruisce dopo 4 casette.)
- **Gru da cantiere**: gru gialla con una casetta appesa al gancio.

## 4. I gruppi di colore

Ogni via ha una fascia colorata del suo gruppo. I colori sono già nel gioco: servono solo per intonare le illustrazioni.

| Gruppo | Colore | Vie |
|---|---|---|
| Le Frazioni | `#a1887f` | Maiocca, La Cucca, Triulza |
| Villaggio San Biagio | `#26c6da` | Via Borsa, Il Sottopasso al Buio, Oltre la Ferrovia |
| Villaggio San Giorgio | `#ec407a` | Via Ugo Bassi, Via Galiverta 27, Via Belloni |
| Zona Stazione | `#ff9800` | Viale Trivulzio, La Stazione, Quartiere Fiera |
| Ultima Fermata | `#ef5350` | Viale Marconi, Ospedale Civico, Il Cimitero |
| Il Passeggio | `#ffee58` | Viale Gandolfi, Via Cabrini |
| Il Centro | `#5fd68a` | Via Vittorio Emanuele, Via Roma, Parco delle Rimembranze |
| Codogno Bene | `#b388ff` | Piazza XX Settembre, Villa Biancardi |

## 5. Le 40 caselle

Giro in senso orario partendo dall'angolo in basso a destra (casella 0). Gli angoli sono le caselle 0, 10, 20 e 30.
Il prezzo è in reni. La colonna «Battuta» è il testo che compare nel gioco: serve per capire il tono, **non va scritto** nell'immagine.

| N. | Nome | Tipo | Gruppo · colore | Prezzo | Battuta | Idea per l'illustrazione | File |
|---|---|---|---|---|---|---|---|
| 0 | **LE POSTE** | Partenza (angolo) | — | +200 | «Passi di qui e ritiri la pensione della nonna. Che lei lo sappia o no.» | Ufficio postale di paese con cassetta rossa delle lettere; coda infinita di vecchiette-scheletro col numerino in mano. | `caselle/00-le-poste.png` |
| 1 | **Maiocca** | Via | Le Frazioni · #a1887f | 60 | «Tre case, un cane, zero campo. Se muori ti trovano a primavera.» | Tre casette nella nebbia in mezzo ai campi; un cane seduto fissa un telefono senza campo. | `caselle/01-maiocca.png` |
| 2 | **La Cucca** | Via | Le Frazioni · #a1887f | 60 | «Frazione vera, nome vero. Smettila di ridere.» | Cartello stradale storto in mezzo al mais, un corvo appollaiato sopra che ride. | `caselle/02-la-cucca.png` |
| 3 | **Voci di Paese** | Carta | — | — | — | Vedi «Carte»: una sola immagine per tutte e 3 le caselle Voci di Paese. | `caselle/carta-voci.png` |
| 4 | **Triulza** | Via | Le Frazioni · #a1887f | 80 | «Est o ovest? Non lo sa nemmeno chi ci abita.» | Bivio in campagna con due frecce che puntano in direzioni opposte; spaventapasseri confuso che si gratta la testa. | `caselle/04-triulza.png` |
| 5 | **Lidl di via Da Vinci** | Supermercato | — | 200 | «Entri per il pane, esci con una saldatrice.» | Discount generico (NESSUN logo reale): carrello della spesa con dentro una baguette e una saldatrice. | `caselle/05-lidl-di-via-da-vinci.png` |
| 6 | **TARI** | Tassa | — | paga 100 | «Paghi i rifiuti. I rifiuti restano. Come i parenti dopo il funerale.» | Bidone della spazzatura strapieno con mosche e una bolletta che svolazza. | `caselle/06-tari.png` |
| 7 | **Via Borsa** | Via | Villaggio San Biagio · #26c6da | 100 | «Quotata in Borsa solo di nome.» | Targa di una via e un grafico di borsa che precipita; valigetta aperta e vuota con una ragnatela. | `caselle/07-via-borsa.png` |
| 8 | **Il Sottopasso al Buio** | Via | Villaggio San Biagio · #26c6da | 100 | «Lampadine fulminate da dieci anni. Entri in due, esci quando ti ritrovano.» | Sottopasso ferroviario buio, lampione fulminato, due occhi che brillano nell'ombra. | `caselle/08-il-sottopasso-al-buio.png` |
| 9 | **Oltre la Ferrovia** | Via | Villaggio San Biagio · #26c6da | 120 | «Villaggio San Biagio: oltre i binari c'è vita. Dicono.» | Passaggio a livello con le sbarre abbassate; dall'altra parte dei binari un gruppo di case, treno fantasma che passa. | `caselle/09-oltre-la-ferrovia.png` |
| 10 | **ZONA ROSSA** | Prigione (angolo) | — | — | «Solo di passaggio (con autocertificazione).» | Transenne bianche e rosse, nastro segnaletico, cartello di zona chiusa; un foglio di autocertificazione che vola. (È la «prigione» del gioco.) | `caselle/10-zona-rossa.png` |
| 11 | **Via Ugo Bassi** | Via | Villaggio San Giorgio · #ec407a | 140 | «Chiesa e casa di riposo a venti metri: per il funerale non serve nemmeno la macchina.» | Chiesetta di quartiere accanto a una casa di riposo con sedia a dondolo sul portico. | `caselle/11-via-ugo-bassi.png` |
| 12 | **Imprevisto** | Carta | — | — | — | Vedi «Carte»: una sola immagine per tutte e 3 le caselle Imprevisto. | `caselle/carta-imprevisto.png` |
| 13 | **Via Galiverta 27** | Via | Villaggio San Giorgio · #ec407a | 140 | «Il civico più famoso del Villaggio. Citofonare ore pasti.» | Palazzina di quartiere con un citofono gigantesco e il numero civico 27 illuminato al neon. | `caselle/13-via-galiverta-27.png` |
| 14 | **Via Belloni** | Via | Villaggio San Giorgio · #ec407a | 160 | «San Giorgio ha ucciso il drago. La noia è sopravvissuta.» | San Giorgio in armatura seduto, annoiato, sul drago sconfitto: sbadiglia guardando l'orologio. | `caselle/14-via-belloni.png` |
| 15 | **Bar Sport** | Bar / trattoria | — | 150 | «Bianchino alle 8, verità assolute alle 9, cirrosi con calma.» | Bancone di bar di paese con un bicchiere di bianco; vecchietti-scheletro che giocano a carte. | `caselle/15-bar-sport.png` |
| 16 | **Conad** | Supermercato | — | 200 | «Il posto dove incontri tutti quelli che volevi evitare. Anche quelli che credevi morti.» | Supermercato generico (NESSUN logo reale): due clienti nascosti dietro ai carrelli per non salutarsi. | `caselle/16-conad.png` |
| 17 | **Viale Trivulzio** | Via | Zona Stazione · #ff9800 | 180 | «Buio e deserto dopo il tramonto. Ideale per ripensare ai propri errori, o per commetterne di nuovi.» | Viale alberato deserto di notte, un solo lampione acceso, foglie secche. | `caselle/17-viale-trivulzio.png` |
| 18 | **La Stazione** | Via | Zona Stazione · #ff9800 | 180 | «Treno per Milano: in ritardo dal 1860.» | Piccola stazione di provincia; tabellone con «RITARDO: 160 anni»; scheletro con valigia e ragnatele che aspetta. | `caselle/18-la-stazione.png` |
| 19 | **Quartiere Fiera** | Via | Zona Stazione · #ff9800 | 200 | «Viale Medaglie d'Oro. Le vacche vincono premi. Tu no.» | Vacca con coccarda da primo premio su un podio, davanti a un padiglione fieristico. | `caselle/19-quartiere-fiera.png` |
| 20 | **LA PANCHINA DEL RE** | Sosta / montepremi (angolo) | — | — | «Chi si siede accanto al Re prende tutto il cappello.» | Panchina del parco con una corona appoggiata e un cappello pieno di monete accanto. (È la casella dove si incassa il montepremi.) | `caselle/20-la-panchina-del-re.png` |
| 21 | **Viale Marconi** | Via | Ultima Fermata · #ef5350 | 220 | «Sirene di ambulanza incluse nel prezzo. Se si spengono a metà viale, è peggio.» | Ambulanza che sfreccia su un viale con la sirena accesa. | `caselle/21-viale-marconi.png` |
| 22 | **Ospedale Civico** | Via | Ultima Fermata · #ef5350 | 220 | «Entri per un'unghia, esci dopo 9 ore. In orizzontale.» | Pronto soccorso: sala d'attesa con scheletro che tiene il numerino 847 e ragnatele sul display. | `caselle/22-ospedale-civico.png` |
| 23 | **Voci di Paese** | Carta | — | — | — | Vedi «Carte»: una sola immagine per tutte e 3 le caselle Voci di Paese. | `caselle/carta-voci.png` |
| 24 | **Il Cimitero** | Via | Ultima Fermata · #ef5350 | 240 | «L'unico quartiere dove i vicini non si lamentano mai. Prima o poi ci compri casa anche tu.» | Cancello del cimitero di notte con la luna; lapidi ordinate e tranquillissime. | `caselle/24-il-cimitero.png` |
| 25 | **Super di viale Aldo Moro** | Supermercato | — | 200 | «Carrello con la ruota storta, di serie.» | Carrello della spesa con una ruota storta che se ne va per conto suo. | `caselle/25-super-di-viale-aldo-moro.png` |
| 26 | **Viale Gandolfi** | Via | Il Passeggio · #ffee58 | 260 | «Strisce pedonali puramente decorative. Come i fiori che ti portano dopo.» | Strisce pedonali con una sagoma di gesso disegnata sopra. | `caselle/26-viale-gandolfi.png` |
| 27 | **Imprevisto** | Carta | — | — | — | Vedi «Carte»: una sola immagine per tutte e 3 le caselle Imprevisto. | `caselle/carta-imprevisto.png` |
| 28 | **Via Cabrini** | Via | Il Passeggio · #ffee58 | 280 | «Santa Cabrini è partita da qui per l'America. Un motivo ci sarà.» | Valigia di cartone sul molo e transatlantico in partenza verso l'America. | `caselle/28-via-cabrini.png` |
| 29 | **Pizzeria Il Tramontino** | Bar / trattoria | — | 150 | «Tony impasta, inforna e ti guarda finché non finisci anche il cornicione. Si esce rotolando.» | Pizzeria di paese col forno a legna acceso e il tramonto dietro al tetto; sulla porta Tony il pizzaiolo con una pizza enorme sulla pala. Insegna vuota (niente scritte). | `caselle/29-pizzeria-il-tramontino.png` |
| 30 | **POSTO DI BLOCCO** | Vai in prigione (angolo) | — | — | ««Dove sta andando?» Dritto in Zona Rossa.» | Auto di pattuglia generica (nessuno stemma reale), paletta alzata e torcia puntata in faccia. (È la casella «vai in prigione».) | `caselle/30-posto-di-blocco.png` |
| 31 | **Via Vittorio Emanuele** | Via | Il Centro · #5fd68a | 300 | «Passeggio, vetrine e sguardi che ti giudicano.» | Via elegante con vetrine; i manichini ti seguono con lo sguardo e ti giudicano. | `caselle/31-via-vittorio-emanuele.png` |
| 32 | **Via Roma** | Via | Il Centro · #5fd68a | 300 | «ZTL: la telecamera ti ha già visto.» | Telecamera della ZTL con un grande occhio al posto dell'obiettivo e flash che scatta. | `caselle/32-via-roma.png` |
| 33 | **Voci di Paese** | Carta | — | — | — | Vedi «Carte»: una sola immagine per tutte e 3 le caselle Voci di Paese. | `caselle/carta-voci.png` |
| 34 | **Parco delle Rimembranze** | Via | Il Centro · #5fd68a | 320 | «Panchine, piccioni e pensionati che ricordano tutto. Soprattutto i fatti tuoi, e li diranno al tuo funerale.» | Parco con panchine, piccioni e pensionati che osservano tutto col binocolo. | `caselle/34-parco-delle-rimembranze.png` |
| 35 | **Il Mercato in Piazza** | Supermercato | — | 200 | «Tre mutande, cinque reni. Un affare.» | Bancarella del mercato con mutande appese e cartello «3 × 5». | `caselle/35-il-mercato-in-piazza.png` |
| 36 | **MULTA ZTL** | Tassa | — | paga 150 | «Via Roma ti ha fotografato. Sei venuto male.» | Foto di un'auto scattata dall'autovelox, incorniciata come una foto segnaletica, con verbale. | `caselle/36-multa-ztl.png` |
| 37 | **Piazza XX Settembre** | Via | Codogno Bene · #b388ff | 360 | «Bellissima. Attenzione al soffiatore.» | Piazza con portici e chiesa; nuvola di foglie sollevata da un soffiatore. | `caselle/37-piazza-xx-settembre.png` |
| 38 | **Imprevisto** | Carta | — | — | — | Vedi «Carte»: una sola immagine per tutte e 3 le caselle Imprevisto. | `caselle/carta-imprevisto.png` |
| 39 | **Villa Biancardi** | Via | Codogno Bene · #b388ff | 400 | «Liberty del Coppedè. Ti ci sposi una volta, la paghi per sempre.» | Villa liberty elegante con torretta e giardino; sposi-scheletro sulla scalinata e un conto lunghissimo che si srotola. È la casella più preziosa: deve sembrare la più ricca. | `caselle/39-villa-biancardi.png` |

## 6. Carte

Due mazzi da 46 carte. I testi li mette il gioco: servono **i due dorsi**, **le due icone-casella** e **i quattro personaggi**.

- **Imprevisti** (rosso): dorso con un fulmine, un gatto nero e un punto esclamativo. Icona-casella: esplosione da fumetto.
- **Voci di Paese** (verde acido): dorso con una tendina scostata e un occhio che spia, bocche che sussurrano. Icona-casella: megafono o bocca che parla all'orecchio.

### I quattro personaggi

- **La Signora del Soffiatore**: signora anziana di fantasia, foulard in testa e grembiule, con un soffiatore da giardino enorme puntato come un bazooka; foglie che volano ovunque. Espressione determinatissima.
- **Giovanni Mastronardo, il Bestemmiatore**: personaggio di fantasia, omone di paese con baffi e coppola, bocca spalancata; dalla bocca esce una nuvola da fumetto piena di `#@%&!`, fulmini, teschietti e un «BIP!». Simpatico, non minaccioso. Nessuna parola vera.
- **Il Re della Panchina**: figura regale di fantasia seduta su una panchina come su un trono, corona di latta, coperta portata come un mantello, cappello con le monete ai piedi. Sguardo saggio e sornione: è un re, va disegnato con dignità.
- **Tony il pizzaiolo** (Pizzeria Il Tramontino): omone bonario e sorridente, barba e capelli bianchi che si uniscono in un'unica nuvola intorno alla faccia, grembiule infarinato con qualche macchia di pomodoro; lancia in aria un disco di pasta. Caricatura affettuosa, da disegnare con simpatia.

### Testi delle carte (solo per capire il tono)

**Imprevisti**

1. La Signora del Soffiatore ti punta in piazza: voli indietro di 3 caselle insieme alle foglie e a un piccione che non ce l'ha fatta.
2. Nebbia in Val Padana: non vedi il posto di blocco e lo centri in pieno. Dritto in Zona Rossa.
3. Il treno per Milano è soppresso. Di nuovo. Paghi 50 reni di taxi: il tassista è tuo cugino e ti fa il prezzo da turista.
4. Autovelox sulla Mantovana: sorridi! È la foto più bella che hai, la useranno per la lapide. Paghi 100 reni.
5. Le zanzare della Bassa ti prosciugano. L'AVIS ti rimborsa 50 reni per la donazione involontaria.
6. Giovanni Mastronardo, il Bestemmiatore, tira un moccolo così potente («#@%&!») che il bancomat si spaventa e sputa banconote. Incassi 150 reni.
7. Autocertificazione valida! Tienila: ti fa uscire gratis dalla Zona Rossa.
8. Ti rubano la Graziella in stazione. La ricompri (è la tua) al mercatino: paghi 40 reni.
9. Vai al Cimitero. Tranquillo, per ora solo in visita: intanto prendi le misure. Se passi dalle Poste ritiri la pensione.
10. Perizia del geometra: le tue case sono «leggermente abusive». Paghi 40 reni per ogni casetta e 115 per ogni ecomostro.
11. Fiera di Codogno: la tua vacca vince il concorso bovini. Incassi 100 reni. La vacca non incassa niente e domani è cotoletta.
12. Il Re della Panchina ti guarda, scuote la testa e ti dice una verità sulla tua vita. Vai alla sua Panchina a riflettere.
13. Ti imbuchi a un matrimonio a Villa Biancardi e scommetti con lo zio dello sposo su quanto dura. Lui dice sei mesi. Vai a Villa Biancardi.
14. Hai fatto il bagno in roggia. Ti cresce un terzo capezzolo. Paghi 80 reni di antibiotici.
15. Hai finito il gorgonzola: corri al supermercato più vicino.
16. Muore il prozio Arturo. Al funerale piangi fortissimo, poi il notaio legge il testamento e smetti di colpo. Erediti 120 reni.
17. La nonna vuole la sua pensione. In contanti. Subito. Torna alle Poste.
18. Scambio di salma all'obitorio: per un errore delle pompe funebri ti ritrovi al posto di un altro giocatore, e lui al tuo. Nessuno nota la differenza.
19. Funerale del secolo: è morto quello che doveva soldi a mezza Codogno. TUTTI al Cimitero, a controllare che sia morto davvero.
20. Sagra della cotenna, il maiale era «quasi fresco»: gastroenterite di massa. TUTTI pagano 30 reni di Imodium, che finiscono nel cappello del Re.
21. Hai bevuto il «vino del contadino». Ti risvegli in un posto a caso, senza una scarpa e senza dignità.
22. Arriva la ruspa del Comune: una tua casetta abusiva torna polvere, come il nonno. Se non hai case, incassi 50 reni per onestà involontaria.
23. Lo zio d'America muore solo come un cane. Sei l'unico parente che ha risposto al notaio: erediti una proprietà libera a caso.
24. Gratta e Vinci comprato con la pensione della nonna: o vinci 200 reni o ne perdi 100. Lei intanto cena a pane e cipolla.
25. Ti svegli in una vasca piena di ghiaccio all'Ospedale Civico. Ti manca un rene, ma sul comodino ce ne sono 250. Affarone.
26. Sbagli funerale: piangi per un'ora uno sconosciuto in prima fila. Per l'imbarazzo lasci 60 reni alla vedova.
27. Tony del Tramontino ti vede sciupato: «Tu non mangi abbastanza». Ti siede di peso e non ti alzi finché non finisci una pizza grande come un tombino. Vai alla Pizzeria Il Tramontino.
28. Tony sbaglia le dosi e sforna una pizza da un metro e mezzo: non passa dalla porta. La mangiate sul marciapiede: TUTTI pagano 20 reni alla romana, e la mancia finisce nel cappello del Re.
29. Parcheggi il SUV sul posto disabili «solo cinque minuti». Torni dopo due ore: il carro attrezzi se l'è portato via e un signore in carrozzina ti saluta col dito medio. Paghi 120 reni. Te li meriti tutti, stronzo.
30. La Finanza scopre il falso cieco del paese: guidava il motorino e arbitrava a calcetto. Purtroppo sei tu. Vai in Zona Rossa, e stavolta la strada la trovi benissimo.
31. Il Comune rifà il marciapiede e si dimentica lo scivolo. Di nuovo. Per la figura di merda TUTTI pagano 25 reni di multa europea, che finiscono nel cappello del Re.
32. Tuo nonno muore durante l'ora d'aria con la badante. Se n'è andato col sorriso e col conto vuoto: paghi 90 reni di funerale. La bara non si chiudeva.
33. Ti beccano a pisciare contro il monumento ai Caduti alle tre di notte. I Caduti non possono reagire, i vigili sì: 80 reni di multa.
34. Vendi su internet le foto dei tuoi piedi. Qualcuno le compra davvero: incassi 150 reni e perdi il rispetto di tua madre.
35. Al funerale dello zio ti scappa da ridere, poi una scoreggia, poi da ridere di nuovo. Paghi 20 reni a ogni giocatore per comprarti il loro silenzio.
36. Il dottore guarda le analisi, guarda te, riguarda le analisi e chiede: «Ha già fatto testamento?». Dallo spavento scappi a caso per il paese, cagandoti addosso.
37. Scopri che il «massaggio thailandese» dietro la stazione non era thailandese e nemmeno un massaggio. Paghi 80 reni e non ne parli mai più. Mai.
38. Il cinema parrocchiale proietta per sbaglio il filmino che avevi sul telefono. Sala piena, c'era anche tua suocera. TUTTI al Cimitero: tu dalla vergogna, gli altri dal ridere.
39. LA NONNA CON LA BUSTA ti blocca per strada, ti infila 150 reni nel taschino e sussurra: «Non dirlo a tua madre. E mangia, che sei uno stecchino».
40. IL GEOMETRA AMICO passa dal Comune «a salutare» e torna con un'autocertificazione firmata in bianco. Tienila: vale un'uscita gratis dalla Zona Rossa.
41. LA SUORA ULTRÀ fa il giro del tavolo col cestino e uno sguardo che non ammette discussioni: ogni giocatore ti versa 30 reni «per le missioni».
42. IL MAGO DEL MERCATO ti legge la mano, sbianca e ti vende una busta «portafortuna»: dentro ci sono 200 reni, oppure una cambiale da 100.
43. LO SPACCIATORE DELLA STAZIONE ti fa l'occhiolino: per 60 reni offre «un assaggio» a un tuo avversario, che resta in botta e salta il prossimo turno.
44. I BALORDI DEL PARCHETTO cercano spicci «per il panino»: per 40 reni scippano fino a 120 reni a un avversario a tua scelta e te li portano ancora caldi.
45. IL TOSSICO DEL RAME ha un piede di porco e un sogno: per 50 reni smonta una casetta a un tuo avversario e si rivende le grondaie. Se non ha case, gli svuota 80 reni dal portafoglio: finiscono nel cappello del Re.
46. LA VICINA IMPICCIONA sa tutto di tutti. Per 70 reni fa una telefonata anonima ai Carabinieri: un avversario a tua scelta finisce dritto in Zona Rossa.

**Voci di Paese**

1. In paese si dice che hai fatto i soldi «in modo strano». Ogni giocatore ti paga 20 reni per farti stare zitto.
2. La perpetua ha saputo TUTTO. Per comprare il silenzio offri da bere: paghi 25 reni a ogni giocatore.
3. Tua nonna ti allunga 50 reni «per il gelato». Hai 34 anni e vivi ancora con lei.
4. È morta la zia Pina. Finalmente. Eredità: 200 reni e un gatto che ti odia quanto ti odiava lei.
5. L'INPS versa ancora la pensione del nonno, morto nel 1998. Il nonno è in freezer, tu sei in banca. Incassi 150 reni.
6. Pronto Soccorso, codice bianco: 9 ore di attesa. Quello davanti a te era entrato vivo. Paghi 60 reni di ticket.
7. Offerta in chiesa: il parroco ti fissa finché non metti la banconota. Paghi 30 reni. Dio vede, il parroco conta.
8. Tombola dell'oratorio: vinci il secondo premio. Un salame e 40 reni. Il primo premio era un loculo.
9. Trovi per terra un'autocertificazione già firmata. Tienila: ti fa uscire dalla Zona Rossa.
10. Ti hanno visto uscire dal bar alle 9 di mattina. In Zona Rossa, a smaltire.
11. Il dentista «senza fattura» ti fa lo sconto. Paghi comunque 100 reni e ti sveglia a schiaffi.
12. Vendi online l'argenteria della nonna. La nonna è ancora viva, ma per fortuna non ci vede più. Incassi 90 reni.
13. La Signora del Soffiatore ti scambia per una foglia secca: ti soffia avanti di 2 caselle.
14. È il tuo compleanno! Ogni giocatore ti regala 10 reni e ti ricorda che ti resta poco.
15. Giovanni Mastronardo, il Bestemmiatore, ti «benedice» la macchina a modo suo: BIP! BIP! BIIIP! Dallo spavento passa la revisione senza freni. Risparmi 70 reni.
16. Il Re della Panchina ti dà un consiglio finanziario migliore di quello del tuo commercialista. Incassi 100 reni e ne lasci 10 nel suo cappello.
17. Assemblea di condominio: 4 ore per scegliere il colore del cancello. Uno muore di noia, non se ne accorge nessuno. Paghi 15 reni per casetta e 60 per ecomostro.
18. In paese gira voce che il più ricco del tavolo «ha l'amante a Casale». Per il tuo silenzio ti allunga 80 reni.
19. Patrimoniale a sorpresa: il più ricco del tavolo versa 100 reni al più povero. Il povero ringrazia, il ricco gli augura un malanno.
20. Il Re della Panchina guarda il più povero del tavolo, si commuove e gli rovescia in testa il cappello con tutte le monete.
21. Ti arriva una cartella esattoriale intestata a tuo padre, morto da dieci anni. I debiti si ereditano: paghi il 10% dei tuoi reni.
22. Colletta per la corona di fiori del vicino. Non lo sopportava nessuno, ma TUTTI pagano 20 reni: l'occhio della gente vuole la sua parte.
23. Il giornale pubblica per errore il TUO necrologio. Arrivano corone e buste: incassi 130 reni e scopri cosa pensavano davvero di te.
24. Il medico ti dà sei mesi di vita. Poi guarda meglio: era la cartella di un altro. Per festeggiare paghi 15 reni a ogni giocatore.
25. Tuo cugino apre un'impresa di pompe funebri e ti fa socio: «è l'unico settore dove il cliente non reclama». Incassi 110 reni.
26. Scambio di culle scoperto dopo quarant'anni: non sei chi credevi di essere. Ti scambi di posto con un altro giocatore, e pure di madre.
27. Tony il pizzaiolo ti abbraccia per salutarti: sparisci per dieci secondi dentro la barba. Quando riemergi hai in tasca 80 reni e un trancio di margherita.
28. Al Tramontino Tony ti dice «offre la casa». Poi scopri che la casa eri tu: paghi 15 reni di pizza a ogni giocatore.
29. In paese si sa che hai il pass disabili della nonna sul cruscotto. La nonna è morta nel 2011. Paghi 100 reni di multa e passi per quello che sei: una merda.
30. Scoppia lo scandalo dei falsi invalidi: il medico compiacente eri tu. Paghi il 10% dei tuoi reni e ti radiano pure dalla bocciofila.
31. La vedova del terzo piano ha «consolato» mezzo paese. Tu eri nell'altra metà, quella che paga: 15 reni a ogni giocatore perché non lo sappia tua moglie.
32. Si viene a sapere che al bar ti chiamano «Tre Secondi». Non c'entra il calcio. Dalla vergogna ti scambi di posto con un altro giocatore.
33. Tua zia muore e ti lascia tutto. «Tutto» sono quattordici gatti, un rosario e una proprietà: erediti una casella libera a caso. I gatti te li tieni.
34. Il prete dal pulpito fa i nomi di chi non ha dato l'offerta. Il tuo lo dice due volte, scandendo. Paghi 60 reni e ti becchi pure la penitenza.
35. Il becchino ha sbagliato buca: tuo nonno riposa da tre anni abbracciato all'amante di tuo padre. Per il danno morale incassi 140 reni. La nonna vuole i nomi.
36. Gira voce che tu sia morto. Nessuno ha pianto, due hanno brindato e uno si è già preso il tuo parcheggio. Per dispetto resusciti: incassi 20 reni da ogni giocatore.
37. L'ASL sbaglia indirizzo: adesso tutto il condominio sa delle tue emorroidi. TUTTI pagano 15 reni per regalarti la ciambella, e il resto finisce nel cappello del Re.
38. Ti scappa il messaggio sbagliato nel gruppo della parrocchia. Con foto. Il più ricco del tavolo versa 100 reni al più povero: tu paghi in dignità, che tanto era finita.

## 7. Pedine

Piccole statuine viste di tre quarti, sfondo trasparente, leggibili dentro un cerchio di 60 pixel.

| N. | Nome | Oggi è | File |
|---|---|---|---|
| 1 | La Bara | ⚰️ | `pedine/01-la-bara.png` |
| 2 | Il Teschio | 💀 | `pedine/02-il-teschio.png` |
| 3 | La Pantegana | 🐀 | `pedine/03-la-pantegana.png` |
| 4 | Il Trattore | 🚜 | `pedine/04-il-trattore.png` |
| 5 | La Zanzara | 🦟 | `pedine/05-la-zanzara.png` |
| 6 | La Vacca | 🐄 | `pedine/06-la-vacca.png` |
| 7 | Lo Zombie | 🧟 | `pedine/07-lo-zombie.png` |
| 8 | Il Fantasma della Nebbia | 👻 | `pedine/08-il-fantasma-della-nebbia.png` |
| 9 | La Graziella Rubata | 🚲 | `pedine/09-la-graziella-rubata.png` |
| 10 | L'Osso | 🦴 | `pedine/10-l-osso.png` |

## 8. Prompt pronto da incollare in ChatGPT

Incolla questo all'inizio della chat, poi chiedi le immagini una alla volta (o a gruppi) seguendo le tabelle.

> Sei l'illustratore di CODOGNOPOLY, un gioco da tavolo originale in stile dark humor ambientato a Codogno, nella Bassa lodigiana.
> Stile fisso per tutte le immagini: fumetto horror-comico, contorni neri spessi, forme semplici leggibili anche a 120 pixel, fondo scuro (#0b0b10), accenti rosso neon (#ff2d46), verde acido (#c6ff3d) e oro (#ffcf4d). Abitanti spesso scheletri simpatici vestiti da gente di paese; nebbia, campi di mais, portici.
> Regole: nessuna scritta nell'immagine (salvo quando te lo chiedo), sfondo trasparente, soggetto centrato con margine, nessun marchio o stemma reale, personaggi di fantasia e non ritratti di persone vere, nessun richiamo grafico ad altri giochi da tavolo esistenti.
> Mantieni lo stesso tratto e la stessa palette in ogni immagine. Formato: PNG 1024×1024 salvo diversa indicazione.
> Prima immagine: [incolla qui nome della casella + idea dell'illustrazione].

## 9. Come consegnare

Metti i file in una cartella con i nomi indicati (o caricali su Google Drive) e passami il link: li monto io nel gioco.
Se un'immagine non c'è, il gioco continua a usare la grafica attuale per quella casella.
