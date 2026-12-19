// maps.js — visual dos 4 cenários (o desenho de colisão vem do shared.js).
(function () {
  'use strict';
  var T = THREE, S = window.SHARED;
  var BOX = new T.BoxGeometry(1, 1, 1), CYL = new T.CylinderGeometry(1, 1, 1, 28), CONE = new T.ConeGeometry(1, 1, 28), SPH = new T.SphereGeometry(1, 32, 20);
  var matCache = {};
  function lam(color, extra) {
    var key = color + JSON.stringify(extra || {});
    if (!matCache[key]) {
      var o = Object.assign({ color: color, roughness: 0.72, metalness: 0.0, envMapIntensity: 0.6 }, extra || {});
      matCache[key] = new T.MeshStandardMaterial(o);
    }
    return matCache[key];
  }
  function basic(color) { return lam(color, { emissive: color, emissiveIntensity: 1 }); }
  function canvasTex(w, h, draw, rx, ry) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); t.anisotropy = 4; t.encoding = T.sRGBEncoding;
    return t;
  }
  var texCache = {};
  function T2(key, draw, w, h) { // textura base (desenhada uma vez)
    if (!texCache[key]) { var c = document.createElement('canvas'); c.width = w || 256; c.height = h || 256; draw(c.getContext('2d'), c.width, c.height); texCache[key] = c; }
    return texCache[key];
  }
  var tmatCache = {};
  function tmat(key, color, rx, ry, extra) { // material com textura repetida
    var k = key + color + '_' + rx.toFixed(1) + '_' + ry.toFixed(1);
    if (!tmatCache[k]) {
      var t = new T.CanvasTexture(TEX[key]()); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; t.encoding = T.sRGBEncoding;
      tmatCache[k] = new T.MeshStandardMaterial(Object.assign({ color: color, map: t, roughness: 0.85, metalness: 0 }, extra || {}));
    }
    return tmatCache[k];
  }
  var TEX = {
    stone: function () { return T2('stone', function (g, w, h) { // pedras em losango (revestimento)
      var r = rnd(31); g.fillStyle = '#6f6656'; g.fillRect(0, 0, w, h);
      for (var y = -1; y < 9; y++) for (var x = -1; x < 9; x++) {
        var cx = x * 32 + (y % 2) * 16, cy = y * 32, v = 150 + r() * 50 | 0;
        g.fillStyle = 'rgb(' + v + ',' + (v - 8) + ',' + (v - 26) + ')';
        g.beginPath(); g.moveTo(cx, cy - 15); g.lineTo(cx + 15, cy); g.lineTo(cx, cy + 15); g.lineTo(cx - 15, cy); g.closePath(); g.fill();
      }
    }); },
    plaster: function () { return T2('plaster', function (g, w, h) { var r = rnd(4); g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (var i = 0; i < 2500; i++) { g.fillStyle = 'rgba(0,0,0,' + r() * 0.05 + ')'; g.fillRect(r() * w, r() * h, 2, 2); } }); },
    concrete: function () { return T2('concrete', function (g, w, h) { var r = rnd(8); g.fillStyle = '#b8b6b0'; g.fillRect(0, 0, w, h); for (var i = 0; i < 4000; i++) { var v = r(); g.fillStyle = v < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } g.strokeStyle = 'rgba(0,0,0,0.12)'; g.strokeRect(0, 0, w, h); }); },
    tile: function () { return T2('tile', function (g, w, h) { g.fillStyle = '#d8cbb4'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,70,50,0.35)'; g.lineWidth = 2; for (var i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }); },
    wood: function () { return T2('wood', function (g, w, h) { var r = rnd(12); g.fillStyle = '#8a5a34'; g.fillRect(0, 0, w, h); for (var i = 0; i < 60; i++) { g.strokeStyle = 'rgba(40,20,5,' + (0.1 + r() * 0.2) + ')'; g.beginPath(); var y = r() * h; g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 8); g.stroke(); } }); },
    windows: function () { return T2('windows', function (g, w, h) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) { g.fillStyle = (x + y) % 3 ? '#4a6a88' : '#7a9ab8'; g.fillRect(x * 64 + 14, y * 64 + 12, 36, 40); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x * 64 + 14, y * 64 + 30, 36, 3); } }); },
    wire: function () { return T2('wire', function (g, w, h) { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(200,205,210,0.9)'; g.lineWidth = 2; for (var i = -8; i < 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + h, h); g.moveTo(i * 32 + h, 0); g.lineTo(i * 32, h); g.stroke(); } }, 128, 128); },
    stripes: function () { return T2('stripes', function (g, w, h) { for (var i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#000000'; g.fillRect(i * 32, 0, 32, h); } }); }
  };
  function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function Builder(group) { this.g = group; this.anim = []; }
  Builder.prototype.add = function (geo, mat, x, y, z, sx, sy, sz, rx, ry, rz, parent) {
    var m = new T.Mesh(geo, mat);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = true; m.receiveShadow = true;
    (parent || this.g).add(m);
    return m;
  };

  // ---------- texturas de chão ----------
  var FLOORS = {
    praca: function () { // calçadão em faixas vermelhas e cinzas
      return canvasTex(256, 256, function (g) {
        var r = rnd(17);
        for (var i = 0; i < 8; i++) { g.fillStyle = i % 3 === 1 ? '#8a8682' : '#a0453c'; g.fillRect(0, i * 32, 256, 32); }
        for (var k = 0; k < 2500; k++) { g.fillStyle = 'rgba(0,0,0,' + r() * 0.12 + ')'; g.fillRect(r() * 256, r() * 256, 2, 2); }
        g.strokeStyle = 'rgba(0,0,0,0.15)'; for (var y = 0; y < 256; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
      }, 10, 10);
    },
    castelao: function () {
      return canvasTex(256, 256, function (g) {
        var r = rnd(19); g.fillStyle = '#9d9b96'; g.fillRect(0, 0, 256, 256);
        for (var k = 0; k < 6000; k++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.07)'; g.fillRect(r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 4); }
        g.strokeStyle = 'rgba(60,60,60,0.25)'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256);
      }, 8, 8);
    },
    casa: function () { // paralelepípedos
      return canvasTex(256, 256, function (g) {
        var r = rnd(23); g.fillStyle = '#5c5a55'; g.fillRect(0, 0, 256, 256);
        for (var y = 0; y < 16; y++) for (var x = 0; x < 11; x++) {
          var v = 120 + r() * 50 | 0; g.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 10) + ')';
          g.fillRect(x * 24 + (y % 2) * 12 + 1.5, y * 16 + 1.5, 21, 13);
        }
      }, 14, 14);
    },
    neon: function () {
      return canvasTex(256, 256, function (g) {
        g.fillStyle = '#1b1236'; g.fillRect(0, 0, 256, 256);
        g.strokeStyle = 'rgba(255,95,180,0.55)'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256);
        g.strokeStyle = 'rgba(31,182,255,0.25)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
      }, 15, 15);
    },
    parque: function () {
      return canvasTex(256, 256, function (g) {
        var r = rnd(7);
        g.fillStyle = '#7a6a55'; g.fillRect(0, 0, 256, 256);
        for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
          var v = 150 + r() * 30 | 0; g.fillStyle = 'rgb(' + v + ',' + (v - 20) + ',' + (v - 45) + ')';
          g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 32 + 1, 30, 30);
        }
      }, 12, 12);
    },
    halloween: function () {
      return canvasTex(256, 256, function (g) {
        var r = rnd(13);
        g.fillStyle = '#1d2418'; g.fillRect(0, 0, 256, 256);
        for (var i = 0; i < 2500; i++) { var v = r(); g.fillStyle = v < 0.5 ? 'rgba(40,52,30,0.8)' : v < 0.8 ? 'rgba(25,30,20,0.9)' : 'rgba(60,45,35,0.7)'; g.fillRect(r() * 256, r() * 256, 2, 2 + r() * 4); }
      }, 10, 10);
    },
    floresta: function () {
      return canvasTex(256, 256, function (g) {
        var r = rnd(21);
        g.fillStyle = '#3f7a2c'; g.fillRect(0, 0, 256, 256);
        for (var i = 0; i < 3500; i++) { var v = r(); g.fillStyle = v < 0.4 ? 'rgba(80,140,50,0.9)' : v < 0.75 ? 'rgba(45,95,30,0.9)' : v < 0.97 ? 'rgba(100,160,60,0.8)' : 'rgba(120,90,50,0.8)'; g.fillRect(r() * 256, r() * 256, 1.5, 2 + r() * 5); }
      }, 12, 12);
    }
  };

  var THEMES = {
    praca:     { bg: 0x9fd0f5, fog: [0xc8e4f5, 40, 120], hemi: [0xffffff, 0x8a7060, 0.8], sun: [0xfff1d8, 1.0], sunPos: [16, 34, 12] },
    castelao:  { bg: 0xdfe6ea, fog: [0xdfe6ea, 40, 130], hemi: [0xf2f2f2, 0x6a6a6a, 1.0], sun: [0xffffff, 0.7], sunPos: [-10, 40, 25] },
    casa:      { bg: 0x8ec8f2, fog: [0xc0e0f5, 40, 120], hemi: [0xffffff, 0x7a6a58, 0.8], sun: [0xfff4dc, 1.0], sunPos: [-18, 38, 22] },
    neon:      { bg: 0x1a0d33, fog: [0x1a0d33, 30, 90], hemi: [0xb9a6ff, 0x2a1640, 0.85], sun: [0xfff0f8, 0.9], sunPos: [18, 30, 10] },
    parque:    { bg: 0x8fd3ff, fog: [0xbfe6ff, 45, 130], hemi: [0xffffff, 0x8a7a60, 0.75], sun: [0xfff2d9, 0.95], sunPos: [-20, 35, 15] },
    halloween: { bg: 0x0b0716, fog: [0x1a0f24, 14, 60], hemi: [0x7a6ab0, 0x2a1a20, 0.8], sun: [0xa8b8ff, 0.55], sunPos: [-25, 30, -30] },
    floresta:  { bg: 0x9ccfa8, fog: [0xa8d4b0, 20, 75], hemi: [0xe6ffe0, 0x3a4a20, 0.85], sun: [0xfff4d0, 1.0], sunPos: [15, 40, 20] }
  };

  // ---------- desenhos por tipo de obstáculo ----------
  function drawBox(B, b, theme) {
    var sx = b.max[0] - b.min[0], sy = b.max[1] - b.min[1], sz = b.max[2] - b.min[2];
    var cx = (b.min[0] + b.max[0]) / 2, cy = (b.min[1] + b.max[1]) / 2, cz = (b.min[2] + b.max[2]) / 2;
    var long = sx > sz, len = Math.max(sx, sz), i, k;
    var ff = function (n) { return Math.max(1, n); };
    switch (b.kind) {
      case 'shops': facadeRow(B, b, true); break;
      case 'facades': facadeRow(B, b, false); break;
      case 'neighbor': {
        B.add(BOX, tmat('plaster', b.color, ff(sx / 4), ff(sy / 4)), cx, cy, cz, sx, sy, sz);
        B.add(BOX, lam(new T.Color(b.color).multiplyScalar(0.7).getHex()), cx, b.max[1] + 0.1, cz, sx + 0.3, 0.2, sz + 0.3);
        // janelas na fachada que dá para a rua (lado +z)
        for (i = 0; i < Math.floor(sx / 4); i++) {
          var wx = b.min[0] + 2 + i * 4;
          B.add(BOX, lam(0x3f5a74, { roughness: 0.2, metalness: 0.4 }), wx, 1.6, b.max[2] + 0.02, 1.4, 1.3, 0.05);
          if (sy > 5) B.add(BOX, lam(0x3f5a74, { roughness: 0.2, metalness: 0.4 }), wx, 4.6, b.max[2] + 0.02, 1.4, 1.3, 0.05);
          B.add(BOX, lam(0xffffff), wx, 0.9, b.max[2] + 0.06, 1.6, 0.08, 0.12);
        }
        break;
      }
      case 'stonewall': B.add(BOX, tmat('stone', 0xffffff, ff(sx / 1.6), ff(sy / 1.6)), cx, cy, cz, sx, sy, sz); break;
      case 'plaster': B.add(BOX, tmat('plaster', b.color, ff(sx / 3), ff(sy / 3)), cx, cy, cz, sx, sy, sz); break;
      case 'slab':
        B.add(BOX, tmat('tile', 0xffffff, ff(sx / 2), ff(sz / 2)), cx, cy, cz, sx, sy, sz); break;
      case 'stair': B.add(BOX, tmat('concrete', b.color, 1, 1), cx, cy, cz, sx, sy, sz); B.add(BOX, lam(0x8a7a66), cx, b.max[1] - 0.02, b.max[2] - 0.05, sx, 0.05, 0.1); break;
      case 'railing': case 'parapet': {
        B.add(BOX, tmat('plaster', b.color, ff(len / 3), 1), cx, b.max[1] - 0.08, cz, long ? sx : sx + 0.08, 0.16, long ? sz + 0.08 : sz);
        B.add(BOX, tmat('plaster', b.color, ff(len / 3), 1), cx, b.min[1] + 0.08, cz, sx, 0.16, sz);
        if (b.kind === 'railing') {
          for (i = 0; i < Math.floor(len / 0.5); i++) { var ro = -len / 2 + 0.25 + i * 0.5; B.add(BOX, lam(0xd8d2c6), long ? cx + ro : cx, cy, long ? cz : cz + ro, 0.18, sy - 0.3, 0.12); }
        } else B.add(BOX, tmat('plaster', b.color, ff(len / 3), 1), cx, cy, cz, sx, sy - 0.3, sz);
        break;
      }
      case 'col': case 'col2': B.add(BOX, tmat('plaster', b.color, 1, 2), cx, cy, cz, sx, sy, sz); break;
      case 'furn': {
        if (b.color === 0x7a3a3a || b.color === 0x6a7a8a) { // sofá
          B.add(BOX, lam(b.color, { roughness: 0.95 }), cx, b.min[1] + 0.25, cz, sx, 0.5, sz);
          B.add(BOX, lam(b.color, { roughness: 0.95 }), cx, b.min[1] + 0.55, cz - sz / 2 + 0.15, sx, 0.6, 0.3);
        } else { // mesa
          B.add(BOX, tmat('wood', 0xffffff, 1, 1), cx, b.max[1] - 0.05, cz, sx, 0.1, sz);
          [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) { B.add(BOX, lam(0x5a3a22), cx + q[0] * (sx / 2 - 0.1), b.min[1] + (sy - 0.1) / 2, cz + q[1] * (sz / 2 - 0.1), 0.08, sy - 0.1, 0.08); });
        }
        break;
      }
      case 'curb': B.add(BOX, tmat('concrete', b.color, ff(sx / 2), 1), cx, cy, cz, sx, sy, sz); break;
      case 'trunk': {
        B.add(CYL, lam(b.color), cx, 2.2, cz, 0.22, 4.4, 0.22);
        var lv = [0x3f8a33, 0x4f9e3a, 0x2f7428];
        B.add(SPH, lam(lv[0]), cx, 5.2, cz, 2.6, 1.6, 2.6); B.add(SPH, lam(lv[1]), cx + 1, 5.8, cz + 0.5, 1.7, 1.2, 1.7); B.add(SPH, lam(lv[2]), cx - 1, 5.6, cz - 0.6, 1.8, 1.3, 1.8);
        break;
      }
      case 'planter':
        B.add(BOX, tmat('concrete', b.color, 1, 1), cx, cy, cz, sx, sy, sz);
        B.add(BOX, lam(0x4a3322), cx, b.max[1] - 0.04, cz, sx - 0.2, 0.06, sz - 0.2);
        if (sx * sz > 4) for (i = 0; i < 6; i++) B.add(SPH, lam([0x3f8a33, 0xd83a5a, 0xffd23f][i % 3]), cx + (i / 5 - 0.5) * (sx - 0.6), b.max[1] + 0.2, cz + (i % 2 - 0.5) * (sz - 0.6) * 0.5, 0.35, 0.3, 0.35);
        break;
      case 'table': {
        B.add(CYL, lam(0x9a9a9a), cx, b.max[1] - 0.04, cz, 0.65, 0.08, 0.65);
        B.add(CYL, lam(0x8a8a8a), cx, (b.max[1] - 0.08) / 2, cz, 0.15, b.max[1] - 0.08, 0.15);
        for (i = 0; i < 4; i++) { var ta = i / 4 * Math.PI * 2 + 0.4; B.add(CYL, lam(0x7a7a7a), cx + Math.cos(ta) * 1.1, 0.25, cz + Math.sin(ta) * 1.1, 0.22, 0.5, 0.22); }
        break;
      }
      case 'bench':
        B.add(BOX, tmat('wood', 0xffffff, 2, 1), cx, b.max[1] - 0.05, cz, sx, 0.1, sz);
        B.add(BOX, lam(0x777777), long ? cx - len / 2 + 0.3 : cx, (b.max[1] - 0.1) / 2, long ? cz : cz - len / 2 + 0.3, long ? 0.15 : sx, b.max[1] - 0.1, long ? sz : 0.15);
        B.add(BOX, lam(0x777777), long ? cx + len / 2 - 0.3 : cx, (b.max[1] - 0.1) / 2, long ? cz : cz + len / 2 - 0.3, long ? 0.15 : sx, b.max[1] - 0.1, long ? sz : 0.15);
        break;
      case 'newsstand':
        B.add(BOX, lam(b.color), cx, cy - 0.2, cz, sx, sy - 0.4, sz);
        B.add(BOX, lam(new T.Color(b.color).multiplyScalar(0.7).getHex()), cx, b.max[1] - 0.1, cz, sx + 0.6, 0.2, sz + 0.6);
        B.add(BOX, lam(0xf2efe6), cx, 1.2, cz + sz / 2 + 0.01, sx * 0.8, 1.0, 0.02);
        B.add(BOX, lam(0xf2efe6), cx, 1.2, cz - sz / 2 - 0.01, sx * 0.8, 1.0, 0.02);
        break;
      case 'moto': {
        var mo = sz > sx;
        B.add(BOX, lam(b.color, { roughness: 0.3, metalness: 0.5 }), cx, 0.75, cz, mo ? 0.35 : 1.3, 0.4, mo ? 1.3 : 0.35);
        B.add(BOX, lam(0x111111), cx, 0.98, cz + (mo ? -0.2 : 0), mo ? 0.3 : 0.6, 0.1, mo ? 0.6 : 0.3);
        B.add(CYL, lam(0x151515), cx, 0.32, cz + (mo ? 0.65 : 0), 0.32, 0.12, 0.32, 0, 0, Math.PI / 2);
        B.add(CYL, lam(0x151515), cx, 0.32, cz - (mo ? 0.65 : 0), 0.32, 0.12, 0.32, 0, 0, Math.PI / 2);
        B.add(BOX, lam(0x888888, { metalness: 0.8, roughness: 0.3 }), cx, 1.1, cz + (mo ? 0.6 : 0), mo ? 0.7 : 0.05, 0.05, mo ? 0.05 : 0.7);
        break;
      }
      case 'lamp': case 'lamppole': {
        var hh = sy;
        B.add(CYL, lam(b.color, { metalness: 0.6, roughness: 0.4 }), cx, hh / 2, cz, 0.09, hh, 0.09);
        B.add(BOX, lam(b.color), cx + 0.4, hh - 0.1, cz, 0.9, 0.06, 0.06); B.add(BOX, lam(b.color), cx - 0.4, hh - 0.1, cz, 0.9, 0.06, 0.06);
        B.add(BOX, basic(0xfff2c8), cx + 0.8, hh - 0.2, cz, 0.35, 0.12, 0.2); B.add(BOX, basic(0xfff2c8), cx - 0.8, hh - 0.2, cz, 0.35, 0.12, 0.2);
        break;
      }
      case 'grid': {
        for (i = 0; i <= Math.floor(len / 3); i++) { var go = -len / 2 + i * 3; B.add(CYL, lam(0x6a7078, { metalness: 0.7, roughness: 0.4 }), long ? cx + go : cx, sy / 2, long ? cz : cz + go, 0.05, sy, 0.05); }
        var wt = new T.CanvasTexture(TEX.wire()); wt.wrapS = wt.wrapT = T.RepeatWrapping; wt.repeat.set(len / 1.5, sy / 1.5);
        var wm = new T.Mesh(new T.PlaneGeometry(len, sy), new T.MeshStandardMaterial({ map: wt, transparent: true, alphaTest: 0.3, side: T.DoubleSide, metalness: 0.6, roughness: 0.4 }));
        wm.position.set(cx, sy / 2, cz); if (!long) wm.rotation.y = Math.PI / 2; B.g.add(wm);
        B.add(BOX, lam(0x6a7078), cx, sy, cz, long ? len : 0.08, 0.08, long ? 0.08 : len);
        break;
      }
      case 'bleacher':
        B.add(BOX, tmat('concrete', 0xf2f2ee, ff(sx / 3), 1), cx, cy, cz, sx, sy, sz);
        [-14, 14].forEach(function (x) { B.add(BOX, lam(0x8a2a2a), x, cy, cz, 2, sy + 0.01, sz + 0.01); });
        break;
      case 'stage2':
        B.add(BOX, lam(0x1a1a1e, { roughness: 0.6 }), cx, cy, cz, sx, sy, sz);
        B.add(BOX, lam(0x2a2a30), cx, b.max[1] + 0.01, cz, sx, 0.02, sz);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { B.add(BOX, lam(0x9a9ea6, { metalness: 0.8, roughness: 0.3 }), cx + q[0] * (sx / 2 - 0.2), b.max[1] + 2.5, cz + q[1] * (sz / 2 - 0.2), 0.3, 5, 0.3); });
        B.add(BOX, lam(0x9a9ea6, { metalness: 0.8, roughness: 0.3 }), cx, b.max[1] + 5, cz - sz / 2 + 0.2, sx, 0.3, 0.3);
        B.add(BOX, lam(0x9a9ea6, { metalness: 0.8, roughness: 0.3 }), cx, b.max[1] + 5, cz + sz / 2 - 0.2, sx, 0.3, 0.3);
        break;
      case 'speaker':
        B.add(BOX, lam(0x141416, { roughness: 0.8 }), cx, cy, cz, sx, sy, sz);
        B.add(CYL, lam(0x333338), cx, cy + 0.5, cz - sz / 2 - 0.01, 0.4, 0.04, 0.4, Math.PI / 2, 0, 0);
        B.add(CYL, lam(0x333338), cx, cy - 0.6, cz - sz / 2 - 0.01, 0.4, 0.04, 0.4, Math.PI / 2, 0, 0);
        break;
      case 'case':
        B.add(BOX, lam(b.color, { roughness: 0.5, metalness: 0.2 }), cx, cy, cz, sx, sy, sz);
        B.add(BOX, lam(0xb0b4ba, { metalness: 0.9, roughness: 0.3 }), cx, cy, cz, sx + 0.03, 0.06, sz + 0.03);
        break;
      case 'pallet':
        B.add(BOX, tmat('wood', 0xd8b080, 1, 1), cx, cy, cz, sx, sy, sz);
        break;
      case 'jersey':
        B.add(BOX, tmat('concrete', 0xffffff, 1, 1), cx, 0.3, cz, sx, 0.6, sz);
        B.add(BOX, tmat('concrete', 0xffffff, 1, 1), cx, 0.8, cz, long ? sx : sx * 0.5, 0.6, long ? sz * 0.5 : sz);
        break;
      case 'shed':
        B.add(BOX, tmat('wood', 0xffffff, 2, 1), cx, cy, cz, sx, sy, sz);
        B.add(BOX, lam(0x8a6a5a, { metalness: 0.4, roughness: 0.6 }), cx, b.max[1] + 0.1, cz, sx + 0.5, 0.1, sz + 0.5, 0.08, 0, 0);
        break;
      case 'tank':
        B.add(CYL, lam(b.color, { roughness: 0.4 }), cx, sy / 2, cz, sx / 2, sy, sx / 2);
        B.add(CYL, lam(0x2a5aa0), cx, sy + 0.05, cz, sx / 2 * 0.9, 0.1, sx / 2 * 0.9);
        break;
      case 'car': {
        var cl = lam(b.color, { roughness: 0.25, metalness: 0.6 }), along = sx > sz;
        B.add(BOX, cl, cx, 0.6, cz, sx, 0.6, sz);
        B.add(BOX, cl, cx, 1.15, cz, along ? sx * 0.55 : sx, 0.55, along ? sz : sz * 0.55);
        B.add(BOX, lam(0x22303c, { roughness: 0.1, metalness: 0.7 }), cx, 1.15, cz, along ? sx * 0.56 : sx * 0.92, 0.42, along ? sz * 0.92 : sz * 0.56);
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) { B.add(CYL, lam(0x111111), cx + q[0] * (along ? sx / 2 - 0.8 : sx / 2), 0.36, cz + q[1] * (along ? sz / 2 : sz / 2 - 0.8), 0.36, 0.25, 0.36, along ? Math.PI / 2 : 0, 0, along ? 0 : Math.PI / 2); });
        B.add(BOX, basic(0xfff2c0), along ? cx + sx / 2 : cx, 0.7, along ? cz : cz + sz / 2, 0.04, 0.12, 0.04);
        break;
      }
      case 'bin': B.add(BOX, lam(b.color, { roughness: 0.6 }), cx, cy, cz, sx, sy, sz); B.add(BOX, lam(0x1f4a2a), cx, b.max[1] + 0.04, cz, sx + 0.06, 0.08, sz + 0.06); break;
      case 'sign': { // placa de trânsito genérica (sem texto)
        B.add(CYL, lam(0x666666, { metalness: 0.6 }), cx, sy / 2, cz, 0.04, sy, 0.04);
        var sg = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.03, 24), lam(0x1a1a1a)); sg.rotation.x = Math.PI / 2; sg.position.set(cx, sy - 0.2, cz + 0.05); B.g.add(sg);
        var sg2 = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.035, 24), lam(0xffffff)); sg2.rotation.x = Math.PI / 2; sg2.position.set(cx, sy - 0.2, cz + 0.06); B.g.add(sg2);
        B.add(BOX, lam(0x1a1a1a), cx, sy - 0.2, cz + 0.085, 0.36, 0.08, 0.01);
        break;
      }
      case 'bandstand':
        B.add(CYL, tmat('concrete', 0xe0d8ca, 2, 1), cx, cy, cz, sx / 2, sy, sz / 2);
        B.add(CYL, lam(0xa0453c), cx, b.max[1] + 0.005, cz, sx / 2 - 0.15, 0.01, sz / 2 - 0.15);
        break;
      case 'wall':
        B.add(BOX, lam(b.color), cx, cy, cz, sx, sy, sz); break;
      case 'fence': { // cerca colorida do parque
        var cols = [0xff5fb4, 0xffd23f, 0x1fb6ff, 0x3ee07a, 0xff7a1a];
        var n = Math.floor(len / 1.2);
        for (i = 0; i < n; i++) {
          var o = -len / 2 + 0.6 + i * 1.2;
          B.add(BOX, lam(cols[i % 5]), long ? cx + o : cx, 1.2, long ? cz : cz + o, long ? 1.0 : 0.2, 2.4, long ? 0.2 : 1.0);
          B.add(CONE, lam(cols[i % 5]), long ? cx + o : cx, 2.6, long ? cz : cz + o, 0.5, 0.4, 0.15, 0, long ? 0 : Math.PI / 2, 0);
        }
        B.add(BOX, lam(0xffffff), cx, 0.5, cz, long ? len : 0.3, 0.12, long ? 0.3 : len);
        B.add(BOX, lam(0xffffff), cx, 2.0, cz, long ? len : 0.3, 0.12, long ? 0.3 : len);
        break;
      }
      case 'ironfence': {
        B.add(BOX, lam(0x2a2a30), cx, 0.25, cz, sx, 0.5, sz);
        var bars = new T.InstancedMesh(CYL, lam(0x15151a), Math.floor(len / 0.4));
        var mtx = new T.Matrix4();
        for (i = 0; i < bars.count; i++) {
          var o2 = -len / 2 + 0.2 + i * 0.4;
          mtx.compose(new T.Vector3(long ? cx + o2 : cx, 1.6, long ? cz : cz + o2), new T.Quaternion(), new T.Vector3(0.03, 2.6, 0.03));
          bars.setMatrixAt(i, mtx);
        }
        B.g.add(bars);
        B.add(BOX, lam(0x15151a), cx, 2.7, cz, long ? len : 0.08, 0.08, long ? 0.08 : len);
        B.add(BOX, lam(0x15151a), cx, 1.2, cz, long ? len : 0.08, 0.06, long ? 0.08 : len);
        break;
      }
      case 'logwall': {
        var logs = new T.InstancedMesh(CYL, lam(0x6b4426), Math.floor(len / 0.42));
        var mt = new T.Matrix4(), rr = rnd(Math.floor(cx * 7 + cz * 13 + 999));
        for (i = 0; i < logs.count; i++) {
          var o3 = -len / 2 + 0.21 + i * 0.42, h = 3.6 + rr() * 0.8;
          mt.compose(new T.Vector3(long ? cx + o3 : cx, h / 2, long ? cz : cz + o3), new T.Quaternion(), new T.Vector3(0.22, h, 0.22));
          logs.setMatrixAt(i, mt);
        }
        logs.castShadow = true; B.g.add(logs);
        break;
      }
      case 'stage': B.add(BOX, lam(b.color), cx, cy, cz, sx, sy, sz);
        B.add(BOX, basic(0xff5fb4), cx, 1.2, cz, 10.2, 0.04, 10.2);
        B.add(BOX, lam(0x24183f), cx, 1.215, cz, 9.8, 0.02, 9.8);
        break;
      case 'container': {
        B.add(BOX, lam(b.color), cx, cy, cz, sx, sy, sz);
        var ribs = Math.floor(len / 0.5);
        for (i = 0; i < ribs; i++) {
          var o4 = -len / 2 + 0.25 + i * 0.5;
          B.add(BOX, lam(new T.Color(b.color).multiplyScalar(0.75).getHex()), long ? cx + o4 : cx, cy, long ? cz : cz + o4, long ? 0.08 : sx + 0.06, sy - 0.2, long ? sz + 0.06 : 0.08);
        }
        break;
      }
      case 'crate': {
        var wood = lam(b.color);
        B.add(BOX, wood, cx, cy, cz, sx * 0.94, sy * 0.94, sz * 0.94);
        var dk = lam(new T.Color(b.color).multiplyScalar(0.6).getHex());
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (s) { B.add(BOX, dk, cx + s[0] * sx * 0.47, cy, cz + s[1] * sz * 0.47, 0.12, sy, 0.12); });
        B.add(BOX, dk, cx, b.max[1] - 0.06, cz, sx, 0.12, sz); B.add(BOX, dk, cx, b.min[1] + 0.06, cz, sx, 0.12, sz);
        B.add(BOX, dk, cx, cy, cz, sx * 1.01, 0.1, sz * 1.01, 0, 0, Math.atan2(sy, sx));
        break;
      }
      case 'carousel': {
        var car = new T.Group(); car.position.set(cx, 0, cz); B.g.add(car);
        B.add(CYL, lam(0xff6fa0), 0, 0.25, 0, 4.6, 0.5, 4.6, 0, 0, 0, car);
        B.add(CYL, lam(0xffd23f), 0, 0.51, 0, 4.3, 0.03, 4.3, 0, 0, 0, car);
        var spin = new T.Group(); car.add(spin);
        var roof = B.add(CONE, lam(0xff3b5c), 0, 6.7, 0, 5.2, 1.6, 5.2, 0, 0, 0, spin);
        B.add(CYL, lam(0xffffff), 0, 5.85, 0, 5.2, 0.2, 5.2, 0, 0, 0, spin);
        var hc = [0xffffff, 0xffd6e8, 0xd6f0ff, 0xfff2b0];
        for (i = 0; i < 8; i++) {
          var a = i / 8 * Math.PI * 2, hx = Math.cos(a) * 3.4, hz = Math.sin(a) * 3.4;
          B.add(CYL, lam(0xffd23f), hx, 3.2, hz, 0.05, 5.4, 0.05, 0, 0, 0, spin);
          var horse = new T.Group(); horse.position.set(hx, 1.6, hz); horse.rotation.y = -a; spin.add(horse);
          B.add(BOX, lam(hc[i % 4]), 0, 0, 0, 0.35, 0.4, 1.0, 0, 0, 0, horse);
          B.add(BOX, lam(hc[i % 4]), 0, 0.35, 0.5, 0.25, 0.5, 0.28, -0.5, 0, 0, horse);
          B.add(BOX, lam(0xff5fb4), 0, 0.22, 0.05, 0.38, 0.06, 0.5, 0, 0, 0, horse);
          [[0.12, 0.35], [-0.12, 0.35], [0.12, -0.35], [-0.12, -0.35]].forEach(function (l) { B.add(BOX, lam(hc[i % 4]), l[0], -0.4, l[1], 0.08, 0.45, 0.08, 0, 0, 0, horse); });
          horse.userData.ph = i;
        }
        // lâmpadas
        for (i = 0; i < 24; i++) { var a2 = i / 24 * Math.PI * 2; B.add(SPH, basic(i % 2 ? 0xffe066 : 0xff8fd0), Math.cos(a2) * 5.25, 5.85, Math.sin(a2) * 5.25, 0.09, 0.09, 0.09, 0, 0, 0, spin); }
        B.anim.push(function (dt, t) {
          spin.rotation.y = t * 0.5;
          spin.children.forEach(function (c) { if (c.userData.ph !== undefined) c.position.y = 1.6 + Math.sin(t * 2 + c.userData.ph) * 0.35; });
        });
        break;
      }
      case 'pole': B.add(CYL, lam(0xffd23f, { emissive: 0x553300 }), cx, 3, cz, 0.6, 6, 0.6);
        for (i = 0; i < 6; i++) B.add(CYL, lam(i % 2 ? 0xff3b5c : 0xffffff), cx, 0.8 + i * 0.9, cz, 0.62, 0.3, 0.62);
        break;
      case 'booth': {
        B.add(BOX, lam(0xfff6e6), cx, 0.55, cz, sx, 1.1, sz);
        B.add(BOX, lam(b.color), cx, 1.15, cz, sx + 0.1, 0.1, sz + 0.1);
        // postes e toldo listrado
        var ex = sx / 2 - 0.1, ez = sz / 2 - 0.1;
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (s) { B.add(CYL, lam(0xffffff), cx + s[0] * ex, 1.85, cz + s[1] * ez, 0.05, 1.4, 0.05); });
        var stripes = Math.floor(len / 0.5);
        for (i = 0; i < stripes; i++) {
          var o5 = -len / 2 + 0.25 + i * 0.5;
          B.add(BOX, lam(i % 2 ? 0xffffff : b.color), long ? cx + o5 : cx, 2.65, long ? cz : cz + o5, long ? 0.5 : sx + 0.4, 0.12, long ? sz + 0.4 : 0.5, long ? 0.0 : 0, 0, 0);
        }
        // pelúcias de prêmio
        var pc = [0xff9ad0, 0x9ad8ff, 0xffe066, 0xb6ff9a];
        for (i = 0; i < 4; i++) {
          var o6 = -len / 2 + 0.7 + i * (len - 1.4) / 3;
          var px = long ? cx + o6 : cx, pz = long ? cz : cz + o6;
          B.add(SPH, lam(pc[i]), px, 1.45, pz, 0.22, 0.22, 0.22);
          B.add(SPH, lam(pc[i]), px, 1.75, pz, 0.15, 0.15, 0.15);
          B.add(SPH, lam(pc[i]), px - 0.1, 1.88, pz, 0.05, 0.05, 0.05); B.add(SPH, lam(pc[i]), px + 0.1, 1.88, pz, 0.05, 0.05, 0.05);
        }
        break;
      }
      case 'kiosk':
        B.add(BOX, lam(b.color), cx, 1.2, cz, sx, 2.4, sz);
        B.add(BOX, lam(0x222233), cx, 1.5, cz, sx + 0.02, 0.7, sz * 0.6);
        B.add(CONE, lam(0xffffff), cx, 3.0, cz, 2.3, 1.2, 2.3, 0, Math.PI / 4, 0);
        B.add(SPH, basic(0xffd23f), cx, 3.7, cz, 0.15, 0.15, 0.15);
        break;
      case 'truck': {
        B.add(BOX, lam(0xfff3d6), cx, 1.6, cz + 0.6, sx, 2.2, sz - 1.4);
        B.add(BOX, lam(0xff3b5c), cx, 1.35, cz - sz / 2 + 0.7, sx, 1.7, 1.4);
        B.add(BOX, lam(0x2a3a4a), cx, 1.75, cz - sz / 2 - 0.01, sx * 0.85, 0.6, 0.05);
        B.add(BOX, lam(0x2a2a33), cx + sx / 2 + 0.01, 1.8, cz + 0.6, 0.05, 1.0, 2.6);
        B.add(BOX, lam(0xff3b5c), cx, 2.75, cz + 0.6, sx + 0.1, 0.1, sz - 1.3);
        [[-1, -1.8], [1, -1.8], [-1, 1.8], [1, 1.8]].forEach(function (w) { B.add(CYL, lam(0x111111), cx + w[0] * sx / 2, 0.4, cz + w[1], 0.4, 0.3, 0.4, 0, 0, Math.PI / 2); });
        // balde de pipoca gigante no teto
        B.add(CYL, lam(0xff3b5c), cx, 3.4, cz + 1, 0.55, 1.1, 0.55);
        for (i = 0; i < 6; i++) B.add(SPH, lam(0xfff6c0), cx + Math.cos(i) * 0.3, 4.05, cz + 1 + Math.sin(i) * 0.3, 0.25, 0.22, 0.25);
        break;
      }
      case 'barrier':
        B.add(BOX, lam(b.color), cx, cy, cz, sx, sy, sz);
        for (i = 0; i < Math.floor(len); i++) { var o7 = -len / 2 + 0.5 + i; B.add(BOX, lam(0x111111), long ? cx + o7 : cx, cy, long ? cz : cz + o7, long ? 0.3 : sx + 0.02, sy + 0.01, long ? sz + 0.02 : 0.3); }
        break;
      case 'bumper':
        B.add(BOX, lam(b.color), cx, 0.45, cz, sx, 0.6, sz);
        B.add(BOX, lam(0x222222), cx, 0.18, cz, sx + 0.25, 0.3, sz + 0.25);
        B.add(BOX, lam(0x111111), cx, 0.85, cz + 0.3, sx * 0.8, 0.5, 0.15);
        B.add(CYL, lam(0x999999), cx, 2.2, cz - 0.6, 0.03, 2.4, 0.03);
        B.add(SPH, basic(0xffe066), cx, 3.4, cz - 0.6, 0.08, 0.08, 0.08);
        break;
      case 'gift':
        B.add(BOX, lam(b.color), cx, cy, cz, sx, sy, sz);
        B.add(BOX, lam(0xffffff), cx, cy, cz, sx * 1.01, sy * 1.01, sz * 0.18);
        B.add(BOX, lam(0xffffff), cx, cy, cz, sx * 0.18, sy * 1.01, sz * 1.01);
        B.add(SPH, lam(0xffffff), cx - 0.15, b.max[1] + 0.1, cz, 0.18, 0.1, 0.1, 0, 0, 0.5); B.add(SPH, lam(0xffffff), cx + 0.15, b.max[1] + 0.1, cz, 0.18, 0.1, 0.1, 0, 0, -0.5);
        break;
      case 'ptree':
        B.add(CYL, lam(0x7a4a2a), cx, 1.6, cz, 0.22, 3.2, 0.22);
        B.add(SPH, lam(0x4fae3a), cx, 4, cz, 1.6, 1.4, 1.6); B.add(SPH, lam(0x5fc246), cx + 0.6, 4.6, cz + 0.3, 1.0, 0.9, 1.0); B.add(SPH, lam(0x3e9a2f), cx - 0.6, 4.4, cz - 0.4, 1.1, 1.0, 1.1);
        break;
      case 'crypt': {
        var stone = lam(0x6a6a76), dark = lam(0x2a2a33);
        B.add(BOX, stone, cx, cy, cz, sx, sy, sz);
        var rf = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 3), lam(0x4a4a56));
        rf.scale.set(long ? sz * 0.6 : sx * 0.6, long ? sx + 0.3 : sz + 0.3, 1.0);
        rf.rotation.set(0, 0, Math.PI / 2); if (!long) rf.rotation.set(Math.PI / 2, 0, Math.PI / 2);
        rf.position.set(cx, b.max[1] + 0.3, cz);
        // telhado triangular
        var roofG = new T.Group(); roofG.position.set(cx, b.max[1], cz); B.g.add(roofG);
        var w2 = long ? sz : sx, l2 = long ? sx : sz;
        B.add(BOX, lam(0x4a4a56), 0, 0.45, w2 * 0.25, l2 + 0.3, 0.12, w2 * 0.6, 0.6, 0, 0, roofG).rotation.set(long ? 0 : 0, long ? Math.PI / 2 : 0, 0);
        roofG.rotation.y = long ? 0 : Math.PI / 2;
        roofG.children.length = 0;
        B.add(BOX, lam(0x4a4a56), 0, 0.5, -w2 * 0.27, l2 + 0.3, 0.12, w2 * 0.62, -0.75, 0, 0, roofG);
        B.add(BOX, lam(0x4a4a56), 0, 0.5, w2 * 0.27, l2 + 0.3, 0.12, w2 * 0.62, 0.75, 0, 0, roofG);
        roofG.rotation.y = long ? Math.PI / 2 : 0;
        // portas nos dois lados maiores e cruz
        B.add(BOX, dark, long ? cx : cx - sx / 2 - 0.01, 1.0, long ? cz - sz / 2 - 0.01 : cz, long ? 1.0 : 0.04, 2.0, long ? 0.04 : 1.0);
        B.add(BOX, dark, long ? cx : cx + sx / 2 + 0.01, 1.0, long ? cz + sz / 2 + 0.01 : cz, long ? 1.0 : 0.04, 2.0, long ? 0.04 : 1.0);
        B.add(BOX, stone, cx, b.max[1] + 1.4, cz, 0.12, 0.8, 0.12); B.add(BOX, stone, cx, b.max[1] + 1.55, cz, long ? 0.12 : 0.45, 0.12, long ? 0.45 : 0.12);
        B.add(SPH, basic(0x9a6aff), long ? cx + 0.8 : cx - sx / 2 - 0.1, 2.3, long ? cz - sz / 2 - 0.1 : cz + 0.8, 0.07, 0.07, 0.07);
        break;
      }
      case 'grave':
        B.add(BOX, lam(0x8a8a96), cx, 0.55, cz, sx * 0.9, 1.1, sz);
        B.add(CYL, lam(0x8a8a96), cx, 1.1, cz, sx * 0.45, sz, sx * 0.45, Math.PI / 2, 0, 0);
        B.add(BOX, lam(0x3a3a44), cx, 0.75, cz - sz / 2 - 0.005, sx * 0.5, 0.06, 0.01);
        B.add(BOX, lam(0x2c2318), cx, 0.03, cz - 1.0, sx * 0.9, 0.08, 1.6);
        break;
      case 'cross':
        B.add(BOX, lam(0x9a9aa6), cx, 0.65, cz, 0.22, 1.3, 0.2);
        B.add(BOX, lam(0x9a9aa6), cx, 0.95, cz, 0.8, 0.2, 0.2);
        B.add(BOX, lam(0x2c2318), cx, 0.03, cz - 1.0, 0.9, 0.08, 1.6);
        break;
      case 'pumpkin': {
        var pg = new T.Group(); pg.position.set(cx, 0.45, cz); pg.lookAt(0, 0.45, 0); B.g.add(pg);
        for (i = 0; i < 6; i++) B.add(SPH, lam(0xff7a1a), Math.cos(i / 6 * Math.PI * 2) * 0.18, 0, Math.sin(i / 6 * Math.PI * 2) * 0.18, 0.36, 0.42, 0.36, 0, 0, 0, pg);
        B.add(CYL, lam(0x3a5a1a), 0, 0.45, 0, 0.05, 0.2, 0.05, 0, 0, 0.2, pg);
        var glow = basic(0xffd34a);
        B.add(BOX, glow, -0.14, 0.08, 0.5, 0.1, 0.1, 0.05, 0, 0, Math.PI / 4, pg); B.add(BOX, glow, 0.14, 0.08, 0.5, 0.1, 0.1, 0.05, 0, 0, Math.PI / 4, pg);
        B.add(BOX, glow, 0, -0.12, 0.5, 0.3, 0.07, 0.05, 0, 0, 0, pg);
        break;
      }
      case 'deadtree': {
        var bark = lam(0x2a1d18);
        B.add(CYL, bark, cx, 2.5, cz, 0.3, 5, 0.3);
        var r2 = rnd(Math.floor(Math.abs(cx * 31 + cz * 17)) + 3);
        for (i = 0; i < 6; i++) {
          var a3 = r2() * Math.PI * 2, y3 = 2.5 + r2() * 2.4, l3 = 1 + r2() * 1.4;
          var br = B.add(CYL, bark, cx + Math.cos(a3) * l3 * 0.45, y3 + l3 * 0.3, cz + Math.sin(a3) * l3 * 0.45, 0.07, l3, 0.07);
          br.rotation.set(Math.sin(a3) * 0.9, 0, -Math.cos(a3) * 0.9);
        }
        break;
      }
      case 'coffin':
        B.add(BOX, lam(0x3b2418), cx, cy, cz, sx, sy, sz);
        B.add(BOX, lam(0x5a3824), cx, b.max[1] + 0.02, cz, sx * 0.94, 0.05, sz * 0.94);
        B.add(BOX, lam(0xc8a24a), cx, b.max[1] + 0.05, cz, long ? 0.5 : 0.08, 0.02, long ? 0.08 : 0.5);
        B.add(BOX, lam(0xc8a24a), cx + (long ? -0.25 : 0), b.max[1] + 0.05, cz + (long ? 0 : -0.25), long ? 0.08 : 0.3, 0.02, long ? 0.3 : 0.08);
        break;
      case 'well':
        B.add(CYL, lam(0x5a5a64), cx, 0.5, cz, 1.3, 1, 1.3);
        B.add(CYL, lam(0x0a0a10), cx, 1.0, cz, 1.05, 0.02, 1.05);
        B.add(BOX, lam(0x3b2418), cx - 1.1, 1.6, cz, 0.12, 1.4, 0.12); B.add(BOX, lam(0x3b2418), cx + 1.1, 1.6, cz, 0.12, 1.4, 0.12);
        B.add(CONE, lam(0x3a2a2a), cx, 2.7, cz, 1.7, 0.9, 1.7, 0, Math.PI / 4, 0);
        break;
      case 'tree': { // pinheiro
        var trunk = lam(0x5a3a22);
        B.add(CYL, trunk, cx, 1.5, cz, 0.3, 3, 0.3);
        var r3 = rnd(Math.floor(Math.abs(cx * 13 + cz * 7)) + 5), hs = 0.85 + r3() * 0.4;
        var greens = [0x2f6b2a, 0x3a7d33, 0x2a5f26];
        for (i = 0; i < 4; i++) B.add(CONE, lam(greens[i % 3]), cx, (2.6 + i * 1.35) * hs, cz, (2.3 - i * 0.45) * hs, 2.2 * hs, (2.3 - i * 0.45) * hs, 0, r3() * 3, 0);
        break;
      }
      case 'rock': {
        var rg = new T.IcosahedronGeometry(1, 1);
        var pos = rg.attributes.position, r4 = rnd(Math.floor(Math.abs(cx * 11 + cz * 23)) + 9);
        for (i = 0; i < pos.count; i++) { var f = 0.85 + r4() * 0.25; pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f, pos.getZ(i) * f); }
        rg.computeVertexNormals();
        B.add(rg, lam(b.color, { roughness: 0.95 }), cx, sy * 0.45, cz, sx * 0.55, sy * 0.6, sz * 0.55);
        B.add(SPH, lam(0x4f8a3a), cx + sx * 0.15, sy * 0.9, cz, sx * 0.25, 0.08, sz * 0.2);
        break;
      }
      case 'log': {
        var lg = B.add(CYL, lam(0x6b4426), cx, cy, cz, sy / 2, len, sy / 2, long ? 0 : Math.PI / 2, 0, long ? Math.PI / 2 : 0);
        var ring = lam(0xc89a62);
        B.add(CYL, ring, long ? cx - len / 2 - 0.005 : cx, cy, long ? cz : cz - len / 2 - 0.005, sy / 2 - 0.03, 0.02, sy / 2 - 0.03, long ? 0 : Math.PI / 2, 0, long ? Math.PI / 2 : 0);
        B.add(CYL, ring, long ? cx + len / 2 + 0.005 : cx, cy, long ? cz : cz + len / 2 + 0.005, sy / 2 - 0.03, 0.02, sy / 2 - 0.03, long ? 0 : Math.PI / 2, 0, long ? Math.PI / 2 : 0);
        break;
      }
      case 'plank': {
        var pt = lam(b.color);
        var planks = Math.floor(sy / 0.32);
        for (i = 0; i < planks; i++) B.add(BOX, i % 2 ? pt : lam(new T.Color(b.color).multiplyScalar(0.85).getHex()), cx, 0.16 + i * 0.32, cz, sx, 0.3, sz);
        break;
      }
      default:
        B.add(BOX, lam(b.color, { emissive: theme === 'neon' ? b.color : 0, emissiveIntensity: 0.12 }), cx, cy, cz, sx, sy, sz);
    }
    if (theme === 'neon' && b.kind !== 'wall') {
      var e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(sx, sy, sz)), new T.LineBasicMaterial({ color: 0xff8fd0, transparent: true, opacity: 0.7 }));
      e.position.set(cx, cy, cz); B.g.add(e);
    }
  }

  // ---------- decoração (sem colisão) ----------
  function textTex(text, c1, c2, w, h, font) {
    return canvasTex(w || 512, h || 128, function (g, W, H) {
      var gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
      g.fillStyle = '#0a0614'; g.fillRect(0, 0, W, H);
      g.fillStyle = gr; g.font = font || '900 78px Segoe UI, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, W / 2, H / 2 + 4);
    });
  }
  var DECOR = {
    neon: function (B) {
      var cols = [0xff5fb4, 0x1fb6ff, 0xffd23f, 0x3ee07a], H = S.HALF;
      for (var k = 0; k < 4; k++) {
        var a = k * Math.PI / 2;
        var strip = B.add(BOX, basic(cols[k]), Math.sin(a) * (H - 0.02), 4.5, Math.cos(a) * (H - 0.02), 2 * H, 0.15, 0.05, 0, a, 0);
        B.add(BOX, basic(cols[k]), Math.sin(a) * (H - 0.02), 0.4, Math.cos(a) * (H - 0.02), 2 * H, 0.15, 0.05, 0, a, 0);
        var scr = new T.Mesh(new T.PlaneGeometry(16, 4), new T.MeshBasicMaterial({ map: textTex(k % 2 ? 'NEON STRIKE' : 'K-STAGE', '#ff5fb4', '#1fb6ff') }));
        scr.position.set(Math.sin(a) * (H - 0.05), 9, Math.cos(a) * (H - 0.05)); scr.rotation.y = a + Math.PI; B.g.add(scr);
      }
      var beams = [];
      for (var i = 0; i < 4; i++) {
        var g = new T.ConeGeometry(2.2, 14, 16, 1, true); g.translate(0, -7, 0);
        var m = new T.Mesh(g, new T.MeshBasicMaterial({ color: cols[i], transparent: true, opacity: 0.09, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
        var a2 = i * Math.PI / 2 + Math.PI / 4;
        m.position.set(Math.sin(a2) * 9, 14, Math.cos(a2) * 9); B.g.add(m); beams.push(m);
      }
      B.anim.push(function (dt, t) { beams.forEach(function (b, i) { b.rotation.z = Math.sin(t * 0.7 + i) * 0.5; b.rotation.x = Math.cos(t * 0.5 + i * 2) * 0.4; }); });
    },
    parque: function (B) {
      // roda-gigante atrás da cerca norte
      var wheel = new T.Group(); wheel.position.set(0, 21, -50); B.g.add(wheel);
      var spin = new T.Group(); wheel.add(spin);
      var R = 17, i;
      var ringGeo = new T.TorusGeometry(R, 0.25, 8, 64);
      var ring1 = new T.Mesh(ringGeo, lam(0xffffff)); ring1.position.z = 0.8; spin.add(ring1);
      var ring2 = new T.Mesh(ringGeo, lam(0xffffff)); ring2.position.z = -0.8; spin.add(ring2);
      var cabCols = [0xff3b5c, 0xffd23f, 0x1fb6ff, 0x3ee07a, 0xff7a1a, 0x8a3dff];
      var cabs = [];
      for (i = 0; i < 16; i++) {
        var a = i / 16 * Math.PI * 2;
        B.add(BOX, lam(0xdddddd), Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0, R, 0.15, 0.15, 0, 0, a, spin);
        B.add(SPH, basic(i % 2 ? 0xffe066 : 0xff8fd0), Math.cos(a) * R, Math.sin(a) * R, 0.9, 0.25, 0.25, 0.25, 0, 0, 0, spin);
        var cab = new T.Group(); cab.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); spin.add(cab);
        B.add(BOX, lam(cabCols[i % 6]), 0, -1.4, 0, 1.6, 1.4, 1.4, 0, 0, 0, cab);
        B.add(CONE, lam(cabCols[i % 6]), 0, -0.4, 0, 1.1, 0.6, 1.1, 0, Math.PI / 4, 0, cab);
        cabs.push(cab);
      }
      B.add(CYL, lam(0xaaaaaa), 0, 0, 0, 1.0, 2.4, 1.0, Math.PI / 2, 0, 0, wheel);
      B.add(BOX, lam(0xffffff), -6, -10.5, 0, 0.5, 23, 0.5, 0, 0, -0.3, wheel); B.add(BOX, lam(0xffffff), 6, -10.5, 0, 0.5, 23, 0.5, 0, 0, 0.3, wheel);
      B.anim.push(function (dt, t) { spin.rotation.z = t * 0.08; cabs.forEach(function (c) { c.rotation.z = -spin.rotation.z; }); });
      // tenda de circo atrás da cerca sul
      var tent = new T.Group(); tent.position.set(-6, 0, 48); B.g.add(tent);
      for (i = 0; i < 16; i++) {
        var seg = new T.Mesh(new T.CylinderGeometry(0, 12, 10, 1, 1, true, i / 16 * Math.PI * 2, Math.PI * 2 / 16), lam(i % 2 ? 0xff3b5c : 0xffffff, { side: T.DoubleSide }));
        seg.position.y = 11; tent.add(seg);
        var wall = new T.Mesh(new T.CylinderGeometry(12, 12, 6, 1, 1, true, i / 16 * Math.PI * 2, Math.PI * 2 / 16), lam(i % 2 ? 0xffffff : 0xff3b5c, { side: T.DoubleSide }));
        wall.position.y = 3; tent.add(wall);
      }
      B.add(SPH, lam(0xffd23f), 0, 16.3, 0, 0.5, 0.5, 0.5, 0, 0, 0, tent);
      // montanha-russa a leste
      var pts = [];
      for (i = 0; i <= 80; i++) { var u = i / 80 * Math.PI * 2; pts.push(new T.Vector3(48 + Math.cos(u) * 10, 6 + Math.sin(u * 3) * 4 + 4, Math.sin(u) * 30)); }
      var curve = new T.CatmullRomCurve3(pts, true);
      var track = new T.Mesh(new T.TubeGeometry(curve, 200, 0.35, 6, true), lam(0xff3b5c)); B.g.add(track);
      for (i = 0; i < 20; i++) { var pp = curve.getPoint(i / 20); B.add(CYL, lam(0xffffff), pp.x, pp.y / 2, pp.z, 0.15, pp.y, 0.15); }
      var cart = B.add(BOX, lam(0xffd23f), 0, 0, 0, 1.2, 0.8, 2);
      B.anim.push(function (dt, t) { var u = (t * 0.05) % 1, p1 = curve.getPoint(u), p2 = curve.getPoint((u + 0.002) % 1); cart.position.copy(p1); cart.position.y += 0.6; cart.lookAt(p2.x, p2.y + 0.6, p2.z); });
      // balões e postes de luz
      var balloons = [], bc = [0xff3b5c, 0xffd23f, 0x1fb6ff, 0x3ee07a, 0xff5fb4, 0x8a3dff], rr = rnd(3);
      for (i = 0; i < 26; i++) {
        var bx = (rr() - 0.5) * 50, bz = (rr() - 0.5) * 50;
        if (Math.abs(bx) < 6 && Math.abs(bz) < 6) continue;
        var bl = B.add(SPH, lam(bc[i % 6]), bx, 7 + rr() * 6, bz, 0.5, 0.62, 0.5);
        bl.castShadow = false; bl.userData.ph = rr() * 6; balloons.push(bl);
      }
      B.anim.push(function (dt, t) { balloons.forEach(function (b) { b.position.y += Math.sin(t + b.userData.ph) * 0.004; }); });
      [[-6, -12], [6, 12], [-26, 0], [26, -2], [12, -6], [-12, 6]].forEach(function (l) {
        B.add(CYL, lam(0x333344), l[0], 2, l[1], 0.08, 4, 0.08);
        B.add(SPH, basic(0xfff2b0), l[0], 4.1, l[1], 0.3, 0.3, 0.3);
      });
      // bandeirinhas
      var flagCols = [0xff3b5c, 0xffd23f, 0x1fb6ff, 0x3ee07a];
      [[-30, -30, 30, 30], [-30, 30, 30, -30]].forEach(function (L) {
        for (var k = 1; k < 40; k++) {
          var f = k / 40, x = L[0] + (L[2] - L[0]) * f, z = L[1] + (L[3] - L[1]) * f, y = 7.5 - Math.sin(f * Math.PI) * 1.5;
          if (Math.abs(x) < 6 && Math.abs(z) < 6) continue;
          B.add(CONE, lam(flagCols[k % 4], { side: T.DoubleSide }), x, y - 0.3, z, 0.25, 0.5, 0.02, Math.PI, Math.PI / 4, 0).castShadow = false;
        }
      });
      // árvores de fora
      outsideTrees(B, 'round', 60);
    },
    halloween: function (B) {
      // lua cheia
      var moon = new T.Mesh(new T.SphereGeometry(6, 24, 16), new T.MeshBasicMaterial({ color: 0xfff6d0, fog: false }));
      moon.position.set(-50, 45, -70); B.g.add(moon);
      var halo = new T.Sprite(new T.SpriteMaterial({ map: canvasTex(128, 128, function (g) { var gr = g.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, 'rgba(255,240,200,0.6)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), fog: false, transparent: true, depthWrite: false }));
      halo.scale.set(40, 40, 1); halo.position.copy(moon.position); B.g.add(halo);
      // casarão assombrado atrás da cerca norte
      var house = new T.Group(); house.position.set(4, 0, -46); B.g.add(house);
      B.add(BOX, lam(0x2a2433), 0, 6, 0, 22, 12, 8, 0, 0, 0, house);
      B.add(BOX, lam(0x2a2433), -8, 14, 0, 5, 6, 5, 0, 0, 0, house);
      B.add(CONE, lam(0x1a1420), -8, 19, 0, 4, 4, 4, 0, Math.PI / 4, 0, house);
      B.add(CONE, lam(0x1a1420), 2, 15, 0, 13, 6, 5.5, 0, Math.PI / 4, 0, house);
      var win = basic(0xffb347), rr = rnd(5);
      for (var i = 0; i < 12; i++) {
        var wx = -9 + (i % 6) * 3.6, wy = 3 + Math.floor(i / 6) * 4.5;
        B.add(BOX, rr() < 0.6 ? win : lam(0x0a0a10), wx, wy, 4.01, 1.4, 2, 0.05, 0, 0, 0, house);
      }
      B.add(BOX, win, -8, 14, 2.51, 1.2, 1.6, 0.05, 0, 0, 0, house);
      // morcegos voando
      var bats = [];
      var wingGeo = new T.PlaneGeometry(0.6, 0.25);
      for (i = 0; i < 14; i++) {
        var bat = new T.Group();
        var body = new T.Mesh(SPH, lam(0x0a0a0a)); body.scale.set(0.12, 0.1, 0.16); bat.add(body);
        var wl = new T.Mesh(wingGeo, lam(0x0a0a0a, { side: T.DoubleSide })); wl.position.x = -0.3; wl.rotation.x = -Math.PI / 2; bat.add(wl);
        var wr = new T.Mesh(wingGeo, lam(0x0a0a0a, { side: T.DoubleSide })); wr.position.x = 0.3; wr.rotation.x = -Math.PI / 2; bat.add(wr);
        bat.userData = { r: 6 + rr() * 18, h: 6 + rr() * 8, s: 0.3 + rr() * 0.5, ph: rr() * 6, wl: wl, wr: wr };
        B.g.add(bat); bats.push(bat);
      }
      // névoa no chão
      var fogTex = canvasTex(128, 128, function (g) { var gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(180,170,220,0.35)'); gr.addColorStop(1, 'rgba(180,170,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
      var mists = [];
      for (i = 0; i < 22; i++) {
        var mist = new T.Mesh(new T.PlaneGeometry(14, 14), new T.MeshBasicMaterial({ map: fogTex, transparent: true, depthWrite: false }));
        mist.rotation.x = -Math.PI / 2; mist.position.set((rr() - 0.5) * 56, 0.25 + rr() * 0.3, (rr() - 0.5) * 56); mist.userData.ph = rr() * 6;
        B.g.add(mist); mists.push(mist);
      }
      // luzes das abóboras do centro
      [[6, 7], [-6, -7]].forEach(function (p) { var l = new T.PointLight(0xff8a2a, 1.6, 10); l.position.set(p[0], 1.2, p[1]); B.g.add(l); });
      var purple = new T.PointLight(0x9a5aff, 1.2, 16); purple.position.set(0, 3, 0); B.g.add(purple);
      // velas
      [[1.6, 1.6], [-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6]].forEach(function (p) {
        B.add(CYL, lam(0xf2ead8), p[0], 0.15, p[1], 0.06, 0.3, 0.06);
        B.add(SPH, basic(0xffb347), p[0], 0.36, p[1], 0.04, 0.07, 0.04);
      });
      B.anim.push(function (dt, t) {
        bats.forEach(function (b) {
          var u = b.userData, a = t * u.s + u.ph;
          b.position.set(Math.cos(a) * u.r, u.h + Math.sin(t * 2 + u.ph) * 0.8, Math.sin(a) * u.r);
          b.rotation.y = -a;
          var f = Math.sin(t * 18 + u.ph) * 0.8; u.wl.rotation.y = f; u.wr.rotation.y = -f;
        });
        mists.forEach(function (m) { m.position.x += Math.sin(t * 0.2 + m.userData.ph) * 0.01; m.material.opacity = 0.7 + Math.sin(t * 0.5 + m.userData.ph) * 0.3; });
        purple.intensity = 1.0 + Math.sin(t * 3) * 0.3;
      });
      outsideTrees(B, 'dead', 40);
    },
    floresta: function (B) {
      outsideTrees(B, 'pine', 140);
      // telhado da cabana
      var roof = new T.Group(); roof.position.set(14, 3.2, -14); B.g.add(roof);
      B.add(BOX, lam(0x5a3420), 0, 0.9, -2.2, 9.4, 0.15, 5.2, 0.6, 0, 0, roof);
      B.add(BOX, lam(0x5a3420), 0, 0.9, 2.2, 9.4, 0.15, 5.2, -0.6, 0, 0, roof);
      B.add(BOX, lam(0x3a2a1a), 15.5, 2.0, -13.5, 0.6, 2.2, 0.6); // chaminé (sem colisão, acima)
      B.add(BOX, basic(0xffcf7a), 14, 1.8, -18.22, 1.2, 0.9, 0.04);
      // fogueira
      var fireG = new T.Group(); fireG.position.set(-15, 0, 15); B.g.add(fireG);
      for (var i = 0; i < 8; i++) B.add(SPH, lam(0x666670), Math.cos(i / 8 * 6.28) * 0.7, 0.1, Math.sin(i / 8 * 6.28) * 0.7, 0.2, 0.15, 0.2, 0, 0, 0, fireG);
      B.add(CYL, lam(0x4a2a14), 0, 0.15, 0, 0.08, 1, 0.08, 0, 0, Math.PI / 2, fireG); B.add(CYL, lam(0x4a2a14), 0, 0.15, 0, 0.08, 1, 0.08, Math.PI / 2, 0, 0, fireG);
      var flames = [];
      for (i = 0; i < 3; i++) { var fl = B.add(CONE, new T.MeshBasicMaterial({ color: i ? 0xffb020 : 0xff5a10, transparent: true, opacity: 0.85 }), 0, 0.5, 0, 0.3 - i * 0.07, 0.9 - i * 0.2, 0.3 - i * 0.07, 0, 0, 0, fireG); fl.castShadow = false; flames.push(fl); }
      var fireL = new T.PointLight(0xff8a30, 1.5, 9); fireL.position.set(-15, 1.2, 15); B.g.add(fireL);
      // arbustos, flores e cogumelos
      var rr = rnd(77), bush = lam(0x3f8a33), bush2 = lam(0x2f7428);
      for (i = 0; i < 40; i++) {
        var x = (rr() - 0.5) * 56, z = (rr() - 0.5) * 56;
        if (S.BOXES.some(function (b) { return x > b.min[0] - 0.8 && x < b.max[0] + 0.8 && z > b.min[2] - 0.8 && z < b.max[2] + 0.8; })) continue;
        var t = rr();
        if (t < 0.5) { var s = 0.4 + rr() * 0.4; B.add(SPH, rr() < 0.5 ? bush : bush2, x, s * 0.5, z, s, s * 0.8, s).castShadow = false; }
        else if (t < 0.8) { B.add(CYL, lam(0xf2ead8), x, 0.1, z, 0.04, 0.2, 0.04); B.add(SPH, lam(0xd83a2a), x, 0.22, z, 0.12, 0.07, 0.12); }
        else { B.add(SPH, lam([0xffe066, 0xff8fd0, 0xffffff][i % 3]), x, 0.12, z, 0.07, 0.07, 0.07).castShadow = false; }
      }
      // vaga-lumes / partículas de luz
      var flies = [];
      for (i = 0; i < 30; i++) { var f = B.add(SPH, basic(0xeaff8a), (rr() - 0.5) * 50, 0.5 + rr() * 3, (rr() - 0.5) * 50, 0.04, 0.04, 0.04); f.castShadow = false; f.userData.ph = rr() * 6; flies.push(f); }
      B.anim.push(function (dt, t) {
        flames.forEach(function (fl, k) { fl.scale.y = (0.9 - k * 0.2) * (0.85 + Math.sin(t * 13 + k * 2) * 0.15); });
        fireL.intensity = 1.3 + Math.sin(t * 17) * 0.25 + Math.sin(t * 7) * 0.15;
        flies.forEach(function (f) { f.position.x += Math.sin(t + f.userData.ph) * 0.01; f.position.y += Math.cos(t * 1.3 + f.userData.ph) * 0.006; });
      });
    }
  };

  // ---------- decoração dos mapas de Castelo-ES ----------
  DECOR.praca = function (B) {
    // coreto: anel e telhado
    B.add(CYL, lam(0xf4efe6), 0, 4.95, 0, 3.5, 0.3, 3.5);
    var roof = new T.Mesh(new T.ConeGeometry(4.6, 1.8, 8), lam(0xb8572e, { roughness: 0.8 })); roof.position.set(0, 6.0, 0); roof.rotation.y = Math.PI / 8; roof.castShadow = true; B.g.add(roof);
    B.add(SPH, lam(0xf4efe6), 0, 7.0, 0, 0.25, 0.25, 0.25);
    // bandeirinhas cruzando a praça
    var lines = [];
    [-18, -6, 6, 18].forEach(function (v) { lines.push([[-29, v], [29, v]]); lines.push([[v, -29], [v, 29]]); });
    var tri = new T.ShapeGeometry(new T.Shape([new T.Vector2(-0.18, 0), new T.Vector2(0.18, 0), new T.Vector2(0, -0.42)]));
    var count = 0; lines.forEach(function (l) { count += Math.floor(58 / 0.55); });
    var flags = new T.InstancedMesh(tri, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.9 }), count);
    var cols = [0xff3b5c, 0xffd23f, 0x1fb6ff, 0x3ee07a, 0xff7a1a, 0xffffff, 0x8a3dff], m4 = new T.Matrix4(), q = new T.Quaternion(), k = 0, c = new T.Color();
    var linePts = [];
    lines.forEach(function (l) {
      var n = Math.floor(58 / 0.55), ax = l[0][0], az = l[0][1], bx = l[1][0], bz = l[1][1];
      var yaw = Math.atan2(bx - ax, bz - az) + Math.PI / 2; q.setFromAxisAngle(new T.Vector3(0, 1, 0), yaw);
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = 5.4 - Math.sin(t * Math.PI) * 1.1;
        m4.compose(new T.Vector3(x, y, z), q, new T.Vector3(1, 1, 1)); flags.setMatrixAt(k, m4); flags.setColorAt(k, c.setHex(cols[k % cols.length])); k++;
        if (i) linePts.push(linePts[linePts.length - 1].clone()); linePts.push(new T.Vector3(x, y, z));
      }
    });
    flags.count = k; B.g.add(flags);
    var lg = new T.BufferGeometry().setFromPoints(linePts); B.g.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x333333 })));
    // cidade em volta e morros
    cityBlocks(B, 41, 26, 36, 55, 8, 20);
    outsideTrees(B, 'round', 30);
    var flagT = flags;
    B.anim.push(function (dt, t) { flagT.rotation.y = 0; });
  };
  DECOR.castelao = function (B) {
    // grande cobertura em arco com treliças
    var SPAN = 36, PEAK = 17, Z0 = -34, Z1 = 34;
    function yA(x) { return PEAK * (1 - (x / SPAN) * (x / SPAN)); }
    var steel = new T.LineBasicMaterial({ color: 0x4a443c }), segs = [], i, x;
    for (var z = Z0; z <= Z1; z += 4) {
      for (i = 0; i < 48; i++) {
        var x0 = -SPAN + i * (2 * SPAN / 48), x1 = x0 + 2 * SPAN / 48;
        segs.push(x0, yA(x0), z, x1, yA(x1), z); segs.push(x0, yA(x0) - 1.2, z, x1, yA(x1) - 1.2, z);
        segs.push(x0, yA(x0), z, x1, yA(x1) - 1.2, z); segs.push(x0, yA(x0) - 1.2, z, x0, yA(x0), z);
      }
    }
    for (i = 0; i <= 24; i++) { x = -SPAN + i * (2 * SPAN / 24); segs.push(x, yA(x) - 0.6, Z0, x, yA(x) - 0.6, Z1); }
    for (z = Z0; z < Z1; z += 4) for (i = 0; i < 24; i += 2) { x = -SPAN + i * (2 * SPAN / 24); var x2 = x + 2 * SPAN / 24; segs.push(x, yA(x) - 0.6, z, x2, yA(x2) - 0.6, z + 4); }
    var tg = new T.BufferGeometry(); tg.setAttribute('position', new T.Float32BufferAttribute(segs, 3));
    B.g.add(new T.LineSegments(tg, steel));
    // casca do telhado
    var NX = 48, pos = [], idx = [];
    for (i = 0; i <= NX; i++) { x = -SPAN + i * (2 * SPAN / NX); pos.push(x, yA(x) + 0.15, Z0 - 1, x, yA(x) + 0.15, Z1 + 1); }
    for (i = 0; i < NX; i++) { var a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    var rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); rg.setIndex(idx); rg.computeVertexNormals();
    var rm = new T.Mesh(rg, new T.MeshStandardMaterial({ color: 0x6a5a48, roughness: 0.9, metalness: 0.3, side: T.DoubleSide }));
    rm.castShadow = false; B.g.add(rm);
    // arcos laterais (vigas mestras) mais grossos
    [Z0, Z1].forEach(function (zz) {
      var pts = []; for (i = 0; i <= 40; i++) { x = -SPAN + i * (2 * SPAN / 40); pts.push(new T.Vector3(x, yA(x), zz)); }
      var tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 80, 0.45, 8, false), lam(0x4a443c, { metalness: 0.6, roughness: 0.5 })); B.g.add(tube);
    });
    // faixas coloridas penduradas sob a cobertura
    var bc = [0xff7a1a, 0x1fb6ff, 0xffd23f, 0x3ee07a, 0xff3b5c, 0x8a3dff];
    for (i = 0; i < 8; i++) {
      var bx = -21 + i * 6, banner = canvasTex(128, 64, (function (col) { return function (g) {
        var hex = '#' + ('000000' + col.toString(16)).slice(-6); g.fillStyle = '#f6f2ea'; g.fillRect(0, 0, 128, 64);
        g.fillStyle = hex; g.beginPath(); g.arc(30, 32, 22, 0, 6.3); g.fill(); g.fillRect(60, 14, 56, 10); g.fillRect(60, 30, 40, 8); g.fillRect(60, 44, 50, 8);
      }; })(bc[i % 6]), 1, 1);
      var bm = new T.Mesh(new T.PlaneGeometry(3.6, 1.8), new T.MeshStandardMaterial({ map: banner, side: T.DoubleSide, roughness: 0.9 }));
      bm.position.set(bx, 9.5, -22); B.g.add(bm);
      B.add(BOX, lam(0x333333), bx, 9.5 + 0.95, -22, 3.8, 0.05, 0.05);
    }
    cityBlocks(B, 77, 24, 40, 60, 10, 24);
    outsideTrees(B, 'round', 40);
  };
  DECOR.casa = function (B) {
    var tile = new T.Mesh(new T.PlaneGeometry(24, 16), tmat('tile', 0xffffff, 8, 6)); tile.rotation.x = -Math.PI / 2; tile.position.set(0, 0.012, -6); tile.receiveShadow = true; B.g.add(tile);
    var grass = new T.Mesh(new T.PlaneGeometry(24, 16), lam(0x5a9a3a, { roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.position.set(0, 0.012, -22); grass.receiveShadow = true; B.g.add(grass);
    var white = lam(0xf6f6f2, { roughness: 0.5 }), glass = lam(0x2c4258, { roughness: 0.08, metalness: 0.6 }), stone = tmat('stone', 0xffffff, 1, 1);
    // portão de grade branco (aberto)
    [[-7.2, 1], [-3.0, -1]].forEach(function (s) {
      var leaf = new T.Group(); leaf.position.set(s[0], 0, 1.85); leaf.rotation.y = s[1] * 1.2; B.g.add(leaf);
      for (var i = 0; i <= 10; i++) B.add(BOX, white, s[1] * (0.1 + i * 0.19), 1.25, 0, 0.035, 2.5, 0.035, 0, 0, 0, leaf);
      B.add(BOX, white, s[1] * 1.05, 0.05, 0, 2.1, 0.06, 0.06, 0, 0, 0, leaf); B.add(BOX, white, s[1] * 1.05, 2.5, 0, 2.1, 0.06, 0.06, 0, 0, 0, leaf); B.add(BOX, white, s[1] * 1.05, 1.0, 0, 2.1, 0.04, 0.04, 0, 0, 0, leaf);
    });
    var arch = new T.Mesh(new T.TorusGeometry(2.1, 0.12, 8, 24, Math.PI), stone); arch.position.set(-5.1, 2.6, 2.02); B.g.add(arch);
    // janelas em arco gradeadas do térreo
    [1.5, 5.5].forEach(function (x) {
      B.add(BOX, glass, x, 1.5, 2.01, 1.6, 1.4, 0.04);
      var top = new T.Mesh(new T.CircleGeometry(0.8, 20, 0, Math.PI), glass); top.position.set(x, 2.2, 2.02); B.g.add(top);
      for (var i = 0; i < 8; i++) B.add(BOX, white, x - 0.7 + i * 0.2, 1.75, 2.06, 0.03, 1.9, 0.03);
      B.add(BOX, white, x, 1.0, 2.06, 1.7, 0.04, 0.04); B.add(BOX, white, x, 1.8, 2.06, 1.7, 0.04, 0.04);
      var tr = new T.Mesh(new T.TorusGeometry(0.85, 0.07, 6, 20, Math.PI), white); tr.position.set(x, 2.2, 2.05); B.g.add(tr);
    });
    // janelas em arco do 2º andar (molduras de pedra)
    [2.5, 8].forEach(function (x) {
      B.add(BOX, stone, x, 4.85, 2.04, 1.9, 1.7, 0.06);
      B.add(BOX, white, x, 4.75, 2.08, 1.5, 1.3, 0.04);
      B.add(BOX, glass, x, 4.75, 2.1, 1.3, 1.1, 0.02);
      var at = new T.Mesh(new T.CircleGeometry(0.75, 20, 0, Math.PI), white); at.position.set(x, 5.4, 2.1); B.g.add(at);
      B.add(BOX, white, x, 4.75, 2.12, 0.05, 1.3, 0.03); B.add(BOX, white, x, 4.75, 2.12, 1.5, 0.05, 0.03);
      for (var k = -1; k <= 1; k++) B.add(BOX, white, x + k * 0.25, 5.65, 2.12, 0.03, 0.5, 0.02);
    });
    // vasos de flores na varanda
    [[-10.8, 0xd8343a], [-8.6, 0xff6fa0], [-5.2, 0xd8343a]].forEach(function (f) {
      B.add(CYL, lam(0xb8572e), f[0], 4.62, 1.85, 0.18, 0.3, 0.18);
      for (var i = 0; i < 4; i++) B.add(SPH, lam(i % 2 ? f[1] : 0x3f8a33), f[0] + Math.cos(i * 1.6) * 0.1, 4.92 + (i % 2) * 0.05, 1.85 + Math.sin(i * 1.6) * 0.1, 0.14, 0.12, 0.14);
    });
    // beirais de telha colonial
    var tg = new T.CylinderGeometry(0.11, 0.11, 0.55, 8, 1, true, 0, Math.PI); tg.rotateZ(Math.PI / 2); tg.rotateY(Math.PI / 2);
    var tiles = new T.InstancedMesh(tg, lam(0xc0622e, { side: T.DoubleSide, roughness: 0.8 }), 400), mm = new T.Matrix4(), qq = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -0.35), n = 0;
    [3.32, 6.5].forEach(function (y) { for (var x = -11.9; x <= 11.9 && n < 400; x += 0.22) { mm.compose(new T.Vector3(x, y, 2.2), qq, new T.Vector3(1, 1, 1)); tiles.setMatrixAt(n++, mm); } });
    tiles.count = n; tiles.castShadow = true; B.g.add(tiles);
    B.add(BOX, stone, 0, 3.27, 2.05, 24.2, 0.12, 0.5); B.add(BOX, white, 0, 6.42, 2.05, 24.2, 0.1, 0.5);
    // cobertura do terraço (telha metálica)
    B.add(BOX, lam(0x5a5f66, { metalness: 0.7, roughness: 0.45 }), 0, 9.5, -2, 24.6, 0.08, 8.6, 0.05, 0, 0);
    for (var i = 0; i < 6; i++) B.add(BOX, lam(0x3a3a3a), -10 + i * 4, 9.35, -2, 0.12, 0.18, 8.4);
    // janelas nos fundos e nas laterais
    [1.6, 4.9, 8.0].forEach(function (y) {
      [-7, 6].forEach(function (x) { B.add(BOX, white, x, y, -14.03, 1.5, 1.2, 0.05); B.add(BOX, glass, x, y, -14.06, 1.3, 1.0, 0.03); B.add(BOX, white, x, y, -14.08, 0.05, 1.0, 0.03); });
    });
        // varal e plantas no quintal
    B.add(CYL, lam(0x888888), -10, 1.1, -17, 0.04, 2.2, 0.04); B.add(CYL, lam(0x888888), -4, 1.1, -17, 0.04, 2.2, 0.04);
    B.add(BOX, lam(0xeeeeee), -7, 2.1, -17, 6, 0.02, 0.02);
    [[-8.5, 0x4a8ad8], [-7.2, 0xff6fa0], [-5.8, 0xffffff]].forEach(function (c) { B.add(BOX, lam(c[1], { side: T.DoubleSide }), c[0], 1.7, -17, 0.8, 0.8, 0.02); });
    cityBlocks(B, 91, 26, 38, 58, 6, 14);
    outsideTrees(B, 'round', 34);
  };

  function outsideTrees(B, type, n) {
    var rr = rnd(type.length * 101 + n);
    var trunkG = new T.CylinderGeometry(0.3, 0.4, 1, 12);
    var trunks = new T.InstancedMesh(trunkG, lam(type === 'dead' ? 0x1a120e : 0x5a3a22), n);
    var tops = type === 'dead' ? null : new T.InstancedMesh(type === 'pine' ? new T.ConeGeometry(1, 1, 16) : new T.IcosahedronGeometry(1, 3), lam(type === 'pine' ? 0x2a5f26 : 0x4fae3a, { roughness: 0.85 }), n * (type === 'pine' ? 2 : 1));
    var m = new T.Matrix4(), q = new T.Quaternion(), k = 0;
    for (var i = 0; i < n; i++) {
      var a = rr() * Math.PI * 2, r = 34 + rr() * 26;
      var x = Math.cos(a) * r, z = Math.sin(a) * r, h = 5 + rr() * 5;
      if (type !== 'pine' && Math.abs(x) < 22 && z < -38 && z > -60) { x += 30; } // abre espaço p/ roda-gigante/casa
      m.compose(new T.Vector3(x, h / 2 * (type === 'pine' ? 0.5 : 1), z), q, new T.Vector3(1, type === 'pine' ? h * 0.5 : h, 1)); trunks.setMatrixAt(i, m);
      if (tops) {
        if (type === 'pine') {
          m.compose(new T.Vector3(x, h * 0.55, z), q, new T.Vector3(h * 0.35, h * 0.6, h * 0.35)); tops.setMatrixAt(k++, m);
          m.compose(new T.Vector3(x, h * 0.95, z), q, new T.Vector3(h * 0.25, h * 0.5, h * 0.25)); tops.setMatrixAt(k++, m);
        } else { m.compose(new T.Vector3(x, h + 1, z), q, new T.Vector3(2.4, 2.2, 2.4)); tops.setMatrixAt(k++, m); }
      }
    }
    B.g.add(trunks); if (tops) B.g.add(tops);
  }

  // ---------- fachadas (lojas da praça, casas do outro lado da rua) ----------
  var AWN = [0xd8343a, 0x2f7ab8, 0x3a9a4a, 0xf0a020, 0x8a3dbf, 0xe86a2a];
  var FAC = [0xf3e6c8, 0xe9d2d2, 0xd4e4ee, 0xe6efd2, 0xf6d8b0, 0xf0f0ea];
  var stripeCache = {};
  function stripeMat(color) {
    if (!stripeCache[color]) {
      var hex = '#' + ('000000' + color.toString(16)).slice(-6);
      var t = canvasTex(128, 32, function (g) { for (var i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f6f2ea' : hex; g.fillRect(i * 16, 0, 16, 32); } }, 3, 1);
      t.encoding = T.sRGBEncoding;
      stripeCache[color] = new T.MeshStandardMaterial({ map: t, roughness: 0.9 });
    }
    return stripeCache[color];
  }
  function cityBlocks(B, seed, n, rmin, rmax, hmin, hmax, skip) {
    var r = rnd(seed);
    for (var i = 0; i < n; i++) {
      var a = r() * Math.PI * 2, d = rmin + r() * (rmax - rmin), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (skip && skip(x, z)) continue;
      var w = 6 + r() * 8, h = hmin + r() * (hmax - hmin), dp = 6 + r() * 8;
      var m = B.add(BOX, tmat('windows', FAC[Math.floor(r() * FAC.length)], Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / 4))), x, h / 2, z, w, h, dp, 0, Math.atan2(x, z), 0);
      m.castShadow = false;
      B.add(BOX, lam(0xb8572e), x, h + 0.25, z, w + 0.4, 0.5, dp + 0.4, 0, Math.atan2(x, z), 0).castShadow = false;
    }
  }
  function facadeRow(B, b, shop) {
    var sx = b.max[0] - b.min[0], sy = b.max[1] - b.min[1], sz = b.max[2] - b.min[2];
    var cx = (b.min[0] + b.max[0]) / 2, cz = (b.min[2] + b.max[2]) / 2, long = sx > sz, len = Math.max(sx, sz);
    var nIn = long ? (cz < 0 ? 1 : -1) : (cx < 0 ? 1 : -1); // lado de dentro do mapa
    var face = long ? cz + nIn * sz / 2 : cx + nIn * sx / 2;
    B.add(BOX, tmat('plaster', b.color, Math.max(1, len / 4), Math.max(1, sy / 4)), cx, sy / 2, cz, sx, sy, sz);
    var r = rnd(Math.round(Math.abs(cx * 7 + cz * 13)) + 3);
    var seg = shop ? 6 : 7, n = Math.floor(len / seg);
    function put(geo, mat, o, d, y, w, h, t, rot) {
      var m = B.add(geo, mat, long ? cx - len / 2 + o : face + nIn * d, y, long ? face + nIn * d : cz - len / 2 + o, long ? w : t, h, long ? t : w);
      if (rot) { if (long) m.rotation.x = nIn * rot; else m.rotation.z = -nIn * rot; }
      return m;
    }
    for (var i = 0; i < n; i++) {
      var o = (i + 0.5) * seg, fc = FAC[Math.floor(r() * FAC.length)], ac = AWN[Math.floor(r() * AWN.length)];
      put(BOX, tmat('plaster', fc, 2, 2), o, 0.05, sy / 2, seg - 0.3, sy, 0.1);
      put(BOX, lam(0xd8d2c4), o - seg / 2 + 0.1, 0.12, sy / 2, 0.2, sy, 0.15);
      if (shop) {
        put(BOX, lam(0x2c4258, { roughness: 0.08, metalness: 0.6 }), o - 0.8, 0.12, 1.4, seg * 0.45, 2.2, 0.05);   // vitrine
        put(BOX, lam(0x5a3a22), o + seg * 0.28, 0.12, 1.15, 1.2, 2.3, 0.06);                                    // porta
        for (var k = 0; k < 3; k++) put(BOX, lam([0xff8fb0, 0xffd23f, 0x8fd0ff, 0xffffff][Math.floor(r() * 4)]), o - 1.6 + k * 0.8, 0.2, 0.9 + r() * 0.6, 0.35, 0.5, 0.2); // produtos na vitrine
        put(BOX, lam(new T.Color(fc).multiplyScalar(0.8).getHex()), o, 0.13, 3.05, seg - 0.6, 0.45, 0.05);    // letreiro sem nome
        var aw = put(BOX, stripeMat(ac), o, 0.8, 2.75, seg - 0.6, 0.06, 1.5, 0.32);                            // toldo
        aw.castShadow = true;
        put(BOX, lam(0x3f5a74, { roughness: 0.2, metalness: 0.4 }), o - 1.2, 0.12, 4.6, 1.2, 1.0, 0.05);       // janela do 2º andar
        put(BOX, lam(0x3f5a74, { roughness: 0.2, metalness: 0.4 }), o + 1.2, 0.12, 4.6, 1.2, 1.0, 0.05);
      } else {
        put(BOX, lam(0x6a4a30), o - 1.8, 0.12, 1.1, 1.0, 2.2, 0.06);
        put(BOX, lam(0x3f5a74, { roughness: 0.2, metalness: 0.4 }), o + 0.8, 0.12, 1.5, 1.6, 1.2, 0.05);
        put(BOX, lam(0x3f5a74, { roughness: 0.2, metalness: 0.4 }), o - 1.2, 0.12, 4.6, 1.4, 1.2, 0.05);
        put(BOX, lam(0x3f5a74, { roughness: 0.2, metalness: 0.4 }), o + 1.4, 0.12, 4.6, 1.4, 1.2, 0.05);
        put(BOX, lam(0xb8572e), o, 0.5, sy - 0.1, seg, 0.15, 1.0, 0.25);                                       // beiral de telha
      }
    }
  }

  // ---------- céu em degradê e morros no horizonte ----------
  var SKY = {
    neon: [0x0a0420, 0x6a2a9a, 0xff5fb4], parque: [0x2f8fe8, 0x9fd8ff, 0xfff1d6],
    halloween: [0x02010a, 0x1c0f34, 0x5a2a4a], floresta: [0x3f9ad8, 0xb5e3f0, 0xf4f0d0],
    praca: [0x2f8ae0, 0x9fd0f5, 0xfaf0dc], castelao: [0x8aa4b8, 0xd8e2e8, 0xf2f2ee], casa: [0x2a86e0, 0x9cd0f4, 0xfaf2e0]
  };
  function skyDome(th) {
    var id = Object.keys(THEMES).filter(function (k) { return THEMES[k] === th; })[0], c = SKY[id];
    var mat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new T.Color(c[0]) }, mid: { value: new T.Color(c[1]) }, bot: { value: new T.Color(c[2]) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.12 ? mix(mid, top, smoothstep(0.12, 0.7, h)) : mix(bot, mid, smoothstep(-0.05, 0.12, h)); gl_FragColor = vec4(c, 1.0); }'
    });
    var m = new T.Mesh(new T.SphereGeometry(260, 32, 16), mat); m.renderOrder = -10; m.frustumCulled = false;
    // nuvens fofas (dia) ou estrelas (noite)
    var g = new T.Group(); g.add(m);
    if (id === 'parque' || id === 'floresta' || id === 'praca' || id === 'castelao' || id === 'casa') {
      var cm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.35, fog: false }), r = rnd(5);
      for (var i = 0; i < 14; i++) {
        var a = r() * 6.28, d = 170 + r() * 40, cg = new T.Group();
        cg.position.set(Math.cos(a) * d, 45 + r() * 30, Math.sin(a) * d);
        for (var k = 0; k < 5; k++) { var s = 6 + r() * 7, b = new T.Mesh(SPH, cm); b.scale.set(s * 1.4, s * 0.8, s); b.position.set((k - 2) * 7 + r() * 3, r() * 3, r() * 4); cg.add(b); }
        cg.lookAt(0, cg.position.y, 0); g.add(cg);
      }
    } else {
      var n = 400, pos = new Float32Array(n * 3), r2 = rnd(9);
      for (var j = 0; j < n; j++) { var u = r2() * 6.28, v = 0.15 + r2() * 1.3; pos[j * 3] = Math.cos(u) * Math.cos(v) * 245; pos[j * 3 + 1] = Math.sin(v) * 245; pos[j * 3 + 2] = Math.sin(u) * Math.cos(v) * 245; }
      var sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(pos, 3));
      g.add(new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false })));
    }
    return g;
  }
  function hills(id, th) {
    var col = { neon: 0x1c1038, parque: 0x5c9e46, halloween: 0x0e1410, floresta: 0x2f5a26, praca: 0x3f7a36, castelao: 0x467a3a, casa: 0x3f7a36 }[id];
    var geo = new T.CylinderGeometry(200, 200, 30, 96, 6, true), p = geo.attributes.position, r = rnd(id.length * 7);
    var ph = [r() * 6, r() * 6, r() * 6];
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
      var h = 6 + Math.sin(a * 3 + ph[0]) * 5 + Math.sin(a * 7 + ph[1]) * 3 + Math.sin(a * 13 + ph[2]) * 1.5;
      var t = (y + 15) / 30; p.setY(i, t * Math.max(2, h + 10) - 1);
    }
    geo.computeVertexNormals();
    var m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: col, roughness: 1, side: T.BackSide, fog: false }));
    return m;
  }

  // ---------- montagem ----------
  var current = null;
  function build(scene, lights, index) {
    if (current) { scene.remove(current.group); current.group.traverse(function (o) { if (o.geometry && o.geometry !== BOX && o.geometry !== CYL && o.geometry !== CONE && o.geometry !== SPH) o.geometry.dispose(); }); }
    var map = S.setMap(index), id = map.id, th = THEMES[id];
    var group = new T.Group(); scene.add(group);
    var B = new Builder(group);
    var floor = new T.Mesh(new T.PlaneGeometry(2 * S.HALF, 2 * S.HALF), new T.MeshStandardMaterial({ map: FLOORS[id](), roughness: 0.9, metalness: 0 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; group.add(floor);
    // terreno de fora
    var outer = new T.Mesh(new T.PlaneGeometry(260, 260), new T.MeshStandardMaterial({ color: { neon: 0x120a24, parque: 0x6aa84f, halloween: 0x141a12, floresta: 0x3a6a2a, praca: 0x6a6660, castelao: 0x6a6a66, casa: 0x5c5a55 }[id], roughness: 1 }));
    outer.rotation.x = -Math.PI / 2; outer.position.y = -0.02; group.add(outer);
    S.BOXES.forEach(function (b) { drawBox(B, b, id); });
    DECOR[id](B);
    scene.background = new T.Color(th.bg);
    group.add(skyDome(th));
    group.add(hills(id, th));
    scene.fog = new T.Fog(th.fog[0], th.fog[1], th.fog[2]);
    lights.hemi.color.setHex(th.hemi[0]); lights.hemi.groundColor.setHex(th.hemi[1]); lights.hemi.intensity = th.hemi[2];
    lights.sun.color.setHex(th.sun[0]); lights.sun.intensity = th.sun[1]; lights.sun.position.set(th.sunPos[0], th.sunPos[1], th.sunPos[2]);
    current = { group: group, anim: B.anim, map: map };
    return current;
  }
  function update(dt, t) { if (current) current.anim.forEach(function (f) { f(dt, t); }); }

  window.MAP_VIEW = { build: build, update: update };
})();
