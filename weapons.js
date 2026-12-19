// weapons.js — armas 3D realistas (perfis extrudados com bordas arredondadas).
// Índices: 0 AK-47, 1 M4, 2 PISTOLA, 3 ESCOPETA, 4 SNIPER, 5 SMG-9, 6 REVÓLVER, 7 FACA (variante 0-2). Todas apontam para -z; empunhadura na origem.
(function () {
  'use strict';
  var T = THREE;
  var M = null;
  function woodTex() {
    var c = document.createElement('canvas'); c.width = 256; c.height = 64;
    var g = c.getContext('2d');
    g.fillStyle = '#7a3e1c'; g.fillRect(0, 0, 256, 64);
    for (var i = 0; i < 70; i++) {
      var y = Math.random() * 64, a = 0.08 + Math.random() * 0.18;
      g.strokeStyle = 'rgba(40,16,4,' + a + ')'; g.lineWidth = 0.5 + Math.random() * 1.6;
      g.beginPath(); g.moveTo(0, y);
      for (var x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 2.5);
      g.stroke();
    }
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 3); t.encoding = T.sRGBEncoding;
    return t;
  }
  function noiseTex(base, amt) {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 64, 64);
    for (var i = 0; i < 900; i++) { g.fillStyle = 'rgba(255,255,255,' + Math.random() * amt + ')'; g.fillRect(Math.random() * 64, Math.random() * 64, 1, 1); }
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(6, 6); t.encoding = T.sRGBEncoding;
    return t;
  }
  function wearTex() { // riscos e desgaste nas bordas (rugosidade)
    var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
    g.fillStyle = '#a0a0a0'; g.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 260; i++) { g.strokeStyle = 'rgba(' + (Math.random() < 0.5 ? '40,40,40' : '230,230,230') + ',' + (0.15 + Math.random() * 0.3) + ')'; g.lineWidth = 0.6; var x = Math.random() * 128, y = Math.random() * 128, l = 3 + Math.random() * 14, an = Math.random() * 6.28; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); }
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 4); return t;
  }
  function mats() {
    if (M) return M;
    var wr = wearTex();
    M = {
      metal: new T.MeshStandardMaterial({ color: 0x3a3c41, metalness: 0.85, roughness: 0.5, map: noiseTex('#ffffff', 0.08), roughnessMap: wr }),
      blued: new T.MeshStandardMaterial({ color: 0x23252b, metalness: 0.9, roughness: 0.45, roughnessMap: wr }),
      dark: new T.MeshStandardMaterial({ color: 0x111215, metalness: 0.5, roughness: 0.55 }),
      polymer: new T.MeshStandardMaterial({ color: 0x1e1f22, metalness: 0.0, roughness: 0.85, map: noiseTex('#ffffff', 0.05), roughnessMap: wr }),
      tan: new T.MeshStandardMaterial({ color: 0xa48d64, metalness: 0.0, roughness: 0.8, map: noiseTex('#ffffff', 0.06) }),
      olive: new T.MeshStandardMaterial({ color: 0x55603a, metalness: 0.0, roughness: 0.8, map: noiseTex('#ffffff', 0.06) }),
      wood: new T.MeshStandardMaterial({ color: 0xffffff, metalness: 0.0, roughness: 0.45, map: woodTex() }),
      steel: new T.MeshStandardMaterial({ color: 0xa9adb5, metalness: 1.0, roughness: 0.22 }),
      brass: new T.MeshStandardMaterial({ color: 0xd2a94e, metalness: 1.0, roughness: 0.28 }),
      glass: new T.MeshStandardMaterial({ color: 0x3a6a9a, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.55 }),
      red: new T.MeshBasicMaterial({ color: 0xff2030 })
    };
    return M;
  }
  var BOX = new T.BoxGeometry(1, 1, 1), CYL = new T.CylinderGeometry(1, 1, 1, 20), CYL8 = new T.CylinderGeometry(1, 1, 1, 8);
  var geoCache = {};

  // perfil lateral [frente, cima] extrudado com espessura e bevel; vira peça apontando para -z
  function profile(key, pts, depth, bevel) {
    if (geoCache[key]) return geoCache[key];
    var s = new T.Shape();
    pts.forEach(function (p, i) { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); });
    var b = bevel === undefined ? 0.006 : bevel;
    var g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, depth - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 8 });
    g.translate(0, 0, -(depth - 2 * b) / 2);
    g.rotateY(Math.PI / 2);
    g.computeVertexNormals();
    return (geoCache[key] = g);
  }
  // curva suave (para carregador curvo etc.)
  function curvePts(a, b, c, n) { var out = []; for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]); } return out; }

  function P(g) { this.g = g; }
  P.prototype.box = function (m, f, y, x, sf, sy, sx, rx) {
    var o = new T.Mesh(BOX, m); o.position.set(x || 0, y, -f); o.scale.set(sx, sy, sf); if (rx) o.rotation.x = rx; o.castShadow = true; this.g.add(o); return o;
  };
  P.prototype.tube = function (m, f, y, x, r, len, oct) { // cilindro ao longo do cano, centrado em f
    var o = new T.Mesh(oct ? CYL8 : CYL, m); o.position.set(x || 0, y, -f); o.scale.set(r, len, r); o.rotation.x = Math.PI / 2; o.castShadow = true; this.g.add(o); return o;
  };
  P.prototype.prof = function (key, pts, depth, m, x, bevel) {
    var o = new T.Mesh(profile(key, pts, depth, bevel), m); o.position.x = x || 0; o.castShadow = true; this.g.add(o); return o;
  };

  function build(i, detail, variant) {
    var m = mats(), g = new T.Group(), p = new P(g), k;
    var parts = { group: g, tip: new T.Object3D(), mag: null, pump: null, bolt: null, slide: null, eject: new T.Object3D(), sightY: 0.06 };
    g.add(parts.tip); g.add(parts.eject);
    var mag, mp;
    if (i === 0) { // ================= AK-47 =================
      p.prof('ak_recv', [[-0.08, -0.03], [0.25, -0.03], [0.25, 0.035], [0.22, 0.052], [-0.04, 0.058], [-0.08, 0.042]], 0.052, m.blued);
      p.prof('ak_stock', [[-0.075, 0.04], [-0.075, -0.028], [-0.2, -0.07], [-0.43, -0.105], [-0.44, -0.1], [-0.44, 0.025], [-0.43, 0.03], [-0.2, 0.03]], 0.044, m.wood, 0, 0.008);
      p.prof('ak_butt', [[-0.445, -0.105], [-0.435, -0.105], [-0.435, 0.03], [-0.445, 0.03]], 0.046, m.metal, 0, 0.002);
      p.prof('ak_grip', [[-0.012, -0.028], [0.034, -0.028], [0.008, -0.135], [-0.038, -0.128]], 0.034, m.wood, 0, 0.008);
      p.box(m.metal, 0.035, -0.055, 0, 0.07, 0.006, 0.012);                       // guarda-mato
      p.box(m.metal, 0.072, -0.044, 0, 0.006, 0.026, 0.012);
      p.prof('ak_lhg', [[0.26, -0.032], [0.47, -0.028], [0.475, 0.0], [0.47, 0.02], [0.26, 0.022]], 0.056, m.wood, 0, 0.01);
      p.tube(m.wood, 0.36, 0.047, 0, 0.021, 0.18);                                  // guarda-mão superior
      p.tube(m.blued, 0.47, 0.047, 0, 0.012, 0.08);                                 // tubo de gases
      p.box(m.blued, 0.52, 0.03, 0, 0.03, 0.045, 0.03);                             // bloco de gases
      p.tube(m.blued, 0.58, 0.012, 0, 0.011, 0.25);                                 // cano
      p.tube(m.blued, 0.725, 0.012, 0, 0.015, 0.045, true);                         // compensador
      p.box(m.blued, 0.64, 0.035, 0, 0.018, 0.04, 0.014);                           // base da massa
      p.box(m.blued, 0.64, 0.062, 0, 0.004, 0.022, 0.004);                          // massa de mira
      p.box(m.blued, 0.235, 0.062, 0, 0.05, 0.012, 0.02);                           // alça de mira
      p.box(m.blued, 0.42, -0.005, 0, 0.12, 0.006, 0.006);                          // vareta
      mag = new T.Group(); mag.position.set(0, 0, 0); g.add(mag); parts.mag = mag; mp = new P(mag);
      var front = curvePts([0.15, -0.03], [0.17, -0.14], [0.245, -0.235], 6), back = curvePts([0.085, -0.03], [0.1, -0.15], [0.19, -0.255], 6).reverse();
      mp.prof('ak_mag', front.concat(back), 0.03, m.blued, 0, 0.005);
      if (detail) {
        for (k = 0; k < 3; k++) mp.prof('ak_magrib' + k, curvePts([0.1 + k * 0.012, -0.05 - k * 0.0], [0.12, -0.15], [0.2 + k * 0.012, -0.23], 5).concat([[0.2 + k * 0.012 + 0.005, -0.23], [0.105 + k * 0.012, -0.05]]), 0.032, m.dark, 0, 0.0);
        for (k = 0; k < 6; k++) p.box(m.dark, 0.0 + k * 0.035, 0.057, 0, 0.004, 0.004, 0.04);   // nervuras da tampa
        p.box(m.steel, 0.19, 0.025, 0.03, 0.03, 0.012, 0.012);                       // alavanca de manejo
        p.box(m.blued, 0.12, 0.0, 0.028, 0.12, 0.022, 0.004, -0.08);                  // seletor
        p.box(m.dark, 0.1, 0.03, 0.027, 0.07, 0.018, 0.003);                          // janela de ejeção
      }
      parts.tip.position.set(0, 0.012, -0.75); parts.eject.position.set(0.03, 0.03, -0.1); parts.sightY = 0.062;
    } else if (i === 1) { // ================= M4 =================
      p.prof('m4_upper', [[-0.06, 0.0], [0.2, 0.0], [0.2, 0.058], [-0.06, 0.058]], 0.056, m.blued, 0, 0.004);
      p.prof('m4_lower', [[-0.07, -0.038], [0.06, -0.038], [0.07, -0.025], [0.16, -0.025], [0.18, 0.0], [-0.07, 0.0]], 0.054, m.blued, 0, 0.004);
      p.tube(m.blued, -0.15, 0.03, 0, 0.016, 0.18);                                 // tubo do amortecedor
      p.prof('m4_stock', [[-0.17, 0.065], [-0.33, 0.065], [-0.36, 0.04], [-0.36, -0.085], [-0.32, -0.085], [-0.21, -0.005], [-0.17, -0.005]], 0.046, m.tan, 0, 0.008);
      p.prof('m4_grip', [[-0.008, -0.036], [0.036, -0.036], [0.006, -0.135], [-0.038, -0.13]], 0.034, m.polymer, 0, 0.008);
      p.box(m.blued, 0.035, -0.06, 0, 0.07, 0.006, 0.012);
      p.tube(m.tan, 0.35, 0.03, 0, 0.038, 0.3, true);                                // guarda-mão
      p.tube(m.blued, 0.6, 0.03, 0, 0.0105, 0.2);
      p.tube(m.blued, 0.725, 0.03, 0, 0.0145, 0.06, true);                          // supressor de chamas
      p.prof('m4_fsight', [[0.5, 0.055], [0.54, 0.055], [0.53, 0.105], [0.515, 0.105]], 0.016, m.blued, 0, 0.002);
      // mira holográfica
      p.box(m.dark, 0.08, 0.075, 0, 0.11, 0.022, 0.05);
      p.box(m.dark, 0.06, 0.112, 0.024, 0.075, 0.055, 0.006); p.box(m.dark, 0.06, 0.112, -0.024, 0.075, 0.055, 0.006);
      p.box(m.dark, 0.06, 0.141, 0, 0.075, 0.006, 0.054);
      p.box(m.glass, 0.1, 0.112, 0, 0.003, 0.05, 0.044);
      var reticle = new T.Mesh(new T.RingGeometry(0.006, 0.008, 20), m.red); reticle.position.set(0, 0.112, -0.099); g.add(reticle);
      mag = new T.Group(); g.add(mag); parts.mag = mag; mp = new P(mag);
      mp.prof('m4_mag', curvePts([0.135, -0.025], [0.14, -0.12], [0.16, -0.215], 5).concat(curvePts([0.1, -0.22], [0.08, -0.12], [0.075, -0.025], 5)), 0.028, m.polymer, 0, 0.004);
      if (detail) {
        for (k = 0; k < 9; k++) p.box(m.dark, -0.04 + k * 0.026, 0.063, 0, 0.012, 0.008, 0.024);   // trilho superior
        for (k = 0; k < 6; k++) { p.box(m.dark, 0.23 + k * 0.045, 0.03, 0.038, 0.02, 0.02, 0.006); p.box(m.dark, 0.23 + k * 0.045, 0.03, -0.038, 0.02, 0.02, 0.006); }
        p.box(m.dark, 0.11, 0.03, 0.029, 0.065, 0.022, 0.003);                         // janela de ejeção
        p.box(m.blued, 0.05, 0.03, 0.03, 0.012, 0.012, 0.01);                          // forward assist
        p.box(m.blued, -0.04, 0.052, 0, 0.02, 0.01, 0.04);                             // alavanca de manejo
        for (k = 0; k < 3; k++) p.tube(m.dark, 0.71 + k * 0.012, 0.03, 0, 0.0148, 0.003, true);
      }
      parts.tip.position.set(0, 0.03, -0.76); parts.eject.position.set(0.032, 0.03, -0.1); parts.sightY = 0.112;
    } else if (i === 2) { // ================= PISTOLA =================
      var slide = new T.Group(); g.add(slide); parts.slide = slide; var sp = new P(slide);
      sp.prof('p_slide', [[-0.03, 0.012], [0.17, 0.012], [0.18, 0.022], [0.18, 0.04], [0.168, 0.05], [-0.02, 0.05], [-0.03, 0.04]], 0.03, m.blued, 0, 0.004);
      sp.box(m.dark, 0.165, 0.058, 0, 0.008, 0.008, 0.006); sp.box(m.dark, -0.012, 0.058, 0, 0.01, 0.01, 0.022);
      if (detail) for (k = 0; k < 7; k++) { sp.box(m.dark, -0.022 + k * 0.006, 0.031, 0.0155, 0.002, 0.03, 0.002); sp.box(m.dark, -0.022 + k * 0.006, 0.031, -0.0155, 0.002, 0.03, 0.002); }
      if (detail) sp.box(m.dark, 0.06, 0.035, 0.0152, 0.045, 0.014, 0.002);
      p.prof('p_frame', [[-0.022, -0.002], [0.16, -0.002], [0.165, 0.012], [-0.025, 0.012]], 0.028, m.polymer, 0, 0.003);
      p.tube(m.blued, 0.181, 0.03, 0, 0.007, 0.006);
      p.prof('p_grip', [[-0.02, 0.0], [0.03, 0.0], [0.008, -0.11], [-0.04, -0.104]], 0.03, m.polymer, 0, 0.006);
      var tg = new T.Mesh(new T.TorusGeometry(0.022, 0.0035, 6, 16, Math.PI), m.polymer); tg.position.set(0, -0.004, -0.035); tg.rotation.set(0, Math.PI / 2, Math.PI); g.add(tg);
      p.box(m.steel, 0.03, -0.012, 0, 0.004, 0.018, 0.004, 0.3);
      parts.tip.position.set(0, 0.03, -0.19); parts.eject.position.set(0.02, 0.04, -0.06); parts.sightY = 0.058;
    } else if (i === 3) { // ================= ESCOPETA =================
      p.prof('s_recv', [[-0.07, -0.03], [0.17, -0.03], [0.17, 0.035], [0.15, 0.045], [-0.05, 0.045], [-0.07, 0.03]], 0.056, m.blued, 0, 0.006);
      p.prof('s_stock', [[-0.065, 0.035], [-0.065, -0.025], [-0.15, -0.07], [-0.42, -0.095], [-0.42, 0.03], [-0.15, 0.03]], 0.046, m.wood, 0, 0.01);
      p.prof('s_pad', [[-0.43, -0.098], [-0.42, -0.098], [-0.42, 0.033], [-0.43, 0.033]], 0.048, m.dark, 0, 0.003);
      p.prof('s_grip', [[-0.02, -0.028], [0.03, -0.028], [0.0, -0.11], [-0.045, -0.1]], 0.036, m.wood, 0, 0.008);
      p.box(m.blued, 0.03, -0.05, 0, 0.07, 0.006, 0.012);
      p.tube(m.steel, 0.47, 0.022, 0, 0.0155, 0.6);
      p.tube(m.blued, 0.43, -0.015, 0, 0.013, 0.5);
      p.tube(m.blued, 0.675, -0.004, 0, 0.012, 0.03);
      var bead = new T.Mesh(new T.SphereGeometry(0.005, 8, 6), m.brass); bead.position.set(0, 0.04, -0.755); g.add(bead);
      var pump = new T.Group(); g.add(pump); parts.pump = pump; var pp = new P(pump);
      pp.tube(m.wood, 0.37, -0.012, 0, 0.026, 0.18);
      if (detail) for (k = 0; k < 6; k++) pp.tube(m.dark, 0.3 + k * 0.025, -0.012, 0, 0.0265, 0.004);
      if (detail) { p.box(m.dark, 0.06, 0.005, 0.029, 0.08, 0.03, 0.003); p.box(m.dark, 0.06, 0.047, 0, 0.18, 0.004, 0.02); }
      parts.tip.position.set(0, 0.022, -0.77); parts.eject.position.set(0.03, 0.01, -0.06); parts.sightY = 0.042;
    } else if (i === 4) { // ================= SNIPER =================
      p.tube(m.blued, 0.06, 0.012, 0, 0.022, 0.3);
      p.prof('sn_stock', [[0.35, -0.02], [0.35, -0.045], [0.05, -0.05], [0.0, -0.13], [-0.04, -0.13], [-0.03, -0.05], [-0.12, -0.05], [-0.42, -0.11], [-0.45, -0.11], [-0.45, 0.04], [-0.3, 0.05], [-0.12, 0.02], [-0.06, -0.01], [0.35, -0.005]], 0.05, m.olive, 0, 0.01);
      p.prof('sn_pad', [[-0.46, -0.112], [-0.45, -0.112], [-0.45, 0.042], [-0.46, 0.042]], 0.052, m.dark, 0, 0.003);
      p.tube(m.blued, 0.62, 0.012, 0, 0.0125, 0.62);
      p.tube(m.blued, 0.95, 0.012, 0, 0.019, 0.07, true);
      p.box(m.dark, 0.13, -0.045, 0, 0.06, 0.04, 0.034);
      p.box(m.blued, 0.03, -0.055, 0, 0.06, 0.006, 0.012);
      // luneta
      p.box(m.dark, 0.0, 0.05, 0, 0.02, 0.03, 0.022); p.box(m.dark, 0.14, 0.05, 0, 0.02, 0.03, 0.022);
      p.tube(m.dark, 0.07, 0.085, 0, 0.022, 0.3);
      p.tube(m.dark, 0.26, 0.085, 0, 0.034, 0.09);
      p.tube(m.dark, -0.1, 0.085, 0, 0.028, 0.06);
      p.tube(m.glass, 0.305, 0.085, 0, 0.031, 0.004);
      p.tube(m.glass, -0.131, 0.085, 0, 0.025, 0.004);
      p.tube(m.dark, 0.07, 0.115, 0, 0.012, 0.025); p.box(m.dark, 0.07, 0.085, 0.03, 0.025, 0.02, 0.02);
      var bolt = new T.Group(); bolt.position.set(0.024, 0.015, 0.0); g.add(bolt); parts.bolt = bolt; var bp = new P(bolt);
      bp.box(m.steel, 0, 0, 0.02, 0.008, 0.008, 0.04);
      var knob = new T.Mesh(new T.SphereGeometry(0.012, 12, 10), m.steel); knob.position.set(0.042, -0.005, 0); bolt.add(knob);
      if (detail) {
        p.box(m.dark, 0.48, -0.06, 0.012, 0.14, 0.006, 0.006); p.box(m.dark, 0.48, -0.06, -0.012, 0.14, 0.006, 0.006);
        for (k = 0; k < 4; k++) p.tube(m.dark, 0.93 + k * 0.012, 0.012, 0, 0.0192, 0.003, true);
      }
      parts.tip.position.set(0, 0.012, -0.99); parts.eject.position.set(0.03, 0.02, -0.04); parts.sightY = 0.085;
    } else if (i === 5) { // ================= SMG-9 =================
      p.prof('smg_recv', [[-0.07, -0.025], [0.2, -0.025], [0.2, 0.045], [0.18, 0.055], [-0.05, 0.055], [-0.07, 0.04]], 0.05, m.polymer, 0, 0.006);
      p.prof('smg_grip', [[-0.01, -0.025], [0.035, -0.025], [0.01, -0.125], [-0.035, -0.12]], 0.032, m.polymer, 0, 0.008);
      p.box(m.blued, 0.035, -0.05, 0, 0.065, 0.006, 0.012);
      p.tube(m.blued, -0.14, 0.03, 0.018, 0.006, 0.17); p.tube(m.blued, -0.14, 0.03, -0.018, 0.006, 0.17);   // coronha retrátil
      p.box(m.dark, -0.23, 0.0, 0, 0.012, 0.09, 0.05);
      p.tube(m.dark, 0.3, 0.02, 0, 0.022, 0.2);                                     // supressor
      p.box(m.dark, 0.06, 0.07, 0, 0.09, 0.016, 0.03);                              // mira red dot
      p.box(m.dark, 0.06, 0.09, 0, 0.012, 0.03, 0.03);
      var rd = new T.Mesh(new T.CircleGeometry(0.004, 12), m.red); rd.position.set(0, 0.09, -0.074); g.add(rd);
      mag = new T.Group(); g.add(mag); parts.mag = mag; mp = new P(mag);
      mp.prof('smg_mag', [[0.12, -0.025], [0.15, -0.025], [0.16, -0.19], [0.13, -0.19]], 0.024, m.blued, 0, 0.004);
      if (detail) { for (k = 0; k < 6; k++) p.box(m.dark, -0.02 + k * 0.03, 0.057, 0, 0.012, 0.006, 0.02); p.box(m.dark, 0.08, 0.02, 0.026, 0.06, 0.02, 0.003); }
      parts.tip.position.set(0, 0.02, -0.41); parts.eject.position.set(0.028, 0.03, -0.08); parts.sightY = 0.09;
    } else if (i === 6) { // ================= REVÓLVER =================
      p.prof('rv_frame', [[-0.03, 0.0], [0.07, 0.0], [0.07, 0.05], [-0.02, 0.055], [-0.035, 0.035]], 0.026, m.steel, 0, 0.004);
      p.tube(m.steel, 0.17, 0.042, 0, 0.011, 0.2);                                  // cano
      p.box(m.steel, 0.17, 0.028, 0, 0.2, 0.014, 0.014);                            // trilho sob o cano
      var cyl = new T.Mesh(new T.CylinderGeometry(0.024, 0.024, 0.05, 6), m.steel); cyl.rotation.x = Math.PI / 2; cyl.position.set(0, 0.03, -0.045); g.add(cyl);
      if (detail) for (k = 0; k < 6; k++) { var fl = new T.Mesh(CYL8, m.dark); fl.scale.set(0.004, 0.052, 0.004); fl.rotation.x = Math.PI / 2; var ang = k / 6 * 6.28; fl.position.set(Math.cos(ang) * 0.024, 0.03 + Math.sin(ang) * 0.024, -0.045); g.add(fl); }
      p.prof('rv_grip', [[-0.03, 0.005], [0.01, 0.005], [-0.005, -0.1], [-0.05, -0.095]], 0.032, m.wood, 0, 0.008);
      p.box(m.steel, -0.03, 0.06, 0, 0.012, 0.012, 0.006, 0.4);                     // cão
      p.box(m.steel, 0.26, 0.058, 0, 0.012, 0.012, 0.004);
      var tg2 = new T.Mesh(new T.TorusGeometry(0.018, 0.003, 6, 16, Math.PI), m.steel); tg2.position.set(0, 0.0, -0.025); tg2.rotation.set(0, Math.PI / 2, Math.PI); g.add(tg2);
      parts.cyl = cyl;
      parts.tip.position.set(0, 0.042, -0.27); parts.eject.position.set(0.02, 0.03, -0.04); parts.sightY = 0.06;
    } else if (i === 7) { // ================= FACAS =================
      var v = variant | 0;
      if (v === 1) { // karambit (lâmina curva)
        p.prof('kb_blade', curvePts([0.02, 0.0], [0.12, 0.02], [0.16, -0.06], 6).concat(curvePts([0.14, -0.05], [0.11, 0.0], [0.02, -0.018], 6)), 0.006, m.steel, 0, 0.0015);
        p.prof('kb_hdl', [[-0.1, -0.012], [0.02, -0.02], [0.02, 0.004], [-0.1, 0.012]], 0.022, m.polymer, 0, 0.004);
        var ring = new T.Mesh(new T.TorusGeometry(0.022, 0.006, 8, 20), m.steel); ring.position.set(0, 0, 0.12); ring.rotation.y = Math.PI / 2; g.add(ring);
      } else if (v === 2) { // machadinha
        p.prof('ax_hdl', [[-0.12, -0.012], [0.22, -0.01], [0.22, 0.01], [-0.12, 0.012]], 0.024, m.wood, 0, 0.006);
        p.prof('ax_head', [[0.18, 0.012], [0.24, 0.012], [0.27, 0.1], [0.2, 0.09], [0.18, 0.03]], 0.014, m.steel, 0, 0.003);
        p.box(m.dark, 0.21, 0.0, 0, 0.05, 0.03, 0.03);
      } else { // faca tática
        p.prof('kn_blade', [[0.02, -0.012], [0.17, -0.01], [0.2, 0.004], [0.16, 0.016], [0.02, 0.014]], 0.006, m.steel, 0, 0.0015);
        p.prof('kn_guard', [[0.012, -0.03], [0.022, -0.03], [0.022, 0.03], [0.012, 0.03]], 0.024, m.dark, 0, 0.003);
        p.prof('kn_hdl', [[-0.1, -0.014], [0.012, -0.016], [0.012, 0.016], [-0.1, 0.014]], 0.026, m.polymer, 0, 0.006);
        if (detail) for (k = 0; k < 5; k++) p.box(m.dark, -0.08 + k * 0.02, 0.0, 0, 0.004, 0.034, 0.028);
      }
      parts.tip.position.set(0, 0, -0.2); parts.sightY = 0.0;
      if (detail) g.rotation.set(0.25, 1.2, 0.45); // faca inclinada na mão (visão em 1ª pessoa)
    } else if (i === 8) { // ================= GRANADA NA MÃO =================
      var gm = grenade(variant | 0); gm.position.set(0, 0.02, -0.03); g.add(gm);
      parts.tip.position.set(0, 0.05, -0.05); parts.sightY = 0.0; parts.nade = gm;
    } else if (i === 12 || i === 13) { // ================= BAZUCAS =================
      var aa = i === 13, tubeM = aa ? new T.MeshStandardMaterial({ color: 0x5a6450, roughness: 0.7, metalness: 0.2 }) : new T.MeshStandardMaterial({ color: 0x3e4a2c, roughness: 0.75, metalness: 0.15 });
      var R = aa ? 0.05 : 0.045, L = aa ? 1.1 : 0.95;
      p.tube(tubeM, 0.15, 0.06, 0, R, L);                                            // tubo
      p.tube(m.dark, 0.15 + L / 2 - 0.02, 0.06, 0, R + 0.008, 0.06);                  // boca
      p.tube(m.dark, 0.15 - L / 2 + 0.03, 0.06, 0, R + 0.012, 0.08);                  // saída traseira
      p.tube(m.metal, 0.15, 0.06, 0, R + 0.004, 0.03);                               // cinta
      p.box(m.polymer, 0.04, -0.03, 0, 0.04, 0.1, 0.03, -0.25);                       // empunhadura
      p.box(m.polymer, 0.25, -0.02, 0, 0.035, 0.08, 0.03, -0.2);                      // empunhadura dianteira
      p.box(m.dark, 0.08, 0.0, 0, 0.12, 0.02, 0.03);
      if (aa) {
        p.box(m.dark, 0.18, 0.13, -0.045, 0.16, 0.05, 0.05);                         // unidade de travamento
        p.box(new T.MeshBasicMaterial({ color: 0xff3030 }), 0.1, 0.13, -0.045, 0.005, 0.02, 0.03);
        p.box(m.metal, 0.35, 0.12, 0, 0.004, 0.08, 0.08);                            // anel de mira
      } else {
        p.box(m.dark, 0.1, 0.11, -0.04, 0.09, 0.035, 0.03);                          // mira óptica
        p.tube(m.dark, 0.1, 0.12, -0.04, 0.016, 0.1);
      }
      var rk = new T.Group(); rk.position.set(0, 0.06, -(0.15 + L / 2 + 0.06)); g.add(rk); parts.mag = rk;   // ogiva aparecendo
      var war = new T.Mesh(new T.ConeGeometry(R * 0.9, 0.16, 14), new T.MeshStandardMaterial({ color: aa ? 0xd8d8d0 : 0x55603a, roughness: 0.5, metalness: 0.4 }));
      war.rotation.x = -Math.PI / 2; rk.add(war);
      parts.tip.position.set(0, 0.06, -(0.15 + L / 2 + 0.05)); parts.eject.position.set(0, 0.06, 0.4); parts.sightY = 0.13;
    }
    if (parts.mag) parts.mag.userData.home = parts.mag.position.clone();
    return parts;
  }

  function flashMesh() {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.25, 'rgba(255,210,110,0.95)'); gr.addColorStop(1, 'rgba(255,120,20,0)');
    x.fillStyle = gr;
    x.beginPath();
    for (var k = 0; k < 16; k++) { var a = k / 16 * Math.PI * 2, r = k % 2 ? 22 : 64; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
    x.fill();
    var mat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    var g = new T.Group();
    g.add(new T.Mesh(new T.PlaneGeometry(0.22, 0.22), mat));
    var a2 = new T.Mesh(new T.PlaneGeometry(0.1, 0.32), mat); a2.rotation.y = Math.PI / 2; a2.position.z = -0.12; g.add(a2);
    var a3 = new T.Mesh(new T.PlaneGeometry(0.32, 0.1), mat); a3.rotation.x = Math.PI / 2; a3.position.z = -0.12; g.add(a3);
    return g;
  }

  // granadas: 0 explosiva, 1 fumaça, 2 atordoante
  function grenade(gi) {
    var m = mats(), g = new T.Group();
    var colors = [0x4a5a32, 0x8a8f96, 0x2f3238];
    var body = new T.Mesh(gi === 0 ? new T.SphereGeometry(0.055, 20, 14) : new T.CylinderGeometry(0.04, 0.04, 0.12, 20), new T.MeshStandardMaterial({ color: colors[gi] || colors[0], roughness: 0.6, metalness: 0.3 }));
    g.add(body);
    if (gi !== 0) { var band = new T.Mesh(new T.CylinderGeometry(0.041, 0.041, 0.02, 20), new T.MeshStandardMaterial({ color: gi === 1 ? 0xd8d8d8 : 0xffd23f, roughness: 0.5 })); g.add(band); }
    var top = new T.Mesh(new T.CylinderGeometry(0.018, 0.022, 0.03, 12), m.metal); top.position.y = gi === 0 ? 0.06 : 0.075; g.add(top);
    var lever = new T.Mesh(BOX, m.steel); lever.scale.set(0.012, 0.09, 0.006); lever.position.set(0.03, top.position.y - 0.035, 0); lever.rotation.z = -0.15; g.add(lever);
    var pin = new T.Mesh(new T.TorusGeometry(0.014, 0.0025, 6, 14), m.steel); pin.position.set(-0.03, top.position.y, 0); pin.rotation.y = Math.PI / 2; g.add(pin);
    g.traverse(function (o) { o.castShadow = true; });
    return g;
  }

  window.WEAPON_MODELS = { build: build, flashMesh: flashMesh, mats: mats, grenade: grenade };
})();
