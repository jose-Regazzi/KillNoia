// vehicles.js — modelos 3D dos veículos (carro, helicóptero, bicicleta elétrica, patinete).
// Frente do modelo = +z local. Todos originais.
(function () {
  'use strict';
  var T = THREE;
  var mc = {};
  function M(color, o) {
    var k = color + JSON.stringify(o || {});
    return mc[k] || (mc[k] = new T.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.5, metalness: 0.1, envMapIntensity: 0.6 }, o || {})));
  }
  function mesh(geo, mat, x, y, z, parent, rx, ry, rz) {
    var m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m;
  }
  // perfil lateral extrudado (forma em x=comprimento, y=altura) -> malha com frente em +z
  function sideExtrude(points, width, bevel) {
    var sh = new T.Shape(); sh.moveTo(points[0][0], points[0][1]);
    for (var i = 1; i < points.length; i++) sh.lineTo(points[i][0], points[i][1]);
    sh.closePath();
    var g = new T.ExtrudeGeometry(sh, { depth: width - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 8 });
    g.translate(0, 0, -(width - 2 * bevel) / 2); g.rotateY(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }
  var geoCache = {};
  function G(key, fn) { return geoCache[key] || (geoCache[key] = fn()); }

  function wheel(r, w, parent, x, y, z, rimColor) {
    var g = new T.Group(); g.position.set(x, y, z); parent.add(g);
    var tire = mesh(G('tire' + r + w, function () { return new T.CylinderGeometry(r, r, w, 24); }), M(0x151515, { roughness: 0.9 }), 0, 0, 0, g, 0, 0, Math.PI / 2);
    var rim = mesh(G('rim' + r + w, function () { return new T.CylinderGeometry(r * 0.62, r * 0.62, w + 0.02, 12); }), M(rimColor || 0xb8bcc2, { metalness: 0.9, roughness: 0.25 }), 0, 0, 0, g, 0, 0, Math.PI / 2);
    mesh(G('hub' + r, function () { return new T.CylinderGeometry(r * 0.2, r * 0.2, w + 0.04, 8); }), M(0x2a2a2a, { metalness: 0.6 }), 0, 0, 0, g, 0, 0, Math.PI / 2);
    return g;
  }

  // ---------------- CARRO (hatch/sedã genérico) ----------------
  function car(color, parked) {
    var g = new T.Group(), paint = M(color, { roughness: 0.22, metalness: 0.55, envMapIntensity: 1.0 });
    var glass = M(0x1a2530, { roughness: 0.04, metalness: 0.85, envMapIntensity: 1.2 }), black = M(0x1a1a1c, { roughness: 0.6 }), chrome = M(0xd0d4d8, { metalness: 1, roughness: 0.18 });
    var body = sideExtrude([[-2.2, 0.3], [2.2, 0.3], [2.25, 0.55], [2.15, 0.85], [1.1, 0.98], [-1.9, 1.0], [-2.25, 0.85], [-2.25, 0.5]], 1.8, 0.08);
    mesh(G('carBody', function () { return body; }), paint, 0, 0, 0, g);
    var cab = sideExtrude([[-1.75, 0.95], [1.0, 0.95], [0.35, 1.42], [-1.35, 1.45], [-1.85, 1.0]], 1.55, 0.06);
    mesh(G('carCab', function () { return cab; }), glass, 0, 0, 0, g);
    mesh(G('carRoof', function () { return new T.BoxGeometry(1.5, 0.05, 1.6); }), paint, 0, 1.47, -0.5, g);
    // colunas
    [-0.78, 0.78].forEach(function (x) { mesh(G('pillar', function () { return new T.BoxGeometry(0.06, 0.5, 0.08); }), paint, x, 1.2, -0.3, g); });
    // para-choques, grade, faróis, lanternas, retrovisores, maçanetas
    mesh(G('bumpF', function () { return new T.BoxGeometry(1.84, 0.22, 0.18); }), black, 0, 0.42, 2.24, g);
    mesh(G('bumpR', function () { return new T.BoxGeometry(1.84, 0.22, 0.18); }), black, 0, 0.42, -2.26, g);
    mesh(G('grill', function () { return new T.BoxGeometry(0.9, 0.16, 0.05); }), M(0x0e0e10, { metalness: 0.5, roughness: 0.4 }), 0, 0.66, 2.26, g);
    [-0.68, 0.68].forEach(function (x) {
      var hl = mesh(G('hl', function () { return new T.BoxGeometry(0.38, 0.12, 0.06); }), M(0xfff6e0, { emissive: 0xfff2c8, emissiveIntensity: parked ? 0.15 : 1.2, roughness: 0.1 }), x, 0.72, 2.22, g); hl.castShadow = false;
      var tl = mesh(G('tl', function () { return new T.BoxGeometry(0.36, 0.12, 0.05); }), M(0xb01018, { emissive: 0xff1a1a, emissiveIntensity: parked ? 0.1 : 0.6, roughness: 0.2 }), x, 0.78, -2.27, g); tl.castShadow = false;
      mesh(G('mirror', function () { return new T.BoxGeometry(0.2, 0.12, 0.12); }), paint, x * 1.38, 1.05, 0.75, g);
    });
    [-0.91, 0.91].forEach(function (x) { mesh(G('handle', function () { return new T.BoxGeometry(0.02, 0.03, 0.16); }), chrome, x, 0.86, -0.1, g); mesh(G('handle', null), chrome, x, 0.86, -1.1, g); mesh(G('skirt', function () { return new T.BoxGeometry(0.04, 0.08, 2.4); }), black, x, 0.32, -0.15, g); });
    mesh(G('plate', function () { return new T.BoxGeometry(0.5, 0.13, 0.02); }), M(0xf2f2ee), 0, 0.5, -2.36, g);
    mesh(G('plate', null), M(0xf2f2ee), 0, 0.42, 2.34, g);
    var wheels = [];
    [[0.8, 1.38], [-0.8, 1.38], [0.8, -1.42], [-0.8, -1.42]].forEach(function (w) { wheels.push(wheel(0.34, 0.24, g, w[0], 0.34, w[1])); });
    g.userData = { wheels: wheels, front: [wheels[0], wheels[1]], kind: 'car', seat: new T.Vector3(-0.4, 0.95, -0.2) };
    return g;
  }

  // ---------------- HELICÓPTERO (leve, de reconhecimento — desenho próprio) ----------------
  function heli() {
    var g = new T.Group();
    var paint = M(0x8a6a44, { roughness: 0.45, metalness: 0.35, envMapIntensity: 0.9 }), paint2 = M(0x3e3226, { roughness: 0.5, metalness: 0.35 });
    var dark = M(0x1c1e20, { roughness: 0.45, metalness: 0.6 }), steel = M(0x8a8e92, { roughness: 0.3, metalness: 0.9 });
    var glass = M(0x2a3a44, { roughness: 0.02, metalness: 0.5, envMapIntensity: 1.6, transparent: true, opacity: 0.55 });
    // cabine em forma de gota (perfil girado)
    var prof = [], i;
    var pts = [[0.02, -1.55], [0.35, -1.45], [0.62, -1.2], [0.78, -0.8], [0.84, -0.3], [0.85, 0.2], [0.82, 0.6], [0.74, 1.0], [0.58, 1.35], [0.36, 1.62], [0.12, 1.78], [0.02, 1.8]];
    pts.forEach(function (q) { prof.push(new T.Vector2(q[0], q[1])); });
    var cabGeo = G('hcab', function () { var l = new T.LatheGeometry(prof, 32); l.rotateX(Math.PI / 2); l.scale(0.92, 1.05, 1); l.computeVertexNormals(); return l; });
    var cab = mesh(cabGeo, paint, 0, 1.55, 0.2, g);
    // vidro dianteiro grande (metade da frente da gota)
    var gl = G('hgl', function () { var l = new T.LatheGeometry(prof.slice(5), 32, -Math.PI * 0.42, Math.PI * 0.84); l.rotateX(Math.PI / 2); l.scale(0.935, 1.065, 1.01); return l; });
    var gm = mesh(gl, glass, 0, 1.55, 0.2, g); gm.castShadow = false; gm.rotation.z = Math.PI; gm.position.y = 1.6;
    // faixa escura e portas
    mesh(G('hstripe', function () { return new T.CylinderGeometry(0.79, 0.79, 0.12, 32, 1, true); }), paint2, 0, 1.25, 0.2, g, Math.PI / 2, 0, 0);
    [-1, 1].forEach(function (sd) {
      mesh(G('hdoor', function () { return new T.BoxGeometry(0.02, 0.85, 0.05); }), dark, sd * 0.79, 1.55, -0.15, g, 0, 0, sd * 0.12);
      mesh(G('hdoor', null), dark, sd * 0.76, 1.55, 0.75, g, 0, 0, sd * 0.12);
      mesh(G('hwin', function () { return new T.BoxGeometry(0.03, 0.45, 0.65); }), glass, sd * 0.8, 1.75, 0.3, g, 0, 0, sd * 0.1).castShadow = false;
    });
    // capô do motor e escapamento
    mesh(G('hcowl', function () { var c = new T.CapsuleGeometry(0.34, 0.9, 6, 16); c.rotateX(Math.PI / 2); return c; }), paint, 0, 2.2, -0.45, g);
    mesh(G('hexh', function () { return new T.CylinderGeometry(0.09, 0.11, 0.35, 12); }), dark, 0.18, 2.3, -1.25, g, Math.PI / 2 + 0.3, 0, 0);
    mesh(G('hintake', function () { return new T.BoxGeometry(0.3, 0.12, 0.25); }), dark, 0, 2.48, -0.05, g);
    // cone de cauda fino
    mesh(G('hboom', function () { return new T.CylinderGeometry(0.09, 0.3, 4.2, 14); }), paint, 0, 1.9, -3.25, g, -Math.PI / 2 + 0.06, 0, 0);
    mesh(G('hboomS', function () { return new T.CylinderGeometry(0.095, 0.3, 0.12, 14); }), paint2, 0, 1.97, -2.0, g, -Math.PI / 2 + 0.06, 0, 0);
    // empenagem em T/V
    mesh(G('hstab', function () { return new T.BoxGeometry(1.5, 0.05, 0.42); }), paint, 0, 1.78, -5.0, g);
    [-1, 1].forEach(function (sd) { mesh(G('hplate', function () { return new T.BoxGeometry(0.04, 0.38, 0.4); }), paint2, sd * 0.75, 1.82, -5.0, g); });
    mesh(G('hfinU', function () { return new T.BoxGeometry(0.05, 0.9, 0.5); }), paint, 0, 2.15, -5.25, g, -0.45, 0, 0);
    mesh(G('hfinD', function () { return new T.BoxGeometry(0.05, 0.6, 0.4); }), paint, 0, 1.45, -5.15, g, 0.5, 0, 0);
    var tr = new T.Group(); tr.position.set(0.14, 2.35, -5.45); g.add(tr);
    mesh(G('thub', function () { return new T.CylinderGeometry(0.05, 0.05, 0.1, 8); }), dark, 0, 0, 0, tr, 0, 0, Math.PI / 2);
    mesh(G('tblade', function () { return new T.BoxGeometry(0.025, 1.25, 0.1); }), dark, 0.03, 0, 0, tr);
    // mastro, prato e rotor principal de 5 pás
    mesh(G('hmast', function () { return new T.CylinderGeometry(0.07, 0.1, 0.55, 10); }), steel, 0, 2.72, 0.05, g);
    mesh(G('hswash', function () { return new T.CylinderGeometry(0.2, 0.2, 0.06, 16); }), steel, 0, 2.62, 0.05, g);
    var rotor = new T.Group(); rotor.position.set(0, 3.0, 0.05); g.add(rotor);
    mesh(G('hhub', function () { return new T.CylinderGeometry(0.22, 0.18, 0.14, 10); }), dark, 0, 0, 0, rotor);
    var bladeG = G('hblade5', function () { var b = new T.BoxGeometry(0.22, 0.03, 4.0); b.translate(0, 0, 2.15); return b; });
    for (i = 0; i < 5; i++) { var bl = new T.Mesh(bladeG, dark); bl.rotation.y = i * Math.PI * 2 / 5; bl.rotation.z = 0.04; bl.castShadow = true; rotor.add(bl); }
    var disc = new T.Mesh(new T.RingGeometry(0.4, 6.1, 48), new T.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.1, depthWrite: false, side: T.DoubleSide })); disc.rotation.x = -Math.PI / 2; rotor.add(disc);
    // esquis com travessas
    [-1, 1].forEach(function (sd) {
      mesh(G('hskid', function () { var c = new T.CylinderGeometry(0.045, 0.045, 2.8, 10); c.rotateX(Math.PI / 2); return c; }), dark, sd * 0.95, 0.06, 0.15, g);
      mesh(G('hskidTip', function () { return new T.TorusGeometry(0.18, 0.045, 8, 12, Math.PI / 2); }), dark, sd * 0.95, 0.24, 1.55, g, 0, Math.PI / 2, 0);
    });
    [-0.55, 0.9].forEach(function (z) {
      var ct = mesh(G('hcross', function () { return new T.TorusGeometry(1.0, 0.04, 8, 24, Math.PI); }), dark, 0, 0.06, z, g, 0, 0, 0);
      ct.scale.set(0.95, 0.95, 1);
    });
    // casulo de metralhadora (esq.) e lançador de foguetes (dir.)
    var gun = new T.Group(); gun.position.set(-1.05, 1.0, 0.6); g.add(gun);
    mesh(G('hpylon', function () { return new T.BoxGeometry(0.5, 0.06, 0.25); }), dark, 0.3, 0.2, -0.1, gun);
    mesh(G('hgunbody', function () { var c = new T.CylinderGeometry(0.13, 0.13, 0.9, 12); c.rotateX(Math.PI / 2); return c; }), dark, 0, 0, 0, gun);
    var barrels = new T.Group(); barrels.position.z = 0.45; gun.add(barrels);
    for (i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; mesh(G('hbarrel', function () { var c = new T.CylinderGeometry(0.018, 0.018, 0.7, 6); c.rotateX(Math.PI / 2); return c; }), steel, Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0.35, barrels); }
    var pod = new T.Group(); pod.position.set(1.05, 1.0, 0.5); g.add(pod);
    mesh(G('hpylon', null), dark, -0.3, 0.2, -0.1, pod);
    mesh(G('hpod', function () { var c = new T.CylinderGeometry(0.2, 0.2, 1.0, 14); c.rotateX(Math.PI / 2); return c; }), M(0x4a5040, { roughness: 0.6, metalness: 0.3 }), 0, 0, 0, pod);
    for (i = 0; i < 7; i++) { var a2 = i / 6 * Math.PI * 2, rr = i === 6 ? 0 : 0.11; mesh(G('htube', function () { return new T.CircleGeometry(0.04, 10); }), M(0x0a0a0a), Math.cos(a2) * rr, Math.sin(a2) * rr, 0.505, pod); }
    // antenas, luzes de navegação e farol
    mesh(G('hant', function () { return new T.CylinderGeometry(0.01, 0.01, 0.5, 4); }), dark, 0, 2.5, -1.6, g, -0.5, 0, 0);
    mesh(G('navR', function () { return new T.SphereGeometry(0.05, 8, 6); }), M(0xff2020, { emissive: 0xff2020, emissiveIntensity: 2 }), -0.78, 1.82, -5.0, g);
    mesh(G('navR', null), M(0x20ff40, { emissive: 0x20ff40, emissiveIntensity: 2 }), 0.78, 1.82, -5.0, g);
    var beacon = mesh(G('navR', null), M(0xff3030, { emissive: 0xff3030, emissiveIntensity: 3 }), 0, 2.62, -0.9, g);
    mesh(G('hlight', function () { return new T.SphereGeometry(0.07, 10, 8); }), M(0xffffff, { emissive: 0xfff2d0, emissiveIntensity: 1.5 }), 0, 0.85, 1.55, g);
    g.userData = { rotor: rotor, tailRotor: tr, gun: barrels, beacon: beacon, kind: 'heli', seat: new T.Vector3(0.35, 1.3, 0.6) };
    return g;
  }

  // ---------------- BICICLETA ELÉTRICA ----------------
  function spokedWheel(r, parent, x, y, z) {
    var g = new T.Group(); g.position.set(x, y, z); parent.add(g);
    mesh(G('btire' + r, function () { return new T.TorusGeometry(r, 0.035, 8, 28); }), M(0x141414, { roughness: 0.9 }), 0, 0, 0, g, 0, Math.PI / 2, 0);
    mesh(G('brim' + r, function () { return new T.TorusGeometry(r - 0.04, 0.012, 6, 28); }), M(0xa8acb0, { metalness: 0.9, roughness: 0.3 }), 0, 0, 0, g, 0, Math.PI / 2, 0);
    for (var i = 0; i < 8; i++) mesh(G('spoke' + r, function () { return new T.CylinderGeometry(0.004, 0.004, (r - 0.04) * 2, 4); }), M(0xc8ccd0, { metalness: 0.9 }), 0, 0, 0, g, i * Math.PI / 8, 0, 0);
    mesh(G('bhub', function () { return new T.CylinderGeometry(0.04, 0.04, 0.1, 8); }), M(0x2a2a2a), 0, 0, 0, g, 0, 0, Math.PI / 2);
    return g;
  }
  function tube(a, b, rad, mat, parent) {
    var A = new T.Vector3(a[0], a[1], a[2]), B = new T.Vector3(b[0], b[1], b[2]), d = B.clone().sub(A), len = d.length();
    var m = mesh(G('tube' + rad, function () { return new T.CylinderGeometry(rad, rad, 1, 8); }), mat, 0, 0, 0, parent);
    m.scale.y = len; m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    return m;
  }
  function bike() {
    var g = new T.Group(), fr = M(0x1fa8a0, { metalness: 0.5, roughness: 0.3 }), blk = M(0x1a1a1c, { roughness: 0.6 });
    var wf = spokedWheel(0.36, g, 0, 0.36, 0.55), wr = spokedWheel(0.36, g, 0, 0.36, -0.55);
    tube([0, 0.36, -0.55], [0, 0.95, -0.2], 0.025, fr, g); tube([0, 0.95, -0.2], [0, 0.98, 0.42], 0.03, fr, g);
    tube([0, 0.45, -0.1], [0, 0.98, 0.42], 0.035, fr, g); tube([0, 0.45, -0.1], [0, 0.36, -0.55], 0.02, fr, g);
    tube([0, 0.45, -0.1], [0, 0.95, -0.2], 0.03, fr, g); tube([0, 0.36, 0.55], [0, 1.05, 0.45], 0.022, blk, g);
    mesh(G('batt', function () { return new T.BoxGeometry(0.09, 0.1, 0.42); }), M(0x2a2a2e, { roughness: 0.4 }), 0, 0.73, 0.16, g, -0.9, 0, 0);
    mesh(G('motor', function () { return new T.CylinderGeometry(0.09, 0.09, 0.1, 12); }), M(0x3a3a3e, { metalness: 0.6 }), 0, 0.36, -0.55, g, 0, 0, Math.PI / 2);
    mesh(G('seat', function () { return new T.BoxGeometry(0.14, 0.06, 0.26); }), blk, 0, 1.02, -0.22, g);
    tube([-0.28, 1.1, 0.42], [0.28, 1.1, 0.42], 0.016, blk, g); tube([0, 1.05, 0.45], [0, 1.1, 0.42], 0.02, blk, g);
    mesh(G('bl', function () { return new T.BoxGeometry(0.08, 0.05, 0.04); }), M(0xffffff, { emissive: 0xffffff, emissiveIntensity: 1 }), 0, 1.0, 0.5, g);
    mesh(G('crank', function () { return new T.CylinderGeometry(0.08, 0.08, 0.02, 14); }), M(0x8a8e92, { metalness: 0.9 }), 0.05, 0.45, -0.1, g, 0, 0, Math.PI / 2);
    g.userData = { wheels: [wf, wr], kind: 'bike', seat: new T.Vector3(0, 1.0, -0.2), stand: true };
    return g;
  }
  function scooter() {
    var g = new T.Group(), body = M(0x2a2d32, { metalness: 0.5, roughness: 0.35 }), acc = M(0xff5a1a, { roughness: 0.4 });
    var wf = wheel(0.1, 0.06, g, 0, 0.1, 0.45, 0x8a8e92), wr = wheel(0.1, 0.06, g, 0, 0.1, -0.42, 0x8a8e92);
    mesh(G('deck', function () { return new T.BoxGeometry(0.17, 0.05, 0.82); }), body, 0, 0.13, 0, g);
    mesh(G('grip', function () { return new T.BoxGeometry(0.15, 0.01, 0.7); }), M(0x111111, { roughness: 1 }), 0, 0.16, -0.02, g);
    tube([0, 0.15, 0.42], [0, 1.05, 0.5], 0.025, body, g);
    tube([-0.24, 1.05, 0.5], [0.24, 1.05, 0.5], 0.015, body, g);
    mesh(G('sgrip', function () { return new T.CylinderGeometry(0.02, 0.02, 0.1, 8); }), M(0x111111), -0.22, 1.05, 0.5, g, 0, 0, Math.PI / 2);
    mesh(G('sgrip', null), M(0x111111), 0.22, 1.05, 0.5, g, 0, 0, Math.PI / 2);
    mesh(G('fend', function () { return new T.BoxGeometry(0.08, 0.02, 0.22); }), acc, 0, 0.22, -0.44, g);
    mesh(G('slight', function () { return new T.BoxGeometry(0.06, 0.04, 0.03); }), M(0xffffff, { emissive: 0xffffff, emissiveIntensity: 1 }), 0, 0.9, 0.52, g);
    g.userData = { wheels: [wf, wr], kind: 'scooter', seat: new T.Vector3(0, 0.15, -0.05), stand: true };
    return g;
  }
  function missile() {
    var g = new T.Group();
    mesh(G('mbody', function () { return new T.CylinderGeometry(0.08, 0.08, 0.9, 10); }), M(0xdcdcd4, { metalness: 0.4 }), 0, 0, 0, g, Math.PI / 2, 0, 0);
    mesh(G('mnose', function () { return new T.ConeGeometry(0.08, 0.25, 10); }), M(0xb8141c), 0, 0, 0.57, g, Math.PI / 2, 0, 0);
    var fl = mesh(G('mflame', function () { return new T.ConeGeometry(0.1, 0.6, 10); }), new T.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }), 0, 0, -0.75, g, -Math.PI / 2, 0, 0);
    fl.castShadow = false;
    return g;
  }

  // ---------------- TANQUE DE GUERRA (genérico, original) ----------------
  function camoTex() {
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d');
    x.fillStyle = '#5b6340'; x.fillRect(0, 0, 256, 256);
    var cols = ['#434a2e', '#7a7650', '#2f3322'];
    for (var i = 0; i < 46; i++) { x.fillStyle = cols[i % 3]; x.beginPath(); var cx = Math.random() * 256, cy = Math.random() * 256; for (var k = 0; k < 8; k++) { var a = k / 8 * 6.283, r = 14 + Math.random() * 22; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7); } x.fill(); }
    for (var j = 0; j < 2500; j++) { x.fillStyle = 'rgba(0,0,0,' + Math.random() * 0.08 + ')'; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; return t;
  }
  var camoT = null;
  function tank() {
    camoT = camoT || camoTex();
    var g = new T.Group();
    var armor = M(0xffffff, { map: camoT, roughness: 0.78, metalness: 0.25 }), dark = M(0x23251c, { roughness: 0.85 }), steel = M(0x5a5d58, { metalness: 0.7, roughness: 0.4 }), track = M(0x1b1b1a, { roughness: 0.95, metalness: 0.3 });
    // casco
    var hull = sideExtrude([[-3.2, 0.55], [3.0, 0.55], [3.45, 0.95], [3.2, 1.35], [-3.1, 1.4], [-3.35, 1.05]], 2.6, 0.08);
    mesh(G('tankHull', function () { return hull; }), armor, 0, 0, 0, g);
    // para-lamas
    [-1.45, 1.45].forEach(function (sx) { mesh(G('tankFender', function () { return new T.BoxGeometry(0.62, 0.06, 6.7); }), armor, sx, 1.26, 0, g); });
    // esteiras + rodas
    var wheels = [];
    [-1.45, 1.45].forEach(function (sx) {
      var tr = sideExtrude([[-3.3, 0.6], [-3.0, 0.08], [3.0, 0.08], [3.4, 0.62], [3.1, 1.1], [-3.1, 1.1]], 0.56, 0.05);
      mesh(G('tankTrack', function () { return tr; }), track, sx, 0, 0, g);
      for (var k = 0; k < 7; k++) {
        var w = new T.Group(); w.position.set(sx + (sx > 0 ? 0.3 : -0.3), 0.48, -2.55 + k * 0.85); g.add(w);
        mesh(G('tankWheel', function () { return new T.CylinderGeometry(0.36, 0.36, 0.1, 18); }), steel, 0, 0, 0, w, 0, 0, Math.PI / 2);
        mesh(G('tankHub', function () { return new T.CylinderGeometry(0.12, 0.12, 0.14, 8); }), dark, 0, 0, 0, w, 0, 0, Math.PI / 2);
        wheels.push(w);
      }
      // dentes da esteira (detalhe)
      for (var q = 0; q < 22; q++) mesh(G('tankShoe', function () { return new T.BoxGeometry(0.6, 0.05, 0.12); }), dark, sx, 1.12, -3.0 + q * 0.285, g);
    });
    // detalhes do casco
    mesh(G('tankHatchD', function () { return new T.CylinderGeometry(0.3, 0.3, 0.08, 16); }), armor, -0.55, 1.42, 2.1, g);
    mesh(G('tankLight', function () { return new T.CylinderGeometry(0.11, 0.11, 0.12, 12); }), M(0xfff2c0, { emissive: 0x554422, roughness: 0.2 }), 0.95, 1.3, 3.25, g, Math.PI / 2);
    mesh(G('tankLight', null), M(0xfff2c0, { emissive: 0x554422, roughness: 0.2 }), -0.95, 1.3, 3.25, g, Math.PI / 2);
    mesh(G('tankBox', function () { return new T.BoxGeometry(2.0, 0.35, 0.6); }), armor, 0, 1.52, -2.75, g);
    mesh(G('tankExh', function () { return new T.BoxGeometry(0.5, 0.18, 0.18); }), dark, 0.8, 1.15, -3.3, g);
    // torre
    var turret = new T.Group(); turret.position.set(0, 1.4, -0.2); g.add(turret);
    var tshape = sideExtrude([[-1.7, 0.0], [1.35, 0.0], [1.75, 0.3], [1.45, 0.78], [-1.4, 0.82], [-1.85, 0.4]], 2.3, 0.1);
    mesh(G('tankTurret', function () { return tshape; }), armor, 0, 0, 0, turret);
    mesh(G('tankBustle', function () { return new T.BoxGeometry(2.0, 0.5, 0.7); }), armor, 0, 0.35, -1.95, turret);
    mesh(G('tankCup', function () { return new T.CylinderGeometry(0.34, 0.38, 0.28, 16); }), armor, 0.55, 0.95, -0.4, turret);
    mesh(G('tankHatch', function () { return new T.CylinderGeometry(0.3, 0.3, 0.06, 16); }), dark, 0.55, 1.12, -0.4, turret);
    mesh(G('tankMgun', function () { return new T.CylinderGeometry(0.035, 0.035, 1.0, 8); }), dark, 0.55, 1.3, 0.1, turret, Math.PI / 2);
    mesh(G('tankAnt', function () { return new T.CylinderGeometry(0.01, 0.015, 2.4, 4); }), dark, -0.8, 1.9, -1.6, turret);
    for (var sm = 0; sm < 3; sm++) mesh(G('tankSmk', function () { return new T.CylinderGeometry(0.07, 0.07, 0.3, 8); }), dark, -1.15, 0.6, 0.6 + sm * 0.18, turret, Math.PI / 2 - 0.4);
    // canhão (gira para cima/baixo)
    var barrel = new T.Group(); barrel.position.set(0, 0.45, 1.6); turret.add(barrel);
    mesh(G('tankMantlet', function () { return new T.BoxGeometry(0.9, 0.6, 0.5); }), armor, 0, 0, 0, barrel);
    mesh(G('tankGun', function () { return new T.CylinderGeometry(0.1, 0.13, 4.2, 14); }), steel, 0, 0, 2.2, barrel, Math.PI / 2);
    mesh(G('tankEvac', function () { return new T.CylinderGeometry(0.17, 0.17, 0.55, 14); }), steel, 0, 0, 2.6, barrel, Math.PI / 2);
    mesh(G('tankMuzzle', function () { return new T.CylinderGeometry(0.16, 0.14, 0.35, 12); }), dark, 0, 0, 4.25, barrel, Math.PI / 2);
    var tip = new T.Object3D(); tip.position.set(0, 0, 4.5); barrel.add(tip);
    g.userData = { wheels: wheels, turret: turret, barrel: barrel, tip: tip, kind: 'tank', seat: new T.Vector3(0.55, 2.4, -0.6) };
    return g;
  }
  window.VEH_MODELS = { car: car, heli: heli, bike: bike, scooter: scooter, missile: missile, tank: tank };
})();
