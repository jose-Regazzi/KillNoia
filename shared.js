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

  // ---------------- SKINS (roupas) ----------------
  // top/top2 null = cores do próprio personagem; boot null = patinhas de pelúcia
  var SKINS = [
    { id: 0, name: 'CLÁSSICO', desc: 'Moletom do personagem', top: null, top2: null, pants: 0x2a2f3a, boot: null, vest: 0, hat: null },
    { id: 1, name: 'TÁTICO', desc: 'Camuflado com colete e capacete', top: 0x6a7a50, top2: 0x2a3020, pants: 0x5a6a44, boot: 0x3a2a1a, vest: 0x3a4430, hat: 'helmet', hatC: 0x5a6a44, camo: true, glove: true, pads: true },
    { id: 2, name: 'URBANO', desc: 'Preto, boné e óculos escuros', top: 0x2a2c30, top2: 0x45484e, pants: 0x1c1e22, boot: 0x111111, vest: 0x15171a, hat: 'cap', hatC: 0x15171a, glasses: true, glove: true },
    { id: 3, name: 'ÁRTICO', desc: 'Camuflado de neve e gorro', top: 0xe8eef4, top2: 0x9aa6b2, pants: 0xd8dee6, boot: 0x5a6068, vest: 0xb8c2cc, hat: 'beanie', hatC: 0xe8eef4, hatC2: 0x3a8ad8, camo: true, glove: true },
    { id: 4, name: 'DOURADO', desc: 'Jaqueta dourada e boina', top: 0xd8a834, top2: 0x1a1a1a, pants: 0x1a1a1a, boot: 0x2a1a10, vest: 0, hat: 'beret', hatC: 0xc0262b, glasses: true, metal: true }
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
    { name: 'FACA',     type: 'knife',  dmg: 100, head: 1, rate: 0.45, mag: 0,  reload: 0,   spread: 0,     auto: false, pellets: 1, zoom: 70, kick: 0, range: 2.4 },
    { name: 'GRANADA',  type: 'grenade', dmg: 0,  head: 1, rate: 0.9,  mag: 0,  reload: 0,   spread: 0,     auto: false, pellets: 1, zoom: 70, kick: 0 },
    { name: 'ATROPELAMENTO', type: 'ram', dmg: 100, head: 1, rate: 0.5, mag: 0, reload: 0, spread: 0, auto: false, pellets: 1, zoom: 75, kick: 0 },
    { name: 'METRALHADORA DO HELICÓPTERO', type: 'helimg', dmg: 100, head: 1, rate: 0.085, mag: 0, reload: 0, spread: 0.012, auto: true, pellets: 1, zoom: 75, kick: 0 },
    { name: 'MÍSSIL', type: 'missile', dmg: 0, head: 1, rate: 1.4, mag: 0, reload: 0, spread: 0, auto: false, pellets: 1, zoom: 75, kick: 0 },
    { name: 'BAZUCA ANTITANQUE', type: 'launcher', dmg: 0, head: 1, rate: 1.0, mag: 1, reload: 3.2, spread: 0, auto: false, pellets: 1, zoom: 45, kick: 0.09, speed: 55 },
    { name: 'BAZUCA ANTIAÉREA', type: 'launcher', dmg: 0, head: 1, rate: 1.0, mag: 1, reload: 3.6, spread: 0, auto: false, pellets: 1, zoom: 40, kick: 0.08, speed: 70, aa: true },
    { name: 'CANHÃO DO TANQUE', type: 'cannon', dmg: 0, head: 1, rate: 2.6, mag: 0, reload: 0, spread: 0, auto: false, pellets: 1, zoom: 75, kick: 0, speed: 90 }
  ];
  var RAM = 9, HELI_MG = 10, MISSILE = 11, HELI_HP = 1500, BAZ_AT = 12, BAZ_AA = 13, CANNON = 14, LAUNCHERS = [12, 13];
  // blindagem de cada veículo e dano das explosões por tipo de veículo
  var VEH_HP = { car: 800, heli: 1500, tank: 4000, bike: 150, scooter: 120 };
  var VEH_DMG = {   // carro 800, helicóptero 1500, tanque 4000 de blindagem
    12: { car: 450, tank: 1400, heli: 400, bike: 900, scooter: 900 },   // antitanque: carro 2 tiros, tanque 3
    13: { car: 150, tank: 60, heli: 800, bike: 200, scooter: 200 },     // antiaérea: helicóptero 2 tiros
    14: { car: 500, tank: 1000, heli: 900, bike: 900, scooter: 900 },   // canhão
    11: { car: 500, tank: 700, heli: 800, bike: 900, scooter: 900 },    // míssil do helicóptero
    0: { car: 250, tank: 40, heli: 250, bike: 400, scooter: 400 }       // granada
  };
  var GLASS = [0, 1, 4]; // só rifles e sniper atravessam o vidro
  var ARMORED = { car: 1, heli: 1, tank: 1 };
  var VEH_R = { car: [1.6, 0.8], heli: [2.3, 1.6], tank: [2.5, 1.2], bike: [0.8, 0.7], scooter: [0.7, 0.6] };
  // dano no modo BARRA DE VIDA (por bala / chumbo); cabeça x1.6
  var DMG_VIDA = [34, 28, 25, 15, 100, 22, 55, 65, 0, 100, 30, 0, 0, 0, 0];
  var LONGS = [0, 1, 4], MIDS = [5, 3], SECONDARIES = [2, 6], KNIFE = 7, GREN = 8, GREN_PER_LIFE = 2;
  var PRIMARIES = LONGS;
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
      p: LONGS.indexOf(lo.p) >= 0 ? lo.p : 0,
      m: MIDS.indexOf(lo.m) >= 0 ? lo.m : 5,
      s: SECONDARIES.indexOf(lo.s) >= 0 ? lo.s : 2,
      k: Math.max(0, Math.min(2, lo.k | 0)),
      g: Math.max(0, Math.min(2, lo.g | 0)),
      b: LAUNCHERS.indexOf(lo.b) >= 0 ? lo.b : BAZ_AT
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

  // labirinto gerado (sempre igual: semente fixa). Grade N x N de células de 'cell' metros.
  function maze(seed, N, cell, kind, color, h, loops) {
    var r = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    var vis = [], E = [], Sx = [], i, j; // E[i][j]: parede à direita da célula; Sx[i][j]: parede abaixo
    for (i = 0; i < N; i++) { vis.push([]); E.push([]); Sx.push([]); for (j = 0; j < N; j++) { vis[i].push(false); E[i].push(true); Sx[i].push(true); } }
    var st = [[0, 0]]; vis[0][0] = true;
    while (st.length) {
      var c = st[st.length - 1], x = c[0], y = c[1], nb = [];
      if (x > 0 && !vis[x - 1][y]) nb.push([-1, 0]); if (x < N - 1 && !vis[x + 1][y]) nb.push([1, 0]);
      if (y > 0 && !vis[x][y - 1]) nb.push([0, -1]); if (y < N - 1 && !vis[x][y + 1]) nb.push([0, 1]);
      if (!nb.length) { st.pop(); continue; }
      var d = nb[Math.floor(r() * nb.length)], nx = x + d[0], ny = y + d[1];
      if (d[0] === 1) E[x][y] = false; else if (d[0] === -1) E[nx][ny] = false; else if (d[1] === 1) Sx[x][y] = false; else Sx[nx][ny] = false;
      vis[nx][ny] = true; st.push([nx, ny]);
    }
    for (i = 0; i < N; i++) for (j = 0; j < N; j++) { if (r() < loops) E[i][j] = false; if (r() < loops) Sx[i][j] = false; }
    // praça aberta no centro
    var m0 = Math.floor(N / 2) - 1;
    for (i = m0; i <= m0 + 1; i++) for (j = m0; j <= m0 + 1; j++) { if (i < m0 + 1) E[i][j] = false; if (j < m0 + 1) Sx[i][j] = false; }
    var b = [], H0 = N * cell / 2, t = 0.9;
    for (i = 0; i < N; i++) for (j = 0; j < N; j++) {
      var cx = -H0 + (i + 0.5) * cell, cz = -H0 + (j + 0.5) * cell;
      if (E[i][j] && i < N - 1) b.push([cx + cell / 2, cz, t, h, cell + t, color, 0, kind]);
      if (Sx[i][j] && j < N - 1) b.push([cx, cz + cell / 2, cell + t, h, t, color, 0, kind]);
    }
    return b;
  }
  function mazeSpawns(N, cell) {
    var out = [], H0 = N * cell / 2, pick = [[0, 0], [N - 1, N - 1], [0, N - 1], [N - 1, 0], [Math.floor(N / 2), 0], [Math.floor(N / 2), N - 1], [0, Math.floor(N / 2)], [N - 1, Math.floor(N / 2)], [2, 2], [N - 3, N - 3], [2, N - 3], [N - 3, 2]];
    pick.forEach(function (c) { out.push([-H0 + (c[0] + 0.5) * cell, -H0 + (c[1] + 0.5) * cell]); });
    return out;
  }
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
          [0, HALF + 0.5, 2 * HALF + 2, 4, 1, 0x8a9099, 0, 'grid'], [-HALF - 0.5, 0, 1, 6, 2 * HALF + 2, 0xe9e9e4, 0, 'wall'], [HALF + 0.5, 0, 1, 4, 2 * HALF + 2, 0x8a9099, 0, 'grid'],
          [0, -HALF - 0.5, 2 * HALF + 2, 4, 1, 0x8a9099, 0, 'grid']
        ];
        // arquibancada na lateral (lado esquerdo), ao longo de todo o pátio
        for (var i = 0; i < 5; i++) b.push([-29.4 + i * 1.2, 0, 1.2, 2.5 - i * 0.5, 60, 0xeeeeea, 0, 'bleacher']);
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
        b = b.filter(function (x) { return !(x[0] < -22.5 && x[7] === 'case'); });
        return b;
      })(),
      spawns: [[26, 26], [-21, 26], [26, -26], [-21, -26], [26, 4], [-21, -4], [10, 27], [-10, 27], [10, -26], [-10, -26]]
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
    },
    {
      id: 'avenida', name: 'AV. NOSSA SENHORA DA PENHA', half: [22, 85],
      boxes: (function () {
        var b = [
          [-22.5, 0, 1, 6, 172, 0xe8e0d0, 0, 'buildings'], [22.5, 0, 1, 4, 172, 0xd8d0c0, 0, 'mural'],
          [0, -85.5, 46, 4, 1, 0xd9d6cf, 0, 'roadblock'], [0, 85.5, 46, 4, 1, 0xd9d6cf, 0, 'roadblock'],
          [-20, 0, 4, 0.15, 170, 0xb9b4aa, 0, 'curb'], [21, 0, 2, 0.15, 170, 0xb9b4aa, 0, 'curb'],
          [0, -64, 2.6, 0.35, 40, 0xa8a49a, 0, 'median'], [0, -20, 2.6, 0.35, 32, 0xa8a49a, 0, 'median'], [0, 20, 2.6, 0.35, 32, 0xa8a49a, 0, 'median'], [0, 64, 2.6, 0.35, 40, 0xa8a49a, 0, 'median'],
          [-15.8, -50, 2.6, 3.2, 7, 0xf2f2f2, 0, 'truck'], [-15.8, 34, 2.6, 3.2, 7, 0xd8e2ea, 0, 'truck'],
          [-20.6, 10, 1.4, 2.6, 5, 0x6a7078, 0, 'busstop'], [-20.6, -66, 1.4, 2.6, 5, 0x6a7078, 0, 'busstop'],
          [-20, 50, 2.4, 2.6, 2.4, 0x2f6a4a, 0, 'newsstand'],
          [21, -40, 1.2, 1.3, 2.0, 0x2f5a3a, 0, 'dumpster'], [21, 44, 1.2, 1.3, 2.0, 0x2f5a3a, 0, 'dumpster'],
          [8, 30, 1.9, 1.5, 4.4, 0x6a6a70, 0, 'car'], [-9, -24, 1.9, 1.5, 4.4, 0x8a2a2a, 0, 'car'], [11, -44, 1.9, 1.5, 4.4, 0xdddddd, 0, 'car'], [-7, 58, 1.9, 1.5, 4.4, 0x2a3a5a, 0, 'car'],
          [5, -8, 3.2, 1.1, 0.7, 0xd9d6cf, 0, 'jersey'], [-6, 6, 3.2, 1.1, 0.7, 0xd9d6cf, 0, 'jersey'], [12, 72, 3.2, 1.1, 0.7, 0xd9d6cf, 0, 'jersey'], [-12, -76, 3.2, 1.1, 0.7, 0xd9d6cf, 0, 'jersey'],
          [-19, -30, 1.0, 1.1, 1.9, 0xc0262b, 0, 'moto'], [-19, -27, 1.0, 1.1, 1.9, 0x222222, 0, 'moto'], [-19, 62, 1.0, 1.1, 1.9, 0x1f4fae, 0, 'moto']
        ];
        var cc = [0xdddddd, 0x9a2a2a, 0x2a2a2a, 0xc8ccd2, 0x2a4a7a, 0xf2f2f2, 0x5a5a60];
        [-76, -70, -58, -30, -24, -12, 6, 14, 26, 38, 52, 60, 72].forEach(function (z, i) { b.push([17.5, z, 4.4, 1.5, 1.9, cc[i % cc.length], 0, 'car']); });
        [-66, -34, -8, 22, 48, 70].forEach(function (z, i) { b.push([-16.2, z, 1.9, 1.5, 4.4, cc[(i + 3) % cc.length], 0, 'car']); });
        for (var z = -80; z <= 80; z += 16) { if (Math.abs(z % 40) === 0 && z !== 0 && Math.abs(z) !== 80) continue; b.push([0, z, 0.35, 9, 0.35, 0xb8bcc2, 0.35, 'streetlamp']); }
        [-76, -68, -56, -28, -12, 12, 28, 52, 60, 76].forEach(function (z) { b.push([0, z, 0.5, 6.5, 0.5, 0x7a5a3a, 0.35, 'palm']); });
        for (var t = -78; t <= 78; t += 19.5) b.push([21.2, t, 0.6, 3.2, 0.6, 0x6a4a30, 0, 'trunk']);
        return b;
      })(),
      spawns: [[-20, -75], [-20, -45], [-20, -15], [-20, 15], [-20, 45], [-20, 75], [9, -70], [9, -35], [9, 0], [9, 35], [9, 70], [-10, -5], [-10, 40]],
      vehicles: [
        { type: 'car', x: -11, z: -60, ry: 0, color: 0xc0262b }, { type: 'car', x: 9, z: 52, ry: Math.PI, color: 0x2a4a8a }, { type: 'car', x: -11, z: 14, ry: 0, color: 0xeeeeee },
        { type: 'heli', x: 9, z: -14, ry: Math.PI / 2 }, { type: 'heli', x: -10, z: 74, ry: 0 },
        { type: 'bike', x: -19.2, z: -18, ry: 0 }, { type: 'bike', x: 20.6, z: 30, ry: Math.PI }, { type: 'scooter', x: -19.2, z: 38, ry: 0 }, { type: 'scooter', x: 20.6, z: -62, ry: Math.PI },
        { type: 'tank', x: -9, z: 42, ry: Math.PI }, { type: 'tank', x: 6, z: -38, ry: 0 }
      ]
    },
    {
      id: 'natal', name: 'VILA DE NATAL',
      boxes: walls('snowwall', 0xf2f6ff, 3.2).concat([
        [0, 0, 3.4, 1.2, 3.4, 0x2f6a3a, 0, 'xtree'],
        [0, -21, 2.2, 1.4, 4, 0xc0262b, 0, 'sleigh'], [0, -25.5, 1.2, 1.6, 3.2, 0x8a5a3a, 0, 'reindeer'],
        [12, 0, 1.4, 2.2, 1.4, 0xffffff, 0, 'snowman'], [-12, 0, 1.4, 2.2, 1.4, 0xffffff, 0, 'snowman'], [0, 13, 1.4, 2.2, 1.4, 0xffffff, 0, 'snowman'],
        [24, 0, 3, 2.6, 2.2, 0xc0262b, 0, 'stall'], [-24, 0, 3, 2.6, 2.2, 0x2f7a4a, 0, 'stall'], [0, 25, 2.2, 2.6, 3, 0xd8a020, 0, 'stall']
      ]).concat(mirror4([
        [16, 16, 7, 3.4, 5, 0x8a5a3a, 0, 'cabin'],
        [6, 5, 1.4, 1.2, 1.4, 0xc0262b, 0, 'gift2'], [4.5, 8, 1.0, 0.9, 1.0, 0x2f7a4a, 0, 'gift2'], [8.5, 9, 1.2, 1.0, 1.2, 0xd8a020, 0, 'gift2'],
        [9, 15, 0.3, 3, 0.3, 0xffffff, 0, 'cane'], [15, 9, 0.3, 3, 0.3, 0xffffff, 0, 'cane'],
        [6, 18, 0.3, 4, 0.3, 0x2a2d33, 0, 'xlamp'], [20, 6, 0.3, 4, 0.3, 0x2a2d33, 0, 'xlamp'],
        [26, 12, 2.2, 1.4, 2.2, 0xe8eef8, 0, 'snowpile']
      ])),
      spawns: [[26, 26], [-26, -26], [26, -26], [-26, 26], [26, 5], [-26, -5], [5, 27], [-5, -27], [11, -3], [-11, 3]]
    },
    {
      id: 'labirinto', name: 'LABIRINTO VERDE',
      boxes: walls('hedge', 0x3f7a2c, 3.6).concat(maze(4242, 10, 6, 'hedge', 0x3f7a2c, 3.4, 0.12)).concat([
        [0, 0, 1.6, 1.2, 1.6, 0xd8d2c4, 0, 'fountain'],
        [-15, 9, 1.2, 0.9, 1.2, 0x9a8a70, 0, 'urn'], [15, -9, 1.2, 0.9, 1.2, 0x9a8a70, 0, 'urn'], [9, 21, 1.2, 0.9, 1.2, 0x9a8a70, 0, 'urn'], [-21, -15, 1.2, 0.9, 1.2, 0x9a8a70, 0, 'urn']
      ]),
      spawns: mazeSpawns(10, 6)
    },
    {
      id: 'bunker', name: 'BUNKER SUBTERRÂNEO',
      boxes: walls('bunkwall', 0x6a6a66, 4.2).concat(maze(9091, 10, 6, 'bunkwall', 0x7a7872, 4.0, 0.18)).concat([
        [-9, -3, 1.4, 1.1, 1.4, 0x5a4a30, 0, 'crate'], [3, 9, 1.4, 1.1, 1.4, 0x5a4a30, 0, 'crate'], [21, 15, 1.4, 1.1, 1.4, 0x5a4a30, 0, 'crate'], [-21, -21, 1.4, 1.1, 1.4, 0x5a4a30, 0, 'crate'],
        [15, -21, 1.2, 1.3, 1.2, 0x3a4a3a, 0, 'barrel'], [-15, 21, 1.2, 1.3, 1.2, 0x3a4a3a, 0, 'barrel'], [-3, -15, 1.2, 1.3, 1.2, 0x3a4a3a, 0, 'barrel']
      ]),
      spawns: mazeSpawns(10, 6)
    }
  ];

  var BOXES = [], SPAWNS = [], MAP = null, MAP_INDEX = 0, HX = HALF, HZ = HALF;
  // tanques de guerra nos mapas abertos onde cabem
  (function () {
    function addV(id, list) { var m = MAPS.filter(function (x) { return x.id === id; })[0]; if (m) m.vehicles = (m.vehicles || []).concat(list); }
    addV('castelao', [{ type: 'tank', x: 0, z: -15, ry: 0 }, { type: 'tank', x: 0, z: 15, ry: Math.PI }]);
    addV('floresta', [{ type: 'tank', x: -15, z: -3, ry: Math.PI / 2 }, { type: 'tank', x: 18, z: 0, ry: -Math.PI / 2 }]);
  })();
  function setMap(i) {
    MAP_INDEX = ((i | 0) % MAPS.length + MAPS.length) % MAPS.length;
    MAP = MAPS[MAP_INDEX];
    HX = MAP.half ? MAP.half[0] : HALF; HZ = MAP.half ? MAP.half[1] : HALF;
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
  // colisão de veículo: círculo de raio r, ocupando de y0 a y0+h
  function vehBlocked(x, z, y0, h, r) {
    if (x < -HX + r || x > HX - r || z < -HZ + r || z > HZ - r) return true;
    for (var i = 0; i < BOXES.length; i++) {
      var b = BOXES[i];
      if (b.max[1] > y0 + 0.4 && b.min[1] < y0 + h && circleBox(x, z, r, b)) return true;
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
  function raySphere(o, d, c, r) {
    var ox = o[0] - c[0], oy = o[1] - c[1], oz = o[2] - c[2], b = ox * d[0] + oy * d[1] + oz * d[2], cc = ox * ox + oy * oy + oz * oz - r * r, disc = b * b - cc;
    if (disc < 0) return Infinity; var t = -b - Math.sqrt(disc); return t > 0 ? t : (cc < 0 ? 0 : Infinity);
  }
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
      nx = Math.max(-HX + 0.2, Math.min(HX - 0.2, nx)); nz = Math.max(-HZ + 0.2, Math.min(HZ - 0.2, nz));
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
    this.resetVehicles();
    this.timeLeft = MATCH_TIME;
    this.ending = 0;
  }
  Room.prototype.resetVehicles = function () {
    this.veh = (MAP.vehicles || []).map(function (v, i) { return { id: i + 1, type: v.type, color: v.color || 0, x: v.x, y: 0, z: v.z, ry: v.ry || 0, rx: 0, driver: 0, sx: v.x, sz: v.z, sry: v.ry || 0, hp: VEH_HP[v.type] || 500 }; });
  };
  Room.prototype.vehOf = function (p) { var r = null; this.veh.forEach(function (v) { if (v.driver === p.id) r = v; }); return r; };
  Room.prototype.freeVeh = function (p) {
    var v = this.vehOf(p); if (!v) return;
    v.driver = 0; v.y = groundAt(v.x, v.z, v.y + 50); v.rx = 0;
    this.io.broadcast({ t: 'veh', id: v.id, driver: 0, x: v.x, y: v.y, z: v.z, ry: v.ry });
  };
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
    p.ry = Math.atan2(s.x, s.z); p.protT = 2; p.gren = GREN_PER_LIFE;
    if (p.bot) { p.lo = cleanLo({ p: [0, 1, 0, 1, 4][Math.floor(Math.random() * 5)], m: MIDS[Math.floor(Math.random() * 2)], s: 2, k: Math.floor(Math.random() * 3), g: 0, b: LAUNCHERS[Math.floor(Math.random() * 2)] }); }
    p.w = p.lo ? (p.bot && Math.random() < 0.4 ? p.lo.m : p.lo.p) : 0;
  };
  Room.prototype.add = function (name, char, bot, lo, skin) {
    var id = this.nextId++;
    var p = {
      id: id, name: String(name || 'Jogador').slice(0, 16), char: Math.abs(char | 0) % CHARACTERS.length,
      bot: !!bot, x: 0, y: 0, z: 0, ry: 0, rx: 0, a: 0, w: 0, talk: 0, voice: false,
      hp: 100, dead: false, kills: 0, deaths: 0, respawnT: 0, protT: 2,
      vx: 0, vy: 0, vz: 0, onGround: true, lo: cleanLo(lo), skin: bot ? Math.floor(Math.random() * SKINS.length) : Math.abs(skin | 0) % SKINS.length
    };
    this.place(p);
    if (bot) p.ai = { target: null, shootT: 1, thinkT: 0, enemy: null, strafe: 1, strafeT: 0, wantDance: 0 };
    this.players[id] = p;
    this.io.broadcast({ t: 'join', p: this.pub(p) });
    return p;
  };
  Room.prototype.remove = function (id) {
    if (!this.players[id]) return;
    this.freeVeh(this.players[id]);
    delete this.players[id];
    this.io.broadcast({ t: 'leave', id: id });
  };
  Room.prototype.pub = function (p) {
    return { id: p.id, name: p.name, char: p.char, bot: p.bot, x: p.x, y: p.y, z: p.z, ry: p.ry, rx: p.rx, a: p.a, w: p.w, hp: p.hp, dead: p.dead, kills: p.kills, deaths: p.deaths, voice: p.voice, lo: p.lo, skin: p.skin | 0 };
  };
  Room.prototype.list = function () { var l = []; for (var k in this.players) l.push(this.pub(this.players[k])); return l; };
  Room.prototype.welcome = function (id) {
    this.io.send(id, { t: 'welcome', id: id, map: this.mapIdx, mode: this.mode, tl: Math.round(this.timeLeft), players: this.list(), veh: this.veh });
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
        p.x = Math.max(-HX, Math.min(HX, m.x));
        p.y = Math.max(0, Math.min(this.vehOf(p) ? 62 : 20, +m.y || 0));
        p.z = Math.max(-HZ, Math.min(HZ, +m.z || 0));
        p.ry = +m.ry || 0; p.rx = +m.rx || 0; p.a = m.a | 0;
        var ww = m.w | 0; p.w = (ww === p.lo.p || ww === p.lo.m || ww === p.lo.s || ww === KNIFE || ww === GREN || ww === p.lo.b) ? ww : p.lo.p; p.talk = m.k ? 1 : 0;
        var mv = this.vehOf(p);
        if (mv && m.v && m.v.length === 5) {
          mv.x = Math.max(-HX, Math.min(HX, +m.v[0] || 0)); mv.y = Math.max(0, Math.min(60, +m.v[1] || 0)); mv.z = Math.max(-HZ, Math.min(HZ, +m.v[2] || 0));
          mv.ry = +m.v[3] || 0; mv.rx = +m.v[4] || 0;
        }
      }
    } else if (m.t === 'shot') {
      if (p.dead || this.ending > 0) return;
      p.protT = 0;
      this.io.broadcast({ t: 'shot', id: id, o: m.o, e: m.e, w: m.w | 0 });
    } else if (m.t === 'hit') {
      var target = this.players[m.id];
      if (!target || p.dead) return;
      var wi = m.w | 0, pv = this.vehOf(p);
      if (wi === RAM) { if (!pv || pv.type === 'heli') return; var rx2 = target.x - pv.x, rz2 = target.z - pv.z; if (rx2 * rx2 + rz2 * rz2 > 4.5 * 4.5) return; }
      else if (wi === HELI_MG) { if (!pv || pv.type !== 'heli') return; }
      else if (wi !== p.lo.p && wi !== p.lo.m && wi !== p.lo.s && wi !== KNIFE) return;
      var w = WEAPONS[wi];
      if (wi === KNIFE) { var kx = target.x - p.x, kz = target.z - p.z; if (kx * kx + kz * kz > 3.4 * 3.4) return; }
      var n = Math.max(1, Math.min(w.pellets, m.n | 0 || 1));
      this.damage(p, target, dmgFor(wi, this.mode, n, !!m.head), !!m.head, wi);
    } else if (m.t === 'enter') {
      var ev = this.veh.filter(function (v) { return v.id === (m.v | 0); })[0];
      if (!ev || ev.driver || p.dead || this.vehOf(p)) return;
      var ex = ev.x - p.x, ez = ev.z - p.z; if (ex * ex + ez * ez > 5 * 5) return;
      ev.driver = id;
      this.io.broadcast({ t: 'veh', id: ev.id, driver: id, x: ev.x, y: ev.y, z: ev.z, ry: ev.ry });
    } else if (m.t === 'exit') {
      this.freeVeh(p);
    } else if (m.t === 'missile') {
      var hv = this.vehOf(p), now2 = Date.now();
      if (!hv || hv.type !== 'heli' || p.dead || this.ending > 0 || now2 - (p.misAt || 0) < 1200 || !m.o || !m.d) return;
      p.misAt = now2;
      var mo = [+m.o[0] || 0, +m.o[1] || 0, +m.o[2] || 0], md = [+m.d[0] || 0, +m.d[1] || 0, +m.d[2] || 0], ml = Math.sqrt(md[0] * md[0] + md[1] * md[1] + md[2] * md[2]) || 1;
      md = [md[0] / ml, md[1] / ml, md[2] / ml];
      var tHit = rayMap(mo, md, 220);
      for (var qid in this.players) { var qq = this.players[qid]; if (qq === p || qq.dead) continue; var rr = rayPlayer(mo, md, qq); if (rr.t < tHit) tHit = rr.t; }
      var me2 = [mo[0] + md[0] * tHit, Math.max(0.1, mo[1] + md[1] * tHit), mo[2] + md[2] * tHit];
      var mhv = 0; this.veh.forEach(function (v) { if (v.driver === id) return; var r0 = VEH_R[v.type] || [1.5, 1], t0 = raySphere(mo, md, [v.x, v.y + r0[1], v.z], r0[0]); if (t0 < tHit) { tHit = t0; mhv = v.id; } });
      me2 = [mo[0] + md[0] * tHit, Math.max(0.1, mo[1] + md[1] * tHit), mo[2] + md[2] * tHit];
      this.grens.push({ t: tHit / 70, end: me2, g: 0, owner: id, rk: MISSILE, hv: mhv });
      this.io.broadcast({ t: 'missile', id: id, o: mo, e: me2, dt: tHit / 70 });
    } else if (m.t === 'rocket') {
      var wr = m.w | 0, rv = this.vehOf(p), now3 = Date.now();
      if (p.dead || this.ending > 0 || !m.o || !m.d) return;
      if (wr === CANNON) { if (!rv || rv.type !== 'tank' || now3 - (p.canAt || 0) < 2400) return; p.canAt = now3; }
      else if (wr === p.lo.b) { if (rv || now3 - (p.rkAt || 0) < 2800) return; p.rkAt = now3; }
      else return;
      p.protT = 0;
      var ro = [+m.o[0] || 0, +m.o[1] || 0, +m.o[2] || 0], rd = [+m.d[0] || 0, +m.d[1] || 0, +m.d[2] || 0], rl = Math.sqrt(rd[0] * rd[0] + rd[1] * rd[1] + rd[2] * rd[2]) || 1;
      rd = [rd[0] / rl, rd[1] / rl, rd[2] / rl];
      if (Math.abs(ro[0] - p.x) > 6 || Math.abs(ro[2] - p.z) > 6) ro = [p.x, p.y + 1.5, p.z];
      var spd = WEAPONS[wr].speed, tH = rayMap(ro, rd, 240), hvId = 0, tvv = null;
      if (wr === BAZ_AA && m.tv) { var cand = this.veh.filter(function (v) { return v.id === (m.tv | 0) && v.type === 'heli'; })[0]; if (cand) { var ax = cand.x - ro[0], ay = cand.y + 1.6 - ro[1], az = cand.z - ro[2], ad = Math.sqrt(ax * ax + ay * ay + az * az); if (ad < 240 && (ax * rd[0] + ay * rd[1] + az * rd[2]) / ad > 0.9) tvv = cand; } }
      var rend;
      if (tvv) { var dd2 = Math.sqrt(Math.pow(tvv.x - ro[0], 2) + Math.pow(tvv.y + 1.6 - ro[1], 2) + Math.pow(tvv.z - ro[2], 2)); rend = [tvv.x, tvv.y + 1.6, tvv.z]; hvId = tvv.id; tH = dd2; }
      else {
        var me3 = this;
        this.veh.forEach(function (v) { if (rv && v === rv) return; var r0 = VEH_R[v.type] || [1.5, 1], t0 = raySphere(ro, rd, [v.x, v.y + r0[1], v.z], r0[0]); if (t0 < tH) { tH = t0; hvId = v.id; } });
        for (var pid in this.players) { var pq = this.players[pid]; if (pq === p || pq.dead) continue; var rq = rayPlayer(ro, rd, pq); if (rq.t < tH) { tH = rq.t; hvId = 0; } }
        rend = [ro[0] + rd[0] * tH, Math.max(0.1, ro[1] + rd[1] * tH), ro[2] + rd[2] * tH];
      }
      this.grens.push({ t: tH / spd, end: rend, g: 0, owner: id, rk: wr, hv: hvId });
      this.io.broadcast({ t: 'rocket', id: id, w: wr, o: ro, e: rend, dt: tH / spd, tv: tvv ? tvv.id : 0 });
    } else if (m.t === 'vhit') {
      var vt = this.veh.filter(function (v) { return v.id === (m.v | 0); })[0], wv = m.w | 0;
      if (!vt || p.dead || vt.driver === id) return;
      if (wv !== p.lo.p && wv !== p.lo.m && wv !== p.lo.s && wv !== HELI_MG) return;
      if (wv === HELI_MG) { var pv2 = this.vehOf(p); if (!pv2 || pv2.type !== 'heli') return; }
      var n2 = Math.max(1, Math.min(WEAPONS[wv].pellets, m.n | 0 || 1));
      this.damageVeh(p, vt, vt.type === 'tank' ? 0 : Math.round((DMG_VIDA[wv] || 20) * 0.6 * n2));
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
    // dentro de carro/helicóptero/tanque: só rifle e sniper atravessam o vidro (tanque: nada passa)
    var hv = this.vehOf(target);
    if (hv && ARMORED[hv.type] && !(wi === '_kill')) {
      if (wi === -1) return; // explosões atingem o veículo (tratado em explode)
      if (hv.type === 'tank' || GLASS.indexOf(wi) < 0) { this.damageVeh(from, hv, hv.type === 'tank' ? 0 : Math.round((DMG_VIDA[wi] || 20) * 0.6)); return; }
    }
    if (wi === '_kill') wi = -1;
    target.hp = Math.max(0, target.hp - dmg);
    this.io.broadcast({ t: 'dmg', id: target.id, by: from.id, hp: target.hp, head: head });
    if (target.hp <= 0) {
      target.dead = true; target.a = 4; target.respawnT = 3.5; target.deaths++;
      this.freeVeh(target);
      from.kills++;
      this.io.broadcast({ t: 'kill', k: from.id, v: target.id, head: head, kn: from.name, vn: target.name, kk: from.kills, w: wi === undefined ? from.w : wi });
      if (from.bot && Math.random() < 0.3) this.io.broadcast({ t: 'chat', id: from.id, name: from.name, text: BOT_CHAT[Math.floor(Math.random() * BOT_CHAT.length)] });
      if (from.kills >= KILL_LIMIT) this.endMatch();
    }
  };
  Room.prototype.damageVeh = function (from, v, amount) {
    if (!(amount > 0) || this.ending > 0) return;
    v.hp = Math.max(0, (v.hp === undefined ? VEH_HP[v.type] : v.hp) - amount);
    this.io.broadcast({ t: 'vhp', id: v.id, hp: v.hp, by: from ? from.id : 0 });
    if (v.hp > 0) return;
    this.io.broadcast({ t: 'boom', x: v.x, y: v.y + 1, z: v.z, g: 0, id: from ? from.id : 0, big: 1 });
    var drv = v.driver && this.players[v.driver];
    if (drv) this.freeVeh(drv);
    v.x = v.sx; v.z = v.sz; v.y = 0; v.ry = v.sry; v.rx = 0; v.tr = 0; v.hp = VEH_HP[v.type];
    this.io.broadcast({ t: 'veh', id: v.id, driver: 0, x: v.x, y: v.y, z: v.z, ry: v.ry });
    this.io.broadcast({ t: 'vhp', id: v.id, hp: v.hp });
    if (drv && from && drv !== from && !drv.dead) this.damage(from, drv, 999, false, '_kill');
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
    this.mapIdx = MAP_INDEX; this.grens = []; this.resetVehicles();
    this.timeLeft = MATCH_TIME;
    for (var id in this.players) { var p = this.players[id]; p.kills = 0; p.deaths = 0; this.place(p); if (p.ai) p.ai.target = null; }
    this.io.broadcast({ t: 'map', map: this.mapIdx, tl: MATCH_TIME, players: this.list() });
  };
  var GREN_R = 9;
  Room.prototype.explode = function (gr) {
    var e = gr.end, from = this.players[gr.owner];
    this.io.broadcast({ t: 'boom', x: e[0], y: e[1], z: e[2], g: gr.g, id: gr.owner });
    if (gr.g !== 0 || !from) return;
    var R = gr.rk === CANNON ? 6 : gr.rk ? 4.5 : GREN_R, self = this, tbl = VEH_DMG[gr.rk || 0] || VEH_DMG[0];
    this.veh.forEach(function (v) {
      var r0 = VEH_R[v.type] || [1.5, 1], dx = v.x - e[0], dy = v.y + r0[1] - e[1], dz = v.z - e[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (gr.hv === v.id) d = 0;
      if (d > R + r0[0]) return;
      var k = d <= r0[0] + 0.5 ? 1 : Math.max(0, 1 - (d - r0[0]) / R) * 0.6;
      self.damageVeh(from, v, Math.round((tbl[v.type] || 300) * k));
    });
    for (var id in this.players) {
      var q = this.players[id];
      if (q.dead || q === from) continue;
      var qv = this.vehOf(q); if (qv && ARMORED[qv.type]) continue;
      var dx = q.x - e[0], dy = (q.y + 1) - e[1], dz = q.z - e[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > R) continue;
      var dir = [dx / (d || 1), dy / (d || 1), dz / (d || 1)];
      if (rayMap([e[0], e[1] + 0.2, e[2]], dir, d) < d - 0.3) continue;
      var dmg = !gr.rk ? 200 : this.mode === 'vida' ? Math.round(140 * (1 - d / R)) : (d < 4 ? 100 : 0); // granada mata de primeira em todo o raio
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
      var vs = this.veh.map(function (v) { return [v.id, +v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2), +v.ry.toFixed(3), +v.rx.toFixed(3), v.driver]; });
      this.io.broadcast({ t: 'snap', ps: ps, tl: Math.ceil(this.timeLeft), vs: vs });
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
  function randTarget() { return [(Math.random() * 2 - 1) * (HX - 3), (Math.random() * 2 - 1) * (HZ - 3)]; }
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
    CHARACTERS: CHARACTERS, SKINS: SKINS, MAPS: MAPS, BOXES: BOXES, SPAWNS: SPAWNS, HALF: HALF, WEAPONS: WEAPONS, PRIMARIES: PRIMARIES, LONGS: LONGS, MIDS: MIDS, SECONDARIES: SECONDARIES, KNIFE: KNIFE, GREN: GREN, GREN_PER_LIFE: GREN_PER_LIFE, KNIVES: KNIVES, GRENADES: GRENADES, MODES: MODES, cleanLo: cleanLo, simGrenade: simGrenade, FUSE: FUSE, MATCH_TIME: MATCH_TIME, KILL_LIMIT: KILL_LIMIT,
    GRAVITY: GRAVITY, RADIUS: RADIUS, HEIGHT: HEIGHT, EYE: EYE,
    setMap: setMap, mapIndex: function () { return MAP_INDEX; }, bounds: function () { return [HX, HZ]; }, vehBlocked: vehBlocked, HELI_HP: HELI_HP, VEH_HP: VEH_HP, VEH_R: VEH_R, GLASS: GLASS, ARMORED: ARMORED, BAZ_AT: BAZ_AT, BAZ_AA: BAZ_AA, CANNON: CANNON, LAUNCHERS: LAUNCHERS, raySphere: raySphere, RAM: RAM, HELI_MG: HELI_MG, MISSILE: MISSILE,
    move: move, groundAt: groundAt, rayMap: rayMap, rayPlayer: rayPlayer, rayBox: rayBox, lerpAngle: lerpAngle,
    Room: Room
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SHARED = api;
})(this);
