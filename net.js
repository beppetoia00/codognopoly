/* CODOGNOPOLY — collegamento in tempo reale TV <-> telefoni (MQTT su WebSocket). */
(function (root) {
  const BROKERS = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://mqtt.eclipseprojects.io:443/mqtt',
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://test.mosquitto.org:8081/mqtt',
  ];
  const cid = () => 'cdp_' + Math.random().toString(36).slice(2, 12);

  function connectOne(url, timeout) {
    return new Promise((res, rej) => {
      let done = false, c;
      const fail = (e) => { if (done) return; done = true; clearTimeout(t); try { c && c.end(true); } catch (_) { /* ignore */ } rej(e || new Error('fail')); };
      const t = setTimeout(() => fail(new Error('timeout')), timeout);
      try { c = root.mqtt.connect(url, { clientId: cid(), clean: true, keepalive: 30, connectTimeout: timeout, reconnectPeriod: 0 }); } catch (e) { return fail(e); }
      c.once('connect', () => { if (done) return; done = true; clearTimeout(t); c.options.reconnectPeriod = 2000; res(c); });
      c.once('error', fail); c.once('close', () => fail(new Error('closed')));
    });
  }

  /* opts: room, host(bool), broker (indice | url | null), onMsg(kind,obj), onStatus(online) */
  async function open(opts) {
    let client = null, ref = null;
    const list = opts.broker == null || opts.broker === '' ? BROKERS.map((u, i) => [i, u])
      : (/^wss?:/.test(String(opts.broker)) ? [[String(opts.broker), String(opts.broker)]] : [[+opts.broker, BROKERS[+opts.broker] || BROKERS[0]]]);
    const rounds = opts.host ? 1 : 3;
    for (let r = 0; r < rounds && !client; r++) {
      for (const [id, url] of list) {
        try { client = await connectOne(url, 7000); ref = id; break; } catch (e) { /* prova il prossimo */ }
      }
    }
    if (!client) throw new Error('Nessun server raggiungibile');
    const base = `cdgnply/1/${opts.room}/`;
    const subs = opts.host ? ['a'] : ['s', 'n'];
    const doSub = () => subs.forEach((k) => client.subscribe(base + k, { qos: 1 }));
    doSub();
    client.on('connect', () => { doSub(); opts.onStatus && opts.onStatus(true); });
    client.on('close', () => opts.onStatus && opts.onStatus(false));
    client.on('message', (topic, payload) => {
      let o; try { o = JSON.parse(payload.toString()); } catch (e) { return; }
      if (o == null) return;
      opts.onMsg && opts.onMsg(topic.slice(base.length), o);
    });
    return {
      ref,
      pub(kind, obj, retain) { try { client.publish(base + kind, JSON.stringify(obj), { qos: 1, retain: !!retain }); } catch (e) { /* riprova al prossimo stato */ } },
      clear(kind) { try { client.publish(base + kind, '', { qos: 1, retain: true }); } catch (e) { /* ignore */ } },
      online: () => client.connected,
      close() { try { client.end(true); } catch (e) { /* ignore */ } },
    };
  }
  /* Modalità demo: TV e telefoni sono riquadri della stessa pagina e si parlano tramite la pagina che li contiene. */
  const LN = /^cdp-local:/.test(root.name || '') ? root.name.split(':') : null;
  function openLocal(opts) {
    const subs = opts.host ? ['a'] : ['s', 'n'];
    root.addEventListener('message', (e) => { const m = e.data; if (!m || m.cdp !== 1 || m.room !== opts.room || m.obj == null) return; if (subs.includes(m.kind)) opts.onMsg && opts.onMsg(m.kind, m.obj); });
    const post = (kind, obj, retain) => root.parent.postMessage({ cdp: 1, room: opts.room, kind, obj: obj == null ? null : JSON.parse(JSON.stringify(obj)), retain: !!retain }, '*');
    root.parent.postMessage({ cdp: 1, room: opts.room, kind: '_sub', subs }, '*');
    return { ref: 'local', pub: post, clear() { post('s', null, true); }, online: () => true, close() {} };
  }
  root.CNET = { open: (o) => (LN ? Promise.resolve(openLocal(o)) : open(o)), BROKERS, LOCAL: LN ? { room: LN[1], id: LN[2], name: LN[3] || '' } : null };
})(window);
