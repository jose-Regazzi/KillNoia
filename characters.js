// characters.js — 8 mascotes de pelúcia ORIGINAIS com corpo humanoide, skins e animação procedural.
(function () {
  'use strict';
  var T = THREE;

  // textura de "pelúcia" (pelinhos suaves)
  var furTex = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 2600; i++) {
      var v = 215 + Math.random() * 40 | 0;
      g.strokeStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.55)';
      var x = Math.random() * 128, y = Math.random() * 128, a = Math.random() * 6.28;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3); g.stroke();
    }
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 3);
    t.encoding = T.sRGBEncoding;
    return t;
  })();
  var clothTex = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
    g.strokeStyle = 'rgba(200,200,200,0.35)';
    for (var i = 0; i < 64; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.stroke(); }
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 4);
    t.encoding = T.sRGBEncoding;
    return t;
  })();

  var G = {
    sph: new T.SphereGeometry(1, 28, 20),
    sphLo: new T.SphereGeometry(1, 14, 10),
    cap: function (r, l) { return new T.CapsuleGeometry(r, l, 6, 16); },
    cone: new T.ConeGeometry(1, 1, 18),
    cyl: new T.CylinderGeometry(1, 1, 1, 20),
    torus: new T.TorusGeometry(1, 0.25, 10, 28),
    box: new T.BoxGeometry(1, 1, 1)
  };
  var capCache = {};
  function capsule(r, l) { var k = r + '_' + l; return capCache[k] || (capCache[k] = G.cap(r, l)); }
  var starGeo = (function () {
    var s = new T.Shape();
    for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.45 : 1; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    return new T.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2 });
  })();

  function Character(def, skin) {
    this.def = def;
    var SK = window.SHARED.SKINS; this.skinIdx = Math.abs(skin | 0) % SK.length; this.skin = SK[this.skinIdx];
    this.mats = [];
    this.root = new T.Group();
    this.body = new T.Group(); this.root.add(this.body);
    this.t = Math.random() * 10; this.phase = 0; this.kick = 0; this.flashT = 0; this.deadT = 0;
    this.hipK = 0.947; // corpo humanoide de pelúcia
    this.build();
  }
  var P = Character.prototype;

  P.mat = function (color, opts) {
    var m = new T.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.95, metalness: 0 }, opts || {}));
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

  // camuflado (tons de cinza; a cor vem do material)
  var camoTex = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
    var shades = ['#c8c8c8', '#9a9a9a', '#6e6e6e'];
    for (var i = 0; i < 46; i++) { g.fillStyle = shades[i % 3]; g.beginPath(); var x = Math.random() * 128, y = Math.random() * 128; for (var k = 0; k < 7; k++) { var a = k / 7 * 6.28, r = 6 + Math.random() * 10; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r); } g.fill(); }
    for (i = 0; i < 1600; i++) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(Math.random() * 128, Math.random() * 128, 1, 2); }
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 2); t.encoding = T.sRGBEncoding;
    return t;
  })();
  // costura de pelúcia (linha tracejada)
  var seamTex = (function () {
    var c = document.createElement('canvas'); c.width = 64; c.height = 8;
    var g = c.getContext('2d'); g.clearRect(0, 0, 64, 8); g.fillStyle = 'rgba(40,30,30,0.85)';
    for (var i = 0; i < 64; i += 8) g.fillRect(i + 1, 3, 5, 2);
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(6, 1);
    return t;
  })();

  P.build = function () {
    var d = this.def, self = this, sp = d.species, sk = this.skin;
    var fur = this.mat(d.fur, { map: furTex }), fur2 = this.mat(d.fur2, { map: furTex }), belly = this.mat(d.belly, { map: furTex });
    var topC = sk.top === null ? d.hood : sk.top, top2C = sk.top2 === null ? d.hood2 : sk.top2;
    var top = this.mat(topC, { map: sk.camo ? camoTex : clothTex, roughness: 0.85, metalness: sk.metal ? 0.35 : 0 }), top2 = this.mat(top2C, { map: clothTex, roughness: 0.85 });
    var pants = this.mat(sk.pants, { map: sk.camo ? camoTex : clothTex, roughness: 0.9 });
    var boot = this.mat(sk.boot, { roughness: 0.55 }), strap = this.mat(0x1a1a1c, { roughness: 0.6 });
    var black = this.mat(0x141218, { roughness: 0.25 }), white = this.mat(0xffffff, { roughness: 0.3 });
    var blush = this.mat(0xff8fa8, { transparent: true, opacity: 0.55 });
    var seam = this.mat(0xffffff, { map: seamTex, transparent: true, roughness: 1 });
    var badge = this.mat(d.badge, { roughness: 0.4, emissive: d.badge, emissiveIntensity: 0.25 });
    this.neonMat = badge;
    var limbFur = (sp === 'panda') ? fur2 : fur;

    var J = this.j = {};
    J.hips = joint(this.body, 0, 0.9, 0);
    this.mesh(G.sph, pants, J.hips, [0, 0.0, 0], [0.19, 0.13, 0.15]);
    // cinto
    this.mesh(G.cyl, strap, J.hips, [0, 0.08, 0], [0.2, 0.05, 0.16]);
    this.mesh(G.box, this.mat(0xb8b0a0, { metalness: 0.8, roughness: 0.3 }), J.hips, [0, 0.08, -0.16], [0.06, 0.04, 0.01]);

    J.torso = joint(J.hips, 0, 0.03, 0);
    // tronco com proporção humana (ombros mais largos que a cintura)
    this.mesh(capsule(0.16, 0.26), top, J.torso, [0, 0.29, 0], [1.25, 1, 0.82]);
    this.mesh(G.sph, top, J.torso, [0, 0.47, 0], [0.25, 0.11, 0.14]);
    this.mesh(G.cyl, top2, J.torso, [0, 0.07, 0], [0.205, 0.05, 0.14]);                 // barra
    this.mesh(G.cyl, seam, J.torso, [0, 0.3, 0], [0.205, 0.5, 0.137]).scale.set(0.2, 0.5, 0.136); // costura lateral (sutil)
    this.mesh(starGeo, badge, J.torso, [0.1, 0.42, -0.14], [0.03, 0.03, 0.03], [0, Math.PI, 0]);  // emblema no peito
    if (sk.vest) {
      var vest = this.mat(sk.vest, { roughness: 0.7, map: clothTex });
      this.mesh(capsule(0.165, 0.16), vest, J.torso, [0, 0.3, 0], [1.28, 1, 0.9]);
      for (var p = -1; p <= 1; p++) this.mesh(G.box, vest, J.torso, [p * 0.09, 0.2, -0.155], [0.075, 0.09, 0.05]);       // bolsos de carregador
      [-1, 1].forEach(function (s) { self.mesh(G.box, strap, J.torso, [s * 0.11, 0.48, 0], [0.05, 0.03, 0.27]); });     // alças
      this.mesh(G.box, self.mat(0x2a2a2a), J.torso, [-0.12, 0.38, -0.155], [0.05, 0.07, 0.03]);                         // rádio
    } else {
      // capuz nas costas e cordões (moletom)
      this.mesh(G.sph, top, J.torso, [0, 0.52, 0.13], [0.17, 0.11, 0.08]);
      [-1, 1].forEach(function (s) { self.mesh(G.cyl, white, J.torso, [s * 0.05, 0.43, -0.14], [0.006, 0.12, 0.006], [0.15, 0, 0]); });
      this.mesh(capsule(0.06, 0.12), top2, J.torso, [0, 0.16, -0.15], [1.5, 0.5, 0.35], [0, 0, Math.PI / 2]);           // bolso canguru
    }
    // pescoço com costura
    this.mesh(G.cyl, fur, J.torso, [0, 0.56, 0], [0.07, 0.08, 0.07]);
    this.mesh(G.torus, top2, J.torso, [0, 0.53, 0], [0.11, 0.11, 0.25], [Math.PI / 2, 0, 0]);

    J.head = joint(J.torso, 0, 0.55, 0);
    var H = J.head; H.scale.setScalar(0.6);
    this.mesh(G.sph, fur, H, [0, 0.32, 0], [0.42, 0.39, 0.4]);
    this.buildFace(H, { fur: fur, fur2: fur2, belly: belly, black: black, white: white, blush: blush });
    this.buildHat(H, sk);

    // braços com proporção humana
    [-1, 1].forEach(function (s) {
      var sh = joint(J.torso, s * 0.25, 0.45, 0, 'YXZ');
      self.mesh(G.sph, sk.vest ? self.mat(sk.vest, { map: clothTex, roughness: 0.7 }) : top, sh, [0, 0, 0], [0.085, 0.08, 0.085]);
      self.mesh(capsule(0.062, 0.18), top, sh, [0, -0.15, 0]);
      var el = joint(sh, 0, -0.29, 0);
      self.mesh(capsule(0.056, 0.15), top, el, [0, -0.11, 0]);
      self.mesh(G.cyl, top2, el, [0, -0.2, 0], [0.06, 0.035, 0.06]);              // punho
      self.mesh(G.sph, sk.glove ? strap : limbFur, el, [0, -0.27, 0], [0.065, 0.07, 0.06]);   // mão (patinha ou luva)
      if (s < 0) { J.lSh = sh; J.lEl = el; } else { J.rSh = sh; J.rEl = el; }
    });
    var gun = this.gun = new T.Group();
    gun.position.set(0, -0.27, -0.01);
    gun.rotation.x = -Math.PI / 2;
    J.rEl.add(gun);
    this.gunTip = new T.Object3D(); gun.add(this.gunTip);
    this.weapon = -1; this.setWeapon(0);

    // pernas longas (calça) e botas
    [-1, 1].forEach(function (s) {
      var hp = joint(J.hips, s * 0.1, -0.02, 0);
      self.mesh(capsule(0.085, 0.26), pants, hp, [0, -0.2, 0]);
      var kn = joint(hp, 0, -0.42, 0);
      if (sk.pads) self.mesh(G.sph, strap, kn, [0, 0, -0.07], [0.07, 0.08, 0.04]);
      self.mesh(capsule(0.072, 0.24), pants, kn, [0, -0.17, 0]);
      self.mesh(G.cyl, top2, kn, [0, -0.33, 0], [0.078, 0.03, 0.078]);
      if (sk.boot === null) self.mesh(G.sph, limbFur, kn, [0, -0.4, -0.04], [0.085, 0.06, 0.13]);
      else { self.mesh(capsule(0.06, 0.12), boot, kn, [0, -0.4, -0.04], [1.2, 1, 1], [Math.PI / 2, 0, 0]); self.mesh(G.box, strap, kn, [0, -0.455, -0.04], [0.13, 0.025, 0.25]); }
      if (s < 0) { J.lHip = hp; J.lKn = kn; } else { J.rHip = hp; J.rKn = kn; }
    });
    this.buildTail(J.hips, { fur: fur, fur2: fur2, belly: belly });
  };
  P.buildHat = function (H, sk) {
    if (!sk.hat) return;
    var m = this.mat(sk.hatC, { map: sk.camo ? camoTex : clothTex, roughness: sk.hat === 'helmet' ? 0.6 : 0.9 });
    if (sk.hat === 'helmet') {
      this.mesh(new T.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, H, [0, 0.4, 0.02], [0.46, 0.42, 0.46]);
      this.mesh(G.torus, m, H, [0, 0.4, 0.02], [0.46, 0.46, 0.15], [Math.PI / 2, 0, 0]);
      this.mesh(G.box, this.mat(0x1a1a1c), H, [0, 0.55, -0.42], [0.12, 0.08, 0.05]);      // suporte de visão noturna
      this.mesh(G.cyl, this.mat(0x1a1a1c), H, [0, 0.4, 0], [0.4, 0.03, 0.4]);
    } else if (sk.hat === 'cap') {
      this.mesh(new T.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, H, [0, 0.45, 0], [0.43, 0.32, 0.43]);
      this.mesh(G.cyl, m, H, [0, 0.47, -0.42], [0.25, 0.02, 0.18]);
    } else if (sk.hat === 'beanie') {
      this.mesh(new T.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, H, [0, 0.42, 0], [0.44, 0.42, 0.44]);
      this.mesh(G.torus, this.mat(sk.hatC2 || 0xc0262b, { map: clothTex }), H, [0, 0.44, 0], [0.43, 0.43, 0.3], [Math.PI / 2, 0, 0]);
      this.mesh(G.sph, this.mat(0xffffff, { map: furTex }), H, [0, 0.87, 0], [0.1, 0.1, 0.1]);
    } else if (sk.hat === 'beret') {
      this.mesh(G.sph, m, H, [0.08, 0.66, 0.02], [0.4, 0.1, 0.4], [0, 0, -0.25]);
      this.mesh(starGeo, this.mat(0xffd23f, { metalness: 0.8, roughness: 0.3 }), H, [-0.2, 0.62, -0.3], [0.05, 0.05, 0.05], [0, Math.PI, 0]);
    }
    if (sk.glasses) {
      var gl = this.mat(0x111418, { roughness: 0.1, metalness: 0.6 });
      this.mesh(G.box, gl, H, [0, 0.38, -0.39], [0.42, 0.1, 0.03]);
    }
  };

  P.buildFace = function (H, m) {
    var d = this.def, sp = d.species, self = this;
    var eyeY = 0.33, eyeX = 0.15, eyeZ = -0.35, eyeS = 0.075;
    // detalhes por bichinho (orelhas, focinho, manchas)
    switch (sp) {
      case 'panda':
        [-1, 1].forEach(function (s) {
          self.mesh(G.sph, m.fur2, H, [s * 0.3, 0.64, 0.02], [0.12, 0.12, 0.08]);
          self.mesh(G.sph, m.fur2, H, [s * 0.15, 0.32, -0.31], [0.1, 0.13, 0.07], [0, 0, s * -0.5]);
        });
        this.mesh(G.sph, m.belly, H, [0, 0.2, -0.33], [0.12, 0.09, 0.07]);
        break;
      case 'raccoon':
        [-1, 1].forEach(function (s) {
          self.mesh(G.cone, m.fur, H, [s * 0.26, 0.66, 0.02], [0.11, 0.2, 0.07], [0, 0, s * -0.35]);
          self.mesh(G.cone, m.fur2, H, [s * 0.29, 0.73, 0.02], [0.06, 0.08, 0.05], [0, 0, s * -0.35]);
        });
        this.mesh(G.sph, m.fur2, H, [0, 0.33, -0.3], [0.33, 0.09, 0.1]);
        this.mesh(G.sph, m.belly, H, [0, 0.2, -0.33], [0.14, 0.1, 0.08]);
        this.mesh(G.sph, m.belly, H, [0, 0.45, -0.33], [0.06, 0.04, 0.03]);
        break;
      case 'penguin':
        [-1, 1].forEach(function (s) { self.mesh(G.sph, m.belly, H, [s * 0.13, 0.31, -0.25], [0.17, 0.2, 0.15]); });
        this.mesh(G.cone, m.fur2, H, [0, 0.23, -0.43], [0.06, 0.13, 0.05], [-Math.PI / 2, 0, 0]);
        break;
      case 'koala':
        [-1, 1].forEach(function (s) {
          self.mesh(G.sph, m.fur, H, [s * 0.4, 0.52, 0.02], [0.19, 0.18, 0.09]);
          self.mesh(G.sph, m.belly, H, [s * 0.4, 0.52, -0.04], [0.12, 0.11, 0.05]);
        });
        this.mesh(G.sph, this.mat(0x2a2630, { roughness: 0.4 }), H, [0, 0.25, -0.38], [0.075, 0.1, 0.06]);
        eyeX = 0.17;
        break;
      case 'frog':
        [-1, 1].forEach(function (s) { self.mesh(G.sph, m.fur, H, [s * 0.18, 0.6, -0.12], [0.15, 0.14, 0.14]); });
        this.mesh(G.sph, m.belly, H, [0, 0.18, -0.3], [0.22, 0.1, 0.12]);
        eyeY = 0.62; eyeX = 0.18; eyeZ = -0.24; eyeS = 0.08;
        break;
      case 'bear':
        [-1, 1].forEach(function (s) {
          self.mesh(G.sph, m.fur, H, [s * 0.3, 0.63, 0.02], [0.12, 0.12, 0.08]);
          self.mesh(G.sph, m.fur2, H, [s * 0.3, 0.63, -0.03], [0.07, 0.07, 0.04]);
        });
        this.mesh(G.sph, m.belly, H, [0, 0.21, -0.33], [0.14, 0.1, 0.1]);
        this.mesh(G.sph, this.mat(0x2a1a14, { roughness: 0.4 }), H, [0, 0.25, -0.43], [0.045, 0.03, 0.03]);
        break;
      case 'hamster':
        [-1, 1].forEach(function (s) {
          self.mesh(G.sph, m.fur, H, [s * 0.27, 0.62, 0.05], [0.09, 0.09, 0.06]);
          self.mesh(G.sph, m.fur2, H, [s * 0.27, 0.22, -0.2], [0.14, 0.12, 0.14]);
        });
        this.mesh(G.sph, m.fur2, H, [0, 0.21, -0.32], [0.12, 0.09, 0.08]);
        this.mesh(G.sph, m.fur2, H, [0, 0.47, -0.3], [0.07, 0.12, 0.05]);
        this.mesh(G.sph, this.mat(0xff8aa0, { roughness: 0.4 }), H, [0, 0.26, -0.4], [0.03, 0.02, 0.02]);
        break;
      case 'owl':
        [-1, 1].forEach(function (s) {
          self.mesh(G.cone, m.fur, H, [s * 0.25, 0.68, 0.0], [0.07, 0.2, 0.06], [0, 0, s * -0.5]);
          self.mesh(G.sph, m.belly, H, [s * 0.14, 0.33, -0.27], [0.16, 0.17, 0.12]);
        });
        this.mesh(G.cone, this.mat(0xffb020, { roughness: 0.5 }), H, [0, 0.24, -0.38], [0.04, 0.09, 0.04], [Math.PI + 0.3, 0, 0]);
        eyeS = 0.085;
        break;
    }
    // olhos grandes e brilhantes
    [-1, 1].forEach(function (s) {
      var ex = s * eyeX;
      if (sp === 'owl') self.mesh(G.sph, self.mat(0xffc02a, { roughness: 0.3 }), H, [ex, eyeY, eyeZ - 0.005], [eyeS * 1.25, eyeS * 1.25, 0.03]);
      self.mesh(G.sph, m.black, H, [ex, eyeY, eyeZ], [eyeS, eyeS * 1.1, 0.045]);
      self.mesh(G.sphLo, m.white, H, [ex + 0.025, eyeY + 0.03, eyeZ - 0.04], [0.022, 0.022, 0.01]);
      self.mesh(G.sphLo, m.white, H, [ex - 0.02, eyeY - 0.03, eyeZ - 0.04], [0.01, 0.01, 0.006]);
      if (sp !== 'frog') self.mesh(G.sph, m.blush, H, [s * 0.24, 0.22, -0.3], [0.06, 0.03, 0.03], [0, s * 0.5, 0]);
    });
    if (sp !== 'penguin' && sp !== 'owl' && sp !== 'koala' && sp !== 'bear' && sp !== 'hamster') this.mesh(G.sph, m.black, H, [0, sp === 'frog' ? 0.24 : 0.25, sp === 'frog' ? -0.39 : -0.4], [0.035, 0.022, 0.02]);
    this.mouth = this.mesh(G.sph, this.mat(0x5a1a2a, { roughness: 0.6 }), H, [0, sp === 'frog' ? 0.15 : 0.16, sp === 'frog' ? -0.39 : -0.37], [0.04, 0.012, 0.015]);
  };

  P.buildTail = function (hips, m) {
    var sp = this.def.species, i;
    if (sp === 'raccoon') {
      var tail = new T.Group(); tail.position.set(0, 0.0, 0.22); tail.rotation.x = 0.9; hips.add(tail); this.tail = tail;
      for (i = 0; i < 5; i++) this.mesh(G.sph, i % 2 ? m.fur2 : m.fur, tail, [0, i * 0.07, 0], [0.09 - i * 0.004, 0.06, 0.09 - i * 0.004]);
    } else if (sp === 'panda' || sp === 'bear' || sp === 'hamster') {
      this.mesh(G.sph, sp === 'panda' ? m.fur : m.fur, hips, [0, 0.05, 0.24], [0.07, 0.07, 0.06]);
    } else if (sp === 'penguin' || sp === 'owl') {
      this.mesh(G.cone, m.fur, hips, [0, -0.02, 0.24], [0.1, 0.12, 0.04], [-1.9, 0, 0]);
    }
  };

  // ---------------- ANIMAÇÃO ----------------
  // st = { state: 0 parado,1 correndo,2 no ar,3 dançando,4 morto,5 agachado,6 agachado andando,7 deslizando, rx, fwd, speed }
  var TGT = {};
  function set(name, x, y, z) { var o = TGT[name] || (TGT[name] = { x: 0, y: 0, z: 0 }); o.x = x || 0; o.y = y || 0; o.z = z || 0; }

  P.update = function (dt, st) {
    this.t += dt;
    var t = this.t, s = st.state, J = this.j, rx = st.rx || 0;
    var hipY = 0.95;
    for (var k in TGT) set(k, 0, 0, 0);
    this.gun.visible = s !== 3;

    if (s === 4) {
      this.deadT = Math.min(1, this.deadT + dt * 2.5);
      var e = 1 - Math.pow(1 - this.deadT, 3);
      this.body.rotation.x = e * Math.PI / 2 * 0.97;
      this.body.position.y = e * 0.25;
      set('lSh', 0, 0, -1.4 * e); set('rSh', 0, 0, 1.4 * e); set('lHip', 0, 0, -0.3); set('rHip', 0, 0, 0.4); set('head', 0, 0.4 * e, 0);
    } else {
      this.deadT = 0; this.body.rotation.x = 0; this.body.position.y = 0;
      if (s === 3) this.dance(t);
      else {
        var aim = Math.PI / 2 + rx * 0.9;
        set('rSh', aim - 0.1 - this.kick * 0.5, 0.25, 0);
        set('rEl', 0.15, 0, 0);
        set('lSh', aim - 0.15, -0.85, 0);
        set('lEl', 0.6, 0, 0);
        set('head', -rx * 0.3, 0, 0);
        set('torso', -rx * 0.2 + this.kick * 0.1, 0, 0);
        if (s === 5 || s === 6) {
          hipY = 0.62;
          var cph = 0;
          if (s === 6) { this.phase += dt * 8 * (st.fwd < -0.1 ? -1 : 1); cph = Math.sin(this.phase) * 0.35; }
          set('lHip', 1.15 + cph, 0, -0.05); set('rHip', 0.55 - cph, 0, 0.05);
          set('lKn', -1.55 + Math.max(0, cph), 0, 0); set('rKn', -1.9 - Math.min(0, cph) * 0.5, 0, 0);
          TGT.torso.x -= 0.2;
        } else if (s === 7) {
          hipY = 0.4;
          set('lHip', 1.45, 0, 0); set('lKn', -0.1, 0, 0); set('rHip', 0.5, 0, 0.1); set('rKn', -1.5, 0, 0);
          TGT.torso.x += 0.5; set('head', -rx * 0.3 - 0.35, 0, 0);
          set('lSh', 0.3, 0, -1.2); set('lEl', 0.5, 0, 0);
        } else if (s === 1) {
          var dir = st.fwd < -0.1 ? -1 : 1;
          this.phase += dt * (8 + (st.speed || 6) * 1.1) * dir;
          var ph = this.phase, sw = Math.sin(ph);
          set('lHip', sw * 0.8, 0, 0); set('rHip', -sw * 0.8, 0, 0);
          set('lKn', -0.25 - 0.8 * Math.max(0, -Math.sin(ph + 0.6)), 0, 0);
          set('rKn', -0.25 - 0.8 * Math.max(0, Math.sin(ph + 0.6)), 0, 0);
          hipY += Math.abs(Math.cos(ph)) * 0.08 - 0.05;
          TGT.torso.x -= 0.1; TGT.torso.z = sw * 0.06; TGT.torso.y = sw * 0.06;
        } else if (s === 2) {
          set('lHip', 0.7, 0, 0); set('lKn', -1.1, 0, 0); set('rHip', -0.15, 0, 0); set('rKn', -0.6, 0, 0);
        } else {
          var br = Math.sin(t * 2);
          hipY += br * 0.01 - 0.01;
          set('lHip', 0.05, 0, -0.08); set('rHip', -0.05, 0, 0.08);
          TGT.torso.z = br * 0.02; TGT.head.z = Math.sin(t * 0.9) * 0.06;
        }
      }
    }
    this.kick = Math.max(0, this.kick - dt * 8);

    var f = Math.min(1, dt * (s === 3 ? 14 : 16));
    var targetY = (hipY + (TGT.hipsY || { x: 0 }).x) * this.hipK;
    J.hips.position.y += (targetY - J.hips.position.y) * f;
    for (var n in TGT) {
      if (n === 'hipsY') continue;
      var j = J[n], g = TGT[n];
      if (!j) continue;
      j.rotation.x += (g.x - j.rotation.x) * f;
      j.rotation.y += (g.y - j.rotation.y) * f;
      j.rotation.z += (g.z - j.rotation.z) * f;
    }
    if (this.tail) this.tail.rotation.z = Math.sin(t * (s === 1 ? 10 : 3)) * 0.25;
    if (this.mouth) {
      var mo = this.talking ? 0.012 + Math.abs(Math.sin(t * 17) * Math.sin(t * 5.3)) * 0.04 : 0.012;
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
    var bounce = Math.abs(Math.sin(ph)) * 0.1;
    switch (move) {
      case 0:
        set('hipsY', -0.06 + bounce);
        set('lSh', 0, 0, -1.3 - s1 * 0.5); set('lEl', 0, 0, -0.6 + s1 * 0.5);
        set('rSh', 0, 0, 1.3 - s1 * 0.5); set('rEl', 0, 0, 0.6 + s1 * 0.5);
        set('torso', 0, 0, s1 * 0.12); set('head', 0.1 * c1, 0, -s1 * 0.2);
        set('lKn', -0.3 - bounce * 3); set('rKn', -0.3 - bounce * 3); set('lHip', 0.15, 0, -0.1); set('rHip', 0.15, 0, 0.1);
        break;
      case 1:
        var side = Math.sin(ph / 2);
        set('hips', 0, side * 0.3, side * 0.12); set('torso', 0, -side * 0.2, -side * 0.15);
        set('rSh', 2.6 + s1 * 0.25, 0, 0.3); set('rEl', 0.1);
        set('lSh', 0.3, 0, -0.3); set('lEl', 1.6); set('head', -0.2, side * 0.3, 0);
        set('lHip', Math.max(0, side) * 0.5, 0, -0.1); set('lKn', -Math.max(0, side) * 0.9);
        set('rHip', Math.max(0, -side) * 0.5, 0, 0.1); set('rKn', -Math.max(0, -side) * 0.9);
        set('hipsY', -0.03 + bounce * 0.5);
        break;
      case 2:
        set('torso', s1 * 0.3, 0, 0); set('head', -s1 * 0.35, 0, 0);
        set('lSh', 1.2, -0.9, 0); set('lEl', 1.4); set('rSh', 1.2, 0.9, 0); set('rEl', 1.4);
        set('lKn', -0.5 - c1 * 0.3); set('rKn', -0.5 - c1 * 0.3); set('lHip', 0.35 + c1 * 0.15); set('rHip', 0.35 + c1 * 0.15);
        set('hipsY', -0.12 - c1 * 0.04);
        break;
      case 3:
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
