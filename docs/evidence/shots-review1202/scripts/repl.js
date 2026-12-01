'use strict';
const http = require('http'); const L = require('./lib');
(async () => {
  const srv = await L.serve(8123);
  const browser = await L.launch();
  let { c, page } = await L.ctx(browser);
  const G = { browser, L, srv, base: 'http://127.0.0.1:8123/' };
  G.c = c; G.page = page;
  http.createServer((req, resp) => {
    let b = ''; req.on('data', (d) => b += d); req.on('end', async () => {
      try { const fn = new Function('G', 'page', 'require', 'return (async()=>{' + b + '})()'); const r = await fn(G, G.page, require); resp.end(typeof r === 'string' ? r : JSON.stringify(r, null, 1)); }
      catch (e) { resp.end('ERR ' + (e.stack || e)); }
    });
  }).listen(8124, '127.0.0.1', () => console.log('repl ready'));
})();
