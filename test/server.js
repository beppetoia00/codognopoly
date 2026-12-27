// Server locale di collaudo: file statici su :8080 + broker MQTT (WebSocket) su :9001
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(root, p); if (!f.startsWith(root) || f.includes('node_modules')) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end('404'); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(d); });
}).listen(8080, () => console.log('static :8080'));
const { Aedes } = require('aedes'); const ws = require('websocket-stream');
(async () => { const aedes = await Aedes.createBroker(); const srv = http.createServer(); ws.createServer({ server: srv }, aedes.handle); srv.listen(9001, () => console.log('mqtt ws :9001')); })();
