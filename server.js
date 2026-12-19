// server.js — servidor do jogo (sem dependências). Uso: node server.js
// Abre http://<IP-do-PC>:3000 no celular (mesmo Wi-Fi).
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const S = require('./shared.js');

const PORT = +process.env.PORT || 3000;
const MIN_PLAYERS = process.env.BOTS !== undefined ? +process.env.BOTS : 6; // bots completam a sala até este número
const ROOT = __dirname;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const PUBLIC = new Set(['/index.html', '/game.js', '/characters.js', '/shared.js', '/weapons.js', '/maps.js', '/voice.js', '/three.min.js', '/manifest.webmanifest', '/icon.svg', '/fx.js', '/vehicles.js']);

const server = http.createServer((req, res) => {
  let url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/') url = '/index.html';
  if (!PUBLIC.has(url)) { res.writeHead(404); return res.end('404'); }
  fs.readFile(path.join(ROOT, url), (err, data) => {
    if (err) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(url)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

// ---------- WebSocket mínimo (RFC 6455) ----------
// cada sala tem seus próprios clientes: room.clients (id -> socket)
function frame(op, payload) {
  const len = payload.length;
  let header;
  if (len < 126) { header = Buffer.from([0x80 | op, len]); }
  else if (len < 65536) { header = Buffer.alloc(4); header[0] = 0x80 | op; header[1] = 126; header.writeUInt16BE(len, 2); }
  else { header = Buffer.alloc(10); header[0] = 0x80 | op; header[1] = 127; header.writeBigUInt64BE(BigInt(len), 2); }
  return Buffer.concat([header, payload]);
}
function wsSend(sock, obj) {
  if (sock.destroyed) return;
  sock.write(frame(0x1, Buffer.from(JSON.stringify(obj))));
}
// voz: [1][áudio μ-law] do cliente -> [1][id 2 bytes][áudio] para os outros
function relayAudio(room, fromId, data) {
  if (data.length < 2 || data.length > 4000 || data[0] !== 1) return;
  const out = Buffer.alloc(data.length + 2);
  out[0] = 1; out.writeUInt16BE(fromId, 1); data.copy(out, 3, 1);
  const f = frame(0x2, out);
  for (const [id, s] of room.clients) if (id !== fromId && !s.destroyed) s.write(f);
}

// ---------- SALAS: uma por mapa em cada modo (1 TIRO e BARRA DE VIDA) ----------
const ROOMS = [];
['um', 'vida'].forEach((mode) => {
  S.MAPS.forEach((m, mi) => {
    const clients = new Map();
    const r = new S.Room({
      send: (id, msg) => { const s = clients.get(id); if (s) wsSend(s, msg); },
      broadcast: (msg) => { for (const s of clients.values()) wsSend(s, msg); }
    }, { map: mi, mode: mode, rotate: false });
    r.clients = clients; r.index = ROOMS.length;
    ROOMS.push(r);
  });
});
const lobby = new Set(); // sockets olhando a lista de salas
function roomsInfo() { return ROOMS.map((r) => Object.assign({ i: r.index }, r.summary())); }
function sendRooms(sock) { wsSend(sock, { t: 'rooms', rooms: roomsInfo() }); }
setInterval(() => { if (!lobby.size) return; const msg = { t: 'rooms', rooms: roomsInfo() }; for (const s of lobby) wsSend(s, msg); }, 2000);

server.on('clientError', (e, sock) => { try { sock.destroy(); } catch (_) {} });
server.on('upgrade', (req, sock) => {
  const key = req.headers['sec-websocket-key'];
  if (!key || (req.headers.upgrade || '').toLowerCase() !== 'websocket') return sock.destroy();
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  sock.setNoDelay(true);
  let buf = Buffer.alloc(0);
  let id = null, room = null;

  sock.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    if (buf.length > 1 << 20) return sock.destroy();
    while (buf.length >= 2) {
      const op = buf[0] & 0x0f, masked = buf[1] & 0x80;
      let len = buf[1] & 0x7f, off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      const need = off + (masked ? 4 : 0) + len;
      if (buf.length < need) return;
      let data = buf.subarray(off + (masked ? 4 : 0), need);
      if (masked) {
        const mask = buf.subarray(off, off + 4);
        data = Buffer.from(data);
        for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
      }
      buf = buf.subarray(need);
      if (op === 0x8) { sock.end(); return; }
      if (op === 0x9) { sock.write(Buffer.concat([Buffer.from([0x8a, data.length]), data])); continue; }
      if (op === 0x2) { if (id !== null && room) relayAudio(room, id, data); continue; }
      if (op !== 0x1) continue;
      let msg;
      try { msg = JSON.parse(data.toString()); } catch (e) { continue; }
      if (msg.t === 'lobby' && id === null) {
        lobby.add(sock); sendRooms(sock);
      } else if (msg.t === 'hello' && id === null) {
        room = ROOMS[msg.room | 0] || ROOMS[0];
        lobby.delete(sock);
        S.setMap(room.mapIdx);
        const p = room.add(msg.name, msg.char, false, msg.lo, msg.skin);
        id = p.id;
        room.clients.set(id, sock);
        room.welcome(id);
        balanceBots(room);
        console.log('+ ' + p.name + ' entrou na sala ' + room.summary().mapName + ' / ' + room.summary().modeName);
      } else if (id !== null && room) {
        S.setMap(room.mapIdx);
        room.handle(id, msg);
      }
    }
  });
  const bye = () => {
    lobby.delete(sock);
    if (id === null || !room) return;
    const p = room.players[id];
    if (p) console.log('- ' + p.name + ' saiu');
    room.clients.delete(id); room.remove(id); id = null;
    balanceBots(room); room = null;
  };
  sock.on('close', bye); sock.on('error', bye); sock.on('end', bye);
});

function balanceBots(room) {
  S.setMap(room.mapIdx);
  const all = Object.values(room.players);
  const humans = all.filter(p => !p.bot).length;
  const bots = all.filter(p => p.bot);
  const want = humans === 0 ? 0 : Math.max(0, MIN_PLAYERS - humans);
  for (let i = bots.length; i < want; i++) {
    const used = new Set(Object.values(room.players).map(p => p.char));
    const free = S.CHARACTERS.filter(c => !used.has(c.id));
    const c = free.length ? free[Math.floor(Math.random() * free.length)] : S.CHARACTERS[Math.floor(Math.random() * 8)];
    room.add(c.name + ' (BOT)', c.id, true);
  }
  for (let i = bots.length - 1; i >= want; i--) room.remove(bots[i].id);
}

// mantém as conexões vivas atrás de proxies (Render, etc.)
setInterval(() => {
  const ping = Buffer.from([0x89, 0x00]);
  for (const r of ROOMS) for (const s of r.clients.values()) if (!s.destroyed) s.write(ping);
  for (const s of lobby) if (!s.destroyed) s.write(ping);
}, 25000);

let last = Date.now();
setInterval(() => {
  const now = Date.now();
  const dt = Math.min(0.1, (now - last) / 1000);
  for (const r of ROOMS) {
    if (!r.clients.size) continue; // sala vazia fica parada
    try { S.setMap(r.mapIdx); r.tick(dt); } catch (e) { console.error(e); }
  }
  last = now;
}, 1000 / 30);

server.listen(PORT, '0.0.0.0', () => {
  console.log('\n=== NEON STRIKE — servidor rodando ===');
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) for (const n of nets[name]) {
    if (n.family === 'IPv4' && !n.internal) console.log('  No celular (mesmo Wi-Fi), abra:  http://' + n.address + ':' + PORT);
  }
  console.log('  Neste PC:  http://localhost:' + PORT + '\n');
});
