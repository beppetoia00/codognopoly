/* Genera BRIEF-GRAFICHE.md a partire da data.js, così il brief resta allineato al gioco.
   Uso: node tools/brief.js */
const fs = require('fs'), path = require('path');
const D = require('../data.js');
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const pad = (i) => String(i).padStart(2, '0');

// Idea di illustrazione per ogni casella (indice = posizione sul tabellone).
const IDEA = {
  0: 'Ufficio postale di paese con cassetta rossa delle lettere; coda infinita di vecchiette-scheletro col numerino in mano.',
  1: 'Tre casette nella nebbia in mezzo ai campi; un cane seduto fissa un telefono senza campo.',
  2: 'Cartello stradale storto in mezzo al mais, un corvo appollaiato sopra che ride.',
  4: 'Bivio in campagna con due frecce che puntano in direzioni opposte; spaventapasseri confuso che si gratta la testa.',
  5: 'Discount generico (NESSUN logo reale): carrello della spesa con dentro una baguette e una saldatrice.',
  6: 'Bidone della spazzatura strapieno con mosche e una bolletta che svolazza.',
  7: 'Targa di una via e un grafico di borsa che precipita; valigetta aperta e vuota con una ragnatela.',
  8: 'Sottopasso ferroviario buio, lampione fulminato, due occhi che brillano nell\'ombra.',
  9: 'Passaggio a livello con le sbarre abbassate; dall\'altra parte dei binari un gruppo di case, treno fantasma che passa.',
  10: 'Transenne bianche e rosse, nastro segnaletico, cartello di zona chiusa; un foglio di autocertificazione che vola. (È la «prigione» del gioco.)',
  11: 'Chiesetta di quartiere accanto a una casa di riposo con sedia a dondolo sul portico.',
  13: 'Palazzina di quartiere con un citofono gigantesco e il numero civico 27 illuminato al neon.',
  14: 'San Giorgio in armatura seduto, annoiato, sul drago sconfitto: sbadiglia guardando l\'orologio.',
  15: 'Bancone di bar di paese con un bicchiere di bianco; vecchietti-scheletro che giocano a carte.',
  16: 'Supermercato generico (NESSUN logo reale): due clienti nascosti dietro ai carrelli per non salutarsi.',
  17: 'Viale alberato deserto di notte, un solo lampione acceso, foglie secche.',
  18: 'Piccola stazione di provincia; tabellone con «RITARDO: 160 anni»; scheletro con valigia e ragnatele che aspetta.',
  19: 'Vacca con coccarda da primo premio su un podio, davanti a un padiglione fieristico.',
  20: 'Panchina del parco con una corona appoggiata e un cappello pieno di monete accanto. (È la casella dove si incassa il montepremi.)',
  21: 'Ambulanza che sfreccia su un viale con la sirena accesa.',
  22: 'Pronto soccorso: sala d\'attesa con scheletro che tiene il numerino 847 e ragnatele sul display.',
  24: 'Cancello del cimitero di notte con la luna; lapidi ordinate e tranquillissime.',
  25: 'Carrello della spesa con una ruota storta che se ne va per conto suo.',
  26: 'Strisce pedonali con una sagoma di gesso disegnata sopra.',
  28: 'Valigia di cartone sul molo e transatlantico in partenza verso l\'America.',
  29: 'Pizzeria di paese col forno a legna acceso e il tramonto dietro al tetto; sulla porta Tony il pizzaiolo con una pizza enorme sulla pala. Insegna vuota (niente scritte).',
  30: 'Auto di pattuglia generica (nessuno stemma reale), paletta alzata e torcia puntata in faccia. (È la casella «vai in prigione».)',
  31: 'Via elegante con vetrine; i manichini ti seguono con lo sguardo e ti giudicano.',
  32: 'Telecamera della ZTL con un grande occhio al posto dell\'obiettivo e flash che scatta.',
  34: 'Parco con panchine, piccioni e pensionati che osservano tutto col binocolo.',
  35: 'Bancarella del mercato con mutande appese e cartello «3 × 5».',
  36: 'Foto di un\'auto scattata dall\'autovelox, incorniciata come una foto segnaletica, con verbale.',
  37: 'Piazza con portici e chiesa; nuvola di foglie sollevata da un soffiatore.',
  39: 'Villa liberty elegante con torretta e giardino; sposi-scheletro sulla scalinata e un conto lunghissimo che si srotola. È la casella più preziosa: deve sembrare la più ricca.',
};
const TIPO = { street: 'Via', super: 'Supermercato', bar: 'Bar / trattoria', card: 'Carta', tax: 'Tassa', start: 'Partenza (angolo)', jail: 'Prigione (angolo)', free: 'Sosta / montepremi (angolo)', gojail: 'Vai in prigione (angolo)' };

let rows = '';
D.spaces.forEach((sp, i) => {
  const g = sp.g ? D.groups[sp.g] : null;
  const file = sp.t === 'card' ? `caselle/carta-${sp.deck === 'imp' ? 'imprevisto' : 'voci'}.png` : `caselle/${pad(i)}-${slug(sp.n)}.png`;
  const grp = g ? `${g.n} · ${g.c}` : '—';
  const price = sp.price ? `${sp.price}` : (sp.amt ? `paga ${sp.amt}` : (i === 0 ? `+${D.SALARY}` : '—'));
  const idea = sp.t === 'card' ? (sp.deck === 'imp' ? 'Vedi «Carte»: una sola immagine per tutte e 3 le caselle Imprevisto.' : 'Vedi «Carte»: una sola immagine per tutte e 3 le caselle Voci di Paese.') : IDEA[i];
  if (!idea) throw new Error('manca l\'idea per la casella ' + i);
  rows += `| ${i} | **${sp.n}** | ${TIPO[sp.t]} | ${grp} | ${price} | ${sp.d ? '«' + sp.d + '»' : '—'} | ${idea} | \`${file}\` |\n`;
});
const groups = Object.values(D.groups).map((g) => `| ${g.n} | \`${g.c}\` | ${D.spaces.filter((s) => s.g && D.groups[s.g] === g).map((s) => s.n).join(', ')} |`).join('\n');
const tokens = D.tokens.map((t, i) => `| ${i + 1} | ${t.n} | ${t.e} | \`pedine/${pad(i + 1)}-${slug(t.n)}.png\` |`).join('\n');
const cardList = (deck) => D.cards[deck].map((c, i) => `${i + 1}. ${c.x}`).join('\n');
const nImg = D.spaces.filter((s) => s.t !== 'card').length;

const md = `# CODOGNOPOLY — brief per le grafiche

Documento da dare a ChatGPT (o a un grafico) per produrre tutte le immagini del gioco.
Generato da \`data.js\` con \`node tools/brief.js\`: se cambiano nomi o caselle nel gioco, si rigenera.

## 1. Cos'è

CODOGNOPOLY è un gioco da tavolo digitale di compravendita ambientato a **Codogno (Lodi)**, in chiave **dark humor**.
Il tabellone si vede sulla TV, ogni giocatore usa il telefono. La moneta è il **Rene** («a Codogno tutto costa un rene»).
Sottotitolo: *La Bassa non perdona*.

## 2. Stile (vale per TUTTE le immagini)

- **Mood**: horror-comico da fumetto, tra un cartone animato macabro e un manifesto di sagra di paese. Fa ridere, non fa paura.
- **Ambientazione**: Bassa lodigiana — nebbia, campi di mais, cascine, portici, zanzare, biciclette, vecchietti. Gli abitanti sono spesso **scheletri simpatici** vestiti da gente di paese.
- **Tratto**: contorni neri spessi, forme semplici, poche ombre nette. Deve leggersi bene anche **piccolissimo** (una casella sulla TV è larga circa 120 pixel).
- **Palette**: fondo molto scuro \`#0b0b10\` / \`#15151d\`; accenti **rosso neon** \`#ff2d46\`, **verde acido** \`#c6ff3d\`, **oro** \`#ffcf4d\`; carta color crema \`#fdf6e3\` per le carte.
- **Coerenza**: stesso tratto, stessa palette e stessa luce in tutte le immagini, come se fossero dello stesso illustratore.

### Regole da rispettare

1. **Niente scritte dentro le immagini** (tranne il logo e dove indicato): nomi e prezzi li aggiunge il gioco sopra l'immagine.
2. **Sfondo trasparente** (PNG) dove indicato; soggetto centrato, con un po' di margine intorno.
3. **Gioco originale**: nessun richiamo grafico ad altri giochi da tavolo esistenti (niente omino col cilindro e baffi, niente loro loghi, colori o impaginazione).
4. **Nessun marchio reale**: supermercati, auto, treni e forze dell'ordine vanno disegnati generici, senza loghi né stemmi veri.
5. **Personaggi di fantasia**: le figure umane sono caricature inventate, non ritratti di persone reali.
6. **Niente bestemmie scritte**: per «il Bestemmiatore» usare solo simboli da fumetto (\`#@%&!\`, fulmini, teschietti, «BIP!»).

## 3. Elenco dei file da produrre

| Cosa | Quanti | Formato | Cartella / nome |
|---|---|---|---|
| Logo | 1 | PNG trasparente 1536×1024 | \`logo.png\` |
| Sfondo del centro tabellone | 1 | PNG o JPG 1024×1024 | \`tabellone-centro.png\` |
| Illustrazioni delle caselle | ${nImg} | PNG trasparente 1024×1024 | \`caselle/NN-nome.png\` (vedi tabella) |
| Caselle carta (Imprevisto, Voci di Paese) | 2 | PNG trasparente 1024×1024 | \`caselle/carta-imprevisto.png\`, \`caselle/carta-voci.png\` |
| Dorso dei due mazzi | 2 | PNG 1536×1024 | \`carte/dorso-imprevisti.png\`, \`carte/dorso-voci.png\` |
| Personaggi delle carte | 4 | PNG trasparente 1024×1024 | \`carte/soffiatore.png\`, \`carte/bestemmiatore.png\`, \`carte/re-della-panchina.png\`, \`carte/tony.png\` |
| Pedine | ${D.tokens.length} | PNG trasparente 1024×1024 | \`pedine/NN-nome.png\` |
| Moneta «Rene» | 1 | PNG trasparente 1024×1024 | \`moneta-rene.png\` |
| Casetta abusiva, ecomostro, gru | 3 | PNG trasparente 1024×1024 | \`edifici/casetta.png\`, \`edifici/ecomostro.png\`, \`edifici/gru.png\` |
| Sfondo schermata d'ingresso | 1 | JPG 1536×1024 | \`sfondo-lobby.jpg\` |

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
${groups}

## 5. Le 40 caselle

Giro in senso orario partendo dall'angolo in basso a destra (casella 0). Gli angoli sono le caselle 0, 10, 20 e 30.
Il prezzo è in reni. La colonna «Battuta» è il testo che compare nel gioco: serve per capire il tono, **non va scritto** nell'immagine.

| N. | Nome | Tipo | Gruppo · colore | Prezzo | Battuta | Idea per l'illustrazione | File |
|---|---|---|---|---|---|---|---|
${rows}
## 6. Carte

Due mazzi da ${D.cards.imp.length} carte. I testi li mette il gioco: servono **i due dorsi**, **le due icone-casella** e **i quattro personaggi**.

- **Imprevisti** (rosso): dorso con un fulmine, un gatto nero e un punto esclamativo. Icona-casella: esplosione da fumetto.
- **Voci di Paese** (verde acido): dorso con una tendina scostata e un occhio che spia, bocche che sussurrano. Icona-casella: megafono o bocca che parla all'orecchio.

### I quattro personaggi

- **La Signora del Soffiatore**: signora anziana di fantasia, foulard in testa e grembiule, con un soffiatore da giardino enorme puntato come un bazooka; foglie che volano ovunque. Espressione determinatissima.
- **Giovanni Mastronardo, il Bestemmiatore**: personaggio di fantasia, omone di paese con baffi e coppola, bocca spalancata; dalla bocca esce una nuvola da fumetto piena di \`#@%&!\`, fulmini, teschietti e un «BIP!». Simpatico, non minaccioso. Nessuna parola vera.
- **Il Re della Panchina**: figura regale di fantasia seduta su una panchina come su un trono, corona di latta, coperta portata come un mantello, cappello con le monete ai piedi. Sguardo saggio e sornione: è un re, va disegnato con dignità.
- **Tony il pizzaiolo** (Pizzeria Il Tramontino): omone bonario e sorridente, barba e capelli bianchi che si uniscono in un'unica nuvola intorno alla faccia, grembiule infarinato con qualche macchia di pomodoro; lancia in aria un disco di pasta. Caricatura affettuosa, da disegnare con simpatia.

### Testi delle carte (solo per capire il tono)

**Imprevisti**

${cardList('imp')}

**Voci di Paese**

${cardList('voc')}

## 7. Pedine

Piccole statuine viste di tre quarti, sfondo trasparente, leggibili dentro un cerchio di 60 pixel.

| N. | Nome | Oggi è | File |
|---|---|---|---|
${tokens}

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
`;
fs.writeFileSync(path.join(__dirname, '..', 'BRIEF-GRAFICHE.md'), md);
console.log('BRIEF-GRAFICHE.md', md.length, 'caratteri;', nImg, 'illustrazioni di casella');
