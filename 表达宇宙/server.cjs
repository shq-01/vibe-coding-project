const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { handler } = require('./netlify/functions/evaluate-answer.cjs');
const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/styles.css', ['styles.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/vendor/opencc-t2cn.js', ['vendor/opencc-t2cn.js', 'text/javascript']]
]);
const server = http.createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (pathname === '/.netlify/functions/evaluate-answer') {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (Buffer.byteLength(body) > 100000) { res.writeHead(413); res.end('Request too large'); return; }
      }
      const result = await handler({ httpMethod: req.method, body });
      res.writeHead(result.statusCode, result.headers); res.end(result.body); return;
    }
    const file = files.get(pathname);
    if (!file) { res.writeHead(404); res.end('Not found'); return; }
    const data = await fs.readFile(path.join(__dirname, file[0]));
    res.writeHead(200, { 'Content-Type': `${file[1]}; charset=utf-8` }); res.end(data);
  } catch { res.writeHead(500); res.end('Server error'); }
});
server.listen(Number(process.env.PORT || 3000), '127.0.0.1', () => console.log(`Local: http://localhost:${server.address().port}`));
