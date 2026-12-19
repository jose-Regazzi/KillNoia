// characters.js — 8 mascotes de pelúcia ORIGINAIS, com formas arredondadas e animação procedural.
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
    torus: new T.TorusGeometry(1, 0.25, 10, 28)
  };
  var capCache = {};
  function capsule(r, l) { var k = r + '_' + l; return capCache[k] || (capCache[k] = G.cap(r, l)); }
  var starGeo = (function () {
    var s = new T.Shape();
    for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.45 : 1; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    return new T.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2 });
  })();

  function Character(def) {
    this.def = def;
    this.mats = [];
    this.root = new T.Group();
    this.body = new T.Group(); this.root.add(this.body);
    this.t = Math.random() * 10; this.phase = 0; this.kick = 0; this.flashT = 0; this.deadT = 0;
    this.hipK = 0.58; // pelúcia: pernas curtas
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

  P.build = function () {
    var d = this.def, self = this, sp = d.species;
    var fur = this.mat(d.fur, { map: furTex }), fur2 = this.mat(d.fur2, { map: furTex }), belly = this.mat(d.belly, { map: furTex });
    var hood = this.mat(d.hood, { map: clothTex, roughness: 0.85 }), hood2 = this.mat(d.hood2, { map: clothTex, roughness: 0.85 });
    var black = this.mat(0x141218, { roughness: 0.25 }), white = this.mat(0xffffff, { roughness: 0.3 });
    var blush = this.mat(0xff8fa8, { transparent: true, opacity: 0.55 });
    var badge = this.mat(d.badge, { roughness: 0.4, emissive: d.badge, emissiveIntensity: 0.25 });
    this.neonMat = badge;
    var limbFur = (sp === 'panda') ? fur2 : fur;

    var J = this.j = {};
    J.hips = joint(this.body, 0, 0.55, 0);
    this.mesh(G.sph, limbFur, J.hips, [0, 0.02, 0], [0.27, 0.2, 0.24]);

    J.torso = joint(J.hips, 0, 0.05, 0);
    // corpo com moletom
    this.mesh(capsule(0.29, 0.22), hood, J.torso, [0, 0.3, 0], [1.05, 1, 0.92]);
    this.mesh(G.cyl, hood2, J.torso, [0, 0.07, 0], [0.31, 0.06, 0.28]);          // barra do moletom
    this.mesh(capsule(0.08, 0.14), hood2, J.torso, [0, 0.2, -0.255], [1.6, 0.5, 0.4], [0, 0, Math.PI / 2]); // bolso
    this.mesh(starGeo, badge, J.torso, [0, 0.42, -0.275], [0.06, 0.06, 0.06], [0, Math.PI, 0]);         // emblema estrela
    this.mesh(G.torus, hood2, J.torso, [0, 0.56, 0.04], [0.21, 0.21, 0.5], [Math.PI / 2 + 0.25, 0, 0]);  // gola/capuz
    this.mesh(G.sph, hood, J.torso, [0, 0.55, 0.2], [0.24, 0.17, 0.12]);                                // capuz nas costas
    [-1, 1].forEach(function (s) { self.mesh(G.cyl, white, J.torso, [s * 0.07, 0.45, -0.24], [0.008, 0.16, 0.008], [0.2, 0, 0]); }); // cordões

    J.head = joint(J.torso, 0, 0.6, 0);
    var H = J.head;
    var headMat = (sp === 'penguin') ? fur : fur;
    this.mesh(G.sph, headMat, H, [0, 0.32, 0], [0.42, 0.39, 0.4]);
    this.buildFace(H, { fur: fur, fur2: fur2, belly: belly, black: black, white: white, blush: blush });

    // braços curtinhos
    [-1, 1].forEach(function (s) {
      var sh = joint(J.torso, s * 0.3, 0.44, 0, 'YXZ');
      self.mesh(capsule(0.085, 0.1), hood, sh, [0, -0.1, 0]);
      var el = joint(sh, 0, -0.2, 0);
      self.mesh(capsule(0.08, 0.06), hood, el, [0, -0.06, 0]);
      self.mesh(G.cyl, hood2, el, [0, -0.13, 0], [0.083, 0.03, 0.083]);
      self.mesh(G.sph, limbFur, el, [0, -0.19, 0], [0.085, 0.08, 0.085]);
      if (s < 0) { J.lSh = sh; J.lEl = el; } else { J.rSh = sh; J.rEl = el; }
    });
    var gun = this.gun = new T.Group();
    gun.position.set(0, -0.19, -0.01);
    gun.rotation.x = -Math.PI / 2;
    J.rEl.add(gun);
    this.gunTip = new T.Object3D(); gun.add(this.gunTip);
    this.weapon = -1; this.setWeapon(0);

    // perninhas
    var footMat = sp === 'penguin' || sp === 'owl' ? fur2 : (sp === 'frog' ? fur2 : limbFur);
    [-1, 1].forEach(function (s) {
      var hp = joint(J.hips, s * 0.13, -0.02, 0);
      self.mesh(capsule(0.11, 0.06), limbFur, hp, [0, -0.11, 0]);
      var kn = joint(hp, 0, -0.24, 0);
      self.mesh(capsule(0.1, 0.04), limbFur, kn, [0, -0.07, 0]);
      self.mesh(G.sph, footMat, kn, [0, -0.25, -0.05], [0.12, 0.07, 0.16]);
      if (sp !== 'penguin' && sp !== 'frog' && sp !== 'owl') self.mesh(G.sph, belly, kn, [0, -0.27, -0.1], [0.06, 0.02, 0.07], [-0.3, 0, 0]);
      if (s < 0) { J.lHip = hp; J.lKn = kn; } else { J.rHip = hp; J.rKn = kn; }
    });
    this.buildTail(J.hips, { fur: fur, fur2: fur2, belly: belly });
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
