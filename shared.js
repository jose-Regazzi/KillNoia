// shared.js — mapas, física, armas, personagens e lógica da partida.
// Usado pelo servidor (Node) e pelo navegador (modo treino com bots).
(function (root) {
  'use strict';

  // ---------------- PERSONAGENS (originais) ----------------
  // voice: efeito do modo "voz do personagem" (pitch = tom, filtros, robô, eco)
  var CHARACTERS = [
    { id: 0, name: 'NOVA',  ui: 0xff5fb4, hair: 'spiky',    hairColor: 0xff5fb4, skin: 0xf6d7c3, jacket: 0xf4f4f8, shirt: 0xff5fb4, pants: 0x2a2a3a, shoes: 0xffffff, acc: 'earrings',   accColor: 0xffe066, tag: 'Estrela do palco',   voice: { pitch: 1.35, lp: 9000, hp: 250, label: 'brilhante e aguda' } },
    { id: 1, name: 'BLAZE', ui: 0xff6a2f, hair: 'swept',    hairColor: 0xff5a1f, skin: 0xf1cbb0, jacket: 0x18181c, shirt: 0xff3b2f, pants: 0x1d1d22, shoes: 0xff3b2f, acc: 'chains',     accColor: 0xd9d9d9, tag: 'Rapper de fogo',     voice: { pitch: 0.8,  lp: 5000, hp: 90, drive: 12, label: 'grave e rasgada' } },
    { id: 2, name: 'ECHO',  ui: 0xb9a6ff, hair: 'fringe',   hairColor: 0xd8dde8, skin: 0xf7dccb, jacket: 0x7b4dff, shirt: 0x1b1530, pants: 0x262633, shoes: 0xb9a6ff, acc: 'headphones', accColor: 0x22222a, tag: 'Vocal principal',    voice: { pitch: 1.1,  lp: 8000, hp: 150, echo: 0.22, label: 'com eco' } },
    { id: 3, name: 'VOLT',  ui: 0xffe14d, hair: 'mohawk',   hairColor: 0xffe14d, skin: 0xeec4a6, jacket: 0x1e7bff, shirt: 0xffe14d, pants: 0x14213d, shoes: 0xffe14d, acc: 'glasses',    accColor: 0x111111, tag: 'Dançarino elétrico', voice: { pitch: 1.0,  lp: 6000, hp: 200, robot: 55, label: 'robô elétrico' } },
    { id: 4, name: 'ONYX',  ui: 0xd4af37, hair: 'undercut', hairColor: 0x15151a, skin: 0xf0cdb5, jacket: 0x0e0e12, shirt: 0x2b2b33, pants: 0x0e0e12, shoes: 0xd4af37, acc: 'mask',       accColor: 0x111116, tag: 'Mistério total',     voice: { pitch: 0.65, lp: 3500, hp: 60, label: 'bem grave e misteriosa' } },
    { id: 5, name: 'LUMEN', ui: 0x6fe3c6, hair: 'curly',    hairColor: 0x6fe3c6, skin: 0xf9e0d0, jacket: 0xfff1c9, shirt: 0x9ad8ff, pants: 0xe9c9ff, shoes: 0xffffff, acc: 'earrings',   accColor: 0x9ad8ff, tag: 'Visual pastel',      voice: { pitch: 1.5,  lp: 10000, hp: 300, label: 'fofinha' } },
    { id: 6, name: 'RAVEN', ui: 0x9fb4ff, hair: 'ponytail', hairColor: 0x23305e, skin: 0xf3d2bd, jacket: 0x3a1f4a, shirt: 0xc7c7d1, pants: 0x1a1a24, shoes: 0x3a1f4a, acc: 'chains',     accColor: 0xc0a0ff, tag: 'Líder da equipe',    voice: { pitch: 0.88, lp: 7000, hp: 100, label: 'firme de líder' } },
    { id: 7, name: 'ZEPH',  ui: 0x5fef8f, hair: 'beanie',   hairColor: 0xf2f2f2, skin: 0xeac0a0, jacket: 0x22b35a, shirt: 0xffffff, pants: 0x22b35a, shoes: 0xffffff, acc: 'beanie',     accColor: 0x111111, tag: 'Caçula energético',  voice: { pitch: 1.22, lp: 8000, hp: 200, label: 'animada' } }
  ];

  // ---------------- ARMAS ----------------
  var WEAPONS = [
    { name: 'RIFLE',    dmg: 22, head: 2,   rate: 0.11, mag: 30, reload: 1.9, spread: 0.012, auto: true,  pellets: 1, zoom: 50, kick: 0.005 },
    { name: 'PISTOLA',  dmg: 30, head: 2,   rate: 0.26, mag: 12, reload: 1.3, spread: 0.007, auto: false, pellets: 1, zoom: 55, kick: 0.018 },
    { name: 'ESCOPETA', dmg: 12, head: 1.5, rate: 0.85, mag: 6,  reload: 2.4, spread: 0.06,  auto: false, pellets: 8, zoom: 60, kick: 0.05 },
    { name: 'SNIPER',   dmg: 85, head: 2,   rate: 1.3,  mag: 5,  reload: 2.6, spread: 0.05,  auto: false, pellets: 1, zoom: 18, kick: 0.07, scope: true }
  ];

  // ---------------- MAPAS ----------------
  // entrada: [cx, cz, largura(x), altura(y), profundidade(z), cor, y0, tipo]
  var HALF = 30;
  function walls(kind, color, h) {
    return [
      [0, -HALF - 0.5, 2 * HALF + 2, h, 1, color, 0, kind], [0, HALF + 0.5, 2 * HALF + 2, h, 1, color, 0, kind],
      [-HALF - 0.5, 0, 1, h, 2 * HALF + 2, color, 0, kind], [HALF + 0.5, 0, 1, h, 2 * HALF + 2, color, 0, kind]
    ];
  }
  function mirror4(list) {
    var out = [];
    list.forEach(function (b) { [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (s) { var c = b.slice(); c[0] *= s[0]; c[1] *= s[1]; out.push(c); }); });
    return out;
  }
  var CORNER_SPAWNS = [[26, 26], [-26, -26], [26, -26], [-26, 26], [26, 3], [-26, -3], [3, 26], [-3, -26]];

  var MAPS = [
    {
      id: 'neon', name: 'PALCO NEON',
      boxes: walls('wall', 0x2a1f4d, 7).concat([
        [0, 0, 10, 1.2, 10, 0x3d2b6b, 0, 'stage'],
        [0, 6, 4, 0.6, 2, 0x5b3fa0, 0, 'step'], [0, -6, 4, 0.6, 2, 0x5b3fa0, 0, 'step'], [6, 0, 2, 0.6, 4, 0x5b3fa0, 0, 'step'], [-6, 0, 2, 0.6, 4, 0x5b3fa0, 0, 'step'],
        [20, 0, 3, 3, 8, 0x1fb6ff, 0, 'container'], [-20, 0, 3, 3, 8, 0xff4fa3, 0, 'container'], [0, 20, 8, 3, 3, 0xffd23f, 0, 'container'], [0, -20, 8, 3, 3, 0x3ee07a, 0, 'container'],
        [15, 15, 1.6, 6, 1.6, 0x4a3a7a, 0, 'pillar'], [-15, 15, 1.6, 6, 1.6, 0x4a3a7a, 0, 'pillar'], [15, -15, 1.6, 6, 1.6, 0x4a3a7a, 0, 'pillar'], [-15, -15, 1.6, 6, 1.6, 0x4a3a7a, 0, 'pillar'],
        [9, 9, 2, 2, 2, 0xc98a4b, 0, 'crate'], [-9, 9, 2, 2, 2, 0xc98a4b, 0, 'crate'], [9, -9, 2, 2, 2, 0xc98a4b, 0, 'crate'], [-9, -9, 2, 2, 2, 0xc98a4b, 0, 'crate'],
        [11, 9, 1.6, 1, 1.6, 0xb07a40, 0, 'crate'], [-11, -9, 1.6, 1, 1.6, 0xb07a40, 0, 'crate'],
        [10, 20, 2, 2, 2, 0xc98a4b, 0, 'crate'], [-10, -20, 2, 2, 2, 0xc98a4b, 0, 'crate'], [20, -10, 2, 2, 2, 0xc98a4b, 0, 'crate'], [-20, 10, 2, 2, 2, 0xc98a4b, 0, 'crate'],
        [24, 24, 3, 1, 3, 0x6b4bb5, 0, 'block'], [-24, 24, 3, 1, 3, 0x6b4bb5, 0, 'block'], [24, -24, 3, 1, 3, 0x6b4bb5, 0, 'block'], [-24, -24, 3, 1, 3, 0x6b4bb5, 0, 'block'],
        [24, 24, 1.5, 1, 1.5, 0x8a6ad5, 1, 'block'], [-24, -24, 1.5, 1, 1.5, 0x8a6ad5, 1, 'block']
      ]),
      spawns: [[26, 6], [-26, -6], [7, 26], [-7, -26], [24, 12], [-24, -12], [12, -26], [-12, 26], [26, -18], [-26, 18]]
    },
    {
      id: 'parque', name: 'PARQUE DE DIVERSÕES',
      boxes: walls('fence', 0xffffff, 3).concat([
        [0, 0, 9, 0.5, 9, 0xff6fa0, 0, 'carousel'], [0, 0, 1.2, 6, 1.2, 0xffd23f, 0, 'pole'],
        [14, -22, 5, 2.6, 2.5, 0xff3b5c, 0, 'booth'], [-14, -22, 5, 2.6, 2.5, 0x1fb6ff, 0, 'booth'], [14, 22, 5, 2.6, 2.5, 0x3ee07a, 0, 'booth'], [-14, 22, 5, 2.6, 2.5, 0xffa21f, 0, 'booth'],
        [22, 10, 2.5, 2.6, 5, 0x8a3dff, 0, 'booth'], [-22, -10, 2.5, 2.6, 5, 0xff3b5c, 0, 'booth'],
        [0, -24, 3, 3, 3, 0xff5fb4, 0, 'kiosk'], [0, 24, 3, 3, 3, 0x1fb6ff, 0, 'kiosk'],
        [18, -14, 2.5, 3, 6, 0xfff3d6, 0, 'truck'],
        [-18, 14, 8, 0.9, 0.5, 0xffd23f, 0, 'barrier'], [-18, 20, 8, 0.9, 0.5, 0xffd23f, 0, 'barrier'], [-22, 17, 0.5, 0.9, 6, 0xffd23f, 0, 'barrier'],
        [9, 9, 1.6, 1.6, 1.6, 0xff5fb4, 0, 'gift'], [-9, -9, 1.6, 1.6, 1.6, 0x1fb6ff, 0, 'gift'], [9, -9, 1.2, 1.2, 1.2, 0xffd23f, 0, 'gift'], [-9, 9, 1.2, 1.2, 1.2, 0x3ee07a, 0, 'gift'],
        [24, 22, 0.8, 4, 0.8, 0x7a4a2a, 0, 'ptree'], [-24, -22, 0.8, 4, 0.8, 0x7a4a2a, 0, 'ptree'], [10, 16, 0.8, 4, 0.8, 0x7a4a2a, 0, 'ptree'], [-10, -16, 0.8, 4, 0.8, 0x7a4a2a, 0, 'ptree'],
        [-14, -4, 1.4, 1.1, 3.5, 0x2f6fff, 0, 'bumper'], [14, 4, 1.4, 1.1, 3.5, 0xff3b5c, 0, 'bumper']
      ]),
      spawns: CORNER_SPAWNS.concat([[8, -16], [-8, 16]])
    },
    {
      id: 'halloween', name: 'DIA DAS BRUXAS',
      boxes: (function () {
        var b = walls('ironfence', 0x1a1a22, 3).concat([
          [12, 0, 4, 3.2, 5, 0x5a5a66, 0, 'crypt'], [-12, 0, 4, 3.2, 5, 0x5a5a66, 0, 'crypt'], [0, 14, 5, 3.2, 4, 0x5a5a66, 0, 'crypt'], [0, -14, 5, 3.2, 4, 0x5a5a66, 0, 'crypt'],
          [0, 0, 2.6, 1, 2.6, 0x55555f, 0, 'well'],
          [20, 0, 0.7, 5, 0.7, 0x2a1d18, 0, 'deadtree'], [-20, 0, 0.7, 5, 0.7, 0x2a1d18, 0, 'deadtree'], [0, 21, 0.7, 5, 0.7, 0x2a1d18, 0, 'deadtree'], [0, -21, 0.7, 5, 0.7, 0x2a1d18, 0, 'deadtree'],
          [5, -5, 2.2, 0.6, 0.9, 0x3b2418, 0, 'coffin'], [-5, 5, 2.2, 0.6, 0.9, 0x3b2418, 0, 'coffin'], [7, 18, 0.9, 0.6, 2.2, 0x3b2418, 0, 'coffin']
        ]);
        b = b.concat(mirror4([[6, 7, 1.1, 0.9, 1.1, 0xff7a1a, 0, 'pumpkin'], [17, 9, 1.1, 0.9, 1.1, 0xff7a1a, 0, 'pumpkin']]));
        for (var gx = 0; gx < 3; gx++) for (var gz = 0; gz < 3; gz++) {
          b = b.concat(mirror4([[17 + gx * 3, 17 + gz * 3, 1, 1.3, 0.3, 0x8a8a96, 0, (gx + gz) % 2 ? 'grave' : 'cross']]));
        }
        return b;
      })(),
      spawns: [[26, 26], [-26, -26], [26, -26], [-26, 26], [26, 4], [-26, -4], [4, 26], [-4, -26], [8, 0], [-8, 0]]
    },
    {
      id: 'floresta', name: 'FLORESTA',
      boxes: walls('logwall', 0x6b4426, 4).concat([
        [14, -18, 8.4, 3.2, 0.4, 0x8a5a33, 0, 'plank'], [10, -14, 0.4, 3.2, 8, 0x8a5a33, 0, 'plank'], [14, -10, 8.4, 3.2, 0.4, 0x8a5a33, 0, 'plank'],
        [18, -15.5, 0.4, 3.2, 5, 0x8a5a33, 0, 'plank'], [18, -10.5, 0.4, 3.2, 1, 0x8a5a33, 0, 'plank'],
        [13, -15, 1.6, 0.9, 1, 0x6b4426, 0, 'crate'],
        [-12, 10, 4, 2.5, 3.5, 0x77777f, 0, 'rock'], [6, 6, 2.4, 1.3, 2, 0x8a8a92, 0, 'rock'], [-6, -8, 2.2, 1.2, 2.4, 0x8a8a92, 0, 'rock'], [20, 14, 3, 1.8, 2.5, 0x77777f, 0, 'rock'], [-22, -14, 2.6, 1.5, 2.2, 0x8a8a92, 0, 'rock'],
        [-14, 17, 4, 0.7, 0.8, 0x6b4426, 0, 'log'], [-17, 14, 0.8, 0.7, 4, 0x6b4426, 0, 'log'], [2, -16, 4.5, 0.8, 0.9, 0x6b4426, 0, 'log'], [12, 22, 0.9, 0.8, 4.5, 0x6b4426, 0, 'log'], [-2, 2, 4, 0.7, 0.8, 0x6b4426, 0, 'log']
      ]).concat([[5, 12], [-6, 12.5], [10, 3], [-10, -3], [3, -8], [-4, -14], [20, 7], [23, -4], [-20, 6], [-24, -7], [8, 21], [-10, 22], [18, 21], [-18, -21], [4, -24], [-13, -24], [22, -23], [-22, 23], [13, 13], [-13, -10], [0, 18], [-2, -21], [-27, 12], [27, 13], [-7, 5]].map(function (t) {
        return [t[0], t[1], 0.8, 7, 0.8, 0x5a3a22, 0, 'tree'];
      })),
      spawns: [[26, 26], [-26, -26], [26, -26], [-26, 26], [26, 1], [-26, -1], [1, 26], [-0.5, -27], [14, -14], [-16, 2]]
    }
  ];

  var BOXES = [], SPAWNS = [], MAP = null, MAP_INDEX = 0;
  function setMap(i) {
    MAP_INDEX = ((i | 0) % MAPS.length + MAPS.length) % MAPS.length;
    MAP = MAPS[MAP_INDEX];
    BOXES.length = 0; SPAWNS.length = 0;
    MAP.boxes.forEach(function (b) {
      var y0 = b[6] || 0;
      BOXES.push({ min: [b[0] - b[2] / 2, y0, b[1] - b[4] / 2], max: [b[0] + b[2] / 2, y0 + b[3], b[1] + b[4] / 2], color: b[5], kind: b[7] || 'box' });
    });
    MAP.spawns.forEach(function (s) { SPAWNS.push(s); });
    return MAP;
  }
  setMap(0);

  // ---------------- FÍSICA ----------------
  var GRAVITY = 22, STEP = 0.65, RADIUS = 0.4, HEIGHT = 1.8, EYE = 1.6;

  function circleBox(x, z, r, b) {
    var cx = Math.max(b.min[0], Math.min(x, b.max[0]));
    var cz = Math.max(b.min[2], Math.min(z, b.max[2]));
    var dx = x - cx, dz = z - cz;
    return dx * dx + dz * dz < r * r;
  }
  function blocked(x, z, feet) {
    for (var i = 0; i < BOXES.length; i++) {
      var b = BOXES[i];
      if (b.max[1] > feet + STEP && b.min[1] < feet + HEIGHT && circleBox(x, z, RADIUS, b)) return true;
    }
    return false;
  }
  function groundAt(x, z, feet) {
    var g = 0;
    for (var i = 0; i < BOXES.length; i++) {
      var b = BOXES[i];
      if (b.max[1] <= feet + STEP && b.max[1] > g && circleBox(x, z, RADIUS * 0.85, b)) g = b.max[1];
    }
    return g;
  }
  function move(e, dt) {
    var nx = e.x + e.vx * dt, nz = e.z + e.vz * dt;
    var bx = false, bz = false;
    if (!blocked(nx, e.z, e.y)) e.x = nx; else bx = true;
    if (!blocked(e.x, nz, e.y)) e.z = nz; else bz = true;
    e.vy -= GRAVITY * dt;
    var prev = e.y;
    e.y += e.vy * dt;
    var g = groundAt(e.x, e.z, prev);
    if (e.y <= g) { e.y = g; e.vy = 0; e.onGround = true; } else e.onGround = false;
    return bx || bz;
  }
  function rayBox(o, d, mn, mx) {
    var tmin = -Infinity, tmax = Infinity;
    for (var i = 0; i < 3; i++) {
      if (Math.abs(d[i]) < 1e-9) { if (o[i] < mn[i] || o[i] > mx[i]) return Infinity; continue; }
      var t1 = (mn[i] - o[i]) / d[i], t2 = (mx[i] - o[i]) / d[i];
      if (t1 > t2) { var tt = t1; t1 = t2; t2 = tt; }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return Infinity;
    }
    if (tmax < 0) return Infinity;
    return tmin >= 0 ? tmin : 0;
  }
  function rayMap(o, d, maxT) {
    var best = maxT;
    if (d[1] < 0) { var tf = -o[1] / d[1]; if (tf < best) best = tf; }
    for (var i = 0; i < BOXES.length; i++) {
      var t = rayBox(o, d, BOXES[i].min, BOXES[i].max);
      if (t < best) best = t;
    }
    return best;
  }
  // a: 5/6 agachado, 7 deslizando -> caixas de acerto mais baixas
  function rayPlayer(o, d, p) {
    var body = 1.42, top = 1.95;
    if (p.a === 5 || p.a === 6) { body = 1.0; top = 1.45; } else if (p.a === 7) { body = 0.6; top = 1.0; }
    var tb = rayBox(o, d, [p.x - 0.36, p.y, p.z - 0.36], [p.x + 0.36, p.y + body, p.z + 0.36]);
    var th = rayBox(o, d, [p.x - 0.26, p.y + body, p.z - 0.26], [p.x + 0.26, p.y + top, p.z + 0.26]);
    if (th < tb) return { t: th, head: true };
    return { t: tb, head: false };
  }

  // ---------------- SALA / PARTIDA ----------------
  var MATCH_TIME = 300, KILL_LIMIT = 25;

  function Room(io, opts) {
    opts = opts || {};
    this.io = io;
    this.players = {};
    this.nextId = 1;
    this.snapT = 0;
    this.rotate = opts.rotate !== false;
    setMap(opts.map || 0);
    this.timeLeft = MATCH_TIME;
    this.ending = 0;
  }
  Room.prototype.spawnPoint = function () {
    var best = null, bestD = -1;
    for (var k = 0; k < 5; k++) {
      var s = SPAWNS[Math.floor(Math.random() * SPAWNS.length)];
      var dmin = 1e9;
      for (var id in this.players) {
        var p = this.players[id];
        if (p.dead) continue;
        var dx = p.x - s[0], dz = p.z - s[1];
        dmin = Math.min(dmin, dx * dx + dz * dz);
      }
      if (dmin > bestD) { bestD = dmin; best = s; }
    }
    return { x: best[0] + (Math.random() - 0.5) * 0.6, y: groundAt(best[0], best[1], 5), z: best[1] + (Math.random() - 0.5) * 0.6 };
  };
  Room.prototype.place = function (p) {
    var s = this.spawnPoint();
    p.x = s.x; p.y = s.y; p.z = s.z; p.vx = p.vy = p.vz = 0; p.hp = 100; p.dead = false; p.a = 0;
    p.ry = Math.atan2(s.x, s.z); p.protT = 2;
    if (p.bot) p.w = Math.random() < 0.3 ? 2 : 0;
  };
  Room.prototype.add = function (name, char, bot) {
    var id = this.nextId++;
    var p = {
      id: id, name: String(name || 'Jogador').slice(0, 16), char: Math.abs(char | 0) % CHARACTERS.length,
      bot: !!bot, x: 0, y: 0, z: 0, ry: 0, rx: 0, a: 0, w: 0, talk: 0, voice: false,
      hp: 100, dead: false, kills: 0, deaths: 0, respawnT: 0, protT: 2,
      vx: 0, vy: 0, vz: 0, onGround: true
    };
    this.place(p);
    if (bot) p.ai = { target: null, shootT: 1, thinkT: 0, enemy: null, strafe: 1, strafeT: 0, wantDance: 0 };
    this.players[id] = p;
    this.io.broadcast({ t: 'join', p: this.pub(p) });
    return p;
  };
  Room.prototype.remove = function (id) {
    if (!this.players[id]) return;
    delete this.players[id];
    this.io.broadcast({ t: 'leave', id: id });
  };
  Room.prototype.pub = function (p) {
    return { id: p.id, name: p.name, char: p.char, bot: p.bot, x: p.x, y: p.y, z: p.z, ry: p.ry, rx: p.rx, a: p.a, w: p.w, hp: p.hp, dead: p.dead, kills: p.kills, deaths: p.deaths, voice: p.voice };
  };
  Room.prototype.list = function () { var l = []; for (var k in this.players) l.push(this.pub(this.players[k])); return l; };
  Room.prototype.welcome = function (id) {
    this.io.send(id, { t: 'welcome', id: id, map: MAP_INDEX, tl: Math.round(this.timeLeft), players: this.list() });
  };
  Room.prototype.handle = function (id, m) {
    var p = this.players[id];
    if (!p || !m) return;
    if (m.t === 's') {
      if (p.dead) return;
      if (typeof m.x === 'number' && isFinite(m.x)) {
        p.x = Math.max(-HALF, Math.min(HALF, m.x));
        p.y = Math.max(0, Math.min(20, +m.y || 0));
        p.z = Math.max(-HALF, Math.min(HALF, +m.z || 0));
        p.ry = +m.ry || 0; p.rx = +m.rx || 0; p.a = m.a | 0;
        p.w = Math.max(0, Math.min(WEAPONS.length - 1, m.w | 0)); p.talk = m.k ? 1 : 0;
      }
    } else if (m.t === 'shot') {
      if (p.dead || this.ending > 0) return;
      p.protT = 0;
      this.io.broadcast({ t: 'shot', id: id, o: m.o, e: m.e, w: m.w | 0 });
    } else if (m.t === 'hit') {
      var target = this.players[m.id];
      if (!target || p.dead) return;
      var w = WEAPONS[m.w | 0] || WEAPONS[0];
      var n = Math.max(1, Math.min(w.pellets, m.n | 0 || 1));
      this.damage(p, target, w.dmg * n * (m.head ? w.head : 1), !!m.head);
    } else if (m.t === 'voice') {
      p.voice = !!m.on;
      this.io.broadcast({ t: 'voice', id: id, on: p.voice });
    } else if (m.t === 'rtc') {
      var to = this.players[m.to];
      if (to && !to.bot && m.d) this.io.send(to.id, { t: 'rtc', from: id, d: m.d });
    }
  };
  Room.prototype.damage = function (from, target, dmg, head) {
    if (target.dead || from.dead || target === from || target.protT > 0 || this.ending > 0) return;
    target.hp = Math.max(0, target.hp - dmg);
    this.io.broadcast({ t: 'dmg', id: target.id, by: from.id, hp: target.hp, head: head });
    if (target.hp <= 0) {
      target.dead = true; target.a = 4; target.respawnT = 3.5; target.deaths++;
      from.kills++;
      this.io.broadcast({ t: 'kill', k: from.id, v: target.id, head: head, kn: from.name, vn: target.name, kk: from.kills });
      if (from.kills >= KILL_LIMIT) this.endMatch();
    }
  };
  Room.prototype.endMatch = function () {
    if (this.ending > 0) return;
    this.ending = 7;
    var list = this.list().sort(function (a, b) { return b.kills - a.kills || a.deaths - b.deaths; });
    var next = this.rotate ? (MAP_INDEX + 1) % MAPS.length : MAP_INDEX;
    this.io.broadcast({ t: 'end', top: list.slice(0, 3).map(function (p) { return [p.name, p.kills, p.char]; }), next: next, nextName: MAPS[next].name });
  };
  Room.prototype.nextMap = function () {
    setMap(this.rotate ? MAP_INDEX + 1 : MAP_INDEX);
    this.timeLeft = MATCH_TIME;
    for (var id in this.players) { var p = this.players[id]; p.kills = 0; p.deaths = 0; this.place(p); if (p.ai) p.ai.target = null; }
    this.io.broadcast({ t: 'map', map: MAP_INDEX, tl: MATCH_TIME, players: this.list() });
  };
  Room.prototype.tick = function (dt) {
    if (this.ending > 0) {
      this.ending -= dt;
      if (this.ending <= 0) { this.ending = 0; this.nextMap(); }
    } else {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) { this.timeLeft = 0; this.endMatch(); }
    }
    for (var id in this.players) {
      var p = this.players[id];
      if (p.dead) {
        p.respawnT -= dt;
        if (p.respawnT <= 0 && this.ending <= 0) {
          this.place(p);
          this.io.broadcast({ t: 'respawn', id: p.id, x: p.x, y: p.y, z: p.z, ry: p.ry });
        }
        continue;
      }
      if (p.protT > 0) p.protT -= dt;
      if (p.bot && this.ending <= 0) this.botThink(p, dt);
    }
    this.snapT -= dt;
    if (this.snapT <= 0) {
      this.snapT = 0.05;
      var ps = [];
      for (var k in this.players) {
        var q = this.players[k];
        ps.push([q.id, +q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2), +q.ry.toFixed(2), +q.rx.toFixed(2), q.a, q.hp, q.dead ? 1 : 0, q.kills, q.deaths, q.w, q.talk]);
      }
      this.io.broadcast({ t: 'snap', ps: ps, tl: Math.ceil(this.timeLeft) });
    }
  };
  Room.prototype.visible = function (a, b) {
    var o = [a.x, a.y + EYE, a.z];
    var d = [b.x - a.x, (b.y + 1.2) - (a.y + EYE), b.z - a.z];
    var len = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
    if (len < 0.01) return true;
    d[0] /= len; d[1] /= len; d[2] /= len;
    return rayMap(o, d, len) >= len - 0.05;
  };
  function randTarget() { return [(Math.random() * 2 - 1) * (HALF - 3), (Math.random() * 2 - 1) * (HALF - 3)]; }
  Room.prototype.botThink = function (p, dt) {
    var ai = p.ai;
    ai.thinkT -= dt;
    if (ai.thinkT <= 0) {
      ai.thinkT = 0.3 + Math.random() * 0.2;
      var best = null, bd = 32 * 32;
      for (var id in this.players) {
        var q = this.players[id];
        if (q === p || q.dead) continue;
        var dx = q.x - p.x, dz = q.z - p.z, d2 = dx * dx + dz * dz;
        if (d2 < bd && this.visible(p, q)) { bd = d2; best = q; }
      }
      if (best && !ai.enemy) ai.shootT = 0.8 + Math.random() * 0.5;
      ai.enemy = best;
      if (!ai.target || Math.random() < 0.03) ai.target = randTarget();
    }
    var speed = 5.2, mvx = 0, mvz = 0;
    if (ai.enemy && !ai.enemy.dead) {
      var e = ai.enemy;
      var ex = e.x - p.x, ez = e.z - p.z, dist = Math.sqrt(ex * ex + ez * ez) || 1;
      p.ry = lerpAngle(p.ry, Math.atan2(-ex, -ez), Math.min(1, dt * 8));
      p.rx = Math.atan2((e.y + 1.2) - (p.y + EYE), dist);
      ai.strafeT -= dt;
      if (ai.strafeT <= 0) { ai.strafe = Math.random() < 0.5 ? -1 : 1; ai.strafeT = 0.6 + Math.random() * 1.2; }
      var fx = ex / dist, fz = ez / dist;
      var fwd = dist > 14 ? 0.7 : (dist < 6 ? -0.5 : 0);
      mvx = (fx * fwd + -fz * ai.strafe * 0.8) * speed * 0.75;
      mvz = (fz * fwd + fx * ai.strafe * 0.8) * speed * 0.75;
      ai.shootT -= dt;
      if (ai.shootT <= 0) {
        var shotgun = p.w === 2;
        ai.shootT = shotgun ? 0.9 + Math.random() * 0.4 : 0.22 + Math.random() * 0.2;
        p.protT = 0;
        var o = [p.x, p.y + 1.35, p.z];
        var acc = Math.max(0.1, 0.45 - dist * 0.012) * (e.a === 1 || e.a === 2 ? 0.65 : 1);
        if (shotgun) acc = dist < 10 ? 0.7 : 0.15;
        var hit = Math.random() < acc;
        var tx = e.x + (hit ? 0 : (Math.random() - 0.5) * 2.5), ty = e.y + 1.1 + (hit ? 0 : (Math.random() - 0.3) * 1.5), tz = e.z + (hit ? 0 : (Math.random() - 0.5) * 2.5);
        var dd = [tx - o[0], ty - o[1], tz - o[2]], ll = Math.sqrt(dd[0] * dd[0] + dd[1] * dd[1] + dd[2] * dd[2]);
        dd = [dd[0] / ll, dd[1] / ll, dd[2] / ll];
        var tEnd = hit ? ll : rayMap(o, dd, 60);
        this.io.broadcast({ t: 'shot', id: p.id, o: o, e: [o[0] + dd[0] * tEnd, o[1] + dd[1] * tEnd, o[2] + dd[2] * tEnd], w: p.w });
        if (hit) this.damage(p, e, shotgun ? 30 : 8, Math.random() < 0.08);
      }
      p.a = 1;
    } else {
      ai.enemy = null;
      if (!ai.target) ai.target = randTarget();
      var tx2 = ai.target[0] - p.x, tz2 = ai.target[1] - p.z, d2 = Math.sqrt(tx2 * tx2 + tz2 * tz2);
      if (d2 < 1.5) {
        ai.target = null; ai.wantDance = Math.random() < 0.25 ? 2.5 : 0;
      } else {
        mvx = tx2 / d2 * speed; mvz = tz2 / d2 * speed;
        p.ry = lerpAngle(p.ry, Math.atan2(-tx2, -tz2), Math.min(1, dt * 6));
      }
      p.rx *= 0.9;
      if (ai.wantDance > 0) { ai.wantDance -= dt; mvx = mvz = 0; p.a = 3; }
      else p.a = (mvx || mvz) ? 1 : 0;
    }
    p.vx = mvx; p.vz = mvz;
    if (move(p, dt)) {
      if (p.onGround && Math.random() < 0.5) p.vy = 7.5;
      else ai.target = randTarget();
    }
    if (!p.onGround && p.a !== 3) p.a = 2;
  };

  function lerpAngle(a, b, t) {
    var d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }

  var api = {
    CHARACTERS: CHARACTERS, MAPS: MAPS, BOXES: BOXES, SPAWNS: SPAWNS, HALF: HALF, WEAPONS: WEAPONS, MATCH_TIME: MATCH_TIME, KILL_LIMIT: KILL_LIMIT,
    GRAVITY: GRAVITY, RADIUS: RADIUS, HEIGHT: HEIGHT, EYE: EYE,
    setMap: setMap, mapIndex: function () { return MAP_INDEX; },
    move: move, groundAt: groundAt, rayMap: rayMap, rayPlayer: rayPlayer, rayBox: rayBox, lerpAngle: lerpAngle,
    Room: Room
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SHARED = api;
})(this);
