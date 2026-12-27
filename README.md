# CODOGNOPOLY

Gioco da tavolo interattivo a tema Codogno: il tabellone va sulla TV, ogni giocatore usa il proprio telefono come controller (entra con il QR code, lancia i dadi, compra, costruisce, scambia).

- `tv.html` — tabellone, da aprire sul televisore (o su un PC collegato alla TV)
- `play.html` — controller, si apre dal telefono inquadrando il QR
- `demo.html` — anteprima su una sola pagina con tre telefoni simulati
- `data.js` — caselle, prezzi, carte, pedine: si modifica qui
- `engine.js` — regole del gioco
- `test/` — collaudi automatici (non servono per giocare)

Sito statico: nessuna compilazione, nessun server proprio. TV e telefoni si parlano tramite un broker MQTT pubblico.
