// maps.js — visual dos 4 cenários (o desenho de colisão vem do shared.js).
(function () {
  'use strict';
  var T = THREE, S = window.SHARED;
  var BOX = new T.BoxGeometry(1, 1, 1), CYL = new T.CylinderGeometry(1, 1, 1, 28), CONE = new T.ConeGeometry(1, 1, 28), SPH = new T.SphereGeometry(1, 32, 20);
  var matCache = {};
  function lam(color, extra) {
    var key = color + JSON.stringify(extra || {});
    if (!matCache[key]) {
      var o = Object.assign({ color: color, roughness: 0.72, metalness: 0.0, envMapIntensity: 0.3 }, extra || {});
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
  // gera um mapa de relevo (normal map) a partir do desenho da textura
  var nrmCache = {};
  function normalCanvas(src, key, strength) {
    if (nrmCache[key]) return nrmCache[key];
    var w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data;
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d'), out = g.createImageData(w, h), o = out.data, k = strength || 2;
    function L(x, y) { x = (x + w) % w; y = (y + h) % h; var i = (y * w + x) * 4; return (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255; }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var dx = (L(x + 1, y) - L(x - 1, y)) * k, dy = (L(x, y + 1) - L(x, y - 1)) * k, nz = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (y * w + x) * 4;
      o[i] = (-dx * nz * 0.5 + 0.5) * 255; o[i + 1] = (dy * nz * 0.5 + 0.5) * 255; o[i + 2] = nz * 255; o[i + 3] = 255;
    }
    g.putImageData(out, 0, 0);
    return (nrmCache[key] = c);
  }
  var NRM_STRENGTH = { stone: 4, concrete: 1.5, tile: 2.5, wood: 2, plaster: 1.2, windows: 1, wire: 0, grass: 1.5, hedge: 4, brick: 3, shutter: 3 };
  var tmatCache = {};
  function tmat(key, color, rx, ry, extra) { // material com textura repetida + relevo
    var k = key + color + '_' + rx.toFixed(1) + '_' + ry.toFixed(1);
    if (!tmatCache[k]) {
      var src = TEX[key]();
      var t = new T.CanvasTexture(src); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; t.encoding = T.sRGBEncoding;
      var o = { color: color, map: t, roughness: 0.85, metalness: 0, envMapIntensity: 0.3 };
      if (NRM_STRENGTH[key]) { var n = new T.CanvasTexture(normalCanvas(src, key, NRM_STRENGTH[key])); n.wrapS = n.wrapT = T.RepeatWrapping; n.repeat.set(rx, ry); o.normalMap = n; o.normalScale = new T.Vector2(1, 1); }
      tmatCache[k] = new T.MeshStandardMaterial(Object.assign(o, extra || {}));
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
    grass: function () { return T2('grass', function (g, w, h) { var r = rnd(41); g.fillStyle = '#4f8a32'; g.fillRect(0, 0, w, h); for (var i = 0; i < 5000; i++) { var v = r(); g.fillStyle = v < 0.4 ? 'rgba(90,150,55,0.9)' : v < 0.8 ? 'rgba(55,105,35,0.9)' : 'rgba(120,170,70,0.8)'; g.fillRect(r() * w, r() * h, 1.5, 2 + r() * 5); } }); },
    hedge: function () { return T2('hedge', function (g, w, h) { var r = rnd(43); g.fillStyle = '#25461a'; g.fillRect(0, 0, w, h); for (var i = 0; i < 3800; i++) { var v = r(), gr = 70 + v * 80 | 0; g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6.28); g.fillStyle = 'rgb(' + (25 + v * 35 | 0) + ',' + gr + ',' + (18 + v * 22 | 0) + ')'; g.beginPath(); g.ellipse(0, 0, 3 + r() * 3.5, 1.5 + r() * 1.8, 0, 0, 6.28); g.fill(); g.restore(); } }); },
    brick: function () { return T2('brick', function (g, w, h) { var r = rnd(47); g.fillStyle = '#d8d0c4'; g.fillRect(0, 0, w, h); for (var y = 0; y < 8; y++) for (var x = -1; x < 5; x++) { var v = 120 + r() * 45 | 0; g.fillStyle = 'rgb(' + (v + 40) + ',' + (v - 30) + ',' + (v - 50) + ')'; g.fillRect(x * 64 + (y % 2) * 32 + 3, y * 32 + 3, 58, 26); } }); },
    shutter: function () { return T2('shutter', function (g, w, h) { g.fillStyle = '#a8acb0'; g.fillRect(0, 0, w, h); for (var y = 0; y < h; y += 8) { var gr = g.createLinearGradient(0, y, 0, y + 8); gr.addColorStop(0, '#c8ccd0'); gr.addColorStop(0.7, '#8a8e92'); gr.addColorStop(1, '#5a5e62'); g.fillStyle = gr; g.fillRect(0, y, w, 8); } }); },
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
    avenida: function () { // asfalto
      return canvasTex(512, 512, function (g) {
        var r = rnd(29); g.fillStyle = '#4a4a4c'; g.fillRect(0, 0, 512, 512);
        for (var k = 0; k < 26000; k++) { var v = r(); g.fillStyle = v < 0.45 ? 'rgba(20,20,22,0.35)' : v < 0.9 ? 'rgba(120,118,112,0.3)' : 'rgba(170,165,155,0.35)'; g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
        for (k = 0; k < 6; k++) { g.strokeStyle = 'rgba(15,15,15,0.35)'; g.lineWidth = 1.5; g.beginPath(); var x = r() * 512, y = r() * 512; g.moveTo(x, y); for (var j = 0; j < 6; j++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
        for (k = 0; k < 5; k++) { g.fillStyle = 'rgba(25,25,28,0.25)'; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 50, 10 + r() * 30, r() * 3, 0, 6.3); g.fill(); }
      }, 6, 24);
    },
    natal: function () { // neve
      return canvasTex(256, 256, function (g) {
        var r = rnd(31); g.fillStyle = '#eef3fa'; g.fillRect(0, 0, 256, 256);
        for (var k = 0; k < 5000; k++) { var v = r(); g.fillStyle = v < 0.5 ? 'rgba(190,205,225,0.35)' : 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(r() * 256, r() * 256, 1 + r() * 3, 0, 6.3); g.fill(); }
        for (k = 0; k < 40; k++) { g.fillStyle = 'rgba(170,185,210,0.25)'; g.beginPath(); g.ellipse(r() * 256, r() * 256, 4, 7, r() * 3, 0, 6.3); g.fill(); }
      }, 12, 12);
    },
    labirinto: function () { // cascalho
      return canvasTex(256, 256, function (g) {
        var r = rnd(37); g.fillStyle = '#b8a888'; g.fillRect(0, 0, 256, 256);
        for (var k = 0; k < 9000; k++) { var v = 120 + r() * 100 | 0; g.fillStyle = 'rgb(' + v + ',' + (v - 10) + ',' + (v - 30) + ')'; g.beginPath(); g.arc(r() * 256, r() * 256, 0.8 + r() * 2, 0, 6.3); g.fill(); }
      }, 16, 16);
    },
    bunker: function () { // concreto com faixas
      return canvasTex(256, 256, function (g) {
        var r = rnd(39); g.fillStyle = '#6e6c68'; g.fillRect(0, 0, 256, 256);
        for (var k = 0; k < 8000; k++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.06)'; g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3); }
        g.strokeStyle = 'rgba(30,30,30,0.5)'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256);
        for (k = 0; k < 3; k++) { g.fillStyle = 'rgba(40,30,20,0.18)'; g.beginPath(); g.ellipse(r() * 256, r() * 256, 20 + r() * 30, 12 + r() * 20, r() * 3, 0, 6.3); g.fill(); }
      }, 12, 12);
    },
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
    floresta:  { bg: 0x9ccfa8, fog: [0xa8d4b0, 20, 75], hemi: [0xe6ffe0, 0x3a4a20, 0.85], sun: [0xfff4d0, 1.0], sunPos: [15, 40, 20] },
    avenida:   { bg: 0xb8d4e8, fog: [0xc4d6e2, 60, 200], hemi: [0xffffff, 0x6a6458, 0.8], sun: [0xfff0d8, 1.0], sunPos: [20, 30, -25] },
    natal:     { bg: 0x0c1430, fog: [0x1a2648, 25, 95], hemi: [0x8aa8ff, 0x2a3048, 0.75], sun: [0xc8d8ff, 0.55], sunPos: [-25, 35, -30] },
    labirinto: { bg: 0x9fd0f5, fog: [0xc8e4f5, 40, 120], hemi: [0xffffff, 0x6a7a50, 0.8], sun: [0xfff1d8, 1.0], sunPos: [18, 36, 14] },
    bunker:    { bg: 0x101214, fog: [0x14161a, 10, 48], hemi: [0x9aa8c0, 0x2a2622, 0.55], sun: [0xcfe0ff, 0.12], sunPos: [5, 40, 5] }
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
      // ---------- v4: avenida, natal, labirintos ----------
      case 'buildings': buildingRow(B, b.max[0], b.min[2] + 1, b.max[2] - 1); break;
      case 'mural': {
        B.add(BOX, tmat('concrete', 0xd8d0c0, ff(len / 4), 1), cx, cy, cz, sx, sy, sz);
        var mu = new T.Mesh(new T.PlaneGeometry(len - 2, sy - 0.5), new T.MeshStandardMaterial({ map: muralTex(len), roughness: 0.85, envMapIntensity: 0.3 }));
        mu.position.set(b.min[0] - 0.01, sy / 2, cz); mu.rotation.y = -Math.PI / 2; mu.receiveShadow = true; B.g.add(mu);
        B.add(BOX, lam(0xbdb5a5), cx, sy + 0.08, cz, sx + 0.2, 0.16, sz);
        break;
      }
      case 'roadblock': {
        for (i = 0; i < Math.floor(len / 3.2); i++) {
          var rx0 = b.min[0] + 1.6 + i * 3.2;
          B.add(BOX, tmat('concrete', 0xd9d6cf, 1, 1), rx0, 0.55, cz, 3.0, 1.1, 0.7);
          B.add(BOX, stripeMat(0xd8343a), rx0, 1.55, cz, 2.6, 0.5, 0.06);
          B.add(CYL, lam(0xffffff), rx0 - 1.0, 1.2, cz, 0.05, 1.1, 0.05); B.add(CYL, lam(0xffffff), rx0 + 1.0, 1.2, cz, 0.05, 1.1, 0.05);
          if (i % 3 === 1) B.add(SPH, basic(0xff8a20), rx0, 1.9, cz, 0.12, 0.12, 0.12);
        }
        break;
      }
      case 'median': {
        B.add(BOX, tmat('concrete', 0xc8c4ba, 1, ff(len / 3)), cx, cy, cz, sx, sy, sz);
        var gr = new T.Mesh(new T.PlaneGeometry(sx - 0.3, sz - 0.3), tmat('grass', 0xffffff, 1, ff(len / 3)));
        gr.rotation.x = -Math.PI / 2; gr.position.set(cx, b.max[1] + 0.01, cz); gr.receiveShadow = true; B.g.add(gr);
        for (k = 0; k < len / 4; k++) B.add(SPH, leafMat(0x9ad06a), cx + (k % 2 ? 0.5 : -0.5), b.max[1] + 0.25, b.min[2] + 2 + k * 4, 0.45, 0.35, 0.45);
        break;
      }
      case 'streetlamp': {
        var stl = lam(0x9aa0a8, { metalness: 0.7, roughness: 0.35 });
        B.add(CYL, lam(0x6a6e74, { metalness: 0.6 }), cx, b.min[1] + 0.4, cz, 0.22, 0.8, 0.22);
        B.add(CYL, stl, cx, b.min[1] + sy / 2, cz, 0.11, sy, 0.11);
        [-1, 1].forEach(function (sd) {
          var arm = B.add(CYL, stl, cx + sd * 1.3, b.max[1] - 0.25, cz, 0.05, 2.7, 0.05, 0, 0, sd * 1.35);
          B.add(BOX, lam(0x4a4e54, { metalness: 0.6 }), cx + sd * 2.55, b.max[1] - 0.05, cz, 0.8, 0.14, 0.32);
          B.add(BOX, basic(0xfff1d0), cx + sd * 2.55, b.max[1] - 0.13, cz, 0.6, 0.03, 0.24);
        });
        break;
      }
      case 'busstop': {
        var bs = lam(0x5a6068, { metalness: 0.6, roughness: 0.4 }), gl = new T.MeshStandardMaterial({ color: 0x9fc4d8, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.35 });
        B.add(BOX, bs, cx, b.max[1], cz, sx + 0.6, 0.1, sz + 0.4);
        [[-1, -1], [-1, 1]].forEach(function (q) { B.add(BOX, bs, cx + q[0] * sx / 2, sy / 2, cz + q[1] * sz / 2, 0.08, sy, 0.08); });
        var gp = B.add(BOX, gl, b.min[0] + 0.05, 1.4, cz, 0.03, 2.0, sz - 0.2); gp.castShadow = false;
        B.add(BOX, tmat('wood', 0xffffff, 2, 1), cx, 0.5, cz, 0.45, 0.06, sz - 0.6);
        B.add(BOX, lam(0x1f6fb8), b.min[0] + 0.1, 2.1, cz + sz / 2 - 0.3, 0.05, 0.8, 0.5);
        break;
      }
      case 'dumpster': {
        B.add(BOX, lam(b.color, { roughness: 0.5, metalness: 0.4 }), cx, cy + 0.08, cz, sx, sy - 0.16, sz);
        B.add(BOX, lam(0x1f3a28, { roughness: 0.6 }), cx, b.max[1] - 0.02, cz, sx + 0.06, 0.06, sz + 0.06, 0.08, 0, 0);
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) { B.add(CYL, lam(0x111111), cx + q[0] * (sx / 2 - 0.15), 0.08, cz + q[1] * (sz / 2 - 0.2), 0.08, 0.06, 0.08, 0, 0, Math.PI / 2); });
        break;
      }
      case 'snowwall': {
        B.add(BOX, tmat('brick', 0xffffff, ff(len / 3), ff(sy / 1.5)), cx, cy, cz, sx, sy, sz);
        B.add(BOX, lam(0xf6f9ff, { roughness: 0.95 }), cx, b.max[1] + 0.12, cz, sx + 0.25, 0.3, sz + 0.25);
        var nl = Math.floor(len / 1.2), lc = [0xff3b3b, 0x3ee07a, 0xffd23f, 0x3aa8ff];
        for (i = 0; i < nl; i++) { var lo = -len / 2 + 0.6 + i * 1.2, lyy = b.max[1] - 0.25 - Math.abs(Math.sin(i * 0.9)) * 0.25; B.add(SPH, basic(lc[i % 4]), long ? cx + lo : cx + (cx > 0 ? -0.55 : 0.55), lyy, long ? cz + (cz > 0 ? -0.55 : 0.55) : cz + lo, 0.07, 0.1, 0.07); }
        break;
      }
      case 'xtree': xmasTree(B, cx, cz); break;
      case 'sleigh': {
        var red = lam(0xb8141c, { roughness: 0.35, metalness: 0.2 }), gold = lam(0xd8a834, { roughness: 0.3, metalness: 0.9 });
        B.add(BOX, red, cx, 0.75, cz + 0.2, sx, 0.7, sz - 0.8);
        B.add(BOX, red, cx, 1.25, cz + sz / 2 - 0.6, sx, 0.8, 0.5, -0.25, 0, 0);
        B.add(BOX, lam(0x5a1a1a), cx, 1.12, cz + 0.4, sx - 0.25, 0.08, 1.2);
        [-1, 1].forEach(function (sd) {
          B.add(BOX, gold, cx + sd * sx / 2, 0.12, cz, 0.08, 0.08, sz);
          var cu = new T.Mesh(new T.TorusGeometry(0.45, 0.04, 6, 16, Math.PI), gold); cu.position.set(cx + sd * sx / 2, 0.55, cz - sz / 2); cu.rotation.y = Math.PI / 2; B.g.add(cu);
          for (k = 0; k < 3; k++) B.add(CYL, gold, cx + sd * sx / 2, 0.3, cz - 1 + k, 0.03, 0.4, 0.03);
        });
        [[0xc0262b, -0.4], [0x2f7a4a, 0.3], [0x3aa8ff, -0.1]].forEach(function (g, gi) { giftBox(B, cx + g[1], 1.4 + gi * 0.05, cz - 0.6 + gi * 0.3, 0.45, g[0]); });
        break;
      }
      case 'reindeer': reindeer(B, cx, cz, 0); break;
      case 'snowman': snowman(B, cx, cz); break;
      case 'stall': {
        var wdm = tmat('wood', 0xffffff, 2, 1), ln = long ? sx : sz;
        B.add(BOX, wdm, cx, 0.55, cz, sx, 1.1, sz);
        B.add(BOX, lam(0xf2e8d8), cx, 1.12, cz, sx + 0.1, 0.05, sz + 0.1);
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) { B.add(BOX, wdm, cx + q[0] * (sx / 2 - 0.08), 1.6, cz + q[1] * (sz / 2 - 0.08), 0.12, 2.0, 0.12); });
        var rf = B.add(BOX, stripeMat(b.color), cx, 2.7, cz, sx + 0.6, 0.08, sz + 0.6, long ? 0 : 0, 0, 0);
        B.add(BOX, lam(0xf6f9ff, { roughness: 0.95 }), cx, 2.8, cz, sx + 0.5, 0.12, sz + 0.5);
        for (i = 0; i < 8; i++) B.add(SPH, basic([0xffd23f, 0xff6a3a, 0x3ee07a][i % 3]), cx - sx / 2 + (i + 0.5) * sx / 8, 2.58, cz + (sz / 2 + 0.25) * (cz > 0 ? -1 : 1), 0.06, 0.08, 0.06);
        for (i = 0; i < 5; i++) giftBox(B, cx - sx / 2 + 0.4 + i * (sx - 0.8) / 4, 1.3, cz, 0.28, [0xc0262b, 0x2f7a4a, 0xd8a020, 0x3aa8ff, 0xffffff][i]);
        break;
      }
      case 'cabin': {
        var logm = tmat('wood', 0xffffff, 1, ff(sy / 0.6));
        B.add(BOX, logm, cx, cy, cz, sx, sy, sz);
        for (i = 0; i < Math.floor(sy / 0.35); i++) { B.add(CYL, lam(0x7a4e2e), cx, 0.2 + i * 0.35, cz + sz / 2, 0.17, sx + 0.3, 0.17, 0, 0, Math.PI / 2); B.add(CYL, lam(0x7a4e2e), cx, 0.2 + i * 0.35, cz - sz / 2, 0.17, sx + 0.3, 0.17, 0, 0, Math.PI / 2); }
        var rw = sz / 2 + 0.6, rh = 1.8, sl = Math.sqrt(rw * rw + rh * rh), ang = Math.atan2(rh, rw);
        [-1, 1].forEach(function (sd) {
          B.add(BOX, lam(0x5a3420), cx, b.max[1] + rh / 2 - 0.05, cz + sd * rw / 2, sx + 0.8, 0.2, sl, -sd * ang, 0, 0);
          B.add(BOX, lam(0xf6f9ff, { roughness: 0.95 }), cx, b.max[1] + rh / 2 + 0.12, cz + sd * rw / 2, sx + 0.9, 0.22, sl + 0.05, -sd * ang, 0, 0);
        });
        var tri = new T.Shape(); tri.moveTo(-sz / 2, 0); tri.lineTo(sz / 2, 0); tri.lineTo(0, rh); tri.closePath();
        [-1, 1].forEach(function (sd) { var gm = new T.Mesh(new T.ShapeGeometry(tri), lam(0x6a4228, { side: T.DoubleSide })); gm.position.set(cx + sd * (sx / 2 + 0.01), b.max[1], cz); gm.rotation.y = Math.PI / 2; B.g.add(gm); });
        B.add(BOX, tmat('brick', 0xffffff, 1, 2), cx + sx / 3, b.max[1] + 1.4, cz - 0.6, 0.7, 2.2, 0.7);
        var fz = cz + (cz > 0 ? -1 : 1) * (sz / 2 + 0.03);
        [-1.8, 1.8].forEach(function (o) { B.add(BOX, basic(0xffb84a), cx + o, 1.8, fz, 1.1, 0.9, 0.04); B.add(BOX, lam(0xffffff), cx + o, 1.8, fz, 0.06, 0.95, 0.06); B.add(BOX, lam(0xffffff), cx + o, 1.8, fz, 1.15, 0.06, 0.06); B.add(BOX, lam(0xf6f9ff), cx + o, 1.3, fz, 1.3, 0.12, 0.25); });
        B.add(BOX, lam(0x4a2a18), cx, 1.1, fz, 1.0, 2.1, 0.06);
        var wr = new T.Mesh(new T.TorusGeometry(0.28, 0.09, 8, 16), lam(0x2a6a32)); wr.position.set(cx, 1.6, fz + (cz > 0 ? -0.05 : 0.05)); B.g.add(wr);
        B.add(SPH, lam(0xc0262b), cx, 1.35, fz + (cz > 0 ? -0.08 : 0.08), 0.08, 0.08, 0.05);
        break;
      }
      case 'gift2': giftBox(B, cx, cy, cz, sx, b.color, sy); break;
      case 'cane': {
        var cm = stripeTexMat();
        B.add(CYL, cm, cx, sy / 2 - 0.3, cz, 0.12, sy - 0.6, 0.12);
        var hk = new T.Mesh(new T.TorusGeometry(0.35, 0.12, 10, 18, Math.PI), cm); hk.position.set(cx + 0.35, sy - 0.6, cz); B.g.add(hk); hk.castShadow = true;
        break;
      }
      case 'xlamp': {
        var lm = lam(0x22262c, { metalness: 0.6, roughness: 0.4 });
        B.add(CYL, lm, cx, sy / 2, cz, 0.08, sy, 0.08);
        B.add(CYL, lm, cx, 0.15, cz, 0.22, 0.3, 0.22);
        B.add(BOX, lm, cx, sy + 0.05, cz, 0.45, 0.08, 0.45);
        B.add(BOX, basic(0xffd89a), cx, sy - 0.25, cz, 0.32, 0.45, 0.32);
        var wr2 = new T.Mesh(new T.TorusGeometry(0.22, 0.07, 8, 14), lam(0x2a6a32)); wr2.position.set(cx, sy - 1.2, cz); wr2.rotation.y = Math.atan2(cx, cz); B.g.add(wr2);
        break;
      }
      case 'snowpile': {
        var sn = lam(0xf4f8ff, { roughness: 0.95 });
        for (i = 0; i < 5; i++) B.add(SPH, sn, cx + Math.cos(i * 1.3) * sx * 0.25, 0.1, cz + Math.sin(i * 1.3) * sz * 0.25, sx * 0.42, sy * (0.7 + (i % 3) * 0.15), sz * 0.42);
        break;
      }
      case 'hedge': {
        var hm = tmat('hedge', 0xffffff, ff(len / 2), ff(sy / 2));
        var hb = B.add(BOX, hm, cx, cy, cz, sx, sy, sz);
        B.add(BOX, tmat('hedge', 0xdfffd0, ff(len / 2), 1), cx, b.max[1] + 0.05, cz, sx + 0.1, 0.12, sz + 0.1);
        break;
      }
      case 'fountain': {
        var st2 = tmat('stone', 0xe8e2d4, 3, 1);
        B.add(CYL, st2, cx, 0.35, cz, 2.6, 0.7, 2.6);
        var wt = B.add(CYL, lam(0x3a7aa8, { roughness: 0.05, metalness: 0.3 }), cx, 0.62, cz, 2.4, 0.04, 2.4); wt.castShadow = false;
        B.add(CYL, st2, cx, 1.2, cz, 0.35, 1.6, 0.35);
        B.add(CYL, st2, cx, 2.0, cz, 1.0, 0.18, 1.0);
        var spr = B.add(CONE, new T.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.45, roughness: 0.1 }), cx, 2.5, cz, 0.3, 0.8, 0.3); spr.castShadow = false;
        B.anim.push(function (dt, t) { spr.scale.y = 0.8 + Math.sin(t * 6) * 0.1; });
        break;
      }
      case 'urn': {
        var um = tmat('stone', 0xd8d0bc, 1, 1);
        B.add(CYL, um, cx, 0.3, cz, 0.35, 0.6, 0.35); B.add(SPH, um, cx, 0.75, cz, 0.5, 0.4, 0.5); B.add(SPH, leafMat(0x9ad06a), cx, 1.15, cz, 0.55, 0.45, 0.55);
        break;
      }
      case 'bunkwall': {
        B.add(BOX, tmat('concrete', 0xb4b2aa, ff(len / 2.5), ff(sy / 2.5)), cx, cy, cz, sx, sy, sz);
        B.add(BOX, stripeMat(0xf0b020), cx, 0.25, cz, long ? sx + 0.02 : sx + 0.04, 0.5, long ? sz + 0.04 : sz + 0.02);
        if (len > 4) {
          for (i = 0; i < Math.floor(len / 6); i++) { var po = -len / 2 + 3 + i * 6; B.add(CYL, lam(0x5a5e62, { metalness: 0.7, roughness: 0.4 }), long ? cx + po : cx + sx / 2 + 0.12, 3.2, long ? cz + sz / 2 + 0.12 : cz + po, 0.08, long ? 6 : 6, 0.08, long ? 0 : Math.PI / 2, 0, long ? Math.PI / 2 : 0); }
        }
        break;
      }
      case 'barrel': {
        var bm2 = lam(b.color, { roughness: 0.5, metalness: 0.5 });
        B.add(CYL, bm2, cx, sy / 2, cz, sx / 2, sy, sx / 2);
        B.add(CYL, lam(0x222222, { metalness: 0.6 }), cx, sy * 0.33, cz, sx / 2 + 0.02, 0.05, sx / 2 + 0.02); B.add(CYL, lam(0x222222, { metalness: 0.6 }), cx, sy * 0.66, cz, sx / 2 + 0.02, 0.05, sx / 2 + 0.02);
        B.add(BOX, basic(0xf0b020), cx, sy * 0.5, cz + sx / 2 + 0.01, 0.3, 0.3, 0.01);
        break;
      }
      case 'trunk': leafyTree(B, cx, cz, 4.0, 2.2, 0x8fbf6a); break;
      case 'palm': palm(B, cx, cz, sy); break;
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
        var alongZ = sz > sx;
        B.add(BOX, tmat('concrete', 0xf2f2ee, ff((alongZ ? sz : sx) / 3), 1), cx, cy, cz, sx, sy, sz);
        [-14, 14].forEach(function (k) { if (alongZ) B.add(BOX, lam(0x8a2a2a), cx, cy, k, sx + 0.01, sy + 0.01, 2); else B.add(BOX, lam(0x8a2a2a), k, cy, cz, 2, sy + 0.01, sz + 0.01); });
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
        if (window.VEH_MODELS) { var car = VEH_MODELS.car(b.color, true); car.position.set(cx, 0, cz); car.rotation.y = sx > sz ? (cx > 0 ? -Math.PI / 2 : Math.PI / 2) : ((Math.round(cx * 3 + cz) % 2) ? 0 : Math.PI); B.g.add(car); break; }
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
        if (theme === 'avenida') { // caminhão baú
          B.add(BOX, lam(b.color, { roughness: 0.5 }), cx, 1.85, cz + 0.9, sx, 2.9, sz - 1.8);
          B.add(BOX, lam(0x2f5a8a, { roughness: 0.3, metalness: 0.4 }), cx, 1.3, cz - sz / 2 + 0.9, sx - 0.1, 1.9, 1.8);
          B.add(BOX, lam(0x1e2a36, { roughness: 0.05, metalness: 0.7 }), cx, 1.7, cz - sz / 2 - 0.01, sx * 0.85, 0.7, 0.05);
          B.add(BOX, lam(0x222222), cx, 0.45, cz, sx * 0.8, 0.3, sz - 0.5);
          [[-1, -2.4], [1, -2.4], [-1, 1.6], [1, 1.6], [-1, 2.7], [1, 2.7]].forEach(function (w) { B.add(CYL, lam(0x111111), cx + w[0] * (sx / 2 - 0.1), 0.48, cz + w[1], 0.48, 0.32, 0.48, 0, 0, Math.PI / 2); B.add(CYL, lam(0xaaaaaa, { metalness: 0.8 }), cx + w[0] * (sx / 2 - 0.05), 0.48, cz + w[1], 0.25, 0.33, 0.25, 0, 0, Math.PI / 2); });
          B.add(BOX, basic(0xfff2c0), cx - sx / 2 + 0.3, 0.8, cz - sz / 2 - 0.02, 0.3, 0.15, 0.04); B.add(BOX, basic(0xfff2c0), cx + sx / 2 - 0.3, 0.8, cz - sz / 2 - 0.02, 0.3, 0.15, 0.04);
          B.add(BOX, basic(0xff2020), cx - sx / 2 + 0.2, 0.7, cz + sz / 2 + 0.01, 0.2, 0.15, 0.03); B.add(BOX, basic(0xff2020), cx + sx / 2 - 0.2, 0.7, cz + sz / 2 + 0.01, 0.2, 0.15, 0.03);
          break;
        }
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
        leafyTree(B, cx, cz, 3.2, 1.9, 0xa8d878); break;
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
    var trunks = new T.InstancedMesh(trunkG, type === 'dead' ? lam(0x1a120e) : bark(), n);
    var tops = type === 'dead' ? null : new T.InstancedMesh(type === 'pine' ? new T.ConeGeometry(1, 1, 16) : canopyGeo(3, 22, 1.4), type === 'pine' ? lam(0x2a5f26, { roughness: 0.85 }) : leafMat(0x8fbf6a), n * (type === 'pine' ? 2 : 1));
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

  // ================= v4: helpers da avenida, natal e labirintos =================
  // lote de caixas instanciadas (muitas janelas/grades com poucas chamadas de desenho)
  function Inst(B) { this.B = B; this.lists = {}; }
  Inst.prototype.box = function (mat, x, y, z, sx, sy, sz, ry) {
    var L = this.lists[mat.uuid] || (this.lists[mat.uuid] = { mat: mat, m: [] });
    var q = new T.Quaternion(); if (ry) q.setFromAxisAngle(new T.Vector3(0, 1, 0), ry);
    L.m.push(new T.Matrix4().compose(new T.Vector3(x, y, z), q, new T.Vector3(sx, sy, sz)));
  };
  Inst.prototype.flush = function (noShadow) {
    var self = this;
    Object.keys(this.lists).forEach(function (k) {
      var L = self.lists[k], im = new T.InstancedMesh(BOX, L.mat, L.m.length);
      L.m.forEach(function (m, i) { im.setMatrixAt(i, m); });
      im.castShadow = !noShadow; im.receiveShadow = true; self.B.g.add(im);
    });
    this.lists = {};
  };
  var BLD = [0xf1e6d2, 0xe8d8c8, 0xd9e2e6, 0xf3efe6, 0xe2d3b8, 0xc9d6c2, 0xeadfd0, 0xd8cbbd, 0xf6eee0];
  // fileira de prédios realistas (fachada voltada para +x, em x = face)
  function buildingRow(B, face, z0, z1) {
    var r = rnd(777), I = new Inst(B), z = z0;
    var glass = lam(0x34485a, { roughness: 0.06, metalness: 0.75 }), frame = lam(0xf4f2ee, { roughness: 0.45 }), dark = lam(0x2a2e33, { roughness: 0.5 });
    var rail = lam(0x3a3e44, { metalness: 0.7, roughness: 0.35 }), shutter = tmat('shutter', 0xffffff, 3, 2, { metalness: 0.5, roughness: 0.45 });
    var acM = lam(0xe8e8e4, { roughness: 0.5 }), tankM = lam(0x2f6fb8, { roughness: 0.4 }), slab = tmat('concrete', 0xd8d4cc, 1, 1);
    while (z < z1 - 4) {
      var w = Math.min(z1 - z, 7 + Math.floor(r() * 6)), fl = 2 + Math.floor(r() * 4), FH = 3.2, H = fl * FH + 0.6, D = 11, cz = z + w / 2;
      var col = BLD[Math.floor(r() * BLD.length)];
      B.add(BOX, tmat('plaster', col, ff2(w / 3), ff2(H / 3)), face - D / 2, H / 2, cz, D, H, w);
      // faixa de pedra no térreo e marquise
      B.add(BOX, tmat(r() < 0.5 ? 'stone' : 'tile', 0xffffff, ff2(w / 2), 2), face + 0.03, 1.8, cz, 0.08, 3.6, w);
      B.add(BOX, slab, face + 0.9, 3.55, cz, 1.8, 0.16, w - 0.1);
      // térreo: lojas com vitrine, porta e portas de enrolar
      var shops = Math.max(1, Math.round(w / 4.2)), sw = w / shops;
      for (var s = 0; s < shops; s++) {
        var sz0 = z + s * sw + sw / 2, rs = r();
        if (rs < 0.3) I.box(shutter.isMaterial ? shutter : dark, face + 0.08, 1.45, sz0, 0.06, 2.9, sw - 0.5);
        else {
          I.box(glass, face + 0.06, 1.5, sz0 - 0.4, 0.04, 2.5, sw - 1.9);
          I.box(frame, face + 0.09, 2.78, sz0, 0.06, 0.08, sw - 0.4); I.box(frame, face + 0.09, 0.22, sz0, 0.06, 0.08, sw - 0.4);
          I.box(dark, face + 0.07, 1.25, sz0 + sw / 2 - 0.75, 0.05, 2.5, 1.0);
          // produtos/expositores
          for (var p = 0; p < 3; p++) I.box(lam([0xd8343a, 0xffd23f, 0x2f7ab8, 0xf2f2f2, 0x3a9a4a][Math.floor(r() * 5)]), face - 0.5, 0.6 + p * 0.55, sz0 - 0.4 + (r() - 0.5) * (sw - 2.4), 0.5, 0.4, 0.7);
        }
        // letreiro (sem nome de marca)
        I.box(lam(AWN[Math.floor(r() * AWN.length)], { roughness: 0.4 }), face + 1.81, 3.55, sz0, 0.04, 0.5, sw - 0.3);
        if (r() < 0.45) { var aw = B.add(BOX, stripeMat(AWN[Math.floor(r() * AWN.length)]), face + 0.75, 2.95, sz0, 1.5, 0.05, sw - 0.6, 0, 0, -0.35); aw.castShadow = true; }
      }
      // andares: janelas com moldura, peitoril, varandas, ar-condicionado
      var nw = Math.max(1, Math.floor(w / 2.6)), ws = w / nw;
      for (var f = 1; f < fl; f++) {
        var y = f * FH + 1.6, balc = r() < 0.45;
        if (balc) {
          B.add(BOX, slab, face + 0.65, f * FH + 0.3, cz, 1.3, 0.16, w - 0.6);
          for (var k = 0; k < Math.floor((w - 0.6) / 0.14); k++) I.box(rail, face + 1.27, f * FH + 0.85, z + 0.35 + k * 0.14, 0.025, 0.95, 0.025);
          I.box(rail, face + 1.27, f * FH + 1.33, cz, 0.06, 0.05, w - 0.6);
        }
        for (var n = 0; n < nw; n++) {
          var wz = z + (n + 0.5) * ws, tall = balc && n % 2 === 0;
          var wh = tall ? 2.3 : 1.4, wy = tall ? f * FH + 1.45 : y;
          I.box(frame, face + 0.05, wy, wz, 0.1, wh + 0.2, 1.4);
          I.box(glass, face + 0.08, wy, wz, 0.04, wh, 1.2);
          I.box(frame, face + 0.11, wy, wz, 0.03, wh, 0.05);
          if (!tall) I.box(frame, face + 0.16, wy - wh / 2 - 0.12, wz, 0.3, 0.07, 1.6);
          if (r() < 0.3) I.box(lam(r() < 0.5 ? 0xe8dcc8 : 0x6a8a9a, { roughness: 0.9 }), face + 0.1, wy + wh * 0.2, wz - 0.3, 0.02, wh * 0.55, 0.55); // cortina
          if (r() < 0.22) { I.box(acM, face + 0.3, wy - 0.95, wz + 0.2, 0.55, 0.42, 0.75); I.box(dark, face + 0.58, wy - 0.95, wz + 0.2, 0.01, 0.3, 0.55); }
        }
        I.box(lam(new T.Color(col).multiplyScalar(0.85).getHex()), face + 0.06, f * FH + 0.05, cz, 0.12, 0.14, w); // friso
      }
      // topo: platibanda, caixa d'água, antenas
      B.add(BOX, lam(new T.Color(col).multiplyScalar(0.9).getHex()), face - D / 2, H + 0.45, cz, D + 0.15, 0.9, w + 0.05);
      if (r() < 0.75) { B.add(CYL, tankM, face - D / 2 - 1, H + 1.6, cz + (r() - 0.5) * (w - 3), 0.9, 1.4, 0.9); }
      if (r() < 0.5) B.add(CYL, rail, face - 3, H + 2.4, cz + w / 3, 0.03, 3.6, 0.03);
      // divisa entre prédios
      B.add(BOX, lam(0x8a8478), face - D / 2, H / 2, z + 0.03, D + 0.1, H, 0.06);
      z += w;
    }
    I.flush();
  }
  function ff2(n) { return Math.max(1, Math.round(n)); }
  // mural pintado (arte original: montanha, sol, pássaros e formas)
  function muralTex(len) {
    var t = canvasTex(2048, 128, function (g, W, H) {
      var gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#6ab8e8'); gr.addColorStop(1, '#f6e2b0'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      var r = rnd(321), cols = ['#e84a3a', '#f0a020', '#3a9a4a', '#2f7ab8', '#8a3dbf', '#ff6fa0', '#1fb6a8'];
      for (var x = 0; x < W; x += 260) {
        g.fillStyle = '#3f7a46'; g.beginPath(); g.moveTo(x - 40, H); g.lineTo(x + 70, 30 + r() * 20); g.lineTo(x + 110, 50); g.lineTo(x + 150, 22 + r() * 16); g.lineTo(x + 300, H); g.fill();
        g.fillStyle = '#8a8a86'; g.beginPath(); g.moveTo(x + 135, 40); g.lineTo(x + 150, 22); g.lineTo(x + 168, 42); g.fill();
        g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x + 210, 30, 14, 0, 6.3); g.fill();
        for (var k = 0; k < 4; k++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.arc(x + r() * 260, 85 + r() * 40, 8 + r() * 18, 0, 6.3); g.fill(); }
        g.strokeStyle = '#222'; g.lineWidth = 2; for (k = 0; k < 3; k++) { var bx = x + 20 + r() * 200, by = 18 + r() * 20; g.beginPath(); g.moveTo(bx - 6, by); g.quadraticCurveTo(bx - 3, by - 4, bx, by); g.quadraticCurveTo(bx + 3, by - 4, bx + 6, by); g.stroke(); }
      }
      for (var i = 0; i < 4000; i++) { g.fillStyle = 'rgba(0,0,0,' + r() * 0.08 + ')'; g.fillRect(r() * W, r() * H, 2, 2); }
    }, Math.max(1, Math.round(len / 60)), 1);
    return t;
  }
  function giftBox(B, x, y, z, s, color, h) {
    h = h || s; var m = lam(color, { roughness: 0.4 }), rb = lam(color === 0xd8a020 ? 0xc0262b : 0xffd23f, { roughness: 0.3, metalness: 0.3 });
    B.add(BOX, m, x, y, z, s, h, s);
    B.add(BOX, rb, x, y, z, s + 0.02, h + 0.02, s * 0.16); B.add(BOX, rb, x, y, z, s * 0.16, h + 0.02, s + 0.02);
    var bow = new T.Mesh(new T.TorusGeometry(s * 0.14, s * 0.05, 6, 12), rb); bow.position.set(x - s * 0.1, y + h / 2 + s * 0.1, z); B.g.add(bow);
    var bow2 = bow.clone(); bow2.position.x = x + s * 0.1; B.g.add(bow2);
  }
  var caneMat = null;
  function stripeTexMat() {
    if (caneMat) return caneMat;
    var t = canvasTex(64, 64, function (g) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#d0141c'; for (var i = -2; i < 6; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 8, 0); g.lineTo(i * 16 + 40, 64); g.lineTo(i * 16 + 32, 64); g.fill(); } }, 2, 4);
    return (caneMat = new T.MeshStandardMaterial({ map: t, roughness: 0.25 }));
  }
  function xmasTree(B, x, z) {
    var nd = lam(0x1f5a2c, { roughness: 0.8 }), snow = lam(0xf4f8ff, { roughness: 0.95 });
    B.add(CYL, lam(0x5a3a22), x, 0.8, z, 0.45, 1.6, 0.45);
    B.add(CYL, lam(0xb8141c), x, 0.4, z, 1.6, 0.8, 1.6);
    var tiers = 6, lights = [];
    for (var i = 0; i < tiers; i++) {
      var rr = 4.2 - i * 0.62, y = 1.6 + i * 1.45;
      var c = B.add(new T.ConeGeometry(1, 1, 18, 1), nd, x, y + 1.1, z, rr, 2.6, rr, 0, i * 0.4, 0);
      B.add(new T.ConeGeometry(1, 1, 18, 1, true), snow, x, y + 1.6, z, rr * 0.55, 1.2, rr * 0.55, 0, i * 0.4, 0);
      var n = Math.round(rr * 5);
      for (var k = 0; k < n; k++) {
        var a = k / n * Math.PI * 2 + i, rad = rr * 0.92;
        var cols = [0xff2a2a, 0xffd23f, 0x2a8aff, 0xff6fd0, 0x3ee07a];
        var orn = B.add(SPH, lam(cols[(k + i) % 5], { roughness: 0.15, metalness: 0.6, emissive: cols[(k + i) % 5], emissiveIntensity: 0.25 }), x + Math.cos(a) * rad, y + 0.1, z + Math.sin(a) * rad, 0.18, 0.18, 0.18);
        if (k % 2 === 0) { var lt = B.add(SPH, basic(0xfff0b0), x + Math.cos(a + 0.3) * rad * 0.8, y + 0.9, z + Math.sin(a + 0.3) * rad * 0.8, 0.07, 0.07, 0.07); lt.castShadow = false; lights.push(lt); }
      }
    }
    var star = new T.Mesh(new T.OctahedronGeometry(0.6, 0), lam(0xffd23f, { emissive: 0xffc020, emissiveIntensity: 1.5, metalness: 0.8 }));
    star.position.set(x, 1.6 + tiers * 1.45 + 1.1, z); B.g.add(star);
    var pl = new T.PointLight(0xffc880, 2.2, 22, 1.6); pl.position.set(x, 6, z); B.g.add(pl);
    B.anim.push(function (dt, t) {
      star.rotation.y = t * 0.8;
      for (var i = 0; i < lights.length; i++) lights[i].visible = Math.sin(t * 3 + i * 1.7) > -0.4;
      pl.intensity = 2 + Math.sin(t * 2.3) * 0.3;
    });
  }
  function reindeer(B, x, z, ry) {
    var g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; B.g.add(g);
    var fur = lam(0x8a5a36, { roughness: 0.9 }), lt = lam(0xd8b890, { roughness: 0.9 }), dk = lam(0x3a2414);
    B.add(SPH, fur, 0, 1.15, 0, 0.42, 0.42, 0.85, 0, 0, 0, g);
    B.add(SPH, lt, 0, 1.05, 0.1, 0.34, 0.3, 0.6, 0, 0, 0, g);
    [[0.22, 0.55], [-0.22, 0.55], [0.22, -0.55], [-0.22, -0.55]].forEach(function (l) { B.add(CYL, fur, l[0], 0.48, l[1], 0.08, 0.95, 0.08, 0, 0, 0, g); B.add(CYL, dk, l[0], 0.05, l[1], 0.09, 0.1, 0.09, 0, 0, 0, g); });
    B.add(CYL, fur, 0, 1.55, 0.75, 0.15, 0.7, 0.15, 0.6, 0, 0, g);
    B.add(SPH, fur, 0, 1.9, 1.0, 0.22, 0.22, 0.32, 0, 0, 0, g);
    B.add(SPH, basic(0xff1a1a), 0, 1.86, 1.32, 0.08, 0.08, 0.08, 0, 0, 0, g);
    B.add(SPH, lam(0x111111), 0.12, 1.98, 1.15, 0.035, 0.035, 0.035, 0, 0, 0, g); B.add(SPH, lam(0x111111), -0.12, 1.98, 1.15, 0.035, 0.035, 0.035, 0, 0, 0, g);
    [-1, 1].forEach(function (sd) {
      B.add(CYL, dk, sd * 0.12, 2.25, 0.95, 0.025, 0.5, 0.025, 0, 0, -sd * 0.4, g);
      B.add(CYL, dk, sd * 0.28, 2.45, 0.95, 0.02, 0.35, 0.02, 0, 0, -sd * 1.1, g);
      B.add(CYL, dk, sd * 0.2, 2.5, 0.95, 0.02, 0.25, 0.02, 0, 0, sd * 0.3, g);
    });
    B.add(CYL, lam(0xc0262b), 0, 1.55, 0.62, 0.2, 0.08, 0.2, 0.6, 0, 0, g);
  }
  function snowman(B, x, z) {
    var sn = lam(0xf6f9ff, { roughness: 0.9 }), coal = lam(0x151515);
    B.add(SPH, sn, x, 0.55, z, 0.62, 0.58, 0.62); B.add(SPH, sn, x, 1.32, z, 0.45, 0.42, 0.45); B.add(SPH, sn, x, 1.92, z, 0.32, 0.32, 0.32);
    var fz = Math.atan2(-x, -z), dx = Math.sin(fz), dz = Math.cos(fz);
    var nose = B.add(CONE, lam(0xff7a1a), x + dx * 0.38, 1.92, z + dz * 0.38, 0.06, 0.3, 0.06); nose.lookAt(x + dx * 2, 1.92, z + dz * 2); nose.rotateX(Math.PI / 2);
    [-1, 1].forEach(function (sd) { B.add(SPH, coal, x + dx * 0.28 + dz * sd * 0.11, 2.02, z + dz * 0.28 - dx * sd * 0.11, 0.04, 0.04, 0.04); });
    for (var i = 0; i < 3; i++) B.add(SPH, coal, x + dx * 0.44, 1.15 + i * 0.18, z + dz * 0.44, 0.045, 0.045, 0.045);
    B.add(CYL, lam(0xc0262b, { roughness: 0.9 }), x, 1.66, z, 0.34, 0.12, 0.34);
    B.add(CYL, coal, x, 2.38, z, 0.22, 0.38, 0.22); B.add(CYL, coal, x, 2.2, z, 0.34, 0.04, 0.34);
    B.add(CYL, lam(0x5a3a22), x + dz * 0.5, 1.45, z - dx * 0.5, 0.025, 0.8, 0.025, 0, 0, 1.0); B.add(CYL, lam(0x5a3a22), x - dz * 0.5, 1.45, z + dx * 0.5, 0.025, 0.8, 0.025, 0, 0, -1.0);
  }
  function snowfall(B, half) {
    var n = 1800, pos = new Float32Array(n * 3), r = rnd(99);
    for (var i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * half * 2.6; pos[i * 3 + 1] = r() * 22; pos[i * 3 + 2] = (r() - 0.5) * half * 2.6; }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    var flake = canvasTex(32, 32, function (c) { var gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 32, 32); });
    var pts = new T.Points(g, new T.PointsMaterial({ map: flake, size: 0.16, transparent: true, depthWrite: false, color: 0xffffff }));
    pts.frustumCulled = false; B.g.add(pts);
    B.anim.push(function (dt, t) {
      var p = g.attributes.position.array;
      for (var i = 0; i < n; i++) { p[i * 3 + 1] -= dt * (1.2 + (i % 7) * 0.12); p[i * 3] += Math.sin(t + i) * dt * 0.3; if (p[i * 3 + 1] < 0) p[i * 3 + 1] = 22; }
      g.attributes.position.needsUpdate = true;
    });
  }
  function snowPines(B, n, rmin, rmax) {
    var r = rnd(404), trunk = new T.InstancedMesh(new T.CylinderGeometry(0.25, 0.35, 1, 8), bark(), n);
    var green = new T.InstancedMesh(new T.ConeGeometry(1, 1, 12), lam(0x1f4a2c, { roughness: 0.85 }), n * 3), white = new T.InstancedMesh(new T.ConeGeometry(1, 1, 12, 1, true), lam(0xf4f8ff, { roughness: 0.95 }), n * 3);
    var m = new T.Matrix4(), q = new T.Quaternion(), k = 0;
    for (var i = 0; i < n; i++) {
      var a = r() * 6.28, d = rmin + r() * (rmax - rmin), x = Math.cos(a) * d, z = Math.sin(a) * d, h = 6 + r() * 6;
      m.compose(new T.Vector3(x, 1, z), q, new T.Vector3(1, 2, 1)); trunk.setMatrixAt(i, m);
      for (var j = 0; j < 3; j++) {
        var rr = h * (0.32 - j * 0.07), y = 2 + j * h * 0.25;
        m.compose(new T.Vector3(x, y + h * 0.2, z), q, new T.Vector3(rr, h * 0.4, rr)); green.setMatrixAt(k, m);
        m.compose(new T.Vector3(x, y + h * 0.3, z), q, new T.Vector3(rr * 0.75, h * 0.24, rr * 0.75)); white.setMatrixAt(k++, m);
      }
    }
    [trunk, green, white].forEach(function (o) { o.castShadow = false; B.g.add(o); });
  }
  function mountain(B, x, z, R, H, col, snowCap) {
    var geo = new T.ConeGeometry(R, H, 48, 12), p = geo.attributes.position, r = rnd(Math.round(x * 3 + z));
    for (var i = 0; i < p.count; i++) {
      var px = p.getX(i), py = p.getY(i), pz = p.getZ(i), a = Math.atan2(pz, px), f = 1 + Math.sin(a * 5 + x) * 0.12 + Math.sin(a * 11) * 0.06 + (r() - 0.5) * 0.08;
      if (py < H / 2 - 0.1) { p.setX(i, px * f); p.setZ(i, pz * f); }
      p.setY(i, py + (r() - 0.5) * H * 0.03);
    }
    geo.computeVertexNormals();
    var cols = new Float32Array(p.count * 3), c1 = new T.Color(col), c2 = new T.Color(snowCap ? 0xf2f4f8 : 0x8a8a84), cc = new T.Color();
    for (i = 0; i < p.count; i++) { var t = (p.getY(i) + H / 2) / H; cc.copy(c1).lerp(c2, Math.max(0, Math.min(1, (t - 0.62) * 3.5))); cols[i * 3] = cc.r; cols[i * 3 + 1] = cc.g; cols[i * 3 + 2] = cc.b; }
    geo.setAttribute('color', new T.BufferAttribute(cols, 3));
    var m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: false }));
    m.position.set(x, H / 2 - 2, z); B.g.add(m);
    return m;
  }
  // morro coberto de mata (terreno com relevo + árvores instanciadas)
  function forestHill(B, x0, x1, z0, z1, hmax, nTrees, seed) {
    var W = x1 - x0, L = z1 - z0, geo = new T.PlaneGeometry(W, L, 40, 60); geo.rotateX(-Math.PI / 2);
    var p = geo.attributes.position, r = rnd(seed || 5);
    function hAt(x, z) { var u = (x - x0) / W; return Math.max(0, u - 0.05) * hmax * (0.8 + Math.sin(z * 0.05 + seed) * 0.2 + Math.sin(z * 0.13) * 0.08); }
    for (var i = 0; i < p.count; i++) { var x = p.getX(i) + x0 + W / 2, z = p.getZ(i) + z0 + L / 2; p.setY(i, hAt(x, z)); }
    geo.computeVertexNormals();
    var m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0x3f6a2c, roughness: 1 })); m.position.set(x0 + W / 2, -0.05, z0 + L / 2); m.receiveShadow = true; B.g.add(m);
    var tops = new T.InstancedMesh(canopyGeo(7, 18, 1.4), leafMat(0x7aae5a), nTrees), mm = new T.Matrix4(), q = new T.Quaternion();
    for (i = 0; i < nTrees; i++) { var tx = x0 + 3 + r() * (W - 3), tz = z0 + r() * L, s = 2 + r() * 2.2; q.setFromAxisAngle(new T.Vector3(0, 1, 0), r() * 6); mm.compose(new T.Vector3(tx, hAt(tx, tz) + s * 0.9, tz), q, new T.Vector3(s, s * 0.9, s)); tops.setMatrixAt(i, mm); }
    tops.castShadow = false; B.g.add(tops);
  }
  DECOR.avenida = function (B) {
    var HZ = 85;
    // faixas da pista, faixa de pedestres e estacionamento de paralelepípedo
    var I = new Inst(B), wpaint = lam(0xf2f2ee, { roughness: 0.6 }), ypaint = lam(0xf0c020, { roughness: 0.6 });
    for (var z = -HZ + 2; z < HZ - 2; z += 7) {
      if (Math.abs(z) < 3 || Math.abs(Math.abs(z) - 40) < 3) continue;
      I.box(wpaint, -9.6, 0.012, z, 0.15, 0.02, 3.2); I.box(wpaint, 7.8, 0.012, z, 0.15, 0.02, 3.2);
    }
    I.box(ypaint, -1.55, 0.012, 0, 0.12, 0.02, 2 * HZ - 2); I.box(ypaint, 1.55, 0.012, 0, 0.12, 0.02, 2 * HZ - 2);
    I.box(wpaint, -17.8, 0.012, 0, 0.15, 0.02, 2 * HZ - 2); I.box(wpaint, 14.8, 0.012, 0, 0.15, 0.02, 2 * HZ - 2);
    [-40, 0, 40].forEach(function (cz) { for (var x = -17; x <= 14; x += 1.2) if (Math.abs(x) > 1.4) I.box(wpaint, x, 0.013, cz, 0.6, 0.02, 3.2); });
    for (z = -HZ + 3; z < HZ - 3; z += 2.6) I.box(wpaint, 17.6, 0.013, z, 4.6, 0.02, 0.1); // vagas
    I.flush(true);
    var cob = new T.Mesh(new T.PlaneGeometry(5, 2 * HZ), new T.MeshStandardMaterial({ map: FLOORS.casa(), roughness: 0.9 }));
    cob.material.map.repeat.set(2, 60); cob.material.normalMap = floorNormal(cob.material.map); cob.rotation.x = -Math.PI / 2; cob.position.set(17.5, 0.008, 0); cob.receiveShadow = true; B.g.add(cob);
    // calçadas com piso
    [[-20, 4], [21, 2]].forEach(function (sw) {
      var m = new T.Mesh(new T.PlaneGeometry(sw[1] - 0.1, 2 * HZ), tmat('tile', 0xe0d8c8, ff2(sw[1] / 1.5), 100)); m.rotation.x = -Math.PI / 2; m.position.set(sw[0], 0.152, 0); m.receiveShadow = true; B.g.add(m);
    });
    // fios elétricos entre os postes da calçada e placas
    var poleM = lam(0x9a9a92, { roughness: 0.8 });
    for (z = -80; z <= 80; z += 20) { B.add(CYL, poleM, -18.6, 4.5, z, 0.14, 9, 0.14); B.add(BOX, poleM, -18.6, 8.4, z, 0.1, 0.1, 1.6); }
    var wires = [];
    for (z = -80; z < 80; z += 20) for (var k = -1; k <= 1; k++) { var a = new T.Vector3(-18.6, 8.45, z + k * 0.7), b2 = new T.Vector3(-18.6, 8.45, z + 20 + k * 0.7), mid = a.clone().add(b2).multiplyScalar(0.5); mid.y -= 0.6; var c = new T.QuadraticBezierCurve3(a, mid, b2).getPoints(10); for (var i = 0; i < 10; i++) wires.push(c[i].x, c[i].y, c[i].z, c[i + 1].x, c[i + 1].y, c[i + 1].z); }
    var wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wires, 3)); B.g.add(new T.LineSegments(wg, new T.LineBasicMaterial({ color: 0x1a1a1a })));
    // prédios de fundo (cidade atrás das lojas)
    var r = rnd(808);
    for (z = -110; z < 110; z += 9 + r() * 6) {
      var h = 8 + r() * 16, w = 8 + r() * 6, x = -40 - r() * 14;
      var bb = B.add(BOX, tmat('windows', FAC[Math.floor(r() * FAC.length)], ff2(w / 4), ff2(h / 4)), x, h / 2, z, 12, h, w); bb.castShadow = false;
      B.add(BOX, lam(0x8a8478), x, h + 0.3, z, 12.2, 0.6, w + 0.2).castShadow = false;
    }
    // morros de mata atrás do muro e o pico ao fundo
    forestHill(B, 24, 110, -130, 130, 38, 420, 3);
    mountain(B, 30, -230, 70, 95, 0x3f6a34, false);
    mountain(B, -60, -260, 90, 70, 0x4a7040, false);
    mountain(B, -20, 250, 80, 60, 0x4a7040, false);
    // morros dos fundos
    var hm = lam(0x4a7040, { roughness: 1 });
    B.add(SPH, hm, -120, -10, -40, 60, 35, 70).castShadow = false; B.add(SPH, hm, -130, -10, 70, 70, 30, 60).castShadow = false;
  };
  DECOR.natal = function (B) {
    snowfall(B, 30);
    snowPines(B, 90, 36, 70);
    mountain(B, 60, -150, 60, 70, 0x2a3a4a, true); mountain(B, -80, -130, 70, 55, 0x2a3a4a, true); mountain(B, -40, 160, 70, 60, 0x2a3a4a, true);
    // lua
    var moon = new T.Mesh(new T.SphereGeometry(8, 24, 16), new T.MeshBasicMaterial({ color: 0xfff6dc, fog: false })); moon.position.set(-90, 110, -150); B.g.add(moon);
    // varais de luzes atravessando a praça
    var cols = [0xff3b3b, 0x3ee07a, 0xffd23f, 0x3aa8ff, 0xff6fd0], bulbs = [];
    [[-16, -16, 16, 16], [-16, 16, 16, -16], [-28, -8, 28, -8], [-28, 8, 28, 8]].forEach(function (L, li) {
      var a = new T.Vector3(L[0], 4.2, L[1]), b = new T.Vector3(L[2], 4.2, L[3]), mid = a.clone().add(b).multiplyScalar(0.5); mid.y = 3.2;
      var curve = new T.QuadraticBezierCurve3(a, mid, b), pts = curve.getPoints(40), arr = [];
      for (var i = 0; i < 40; i++) arr.push(pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(arr, 3)); B.g.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x1a1a1a })));
      for (i = 2; i < 40; i += 2) { var bl = B.add(SPH, basic(cols[(i + li) % 5]), pts[i].x, pts[i].y - 0.1, pts[i].z, 0.08, 0.11, 0.08); bl.castShadow = false; bulbs.push(bl); }
    });
    B.anim.push(function (dt, t) { for (var i = 0; i < bulbs.length; i++) bulbs[i].visible = ((i + Math.floor(t * 2)) % 4) !== 0; });
    // montes de neve espalhados e pegadas
    var sn = lam(0xf4f8ff, { roughness: 0.95 }), r = rnd(12);
    for (var i = 0; i < 40; i++) { var a2 = r() * 6.28, d = 5 + r() * 23; var m = B.add(SPH, sn, Math.cos(a2) * d, 0, Math.sin(a2) * d, 0.6 + r() * 0.8, 0.25 + r() * 0.2, 0.6 + r() * 0.8); m.castShadow = false; }
    // luzes quentes das cabanas
    [[16, 16], [-16, 16], [16, -16], [-16, -16]].forEach(function (c) { var pl = new T.PointLight(0xffa850, 1.2, 10, 2); pl.position.set(c[0] * 0.82, 2, c[1] * 0.82); B.g.add(pl); });
  };
  DECOR.labirinto = function (B) {
    // canteiros de flores em alguns cantos e arcos de entrada
    var r = rnd(61), fl = [0xff4a6a, 0xffd23f, 0xffffff, 0xb36bff, 0xff8a3a];
    for (var i = 0; i < 26; i++) {
      var x = -27 + Math.floor(r() * 10) * 6 + 0.5, z = -27 + Math.floor(r() * 10) * 6 + 0.5;
      for (var k = 0; k < 5; k++) B.add(SPH, lam(fl[(i + k) % 5], { roughness: 0.7 }), x + (r() - 0.5) * 1.2, 0.18, z + (r() - 0.5) * 1.2, 0.18, 0.14, 0.18).castShadow = false;
    }
    var stone = tmat('stone', 0xe8e2d4, 1, 1);
    [[-27, -27], [27, 27], [-27, 27], [27, -27]].forEach(function (c) { B.add(BOX, stone, c[0], 0.5, c[1], 0.8, 1.0, 0.8); B.add(SPH, stone, c[0], 1.25, c[1], 0.35, 0.35, 0.35); });
    // lanternas de jardim
    for (i = 0; i < 12; i++) { var lx = -27 + Math.floor(r() * 10) * 6 + 2.2, lz = -27 + Math.floor(r() * 10) * 6 + 2.2; B.add(CYL, lam(0x2a2d33, { metalness: 0.6 }), lx, 0.7, lz, 0.05, 1.4, 0.05); B.add(BOX, basic(0xffe0a0), lx, 1.5, lz, 0.22, 0.28, 0.22); }
    outsideTrees(B, 'round', 50);
  };
  DECOR.bunker = function (B) {
    // teto com vigas, luminárias e luzes de emergência
    var H = 4.2, ceil = new T.Mesh(new T.PlaneGeometry(62, 62), tmat('concrete', 0x6a6864, 12, 12)); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; ceil.receiveShadow = true; B.g.add(ceil);
    var I = new Inst(B), beam = lam(0x4a4e52, { metalness: 0.6, roughness: 0.5 }), lampOn = basic(0xe8f2ff), red = basic(0xff2a1a);
    for (var x = -27; x <= 27; x += 6) I.box(beam, x, H - 0.15, 0, 0.3, 0.3, 61);
    var lamps = [];
    for (x = -27; x <= 27; x += 6) for (var z = -27; z <= 27; z += 6) { I.box(lam(0x2a2d30), x, H - 0.33, z, 1.3, 0.08, 0.3); }
    I.flush(true);
    for (x = -27; x <= 27; x += 6) for (z = -27; z <= 27; z += 6) { var l = B.add(BOX, (x + z) % 18 === 0 ? red : lampOn, x, H - 0.38, z, 1.1, 0.03, 0.18); l.castShadow = false; lamps.push(l); }
    var pls = [];
    [[-15, -15], [15, 15], [-15, 15], [15, -15], [0, 0]].forEach(function (c, i) { var pl = new T.PointLight(i === 4 ? 0xff4a2a : 0xcfe0ff, i === 4 ? 1.6 : 1.3, 26, 1.5); pl.position.set(c[0], H - 0.6, c[1]); B.g.add(pl); pls.push(pl); });
    B.anim.push(function (dt, t) {
      pls[4].intensity = 1 + Math.max(0, Math.sin(t * 4)) * 1.2;
      var fl = Math.sin(t * 37) > 0.93; lamps[7].visible = !fl; lamps[31].visible = Math.sin(t * 23) < 0.9;
    });
    // poças e marcas no chão
    var r = rnd(17);
    for (var i = 0; i < 18; i++) { var pd = new T.Mesh(new T.CircleGeometry(0.5 + r() * 1.2, 16), lam(0x1a1c1e, { roughness: 0.05, metalness: 0.5 })); pd.rotation.x = -Math.PI / 2; pd.position.set(-27 + Math.floor(r() * 10) * 6 + 1, 0.01, -27 + Math.floor(r() * 10) * 6 + 1); pd.scale.y = 0.6; B.g.add(pd); }
  };

  // ---------- céu físico (dia) ----------
  var DAY = {
    parque: { elev: 40, azim: 200, turb: 2, ray: 1.2 }, floresta: { elev: 35, azim: 140, turb: 3, ray: 1.5 },
    praca: { elev: 45, azim: 210, turb: 2.5, ray: 1.3 }, castelao: { elev: 30, azim: 160, turb: 10, ray: 3 },
    casa: { elev: 42, azim: 230, turb: 2.5, ray: 1.3 }, labirinto: { elev: 38, azim: 120, turb: 2.5, ray: 1.4 }, avenida: { elev: 28, azim: 190, turb: 7, ray: 2.2 }
  };
  var envCache = {};
  function physSky(cfg, lights) {
    var sky = new FX.Sky(); sky.scale.setScalar(800);
    var u = sky.material.uniforms;
    u.turbidity.value = cfg.turb; u.rayleigh.value = cfg.ray; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
    var phi = (90 - cfg.elev) * Math.PI / 180, theta = cfg.azim * Math.PI / 180, sunV = new T.Vector3().setFromSphericalCoords(1, phi, theta);
    u.sunPosition.value.copy(sunV);
    if (lights.sunDir) { lights.sunDir.copy(sunV); lights.sun.position.copy(sunV).multiplyScalar(60); }
    // reflexos e luz ambiente vindos do próprio céu
    var key = cfg.elev + '_' + cfg.azim + '_' + cfg.turb;
    if (lights.renderer) {
      if (!envCache[key]) {
        var pm = new T.PMREMGenerator(lights.renderer), es = new T.Scene(), s2 = new FX.Sky(); s2.scale.setScalar(100);
        Object.keys(u).forEach(function (n) { if (s2.material.uniforms[n] && u[n].value && u[n].value.copy) s2.material.uniforms[n].value.copy(u[n].value); else if (s2.material.uniforms[n]) s2.material.uniforms[n].value = u[n].value; });
        es.add(s2);
        var ground = new T.Mesh(new T.CircleGeometry(90, 24), new T.MeshBasicMaterial({ color: 0x5a5650 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -1; es.add(ground);
        envCache[key] = pm.fromScene(es, 0.02).texture; pm.dispose();
      }
      lights.renderer.__scene && 0;
      sky.userData.env = envCache[key];
    }
    sky.onBeforeRender = function (r, scn) { if (sky.userData.env && scn.environment !== sky.userData.env) { if (lights.nightEnv === undefined) lights.nightEnv = scn.environment; scn.environment = sky.userData.env; } };
    sky.frustumCulled = false;
    return sky;
  }
  var floorNrm = {};
  function floorNormal(tex) {
    if (!tex || !tex.image) return null;
    var key = tex.uuid; if (floorNrm[key]) return floorNrm[key];
    var n = new T.CanvasTexture(normalCanvas(tex.image, 'floor_' + key, 2.5)); n.wrapS = n.wrapT = T.RepeatWrapping; n.repeat.copy(tex.repeat); n.anisotropy = 8;
    return (floorNrm[key] = n);
  }
  // ---------- árvores realistas (folhagem em cartões com transparência) ----------
  var leafTexC = null, barkMat = null, leafMats = {};
  function leafCanvas() {
    if (leafTexC) return leafTexC;
    var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'), r = rnd(55);
    for (var i = 0; i < 900; i++) {
      var x = 128 + (r() - 0.5) * 230 * Math.sqrt(r()), y = 128 + (r() - 0.5) * 230 * Math.sqrt(r());
      if ((x - 128) * (x - 128) + (y - 128) * (y - 128) > 118 * 118) continue;
      var v = r(), gr = 70 + v * 90 | 0;
      g.save(); g.translate(x, y); g.rotate(r() * 6.28);
      g.fillStyle = 'rgb(' + (25 + v * 40 | 0) + ',' + gr + ',' + (20 + v * 25 | 0) + ')';
      g.beginPath(); g.ellipse(0, 0, 3 + r() * 4, 1.6 + r() * 2, 0, 0, 6.28); g.fill();
      g.restore();
    }
    return (leafTexC = c);
  }
  function leafMat(tint) {
    if (leafMats[tint]) return leafMats[tint];
    var t = new T.CanvasTexture(leafCanvas()); t.encoding = T.sRGBEncoding;
    return (leafMats[tint] = new T.MeshStandardMaterial({ map: t, color: tint, alphaTest: 0.45, side: T.DoubleSide, roughness: 0.8, transparent: false, envMapIntensity: 0.3 }));
  }
  function bark() {
    if (barkMat) return barkMat;
    var src = T2('bark', function (g, w, h) { var r = rnd(66); g.fillStyle = '#5a4532'; g.fillRect(0, 0, w, h); for (var i = 0; i < 160; i++) { g.strokeStyle = 'rgba(25,15,8,' + (0.2 + r() * 0.4) + ')'; g.lineWidth = 1 + r() * 3; var x = r() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 20, h * 0.3, x + (r() - 0.5) * 20, h * 0.6, x + (r() - 0.5) * 10, h); g.stroke(); } });
    var t = new T.CanvasTexture(src); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 3); t.encoding = T.sRGBEncoding;
    var n = new T.CanvasTexture(normalCanvas(src, 'bark', 4)); n.wrapS = n.wrapT = T.RepeatWrapping; n.repeat.set(2, 3);
    return (barkMat = new T.MeshStandardMaterial({ map: t, normalMap: n, roughness: 0.95 }));
  }
  // copa: vários cartões cruzados num só objeto (leve para o celular)
  var canopyCache = {};
  function canopyGeo(seed, n, R) {
    var key = seed + '_' + n + '_' + R; if (canopyCache[key]) return canopyCache[key];
    var r = rnd(seed), pos = [], uv = [], nor = [], idx = [], q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3();
    for (var i = 0; i < n; i++) {
      var cx = (r() - 0.5) * R * 1.3, cy = (r() - 0.5) * R * 0.8, cz = (r() - 0.5) * R * 1.3, s = R * (0.7 + r() * 0.5);
      e.set(r() * 6.28, r() * 6.28, r() * 6.28); q.setFromEuler(e);
      var nn = new T.Vector3(cx, cy + R * 0.3, cz).normalize(), base = pos.length / 3;
      [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].forEach(function (c) {
        v.set(c[0] * s / 2, c[1] * s / 2, 0).applyQuaternion(q); pos.push(cx + v.x, cy + v.y, cz + v.z); uv.push(c[2], c[3]); nor.push(nn.x, nn.y, nn.z);
      });
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    return (canopyCache[key] = g);
  }
  function leafyTree(B, x, z, h, R, tint, parent) {
    var grp = new T.Group(); grp.position.set(x, 0, z); (parent || B.g).add(grp);
    var tr = new T.Mesh(new T.CylinderGeometry(0.14 * R, 0.24 * R, h, 10), bark()); tr.position.y = h / 2; tr.castShadow = true; grp.add(tr);
    var br = new T.Mesh(new T.CylinderGeometry(0.06 * R, 0.1 * R, R * 1.2, 6), bark()); br.position.set(0.4 * R, h * 0.85, 0); br.rotation.z = -0.8; grp.add(br);
    var inner = new T.Mesh(new T.IcosahedronGeometry(R * 0.75, 2), new T.MeshStandardMaterial({ color: new T.Color(tint).multiplyScalar(0.35), roughness: 1 })); inner.position.y = h + R * 0.3; grp.add(inner);
    var seed = Math.abs(Math.round(x * 13 + z * 7)) + 1;
    var cn = new T.Mesh(canopyGeo(seed % 5, 26, R * 1.6), leafMat(tint)); cn.position.y = h + R * 0.35; cn.castShadow = true; cn.receiveShadow = true; grp.add(cn);
    return grp;
  }
  // palmeira
  var frondTexC = null;
  function palm(B, x, z, h) {
    if (!frondTexC) {
      frondTexC = document.createElement('canvas'); frondTexC.width = 64; frondTexC.height = 256; var g = frondTexC.getContext('2d');
      g.strokeStyle = '#5a6a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 0); g.lineTo(32, 256); g.stroke();
      for (var i = 0; i < 40; i++) { var y = 8 + i * 6, l = 30 * Math.sin(i / 40 * Math.PI) + 4; g.strokeStyle = i % 2 ? '#3f7a2a' : '#4f8a32'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, y); g.lineTo(32 - l, y + 10); g.moveTo(32, y); g.lineTo(32 + l, y + 10); g.stroke(); }
    }
    var mt = leafMats.palm; if (!mt) { var t = new T.CanvasTexture(frondTexC); t.encoding = T.sRGBEncoding; mt = leafMats.palm = new T.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: T.DoubleSide, roughness: 0.8 }); }
    var grp = new T.Group(); grp.position.set(x, 0, z); B.g.add(grp);
    var tr = new T.Mesh(new T.CylinderGeometry(0.16, 0.24, h, 10), bark()); tr.position.y = h / 2; tr.rotation.z = 0.05; tr.castShadow = true; grp.add(tr);
    var fg = new T.PlaneGeometry(1.0, 3.6, 1, 4); fg.translate(0, -1.8, 0);
    var pa = fg.attributes.position; for (var k = 0; k < pa.count; k++) { var yy = pa.getY(k); pa.setZ(k, -yy * yy * 0.09); } fg.computeVertexNormals();
    for (var j = 0; j < 9; j++) { var f = new T.Mesh(fg, mt); f.position.y = h; f.rotation.set(-1.2, j / 9 * 6.28, 0, 'YXZ'); f.castShadow = true; grp.add(f); }
    return grp;
  }

  // ---------- céu em degradê e morros no horizonte ----------
  var SKY = {
    neon: [0x0a0420, 0x6a2a9a, 0xff5fb4], parque: [0x2f8fe8, 0x9fd8ff, 0xfff1d6],
    halloween: [0x02010a, 0x1c0f34, 0x5a2a4a], floresta: [0x3f9ad8, 0xb5e3f0, 0xf4f0d0],
    praca: [0x2f8ae0, 0x9fd0f5, 0xfaf0dc], castelao: [0x8aa4b8, 0xd8e2e8, 0xf2f2ee], casa: [0x2a86e0, 0x9cd0f4, 0xfaf2e0],
    avenida: [0x3a8ad8, 0xa8d0ee, 0xf2ece0], labirinto: [0x2f8ae0, 0x9fd0f5, 0xfaf0dc], natal: [0x02040e, 0x0e1a3a, 0x2a3a68], bunker: [0x050506, 0x0c0d10, 0x16181c]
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
    var col = { neon: 0x1c1038, parque: 0x5c9e46, halloween: 0x0e1410, floresta: 0x2f5a26, praca: 0x3f7a36, castelao: 0x467a3a, casa: 0x3f7a36, avenida: 0x46703c, natal: 0xdfe8f4, labirinto: 0x3f7a36, bunker: 0x0a0a0c }[id];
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
    var HXv = map.half ? map.half[0] : S.HALF, HZv = map.half ? map.half[1] : S.HALF;
    var floor = new T.Mesh(new T.PlaneGeometry(2 * HXv + 2, 2 * HZv + 2), new T.MeshStandardMaterial({ map: FLOORS[id](), roughness: id === 'natal' ? 0.95 : 0.9, metalness: 0, envMapIntensity: 0.3 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; group.add(floor);
    // terreno de fora
    var outer = new T.Mesh(new T.PlaneGeometry(260, 260), new T.MeshStandardMaterial({ color: { neon: 0x120a24, parque: 0x6aa84f, halloween: 0x141a12, floresta: 0x3a6a2a, praca: 0x6a6660, castelao: 0x6a6a66, casa: 0x5c5a55, avenida: 0x5a5a56, natal: 0xe8eef6, labirinto: 0x5a8a3a, bunker: 0x121214 }[id], roughness: 1 }));
    outer.rotation.x = -Math.PI / 2; outer.position.y = -0.02; group.add(outer);
    S.BOXES.forEach(function (b) { drawBox(B, b, id); });
    DECOR[id](B);
    scene.background = new T.Color(th.bg);
    var day = DAY[id];
    if (day && window.FX && FX.Sky) group.add(physSky(day, lights));
    else { group.add(skyDome(th)); if (lights.nightEnv === undefined) lights.nightEnv = scene.environment; scene.environment = lights.nightEnv; }
    if (id !== 'bunker') group.add(hills(id, th));
    scene.fog = new T.Fog(th.fog[0], th.fog[1], th.fog[2]);
    lights.hemi.color.setHex(th.hemi[0]); lights.hemi.groundColor.setHex(th.hemi[1]); lights.hemi.intensity = th.hemi[2];
    lights.sun.color.setHex(th.sun[0]); lights.sun.intensity = th.sun[1]; lights.sun.position.set(th.sunPos[0], th.sunPos[1], th.sunPos[2]);
    if (lights.sunDir) lights.sunDir.set(th.sunPos[0], th.sunPos[1], th.sunPos[2]).normalize();
    lights.exposure = day ? 0.36 : 1.0;
    if (day) { lights.hemi.intensity = th.hemi[2] * 0.35; lights.sun.intensity = th.sun[1] * 3.2; scene.fog = new T.FogExp2(new T.Color(th.fog[0]).getHex(), id === 'avenida' ? 0.006 : 0.008); }
    floor.material.normalMap = floorNormal(floor.material.map); floor.material.needsUpdate = true;
    current = { group: group, anim: B.anim, map: map };
    return current;
  }
  function update(dt, t) { if (current) current.anim.forEach(function (f) { f(dt, t); }); }

  window.MAP_VIEW = { build: build, update: update };
})();
