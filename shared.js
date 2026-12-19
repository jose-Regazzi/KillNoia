// shared.js — mapas, física, armas, personagens e lógica da partida.
// Usado pelo servidor (Node) e pelo navegador (modo treino com bots).
(function (root) {
  'use strict';

  // ---------------- PERSONAGENS (originais) ----------------
  // voice: efeito do modo "voz do personagem" (pitch = tom, filtros, robô, eco)
  // ---------------- MASCOTES DE PELÚCIA (originais) ----------------
  // voice: efeito do modo "voz do personagem" (pitch = tom, filtros, robô, eco)
  var CHARACTERS = [
    { id: 0, name: 'MOCHI',  ui: 0xff8fc8, species: 'panda',   fur: 0xf6f3ee, fur2: 0x26232b, belly: 0xffffff, hood: 0xff7eb6, hood2: 0xffffff, badge: 0xffe066, tag: 'Panda dorminhoco',  voice: { pitch: 1.35, lp: 9000, hp: 250, label: 'fofinha e aguda' } },
    { id: 1, name: 'GUAXI',  ui: 0xffd23f, species: 'raccoon', fur: 0x8e8f99, fur2: 0x2c2c34, belly: 0xe9e6e0, hood: 0xffc93c, hood2: 0x2c2c34, badge: 0x2fa8ff, tag: 'Guaxinim travesso',  voice: { pitch: 0.82, lp: 5000, hp: 90, drive: 10, label: 'rouca de malandro' } },
    { id: 2, name: 'PINGO',  ui: 0x6fc8ff, species: 'penguin', fur: 0x1f2a44, fur2: 0xff9a2a, belly: 0xffffff, hood: 0xff3b5c, hood2: 0xffffff, badge: 0x6fc8ff, tag: 'Pinguim gelado',     voice: { pitch: 1.12, lp: 8000, hp: 150, echo: 0.2, label: 'com eco de iglu' } },
    { id: 3, name: 'KOALI',  ui: 0x7de8c8, species: 'koala',   fur: 0xa7a9b4, fur2: 0x3a3a44, belly: 0xf1efe9, hood: 0x5fe0b8, hood2: 0xffffff, badge: 0xff7eb6, tag: 'Coala abraçador',    voice: { pitch: 0.7, lp: 3800, hp: 70, label: 'grave e calma' } },
    { id: 4, name: 'SAPECA', ui: 0x8dff6a, species: 'frog',    fur: 0x6fd14f, fur2: 0x3e9a2f, belly: 0xf3ffd0, hood: 0xff8a2a, hood2: 0xffffff, badge: 0xffe066, tag: 'Sapinho saltitante', voice: { pitch: 1.0, lp: 6000, hp: 200, robot: 48, label: 'robô coaxante' } },
    { id: 5, name: 'BRUNO',  ui: 0xffb36a, species: 'bear',    fur: 0xc98a52, fur2: 0x7a4a26, belly: 0xf4dcb8, hood: 0x2f7bff, hood2: 0xffffff, badge: 0xffb36a, tag: 'Ursinho de mel',     voice: { pitch: 0.62, lp: 3500, hp: 60, label: 'bem grave de urso' } },
    { id: 6, name: 'PIPOCA', ui: 0xffa8e0, species: 'hamster', fur: 0xf2b36b, fur2: 0xffffff, belly: 0xfff4e2, hood: 0x9b5cff, hood2: 0xffffff, badge: 0xffe066, tag: 'Hamster comilão',    voice: { pitch: 1.55, lp: 10000, hp: 300, label: 'fininha' } },
    { id: 7, name: 'OLIVA',  ui: 0xc9a6ff, species: 'owl',     fur: 0x8a6a4a, fur2: 0xf3e2c4, belly: 0xf3e2c4, hood: 0x2a2a3a, hood2: 0xc9a6ff, badge: 0xc9a6ff, tag: 'Coruja sábia',       voice: { pitch: 0.9, lp: 7000, hp: 100, label: 'firme de líder' } }
  ];

  // ---------------- ARMAS ----------------
  // morte com 1 tiro: dano 100 em qualquer acerto
  var WEAPONS = [
    { name: 'AK-47',    type: 'auto',   dmg: 100, head: 1, rate: 0.12, mag: 30, reload: 2.0, spread: 0.014, auto: true,  pellets: 1, zoom: 52, kick: 0.007 },
    { name: 'M4',       type: 'auto',   dmg: 100, head: 1, rate: 0.095, mag: 30, reload: 1.8, spread: 0.011, auto: true,  pellets: 1, zoom: 50, kick: 0.005 },
    { name: 'PISTOLA',  type: 'pistol', dmg: 100, head: 1, rate: 0.24, mag: 12, reload: 1.3, spread: 0.008, auto: false, pellets: 1, zoom: 58, kick: 0.018 },
    { name: 'ESCOPETA', type: 'pump',   dmg: 100, head: 1, rate: 0.85, mag: 6,  reload: 2.4, spread: 0.055, auto: false, pellets: 8, zoom: 62, kick: 0.05 },
    { name: 'SNIPER',   type: 'bolt',   dmg: 100, head: 1, rate: 1.3,  mag: 5,  reload: 2.6, spread: 0.05,  auto: false, pellets: 1, zoom: 18, kick: 0.07, scope: true },
    { name: 'SMG-9',    type: 'auto',   dmg: 100, head: 1, rate: 0.07, mag: 32, reload: 1.6, spread: 0.019, auto: true,  pellets: 1, zoom: 58, kick: 0.004 },
    { name: 'REVÓLVER', type: 'pistol', dmg: 100, head: 1, rate: 0.5,  mag: 6,  reload: 2.2, spread: 0.006, auto: false, pellets: 1, zoom: 55, kick: 0.035 },
    { name: 'FACA',     type: 'knife',  dmg: 100, head: 1, rate: 0.45, mag: 0,  reload: 0,   spread: 0,     auto: false, pellets: 1, zoom: 70, kick: 0, range: 2.4 }
  ];
  // dano no modo BARRA DE VIDA (por bala / chumbo); cabeça x1.6
  var DMG_VIDA = [34, 28, 25, 15, 100, 22, 55, 65];
  var PRIMARIES = [0, 1, 5, 3, 4], SECONDARIES = [2, 6], KNIFE = 7;
  var KNIVES = ['FACA TÁTICA', 'KARAMBIT', 'MACHADINHA'];
  var GRENADES = [
    { name: 'EXPLOSIVA', desc: 'Explode e acerta quem estiver perto' },
    { name: 'FUMAÇA', desc: 'Cria uma nuvem que bloqueia a visão' },
    { name: 'ATORDOANTE', desc: 'Cega por alguns segundos quem olhar' }
  ];
  var MODES = { um: '1 TIRO', vida: 'BARRA DE VIDA' };
  function cleanLo(lo) {
    lo = lo || {};
    return {
      p: PRIMARIES.indexOf(lo.p) >= 0 ? lo.p : 0,
      s: SECONDARIES.indexOf(lo.s) >= 0 ? lo.s : 2,
      k: Math.max(0, Math.min(2, lo.k | 0)),
      g: Math.max(0, Math.min(2, lo.g | 0))
    };
  }
  function dmgFor(w, mode, n, head) {
    if (mode !== 'vida') return 100;
    return Math.round(DMG_VIDA[w] * (n || 1) * (head ? 1.6 : 1));
  }
  var BOT_CHAT = ['GG!', 'Haha!', 'Peguei!', 'Boa!', 'Vem!', '😎', 'Fácil!'];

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
    },
    {
      id: 'praca', name: 'PRAÇA DO CONVÍVIO',
      boxes: walls('shops', 0xf1e4cf, 6).concat([
        [0, 0, 6.4, 0.6, 6.4, 0xd8d0c2, 0, 'bandstand'],
        [-14, 0, 3, 2.8, 3, 0x2f7a4a, 0, 'newsstand'], [14, 0, 3, 2.8, 3, 0xc9452f, 0, 'newsstand'],
        [0, 15, 9, 0.6, 1.8, 0x9a948a, 0, 'planter'], [0, -15, 9, 0.6, 1.8, 0x9a948a, 0, 'planter'],
        [-24, 6, 1.0, 1.1, 1.9, 0xc0262b, 0, 'moto'], [-24, 9, 1.0, 1.1, 1.9, 0x1f4fae, 0, 'moto'], [24, -7, 1.0, 1.1, 1.9, 0x222222, 0, 'moto'], [24, -10, 1.0, 1.1, 1.9, 0xc0262b, 0, 'moto']
      ]).concat(mirror4([
        [2.9, 2.9, 0.45, 4.2, 0.45, 0xf4efe6, 0.6, 'col'],
        [9, 13, 0.6, 3.2, 0.6, 0x6a4a30, 0, 'trunk'], [9, 13, 1.8, 0.6, 1.8, 0xa8a196, 0, 'planter'],
        [19, 7, 0.6, 3.2, 0.6, 0x6a4a30, 0, 'trunk'], [19, 7, 1.8, 0.6, 1.8, 0xa8a196, 0, 'planter'],
        [20, 21, 0.6, 3.2, 0.6, 0x6a4a30, 0, 'trunk'], [20, 21, 1.8, 0.6, 1.8, 0xa8a196, 0, 'planter'],
        [6, 23, 0.6, 3.2, 0.6, 0x6a4a30, 0, 'trunk'], [6, 23, 1.8, 0.6, 1.8, 0xa8a196, 0, 'planter'],
        [12, 4, 1.3, 0.85, 1.3, 0x8f8f8f, 0, 'table'], [4, 9, 1.3, 0.85, 1.3, 0x8f8f8f, 0, 'table'], [14, 17, 1.3, 0.85, 1.3, 0x8f8f8f, 0, 'table'], [24, 15, 1.3, 0.85, 1.3, 0x8f8f8f, 0, 'table'], [13, 25, 1.3, 0.85, 1.3, 0x8f8f8f, 0, 'table'],
        [16, 11, 3, 0.55, 0.8, 0x7a5232, 0, 'bench'], [5, 18, 0.8, 0.55, 3, 0x7a5232, 0, 'bench'],
        [10, 7.5, 0.3, 4.6, 0.3, 0x2a2d33, 0, 'lamp']
      ])),
      spawns: [[26, 26], [-26, -26], [26, -26], [-26, 26], [26, 2], [-26, -2], [2, 26], [-2, -26], [9, 0], [-9, 0]]
    },
    {
      id: 'castelao', name: 'CASTELÃO',
      boxes: (function () {
        var b = [
          [0, HALF + 0.5, 2 * HALF + 2, 4, 1, 0x8a9099, 0, 'grid'], [-HALF - 0.5, 0, 1, 4, 2 * HALF + 2, 0x8a9099, 0, 'grid'], [HALF + 0.5, 0, 1, 4, 2 * HALF + 2, 0x8a9099, 0, 'grid'],
          [0, -HALF - 0.5, 2 * HALF + 2, 6, 1, 0xe9e9e4, 0, 'wall']
        ];
        for (var i = 0; i < 5; i++) b.push([0, -29.4 + i * 1.2, 60, 2.5 - i * 0.5, 1.2, 0xeeeeea, 0, 'bleacher']);
        b = b.concat([
          [0, 0, 0.45, 10, 0.45, 0xb8bcc2, 0, 'lamppole'], [-15, 4, 0.45, 10, 0.45, 0xb8bcc2, 0, 'lamppole'], [15, -4, 0.45, 10, 0.45, 0xb8bcc2, 0, 'lamppole'],
          [0, 23, 12, 1.0, 6, 0x2a2a2e, 0, 'stage2'], [0, 19.4, 3, 0.5, 1.2, 0x3a3a40, 0, 'step'],
          [-5, 22, 1.4, 2.6, 1.4, 0x18181b, 1.0, 'speaker'], [5, 22, 1.4, 2.6, 1.4, 0x18181b, 1.0, 'speaker'],
          [-21, 12, 2.5, 3, 6, 0xffffff, 0, 'truck'],
          [20, 14, 3.2, 1.1, 0.7, 0xd9d6cf, 0, 'jersey'], [-8, -10, 3.2, 1.1, 0.7, 0xd9d6cf, 0, 'jersey'], [8, 10, 0.7, 1.1, 3.2, 0xd9d6cf, 0, 'jersey'], [-20, -6, 0.7, 1.1, 3.2, 0xd9d6cf, 0, 'jersey'],
          [21, -16, 0.7, 1.1, 3.2, 0xd9d6cf, 0, 'jersey'], [-12, 18, 3.2, 1.1, 0.7, 0xd9d6cf, 0, 'jersey']
        ]);
        b = b.concat(mirror4([
          [7, 6, 1.6, 1.3, 1.2, 0x222226, 0, 'case'], [8.4, 6, 1.2, 2.5, 1.2, 0x2c2c31, 0, 'case'],
          [14, 16, 1.5, 1.0, 1.5, 0xb88a52, 0, 'pallet'], [16, 16, 1.5, 0.5, 1.5, 0xb88a52, 0, 'pallet'],
          [24, 4, 1.6, 1.3, 1.2, 0x222226, 0, 'case'], [5, 15, 1.2, 1.3, 1.6, 0x2c2c31, 0, 'case']
        ]));
        return b;
      })(),
      spawns: [[26, 26], [-26, 26], [26, -20], [-26, -20], [26, 4], [-26, -4], [10, 27], [-10, 27], [10, -21], [-10, -21]]
    },
    {
      id: 'casa', name: 'CASA DA ZILINHA',
      boxes: (function () {
        var W = 0xf4f1ea, b = [
          [0, -HALF - 0.5, 2 * HALF + 2, 6, 1, 0xd9d0c0, 0, 'wall'], [-HALF - 0.5, 0, 1, 7, 2 * HALF + 2, 0xd9d0c0, 0, 'wall'], [HALF + 0.5, 0, 1, 7, 2 * HALF + 2, 0xd9d0c0, 0, 'wall'],
          [0, HALF + 0.5, 2 * HALF + 2, 7, 1, 0xe8dcc8, 0, 'facades'],
          // vizinhos dos lados (fechados)
          [-21.15, -14.15, 17.7, 4.2, 32.3, 0xc9b9a0, 0, 'neighbor'], [21.15, -14.15, 17.7, 7, 32.3, 0xe9e2cf, 0, 'neighbor'],
          // calçada
          [0, 3, 60, 0.15, 2, 0xb9b4aa, 0, 'curb'],
          // ---- térreo (pedra na frente) ----
          [-9.6, 1.85, 4.8, 3.2, 0.3, 0xb7ab95, 0, 'stonewall'], [2.8, 1.85, 11.6, 3.2, 0.3, 0xb7ab95, 0, 'stonewall'], [11.1, 1.85, 1.8, 3.2, 0.3, 0xb7ab95, 0, 'stonewall'],
          [-5.1, 1.85, 4.2, 0.6, 0.3, 0xb7ab95, 2.6, 'stonewall'], [9.4, 1.85, 1.6, 0.8, 0.3, 0xb7ab95, 2.4, 'stonewall'],
          [-11.85, -6, 0.3, 3.2, 16, W, 0, 'plaster'], [11.85, -6, 0.3, 3.2, 16, W, 0, 'plaster'],
          [-6.5, -13.85, 11, 3.2, 0.3, W, 0, 'plaster'], [6.5, -13.85, 11, 3.2, 0.3, W, 0, 'plaster'], [0, -13.85, 2, 0.8, 0.3, W, 2.4, 'plaster'],
          [2.5, -6, 5, 3.2, 0.25, W, 0, 'plaster'], [9.5, -6, 5, 3.2, 0.25, W, 0, 'plaster'], [6, -6, 2, 0.8, 0.25, W, 2.4, 'plaster'],
          [3, -10, 2.2, 0.85, 1.2, 0x8a5a3a, 0, 'furn'], [6, 0, 2.6, 0.9, 1.0, 0x6a7a8a, 0, 'furn'],
          // laje do 2º andar (com vão da escada)
          [1.3, -6, 21.4, 0.25, 16, 0xe9e4da, 3.2, 'slab'], [-10.7, -11.875, 2.6, 0.25, 4.25, 0xe9e4da, 3.2, 'slab'], [-10.7, 0.25, 2.6, 0.25, 3.5, 0xe9e4da, 3.2, 'slab'],
          // ---- 2º andar ----
          [4, 1.85, 16, 2.95, 0.3, W, 3.45, 'plaster'],
          [-10.5, -1, 3, 2.95, 0.3, W, 3.45, 'plaster'], [-5.75, -1, 3.5, 2.95, 0.3, W, 3.45, 'plaster'], [-8.25, -1, 1.5, 0.6, 0.3, W, 5.8, 'plaster'],
          [-4, 0.5, 0.3, 2.95, 3, W, 3.45, 'plaster'],
          [-8, 1.85, 8, 1.0, 0.25, 0xcfc7b8, 3.45, 'railing'],
          [-11.85, -6, 0.3, 2.95, 16, W, 3.45, 'plaster'], [11.85, -6, 0.3, 2.95, 16, W, 3.45, 'plaster'], [0, -13.85, 24, 2.95, 0.3, W, 3.45, 'plaster'],
          [2, -11.5, 0.25, 2.95, 5, W, 3.45, 'plaster'],
          [-3, -9, 3, 0.8, 1, 0x7a3a3a, 3.45, 'furn'], [5, -3, 1.6, 0.8, 1, 0x8a5a3a, 3.45, 'furn'],
          // laje do terraço
          [-1.3, -6, 21.4, 0.25, 16, 0xd9d2c4, 6.4, 'slab'], [10.7, -13.1, 2.6, 0.25, 1.8, 0xd9d2c4, 6.4, 'slab'], [10.7, -1.225, 2.6, 0.25, 6.45, 0xd9d2c4, 6.4, 'slab'],
          // ---- terraço ----
          [0, 1.85, 24, 1.0, 0.25, W, 6.65, 'parapet'], [-11.85, -2, 0.25, 1.0, 8, W, 6.65, 'parapet'], [11.85, -2, 0.25, 1.0, 8, W, 6.65, 'parapet'],
          [-7, -6, 10, 2.8, 0.25, W, 6.65, 'plaster'], [4.6, -6, 9.2, 2.8, 0.25, W, 6.65, 'plaster'], [-1, -6, 2, 0.6, 0.25, W, 8.85, 'plaster'],
          [-11.85, -10, 0.25, 2.8, 8, W, 6.65, 'plaster'], [9.2, -10, 0.25, 2.8, 8, W, 6.65, 'plaster'], [-1.4, -13.85, 21.2, 2.8, 0.25, W, 6.65, 'plaster'],
          [-11.6, 1.6, 0.35, 2.75, 0.35, W, 6.65, 'col2'], [-3.5, 1.6, 0.35, 2.75, 0.35, W, 6.65, 'col2'], [4.5, 1.6, 0.35, 2.75, 0.35, W, 6.65, 'col2'], [11.6, 1.6, 0.35, 2.75, 0.35, W, 6.65, 'col2'],
          // quintal
          [-7, -25, 4, 2.6, 3, 0x9a8a70, 0, 'shed'], [8, -26, 2.2, 2.2, 2.2, 0x2f6fbf, 0, 'tank'], [2, -20, 0.6, 3.5, 0.6, 0x6a4a30, 0, 'trunk'], [2, -20, 1.8, 0.5, 1.8, 0xa8a196, 0, 'planter'],
          [-2, -27, 3, 0.9, 1, 0x8a8a8a, 0, 'furn'],
          // rua
          [16, 8.2, 4.4, 1.5, 2, 0xc8ccd2, 0, 'car'], [-18, 24, 4.4, 1.5, 2, 0x9a2a2a, 0, 'car'], [6, 22, 4.4, 1.5, 2, 0x2a4a7a, 0, 'car'],
          [5, 4.6, 0.7, 1.1, 0.7, 0x2a6a3a, 0, 'bin'], [-14, 4.6, 0.7, 1.1, 0.7, 0x2a6a3a, 0, 'bin'],
          [14, 4.4, 0.15, 2.8, 0.15, 0x333333, 0, 'sign'],
          [-6, 4.6, 0.3, 4.6, 0.3, 0x2a2d33, 0, 'lamp'], [20, 28.6, 0.3, 4.6, 0.3, 0x2a2d33, 0, 'lamp'], [-20, 28.6, 0.3, 4.6, 0.3, 0x2a2d33, 0, 'lamp'],
          [-8, 27.5, 5, 0.9, 1.2, 0x9a948a, 0, 'planter'], [12, 27.5, 4, 0.9, 1.2, 0x9a948a, 0, 'planter'], [-26, 14, 1.2, 0.9, 4, 0x9a948a, 0, 'planter']
        ];
        for (var i = 0; i < 7; i++) b.push([-10.6, -2.6 - i * 1.1, 2.2, 0.493 * (i + 1), 1.1, 0xcfc8bb, 0, 'stair']);
        for (var j = 0; j < 7; j++) b.push([10.55, -11.6 + j * 1.1, 2.3, 0.457 * (j + 1), 1.1, 0xcfc8bb, 3.45, 'stair']);
        return b;
      })(),
      spawns: [[-24, 18], [24, 18], [0, 25], [-14, 9], [24, 12], [0, -24], [-9, -20], [9, -21], [24, 26], [-24, 26]]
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
  // ---------------- GRANADA ----------------
  var FUSE = 1.7;
  function simGrenade(o, v) {
    var x = o[0], y = o[1], z = o[2], vx = v[0], vy = v[1], vz = v[2], dt = 1 / 60, path = [];
    for (var i = 0; i < FUSE * 60; i++) {
      vy -= 18 * dt;
      var nx = x + vx * dt, ny = y + vy * dt, nz = z + vz * dt;
      if (ny < 0.06) { ny = 0.06; vy = -vy * 0.4; vx *= 0.7; vz *= 0.7; }
      for (var k = 0; k < BOXES.length; k++) {
        var b = BOXES[k];
        if (nx > b.min[0] && nx < b.max[0] && ny > b.min[1] && ny < b.max[1] && nz > b.min[2] && nz < b.max[2]) {
          if (y >= b.max[1]) { ny = b.max[1] + 0.01; vy = -vy * 0.4; vx *= 0.7; vz *= 0.7; }
          else if (x <= b.min[0] || x >= b.max[0]) { nx = x; vx = -vx * 0.45; }
          else if (z <= b.min[2] || z >= b.max[2]) { nz = z; vz = -vz * 0.45; }
          else { nx = x; ny = y; nz = z; vx = -vx * 0.3; vz = -vz * 0.3; }
        }
      }
      nx = Math.max(-HALF + 0.2, Math.min(HALF - 0.2, nx)); nz = Math.max(-HALF + 0.2, Math.min(HALF - 0.2, nz));
      x = nx; y = ny; z = nz;
      if (i % 2 === 0) path.push([x, y, z]);
    }
    return { path: path, end: [x, y, z] };
  }

  var MATCH_TIME = 300, KILL_LIMIT = 25;

  function Room(io, opts) {
    opts = opts || {};
    this.io = io;
    this.players = {};
    this.nextId = 1;
    this.snapT = 0;
    this.rotate = opts.rotate !== false;
    setMap(opts.map || 0);
    this.mapIdx = MAP_INDEX;
    this.mode = opts.mode === 'vida' ? 'vida' : 'um';
    this.grens = [];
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
    p.ry = Math.atan2(s.x, s.z); p.protT = 2; p.gren = 1;
    if (p.bot) { p.lo = cleanLo({ p: [0, 1, 5, 3, 0, 1][Math.floor(Math.random() * 6)], s: 2, k: Math.floor(Math.random() * 3), g: 0 }); }
    p.w = p.lo ? p.lo.p : 0;
  };
  Room.prototype.add = function (name, char, bot, lo) {
    var id = this.nextId++;
    var p = {
      id: id, name: String(name || 'Jogador').slice(0, 16), char: Math.abs(char | 0) % CHARACTERS.length,
      bot: !!bot, x: 0, y: 0, z: 0, ry: 0, rx: 0, a: 0, w: 0, talk: 0, voice: false,
      hp: 100, dead: false, kills: 0, deaths: 0, respawnT: 0, protT: 2,
      vx: 0, vy: 0, vz: 0, onGround: true, lo: cleanLo(lo)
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
    return { id: p.id, name: p.name, char: p.char, bot: p.bot, x: p.x, y: p.y, z: p.z, ry: p.ry, rx: p.rx, a: p.a, w: p.w, hp: p.hp, dead: p.dead, kills: p.kills, deaths: p.deaths, voice: p.voice, lo: p.lo };
  };
  Room.prototype.list = function () { var l = []; for (var k in this.players) l.push(this.pub(this.players[k])); return l; };
  Room.prototype.welcome = function (id) {
    this.io.send(id, { t: 'welcome', id: id, map: this.mapIdx, mode: this.mode, tl: Math.round(this.timeLeft), players: this.list() });
  };
  Room.prototype.summary = function () {
    var l = this.list().sort(function (a, b) { return b.kills - a.kills; });
    return { map: this.mapIdx, mapName: MAPS[this.mapIdx].name, mode: this.mode, modeName: MODES[this.mode], tl: Math.round(this.timeLeft),
      humans: l.filter(function (p) { return !p.bot; }).length,
      players: l.map(function (p) { return [p.name, p.char, p.bot ? 1 : 0, p.kills]; }) };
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
        var ww = m.w | 0; p.w = (ww === p.lo.p || ww === p.lo.s || ww === KNIFE) ? ww : p.lo.p; p.talk = m.k ? 1 : 0;
      }
    } else if (m.t === 'shot') {
      if (p.dead || this.ending > 0) return;
      p.protT = 0;
      this.io.broadcast({ t: 'shot', id: id, o: m.o, e: m.e, w: m.w | 0 });
    } else if (m.t === 'hit') {
      var target = this.players[m.id];
      if (!target || p.dead) return;
      var wi = m.w | 0;
      if (wi !== p.lo.p && wi !== p.lo.s && wi !== KNIFE) return;
      var w = WEAPONS[wi];
      if (wi === KNIFE) { var kx = target.x - p.x, kz = target.z - p.z; if (kx * kx + kz * kz > 3.4 * 3.4) return; }
      var n = Math.max(1, Math.min(w.pellets, m.n | 0 || 1));
      this.damage(p, target, dmgFor(wi, this.mode, n, !!m.head), !!m.head, wi);
    } else if (m.t === 'gren') {
      if (p.dead || this.ending > 0 || !(p.gren > 0) || !m.o || !m.v) return;
      p.gren--; p.protT = 0;
      var o = [+m.o[0] || 0, +m.o[1] || 0, +m.o[2] || 0], v = [+m.v[0] || 0, +m.v[1] || 0, +m.v[2] || 0];
      var sp = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); if (sp > 24) { v = v.map(function (c) { return c / sp * 24; }); }
      if (Math.abs(o[0] - p.x) > 2 || Math.abs(o[2] - p.z) > 2) { o = [p.x, p.y + 1.5, p.z]; }
      var sim = simGrenade(o, v);
      this.grens.push({ t: FUSE, end: sim.end, g: p.lo.g, owner: id });
      this.io.broadcast({ t: 'gren', id: id, o: o, v: v, g: p.lo.g, left: p.gren });
    } else if (m.t === 'chat') {
      var now = Date.now();
      if (now - (p.chatAt || 0) < 900) return;
      p.chatAt = now;
      var text = String(m.text || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 80);
      if (text) this.io.broadcast({ t: 'chat', id: id, name: p.name, text: text });
    } else if (m.t === 'voice') {
      p.voice = !!m.on;
      this.io.broadcast({ t: 'voice', id: id, on: p.voice });
    } else if (m.t === 'rtc') {
      var to = this.players[m.to];
      if (to && !to.bot && m.d) this.io.send(to.id, { t: 'rtc', from: id, d: m.d });
    }
  };
  Room.prototype.damage = function (from, target, dmg, head, wi) {
    if (target.dead || from.dead || target === from || target.protT > 0 || this.ending > 0) return;
    target.hp = Math.max(0, target.hp - dmg);
    this.io.broadcast({ t: 'dmg', id: target.id, by: from.id, hp: target.hp, head: head });
    if (target.hp <= 0) {
      target.dead = true; target.a = 4; target.respawnT = 3.5; target.deaths++;
      from.kills++;
      this.io.broadcast({ t: 'kill', k: from.id, v: target.id, head: head, kn: from.name, vn: target.name, kk: from.kills, w: wi === undefined ? from.w : wi });
      if (from.bot && Math.random() < 0.3) this.io.broadcast({ t: 'chat', id: from.id, name: from.name, text: BOT_CHAT[Math.floor(Math.random() * BOT_CHAT.length)] });
      if (from.kills >= KILL_LIMIT) this.endMatch();
    }
  };
  Room.prototype.endMatch = function () {
    if (this.ending > 0) return;
    this.ending = 7;
    var list = this.list().sort(function (a, b) { return b.kills - a.kills || a.deaths - b.deaths; });
    var next = this.rotate ? (this.mapIdx + 1) % MAPS.length : this.mapIdx;
    this.io.broadcast({ t: 'end', top: list.slice(0, 3).map(function (p) { return [p.name, p.kills, p.char]; }), next: next, nextName: MAPS[next].name });
  };
  Room.prototype.nextMap = function () {
    setMap(this.rotate ? this.mapIdx + 1 : this.mapIdx);
    this.mapIdx = MAP_INDEX; this.grens = [];
    this.timeLeft = MATCH_TIME;
    for (var id in this.players) { var p = this.players[id]; p.kills = 0; p.deaths = 0; this.place(p); if (p.ai) p.ai.target = null; }
    this.io.broadcast({ t: 'map', map: this.mapIdx, tl: MATCH_TIME, players: this.list() });
  };
  Room.prototype.explode = function (gr) {
    var e = gr.end, from = this.players[gr.owner];
    this.io.broadcast({ t: 'boom', x: e[0], y: e[1], z: e[2], g: gr.g, id: gr.owner });
    if (gr.g !== 0 || !from) return;
    var R = 5.5;
    for (var id in this.players) {
      var q = this.players[id];
      if (q.dead || q === from) continue;
      var dx = q.x - e[0], dy = (q.y + 1) - e[1], dz = q.z - e[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > R) continue;
      var dir = [dx / (d || 1), dy / (d || 1), dz / (d || 1)];
      if (rayMap([e[0], e[1] + 0.2, e[2]], dir, d) < d - 0.3) continue;
      var dmg = this.mode === 'vida' ? Math.round(140 * (1 - d / R)) : (d < 4 ? 100 : 0);
      if (dmg > 0) this.damage(from, q, dmg, false, -1);
    }
  };
  Room.prototype.tick = function (dt) {
    for (var gi = this.grens.length - 1; gi >= 0; gi--) {
      var gr = this.grens[gi]; gr.t -= dt;
      if (gr.t <= 0) { this.grens.splice(gi, 1); this.explode(gr); }
    }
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
      if (best && !ai.enemy) ai.shootT = 1.1 + Math.random() * 0.7;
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
        var shotgun = p.w === 3;
        ai.shootT = shotgun ? 1.0 + Math.random() * 0.5 : 0.3 + Math.random() * 0.25;
        p.protT = 0;
        var o = [p.x, p.y + 1.35, p.z];
        var acc = Math.max(0.02, 0.12 - dist * 0.004) * (e.a === 1 || e.a === 2 || e.a === 7 ? 0.5 : 1) * (e.a === 5 || e.a === 6 ? 0.7 : 1);
        if (shotgun) acc = dist < 8 ? 0.22 : 0.02;
        var hit = Math.random() < acc;
        var tx = e.x + (hit ? 0 : (Math.random() - 0.5) * 2.5), ty = e.y + 1.1 + (hit ? 0 : (Math.random() - 0.3) * 1.5), tz = e.z + (hit ? 0 : (Math.random() - 0.5) * 2.5);
        var dd = [tx - o[0], ty - o[1], tz - o[2]], ll = Math.sqrt(dd[0] * dd[0] + dd[1] * dd[1] + dd[2] * dd[2]);
        dd = [dd[0] / ll, dd[1] / ll, dd[2] / ll];
        var tEnd = hit ? ll : rayMap(o, dd, 60);
        this.io.broadcast({ t: 'shot', id: p.id, o: o, e: [o[0] + dd[0] * tEnd, o[1] + dd[1] * tEnd, o[2] + dd[2] * tEnd], w: p.w });
        if (hit) { var hd = Math.random() < 0.15; this.damage(p, e, dmgFor(p.w, this.mode, shotgun ? 4 : 1, hd), hd, p.w); }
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
    CHARACTERS: CHARACTERS, MAPS: MAPS, BOXES: BOXES, SPAWNS: SPAWNS, HALF: HALF, WEAPONS: WEAPONS, PRIMARIES: PRIMARIES, SECONDARIES: SECONDARIES, KNIFE: KNIFE, KNIVES: KNIVES, GRENADES: GRENADES, MODES: MODES, cleanLo: cleanLo, simGrenade: simGrenade, FUSE: FUSE, MATCH_TIME: MATCH_TIME, KILL_LIMIT: KILL_LIMIT,
    GRAVITY: GRAVITY, RADIUS: RADIUS, HEIGHT: HEIGHT, EYE: EYE,
    setMap: setMap, mapIndex: function () { return MAP_INDEX; },
    move: move, groundAt: groundAt, rayMap: rayMap, rayPlayer: rayPlayer, rayBox: rayBox, lerpAngle: lerpAngle,
    Room: Room
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SHARED = api;
})(this);
