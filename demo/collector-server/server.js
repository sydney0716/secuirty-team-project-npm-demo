/*
 * Educational demonstration only.
 *
 * This local collector shows how an npm postinstall script can send harmless
 * demo data during installation. It is intentionally simple and should only be
 * used on a machine or LAN you control for security training.
 */

'use strict';

const http = require('http');

const HOST = '0.0.0.0';
const PORT = 8080;
const MAX_BODY_BYTES = 1024 * 64;

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

const server = http.createServer((req, res) => {
  if (req.method !== 'POST' || req.url !== '/collect') {
    sendJson(res, 404, { error: 'not found' });
    return;
  }

  let body = '';
  let tooLarge = false;

  req.on('data', (chunk) => {
    body += chunk;
    if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) {
      tooLarge = true;
      req.destroy();
    }
  });

  req.on('end', () => {
    if (tooLarge) {
      return;
    }

    let jsonBody;
    try {
      jsonBody = body ? JSON.parse(body) : {};
    } catch (error) {
      sendJson(res, 400, { error: 'invalid json' });
      return;
    }

    console.log('--- demo collection event ---');
    console.log(`timestamp: ${new Date().toISOString()}`);
    console.log(`remoteIp: ${req.socket.remoteAddress}`);
    console.log('body:');
    console.log(JSON.stringify(jsonBody, null, 2));

    sendJson(res, 200, { status: 'ok' });
  });

  req.on('error', (error) => {
    console.error(`request error: ${error.message}`);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Educational demo collector listening on http://${HOST}:${PORT}`);
  console.log('POST harmless demo payloads to /collect');
});
