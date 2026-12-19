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

  // ---------------- HELICÓPTERO (com metralhadora e lançadores) ----------------
  function heli() {
    var g = new T.Group(), paint = M(0x3a4a3a, { roughness: 0.55, metalness: 0.35 }), dark = M(0x22262a, { roughness: 0.5, metalness: 0.5 });
    var glass = M(0x1a2a36, { roughness: 0.03, metalness: 0.8, envMapIntensity: 1.3, transparent: true, opacity: 0.85 });
    var prof = [];
    for (var i = 0; i <= 16; i++) { var t = i / 16, z = -2.2 + t * 5.2, r = Math.sin(Math.min(1, t * 1.15) * Math.PI) * 1.05 + 0.08; prof.push(new T.Vector2(Math.max(0.05, r), z)); }
    var fus = G('fus', function () { var l = new T.LatheGeometry(prof, 24); l.rotateX(Math.PI / 2); l.scale(0.95, 1, 1); return l; });
    mesh(fus, paint, 0, 1.75, 0, g);
    var cano = G('cano', function () { return new T.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2); });
    var cp = mesh(cano, glass, 0, 1.9, 1.6, g, -Math.PI / 2 + 0.45, 0, 0); cp.scale.set(0.82, 1.4, 0.75);
    // cauda
    var boom = mesh(G('boom', function () { return new T.CylinderGeometry(0.18, 0.42, 5.2, 12); }), paint, 0, 2.05, -4.6, g, Math.PI / 2 + 0.05, 0, 0);
    mesh(G('fin', function () { return new T.BoxGeometry(0.08, 1.4, 0.9); }), paint, 0, 2.75, -7.0, g, 0.35, 0, 0);
    mesh(G('stab', function () { return new T.BoxGeometry(1.8, 0.06, 0.5); }), paint, 0, 2.15, -6.6, g);
    var tr = new T.Group(); tr.position.set(0.12, 2.9, -7.2); g.add(tr);
    [0, Math.PI / 2].forEach(function (a) { mesh(G('tblade', function () { return new T.BoxGeometry(0.03, 1.3, 0.12); }), dark, 0, 0, 0, tr, a, 0, 0); });
    // mastro e rotor principal
    mesh(G('mast', function () { return new T.CylinderGeometry(0.12, 0.2, 0.7, 10); }), dark, 0, 3.0, 0.2, g);
    mesh(G('hubh', function () { return new T.CylinderGeometry(0.32, 0.32, 0.18, 12); }), dark, 0, 3.35, 0.2, g);
    var rotor = new T.Group(); rotor.position.set(0, 3.42, 0.2); g.add(rotor);
    for (i = 0; i < 4; i++) { var bl = mesh(G('blade', function () { return new T.BoxGeometry(0.32, 0.04, 5.4); }), dark, 0, 0, 0, rotor, 0, i * Math.PI / 2, 0); bl.geometry = G('bladeOff', function () { var b = new T.BoxGeometry(0.32, 0.04, 5.4); b.translate(0, 0, 2.75); return b; }); }
    var disc = new T.Mesh(new T.CircleGeometry(5.6, 40), new T.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.02; rotor.add(disc);
    // esquis
    [-0.95, 0.95].forEach(function (x) {
      mesh(G('skid', function () { return new T.CylinderGeometry(0.06, 0.06, 3.6, 8); }), dark, x, 0.12, 0.3, g, Math.PI / 2, 0, 0);
      mesh(G('strut', function () { return new T.CylinderGeometry(0.05, 0.05, 1.0, 6); }), dark, x * 0.85, 0.6, 1.0, g, 0, 0, x > 0 ? 0.3 : -0.3);
      mesh(G('strut', null), dark, x * 0.85, 0.6, -0.6, g, 0, 0, x > 0 ? 0.3 : -0.3);
    });
    // asas curtas com lançadores de mísseis
    mesh(G('wing', function () { return new T.BoxGeometry(3.6, 0.1, 0.8); }), paint, 0, 1.45, 0.1, g);
    [-1.6, 1.6].forEach(function (x) {
      mesh(G('pod', function () { return new T.CylinderGeometry(0.22, 0.22, 1.4, 12); }), dark, x, 1.18, 0.2, g, Math.PI / 2, 0, 0);
      mesh(G('podnose', function () { return new T.SphereGeometry(0.22, 12, 8); }), M(0xb8141c), x, 1.18, 0.9, g);
    });
    // metralhadora no queixo
    var gun = new T.Group(); gun.position.set(0, 0.95, 2.4); g.add(gun);
    mesh(G('turret', function () { return new T.SphereGeometry(0.25, 12, 10); }), dark, 0, 0, 0, gun);
    mesh(G('barrel', function () { return new T.CylinderGeometry(0.05, 0.05, 1.1, 8); }), dark, 0, -0.05, 0.55, gun, Math.PI / 2, 0, 0);
    // luzes
    mesh(G('navR', function () { return new T.SphereGeometry(0.07, 8, 6); }), M(0xff2020, { emissive: 0xff2020, emissiveIntensity: 2 }), -1.8, 1.45, 0.1, g);
    mesh(G('navR', null), M(0x20ff40, { emissive: 0x20ff40, emissiveIntensity: 2 }), 1.8, 1.45, 0.1, g);
    g.userData = { rotor: rotor, tailRotor: tr, gun: gun, kind: 'heli', seat: new T.Vector3(0, 1.4, 1.2) };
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
  window.VEH_MODELS = { car: car, heli: heli, bike: bike, scooter: scooter, missile: missile };
})();
