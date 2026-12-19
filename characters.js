// characters.js — 8 personagens originais estilizados, feitos com formas 3D e animação procedural.
(function () {
  'use strict';
  var T = THREE;

  // gradiente "toon" (visual de anime)
  var grad = (function () {
    var d = new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]);
    var tex = new T.DataTexture(d, 3, 1, T.RGBAFormat);
    tex.minFilter = T.NearestFilter; tex.magFilter = T.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
    return tex;
  })();

  var G = {
    box: new T.BoxGeometry(1, 1, 1),
    sph: new T.SphereGeometry(1, 16, 12),
    sphLo: new T.SphereGeometry(1, 8, 6),
    cyl: new T.CylinderGeometry(1, 1, 1, 12),
    cone: new T.ConeGeometry(1, 1, 8),
    cap: new T.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    torus: new T.TorusGeometry(1, 0.12, 6, 18)
  };

  function Character(def) {
    this.def = def;
    this.mats = [];
    this.root = new T.Group();
    this.body = new T.Group(); this.root.add(this.body);
    this.t = Math.random() * 10; this.phase = 0; this.kick = 0; this.flashT = 0; this.deadT = 0;
    this.build();
  }
  var P = Character.prototype;

  P.mat = function (color, opts) {
    var m = new T.MeshToonMaterial(Object.assign({ color: color, gradientMap: grad }, opts || {}));
    this.mats.push(m);
    return m;
  };
  P.mesh = function (geo, mat, parent, pos, scale, rot) {
    var m = new T.Mesh(geo, mat);
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (scale) m.scale.set(scale[0], scale[1], scale[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  function joint(parent, x, y, z, order) {
    var g = new T.Group(); g.position.set(x, y, z); if (order) g.rotation.order = order; parent.add(g); return g;
  }

  P.build = function () {
    var d = this.def, self = this;
    var skin = this.mat(d.skin), hair = this.mat(d.hairColor), jacket = this.mat(d.jacket), shirt = this.mat(d.shirt);
    var pants = this.mat(d.pants), shoes = this.mat(d.shoes), acc = this.mat(d.accColor);
    var dark = this.mat(0x1a1420), white = this.mat(0xffffff), metal = this.mat(0x2b2b33);
    var neon = this.mat(d.hairColor, { emissive: d.hairColor, emissiveIntensity: 0.6 });
    this.neonMat = neon;

    var J = this.j = {};
    J.hips = joint(this.body, 0, 0.95, 0);
    this.mesh(G.box, pants, J.hips, [0, -0.02, 0], [0.34, 0.16, 0.2]);
    this.mesh(G.box, dark, J.hips, [0, 0.06, 0], [0.35, 0.05, 0.21]); // cinto
    this.mesh(G.box, neon, J.hips, [0, 0.06, -0.106], [0.07, 0.04, 0.01]); // fivela

    J.torso = joint(J.hips, 0, 0.08, 0);
    this.mesh(G.box, shirt, J.torso, [0, 0.24, 0], [0.32, 0.44, 0.18]);
    // jaqueta aberta
    this.mesh(G.box, jacket, J.torso, [-0.12, 0.25, -0.005], [0.12, 0.47, 0.2]);
    this.mesh(G.box, jacket, J.torso, [0.12, 0.25, -0.005], [0.12, 0.47, 0.2]);
    this.mesh(G.box, jacket, J.torso, [0, 0.25, 0.06], [0.36, 0.47, 0.08]);
    this.mesh(G.box, jacket, J.torso, [0, 0.47, 0], [0.42, 0.06, 0.21]); // gola/ombros
    this.mesh(G.box, neon, J.torso, [0, 0.3, 0.102], [0.2, 0.04, 0.01]); // detalhe nas costas
    this.mesh(G.cyl, skin, J.torso, [0, 0.52, 0], [0.06, 0.08, 0.06]); // pescoço

    J.head = joint(J.torso, 0, 0.56, 0);
    var H = J.head;
    this.mesh(G.sph, skin, H, [0, 0.2, 0], [0.2, 0.22, 0.2]);
    this.mesh(G.box, skin, H, [0, 0.09, -0.06], [0.2, 0.1, 0.14]); // queixo
    this.mesh(G.sph, skin, H, [-0.2, 0.18, 0], [0.03, 0.05, 0.03]); // orelhas
    this.mesh(G.sph, skin, H, [0.2, 0.18, 0], [0.03, 0.05, 0.03]);
    // rosto estilo anime (frente = -z)
    [-1, 1].forEach(function (s) {
      self.mesh(G.sph, white, H, [s * 0.075, 0.2, -0.17], [0.045, 0.05, 0.03]);
      self.mesh(G.sph, dark, H, [s * 0.075, 0.195, -0.188], [0.033, 0.042, 0.02]);
      self.mesh(G.sphLo, white, H, [s * 0.075 + 0.012, 0.212, -0.205], [0.011, 0.011, 0.006]);
      self.mesh(G.box, hair, H, [s * 0.078, 0.268, -0.18], [0.07, 0.014, 0.02], [0, 0, s * -0.12]);
    });
    this.mouth = this.mesh(G.box, this.mat(0x7a2a3a), H, [0, 0.1, -0.19], [0.05, 0.012, 0.01]);
    this.mesh(G.sphLo, this.mat(0xff9fa8, { transparent: true, opacity: 0.5 }), H, [-0.12, 0.14, -0.16], [0.03, 0.015, 0.01]);
    this.mesh(G.sphLo, this.mats[this.mats.length - 1], H, [0.12, 0.14, -0.16], [0.03, 0.015, 0.01]);

    this.buildHair(H, hair, acc);
    this.buildAcc(H, J.torso, acc);

    // braços
    [-1, 1].forEach(function (s) {
      var sh = joint(J.torso, s * 0.22, 0.44, 0, 'YXZ');
      self.mesh(G.box, jacket, sh, [0, -0.14, 0], [0.11, 0.3, 0.11]);
      self.mesh(G.box, neon, sh, [s * 0.056, -0.14, 0], [0.01, 0.22, 0.03]);
      var el = joint(sh, 0, -0.29, 0);
      self.mesh(G.box, jacket, el, [0, -0.11, 0], [0.1, 0.24, 0.1]);
      self.mesh(G.box, shirt, el, [0, -0.22, 0], [0.105, 0.04, 0.105]);
      self.mesh(G.sph, skin, el, [0, -0.28, 0], [0.05, 0.06, 0.05]);
      if (s < 0) { J.lSh = sh; J.lEl = el; } else { J.rSh = sh; J.rEl = el; }
    });
    // arma na mão direita (cano para -y local do antebraço)
    var gun = this.gun = new T.Group();
    gun.position.set(0, -0.29, -0.01);
    gun.rotation.x = -Math.PI / 2;
    J.rEl.add(gun);
    this.gunTip = new T.Object3D(); gun.add(this.gunTip);
    this.weapon = -1; this.setWeapon(0);

    // pernas
    [-1, 1].forEach(function (s) {
      var hp = joint(J.hips, s * 0.1, -0.06, 0);
      self.mesh(G.box, pants, hp, [0, -0.21, 0], [0.14, 0.44, 0.15]);
      var kn = joint(hp, 0, -0.43, 0);
      self.mesh(G.box, pants, kn, [0, -0.2, 0], [0.13, 0.42, 0.14]);
      self.mesh(G.box, shoes, kn, [0, -0.43, -0.04], [0.14, 0.09, 0.26]);
      self.mesh(G.box, white, kn, [0, -0.475, -0.04], [0.145, 0.02, 0.265]);
      if (s < 0) { J.lHip = hp; J.lKn = kn; } else { J.rHip = hp; J.rKn = kn; }
    });
  };

  P.buildHair = function (H, hair, acc) {
    var d = this.def, self = this, i;
    var cap = function (tilt, sc) { return self.mesh(G.cap, hair, H, [0, 0.22, 0.01], [0.225 * (sc || 1), 0.235 * (sc || 1), 0.225 * (sc || 1)], [tilt, 0, 0]); };
    var back = function (h) { self.mesh(G.box, hair, H, [0, 0.22 - h / 2 + 0.06, 0.12], [0.38, h, 0.14]); };
    switch (d.hair) {
      case 'spiky':
        cap(0.35); back(0.22);
        for (i = 0; i < 9; i++) {
          var a = (i / 9) * Math.PI * 2, r = 0.13;
          this.mesh(G.cone, hair, H, [Math.cos(a) * r, 0.38, Math.sin(a) * r + 0.02], [0.06, 0.2, 0.06], [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]);
        }
        this.mesh(G.cone, hair, H, [0, 0.44, 0], [0.07, 0.2, 0.07]);
        break;
      case 'swept':
        cap(0.4); back(0.18);
        for (i = 0; i < 6; i++) {
          this.mesh(G.cone, hair, H, [(i - 2.5) * 0.06, 0.4, -0.08 + Math.abs(i - 2.5) * 0.02], [0.06, 0.3, 0.06], [0.7, 0, (i - 2.5) * -0.12]);
        }
        break;
      case 'fringe':
        cap(0); back(0.3);
        for (i = 0; i < 5; i++) this.mesh(G.box, hair, H, [(i - 2) * 0.07, 0.28, -0.19], [0.075, 0.12, 0.05], [0.25, 0, (i - 2) * 0.12]);
        this.mesh(G.box, hair, H, [-0.2, 0.16, -0.02], [0.05, 0.22, 0.2]);
        this.mesh(G.box, hair, H, [0.2, 0.16, -0.02], [0.05, 0.22, 0.2]);
        break;
      case 'mohawk':
        this.mesh(G.cap, this.mat(new T.Color(d.hairColor).multiplyScalar(0.5).getHex()), H, [0, 0.21, 0.01], [0.212, 0.22, 0.212], [0.2, 0, 0]);
        for (i = 0; i < 6; i++) this.mesh(G.cone, hair, H, [0, 0.38 + Math.sin(i / 5 * Math.PI) * 0.05, -0.14 + i * 0.06], [0.05, 0.24, 0.07], [0.3 - i * 0.12, 0, 0]);
        break;
      case 'undercut':
        cap(0.3, 0.98); back(0.12);
        this.mesh(G.box, hair, H, [0.03, 0.42, -0.04], [0.3, 0.1, 0.32], [0.1, 0, -0.18]);
        this.mesh(G.box, hair, H, [-0.1, 0.33, -0.18], [0.16, 0.16, 0.06], [0.3, 0, 0.4]);
        break;
      case 'curly':
        cap(0.2); back(0.2);
        for (i = 0; i < 22; i++) {
          var u = Math.random() * Math.PI * 2, v = Math.random() * 1.1;
          this.mesh(G.sphLo, hair, H, [Math.cos(u) * Math.sin(v) * 0.22, 0.24 + Math.cos(v) * 0.2, Math.sin(u) * Math.sin(v) * 0.22 + 0.02], [0.065, 0.065, 0.065]);
        }
        break;
      case 'ponytail':
        cap(0.15); back(0.2);
        for (i = 0; i < 4; i++) this.mesh(G.box, hair, H, [(i - 1.5) * 0.08, 0.31, -0.18], [0.085, 0.09, 0.05], [0.35, 0, (i - 1.5) * 0.15]);
        this.mesh(G.sph, acc, H, [0, 0.3, 0.22], [0.04, 0.04, 0.04]);
        this.ponytail = this.mesh(G.cone, hair, H, [0, 0.12, 0.3], [0.07, 0.4, 0.07], [Math.PI - 0.5, 0, 0]);
        break;
      case 'beanie':
        back(0.15);
        this.mesh(G.box, hair, H, [-0.19, 0.18, -0.06], [0.05, 0.14, 0.12]);
        this.mesh(G.box, hair, H, [0.19, 0.18, -0.06], [0.05, 0.14, 0.12]);
        for (i = 0; i < 4; i++) this.mesh(G.box, hair, H, [(i - 1.5) * 0.07, 0.27, -0.19], [0.07, 0.07, 0.04], [0.2, 0, 0]);
        this.mesh(G.cap, acc, H, [0, 0.26, 0.01], [0.235, 0.27, 0.235], [0.1, 0, 0]);
        this.mesh(G.cyl, acc, H, [0, 0.3, 0.0], [0.24, 0.07, 0.24], [0.1, 0, 0]);
        this.mesh(G.box, this.neonMat, H, [0, 0.3, -0.24], [0.08, 0.04, 0.01]);
        break;
    }
  };

  P.buildAcc = function (H, torso, acc) {
    var d = this.def, self = this;
    switch (d.acc) {
      case 'earrings':
        [-1, 1].forEach(function (s) { self.mesh(G.sph, acc, H, [s * 0.21, 0.11, -0.01], [0.022, 0.022, 0.022]); });
        this.mesh(G.box, acc, torso, [0, 0.42, -0.1], [0.05, 0.05, 0.01], [0, 0, Math.PI / 4]);
        break;
      case 'chains':
        this.mesh(G.torus, acc, torso, [0, 0.44, -0.04], [0.11, 0.13, 0.11], [1.3, 0, 0]);
        this.mesh(G.torus, acc, torso, [0, 0.38, -0.05], [0.13, 0.17, 0.13], [1.25, 0, 0]);
        this.mesh(G.sph, acc, torso, [0, 0.24, -0.11], [0.03, 0.03, 0.015]);
        break;
      case 'headphones':
        this.mesh(G.torus, acc, H, [0, 0.21, 0], [0.235, 0.24, 0.3], [0, Math.PI / 2, 0]);
        [-1, 1].forEach(function (s) {
          self.mesh(G.cyl, acc, H, [s * 0.215, 0.18, 0], [0.07, 0.05, 0.07], [0, 0, Math.PI / 2]);
          self.mesh(G.cyl, self.neonMat, H, [s * 0.242, 0.18, 0], [0.04, 0.01, 0.04], [0, 0, Math.PI / 2]);
        });
        break;
      case 'glasses':
        [-1, 1].forEach(function (s) { self.mesh(G.box, self.mat(0x111111, { transparent: true, opacity: 0.85 }), H, [s * 0.075, 0.2, -0.205], [0.11, 0.06, 0.01]); });
        this.mesh(G.box, acc, H, [0, 0.215, -0.205], [0.06, 0.012, 0.01]);
        break;
      case 'mask':
        this.mesh(G.box, acc, H, [0, 0.11, -0.13], [0.3, 0.13, 0.15]);
        this.mesh(G.box, this.neonMat, H, [0, 0.11, -0.206], [0.12, 0.01, 0.005]);
        break;
    }
  };

  // ---------------- ANIMAÇÃO ----------------
  // st = { state: 0 parado,1 correndo,2 no ar,3 dançando,4 morto, rx: mira vertical, fwd: velocidade para frente (+/-), speed }
  var TGT = {};
  function set(name, x, y, z) { var o = TGT[name] || (TGT[name] = { x: 0, y: 0, z: 0 }); o.x = x || 0; o.y = y || 0; o.z = z || 0; }

  P.update = function (dt, st) {
    this.t += dt;
    var t = this.t, s = st.state, J = this.j, rx = st.rx || 0;
    var hipY = 0.95;
    for (var k in TGT) set(k, 0, 0, 0);
    this.gun.visible = s !== 3;

    if (s === 4) { // morto
      this.deadT = Math.min(1, this.deadT + dt * 2.5);
      var e = 1 - Math.pow(1 - this.deadT, 3);
      this.body.rotation.x = e * Math.PI / 2 * 0.97;
      this.body.position.y = e * 0.12;
      set('lSh', 0, 0, -1.4 * e); set('rSh', 0, 0, 1.4 * e); set('lHip', 0, 0, -0.2); set('rHip', 0, 0, 0.3); set('head', 0, 0.4 * e, 0);
    } else {
      this.deadT = 0; this.body.rotation.x = 0; this.body.position.y = 0;
      if (s === 3) this.dance(t);
      else {
        // parte de cima: mirando
        var aim = Math.PI / 2 + rx * 0.9;
        set('rSh', aim - 0.15 - this.kick * 0.5, 0.15, 0);
        set('rEl', 0.2, 0, 0);
        set('lSh', aim - 0.35, -0.65, 0);
        set('lEl', 0.75, 0, 0);
        set('head', -rx * 0.35, 0, 0);
        set('torso', -rx * 0.25 + this.kick * 0.1, 0, 0);
        if (s === 5 || s === 6) { // agachado (parado / andando)
          hipY = 0.6;
          var cph = 0;
          if (s === 6) { this.phase += dt * 7 * (st.fwd < -0.1 ? -1 : 1); cph = Math.sin(this.phase) * 0.35; }
          set('lHip', 1.15 + cph, 0, -0.05); set('rHip', 0.55 - cph, 0, 0.05);
          set('lKn', -1.55 + Math.max(0, cph), 0, 0); set('rKn', -1.9 - Math.min(0, cph) * 0.5, 0, 0);
          TGT.torso.x -= 0.25;
        } else if (s === 7) { // deslizando
          hipY = 0.38;
          set('lHip', 1.45, 0, 0); set('lKn', -0.1, 0, 0); set('rHip', 0.5, 0, 0.1); set('rKn', -1.5, 0, 0);
          TGT.torso.x += 0.55; set('head', -rx * 0.35 - 0.4, 0, 0);
          set('lSh', 0.3, 0, -1.2); set('lEl', 0.5, 0, 0);
        } else if (s === 1) {
          var dir = st.fwd < -0.1 ? -1 : 1;
          this.phase += dt * (6 + (st.speed || 6) * 0.9) * dir;
          var ph = this.phase, sw = Math.sin(ph);
          set('lHip', sw * 0.75, 0, 0); set('rHip', -sw * 0.75, 0, 0);
          set('lKn', -0.25 - 0.8 * Math.max(0, -Math.sin(ph + 0.6)), 0, 0);
          set('rKn', -0.25 - 0.8 * Math.max(0, Math.sin(ph + 0.6)), 0, 0);
          hipY += Math.abs(Math.cos(ph)) * 0.05 - 0.04;
          TGT.torso.x -= 0.12; TGT.torso.y = sw * 0.08;
        } else if (s === 2) {
          set('lHip', 0.7, 0, 0); set('lKn', -1.1, 0, 0); set('rHip', -0.15, 0, 0); set('rKn', -0.6, 0, 0);
        } else {
          var br = Math.sin(t * 2);
          hipY += br * 0.006 - 0.01;
          set('lHip', 0.05, 0, -0.06); set('rHip', -0.05, 0, 0.06); set('lKn', -0.08, 0, 0); set('rKn', -0.08, 0, 0);
          TGT.torso.z = br * 0.015;
        }
      }
    }
    this.kick = Math.max(0, this.kick - dt * 8);

    var f = Math.min(1, dt * (s === 3 ? 14 : 16));
    J.hips.position.y += (hipY + (TGT.hipsY || { x: 0 }).x - J.hips.position.y) * f;
    for (var n in TGT) {
      if (n === 'hipsY') continue;
      var j = J[n], g = TGT[n];
      if (!j) continue;
      j.rotation.x += (g.x - j.rotation.x) * f;
      j.rotation.y += (g.y - j.rotation.y) * f;
      j.rotation.z += (g.z - j.rotation.z) * f;
    }
    if (this.ponytail) this.ponytail.rotation.x = Math.PI - 0.5 + Math.sin(t * 6) * (s === 1 || s === 3 ? 0.15 : 0.04);

    if (this.mouth) {
      var mo = this.talking ? 0.012 + Math.abs(Math.sin(t * 17) * Math.sin(t * 5.3)) * 0.05 : 0.012;
      this.mouth.scale.y += (mo - this.mouth.scale.y) * Math.min(1, dt * 20);
    }
    if (this.flashT > 0) {
      this.flashT -= dt;
      var v = Math.max(0, this.flashT / 0.15);
      for (var i = 0; i < this.mats.length; i++) if (this.mats[i] !== this.neonMat) this.mats[i].emissive.setRGB(v * 0.9, 0, 0);
    }
  };

  // coreografia original em 4 passos (120 BPM)
  P.dance = function (t) {
    var b = t * 2, move = Math.floor(b / 8) % 4, ph = b * Math.PI, s1 = Math.sin(ph), c1 = Math.cos(ph);
    var bounce = Math.abs(Math.sin(ph)) * 0.07;
    switch (move) {
      case 0: // onda de braços
        set('hipsY', -0.06 + bounce);
        set('lSh', 0, 0, -1.3 - s1 * 0.5); set('lEl', 0, 0, -0.6 + s1 * 0.5);
        set('rSh', 0, 0, 1.3 - s1 * 0.5); set('rEl', 0, 0, 0.6 + s1 * 0.5);
        set('torso', 0, 0, s1 * 0.12); set('head', 0.1 * c1, 0, -s1 * 0.15);
        set('lKn', -0.3 - bounce * 3); set('rKn', -0.3 - bounce * 3); set('lHip', 0.15, 0, -0.1); set('rHip', 0.15, 0, 0.1);
        break;
      case 1: // balanço + apontar
        var side = Math.sin(ph / 2);
        set('hips', 0, side * 0.3, side * 0.12); set('torso', 0, -side * 0.2, -side * 0.15);
        set('rSh', 2.6 + s1 * 0.25, 0, 0.3); set('rEl', 0.1);
        set('lSh', 0.3, 0, -0.3); set('lEl', 1.6); set('head', -0.2, side * 0.3, 0);
        set('lHip', Math.max(0, side) * 0.5, 0, -0.1); set('lKn', -Math.max(0, side) * 0.9);
        set('rHip', Math.max(0, -side) * 0.5, 0, 0.1); set('rKn', -Math.max(0, -side) * 0.9);
        set('hipsY', -0.03 + bounce * 0.5);
        break;
      case 2: // body roll
        set('torso', s1 * 0.3, 0, 0); set('head', -s1 * 0.35, 0, 0);
        set('lSh', 1.2, -0.9, 0); set('lEl', 1.4); set('rSh', 1.2, 0.9, 0); set('rEl', 1.4);
        set('lKn', -0.5 - c1 * 0.3); set('rKn', -0.5 - c1 * 0.3); set('lHip', 0.35 + c1 * 0.15); set('rHip', 0.35 + c1 * 0.15);
        set('hipsY', -0.12 - c1 * 0.04);
        break;
      case 3: // pulo e palmas
        var clap = (Math.sin(ph * 2) + 1) / 2;
        set('hipsY', bounce * 1.6 - 0.02);
        set('lSh', 2.9, -0.2 - clap * 0.3, -0.2); set('rSh', 2.9, 0.2 + clap * 0.3, 0.2); set('lEl', 0.3); set('rEl', 0.3);
        set('lHip', s1 > 0 ? 0.8 * s1 : 0); set('rHip', s1 < 0 ? -0.8 * s1 : 0); set('lKn', -0.2); set('rKn', -0.2);
        set('head', -0.15, 0, 0);
        break;
    }
  };

  P.setWeapon = function (i) {
    if (i === this.weapon) return;
    this.weapon = i;
    if (this.gunModel) this.gun.remove(this.gunModel.group);
    this.gunModel = window.WEAPON_MODELS.build(i, false);
    this.gunModel.group.traverse(function (o) { o.castShadow = true; });
    this.gun.add(this.gunModel.group);
    this.gunTip.position.copy(this.gunModel.tip.position);
  };
  P.setTalking = function (on) { this.talking = on; };
  P.shoot = function () { this.kick = 1; };
  P.flash = function () { this.flashT = 0.15; };
  P.tipWorld = function (out) { this.root.updateMatrixWorld(true); return this.gunTip.getWorldPosition(out); };
  P.dispose = function () { this.mats.forEach(function (m) { m.dispose(); }); };

  window.Character = Character;
})();
