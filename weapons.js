// weapons.js — modelos 3D das armas (detalhados em primeira pessoa, simplificados nos bonecos).
// Todas apontam para -z, com a empunhadura na origem.
(function () {
  'use strict';
  var T = THREE;
  var M = null;
  function mats() {
    if (M) return M;
    M = {
      metal: new T.MeshStandardMaterial({ color: 0x2b2d31, metalness: 0.85, roughness: 0.38 }),
      dark: new T.MeshStandardMaterial({ color: 0x141518, metalness: 0.6, roughness: 0.5 }),
      polymer: new T.MeshStandardMaterial({ color: 0x1c1d20, metalness: 0.05, roughness: 0.75 }),
      tan: new T.MeshStandardMaterial({ color: 0x8b7a5a, metalness: 0.05, roughness: 0.8 }),
      olive: new T.MeshStandardMaterial({ color: 0x4b5233, metalness: 0.05, roughness: 0.8 }),
      wood: new T.MeshStandardMaterial({ color: 0x6b3a1c, metalness: 0.0, roughness: 0.55 }),
      steel: new T.MeshStandardMaterial({ color: 0x9a9ea6, metalness: 1.0, roughness: 0.25 }),
      brass: new T.MeshStandardMaterial({ color: 0xc8a24a, metalness: 1.0, roughness: 0.3 }),
      glass: new T.MeshStandardMaterial({ color: 0x1a3a5a, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.7 }),
      red: new T.MeshBasicMaterial({ color: 0xff2030 })
    };
    return M;
  }
  var BOX = new T.BoxGeometry(1, 1, 1), CYL = new T.CylinderGeometry(1, 1, 1, 14), CYL6 = new T.CylinderGeometry(1, 1, 1, 6);

  function P(g) { this.g = g; }
  P.prototype.box = function (m, x, y, z, sx, sy, sz, rx, ry, rz) {
    var o = new T.Mesh(BOX, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0); o.castShadow = true; this.g.add(o); return o;
  };
  // cilindro ao longo do eixo z
  P.prototype.tube = function (m, x, y, z, r, len, seg6) {
    var o = new T.Mesh(seg6 ? CYL6 : CYL, m); o.position.set(x, y, z); o.scale.set(r, len, r); o.rotation.x = Math.PI / 2; o.castShadow = true; this.g.add(o); return o;
  };

  // detail=true para a arma em primeira pessoa
  function build(i, detail) {
    var m = mats(), g = new T.Group(), p = new P(g), k;
    var parts = { group: g, tip: new T.Object3D(), mag: null, pump: null, bolt: null, slide: null, eject: new T.Object3D() };
    g.add(parts.tip); g.add(parts.eject);
    if (i === 0) { // RIFLE de assalto
      p.box(m.metal, 0, 0, -0.05, 0.058, 0.065, 0.24);             // receptor inferior
      p.box(m.metal, 0, 0.058, -0.09, 0.06, 0.055, 0.32);          // receptor superior
      p.box(m.polymer, 0, 0.052, -0.39, 0.072, 0.072, 0.3);        // guarda-mão
      p.tube(m.dark, 0, 0.06, -0.62, 0.011, 0.22);                 // cano
      p.tube(m.metal, 0, 0.06, -0.75, 0.017, 0.07, true);          // freio de boca
      p.box(m.metal, 0, -0.075, 0.07, 0.042, 0.115, 0.05, 0.32);   // empunhadura
      p.box(m.metal, 0, -0.04, 0.0, 0.012, 0.012, 0.09);           // guarda-mato
      p.tube(m.metal, 0, 0.03, 0.2, 0.016, 0.16);                  // tubo da coronha
      p.box(m.polymer, 0, 0.0, 0.32, 0.048, 0.115, 0.12);          // coronha
      p.box(m.polymer, 0, 0.04, 0.27, 0.05, 0.04, 0.12);
      var mag = new T.Group(); mag.position.set(0, -0.04, -0.1); g.add(mag); parts.mag = mag;
      var mp = new P(mag);
      for (k = 0; k < 3; k++) mp.box(m.dark, 0, -0.035 - k * 0.055, -k * 0.012, 0.038, 0.06, 0.07, -0.15 * k);
      // mira red dot
      p.box(m.metal, 0, 0.095, -0.06, 0.035, 0.015, 0.06);
      p.tube(m.polymer, 0, 0.13, -0.06, 0.026, 0.075);
      var lens = p.tube(m.glass, 0, 0.13, -0.06, 0.02, 0.077);
      var dot = new T.Mesh(new T.SphereGeometry(0.0035, 8, 6), m.red); dot.position.set(0, 0.13, -0.03); g.add(dot);
      p.box(m.metal, 0, 0.105, -0.5, 0.008, 0.035, 0.008);         // massa de mira
      if (detail) {
        for (k = 0; k < 11; k++) p.box(m.dark, 0, 0.09, 0.04 - k * 0.026, 0.05, 0.01, 0.012);   // trilho
        for (k = 0; k < 4; k++) { p.box(m.dark, 0.037, 0.05, -0.29 - k * 0.06, 0.004, 0.03, 0.03); p.box(m.dark, -0.037, 0.05, -0.29 - k * 0.06, 0.004, 0.03, 0.03); }
        p.box(m.dark, 0.031, 0.065, -0.05, 0.004, 0.025, 0.07);     // janela de ejeção
        p.box(m.metal, 0, 0.07, 0.08, 0.035, 0.015, 0.03);          // alavanca de manejo
        p.box(m.metal, -0.032, 0.0, -0.02, 0.006, 0.012, 0.02);     // seletor
      }
      parts.tip.position.set(0, 0.06, -0.8); parts.eject.position.set(0.04, 0.065, -0.05);
    } else if (i === 1) { // PISTOLA
      var slide = new T.Group(); g.add(slide); parts.slide = slide;
      var sp = new P(slide);
      sp.box(m.metal, 0, 0.03, -0.09, 0.032, 0.036, 0.2);
      sp.box(m.dark, 0, 0.052, 0.005, 0.01, 0.01, 0.01); sp.box(m.dark, 0, 0.052, -0.18, 0.006, 0.01, 0.008);
      if (detail) for (k = 0; k < 6; k++) { sp.box(m.dark, 0.0165, 0.03, 0.0 - k * 0.008, 0.002, 0.028, 0.003); sp.box(m.dark, -0.0165, 0.03, 0.0 - k * 0.008, 0.002, 0.028, 0.003); }
      p.box(m.polymer, 0, 0.0, -0.08, 0.03, 0.026, 0.17);
      p.tube(m.dark, 0, 0.03, -0.192, 0.008, 0.01);
      p.box(m.polymer, 0, -0.06, 0.0, 0.032, 0.11, 0.05, 0.22);
      p.box(m.polymer, 0, -0.025, -0.05, 0.008, 0.006, 0.06);
      p.box(m.dark, 0, -0.115, 0.012, 0.034, 0.012, 0.052, 0.22);
      parts.tip.position.set(0, 0.03, -0.2); parts.eject.position.set(0.02, 0.04, -0.05);
    } else if (i === 2) { // ESCOPETA pump
      p.box(m.metal, 0, 0.0, -0.05, 0.055, 0.075, 0.24);
      p.tube(m.steel, 0, 0.02, -0.45, 0.015, 0.58);
      p.tube(m.metal, 0, -0.018, -0.4, 0.013, 0.48);
      var pump = new T.Group(); g.add(pump); parts.pump = pump;
      var pp = new P(pump);
      pp.tube(m.wood, 0, -0.016, -0.36, 0.024, 0.17);
      if (detail) for (k = 0; k < 5; k++) pp.tube(m.dark, 0, -0.016, -0.3 - k * 0.03, 0.0245, 0.006);
      p.box(m.wood, 0, -0.03, 0.1, 0.04, 0.07, 0.12, 0.25);
      p.box(m.wood, 0, -0.035, 0.27, 0.046, 0.1, 0.24, 0.08);
      p.box(m.polymer, 0, -0.035, 0.395, 0.05, 0.11, 0.02, 0.08);
      p.box(m.metal, 0, -0.045, 0.0, 0.01, 0.012, 0.07);
      var bead = new T.Mesh(new T.SphereGeometry(0.005, 6, 4), m.brass); bead.position.set(0, 0.04, -0.73); g.add(bead);
      if (detail) { p.box(m.dark, 0.028, 0.01, -0.04, 0.003, 0.03, 0.08); p.box(m.dark, 0, 0.04, -0.05, 0.03, 0.006, 0.2); }
      parts.tip.position.set(0, 0.02, -0.75); parts.eject.position.set(0.035, 0.01, -0.04);
    } else { // SNIPER de ferrolho
      p.box(m.metal, 0, 0.0, -0.06, 0.052, 0.062, 0.32);
      p.tube(m.dark, 0, 0.012, -0.55, 0.012, 0.66);
      p.tube(m.metal, 0, 0.012, -0.9, 0.019, 0.08, true);
      p.box(m.olive, 0, -0.02, -0.3, 0.06, 0.05, 0.36);
      p.box(m.olive, 0, -0.04, 0.12, 0.045, 0.09, 0.14, 0.3);
      p.box(m.olive, 0, -0.02, 0.3, 0.05, 0.12, 0.3);
      p.box(m.olive, 0, 0.05, 0.26, 0.04, 0.03, 0.16);
      p.box(m.polymer, 0, -0.025, 0.455, 0.052, 0.13, 0.02);
      p.box(m.dark, 0, -0.06, -0.08, 0.035, 0.05, 0.07);
      // luneta
      p.box(m.dark, 0, 0.05, 0.0, 0.02, 0.03, 0.02); p.box(m.dark, 0, 0.05, -0.14, 0.02, 0.03, 0.02);
      p.tube(m.dark, 0, 0.085, -0.07, 0.022, 0.3);
      p.tube(m.dark, 0, 0.085, -0.25, 0.032, 0.09);
      p.tube(m.dark, 0, 0.085, 0.1, 0.028, 0.06);
      p.tube(m.glass, 0, 0.085, -0.295, 0.029, 0.005);
      p.tube(m.glass, 0, 0.085, 0.131, 0.025, 0.005);
      p.box(m.dark, 0, 0.115, -0.07, 0.015, 0.02, 0.02);
      var bolt = new T.Group(); bolt.position.set(0.03, 0.02, 0.03); g.add(bolt); parts.bolt = bolt;
      var bp = new P(bolt);
      bp.box(m.steel, 0.02, 0, 0, 0.04, 0.008, 0.008);
      var knob = new T.Mesh(new T.SphereGeometry(0.012, 10, 8), m.steel); knob.position.set(0.042, -0.005, 0); bolt.add(knob);
      if (detail) {
        p.box(m.dark, 0.012, -0.05, -0.44, 0.006, 0.006, 0.14, 0, 0, 0.1); p.box(m.dark, -0.012, -0.05, -0.44, 0.006, 0.006, 0.14, 0, 0, -0.1); // bipé dobrado
        p.box(m.metal, 0, -0.035, 0.03, 0.01, 0.012, 0.06);
      }
      parts.tip.position.set(0, 0.012, -0.95); parts.eject.position.set(0.035, 0.02, -0.02);
    }
    if (parts.mag) parts.mag.userData.home = parts.mag.position.clone();
    return parts;
  }

  // brilho de disparo em forma de estrela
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
    var a1 = new T.Mesh(new T.PlaneGeometry(0.22, 0.22), mat); g.add(a1);
    var a2 = new T.Mesh(new T.PlaneGeometry(0.1, 0.32), mat); a2.rotation.y = Math.PI / 2; a2.position.z = -0.12; g.add(a2);
    var a3 = new T.Mesh(new T.PlaneGeometry(0.32, 0.1), mat); a3.rotation.x = Math.PI / 2; a3.position.z = -0.12; g.add(a3);
    return g;
  }

  window.WEAPON_MODELS = { build: build, flashMesh: flashMesh, mats: mats };
})();
