// game.js — NEON STRIKE: cliente do jogo (renderização, controles, rede, HUD, voz).
(function () {
  'use strict';
  var S = window.SHARED, T = THREE, C = S.CHARACTERS, W = S.WEAPONS, VOICE = window.VOICE;
  var $ = function (id) { return document.getElementById(id); };
  var IS_TOUCH = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

  // ---------------- RENDERIZAÇÃO ----------------
  var renderer = new T.WebGLRenderer({ antialias: !IS_TOUCH || devicePixelRatio < 2, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, IS_TOUCH ? 1.5 : 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.shadowMap.enabled = !IS_TOUCH;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  document.body.prepend(renderer.domElement);

  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(75, innerWidth / innerHeight, 0.03, 300);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  addEventListener('resize', function () {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  });
  var hemi = new T.HemisphereLight(0xffffff, 0x444444, 0.8); scene.add(hemi);
  var sun = new T.DirectionalLight(0xffffff, 1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  var sc = sun.shadow.camera; sc.left = -35; sc.right = 35; sc.top = 35; sc.bottom = -35; sc.far = 120;
  scene.add(sun);
  var LIGHTS = { hemi: hemi, sun: sun };

  // reflexos para o metal das armas
  (function () {
    var pm = new T.PMREMGenerator(renderer), es = new T.Scene();
    es.background = new T.Color(0x555566);
    var panel = function (c, x, y, z, s) { var m = new T.Mesh(new T.PlaneGeometry(s, s), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
    panel(0xffffff, 0, 10, 0, 12); panel(0xffe0c0, 10, 4, 4, 8); panel(0x9ab8ff, -10, 3, -4, 8); panel(0x222222, 0, -10, 0, 20);
    scene.environment = pm.fromScene(es, 0.04).texture;
  })();

  // ---------------- ÁUDIO (sintetizado) ----------------
  var AC = null, noiseBuf = null, master = null;
  function initAudio() {
    if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createGain(); master.gain.value = 0.5; master.connect(AC.destination);
      noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.8, AC.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { AC = null; }
  }
  var SHOT_SND = [
    { f: 2800, end: 260, len: 0.16, thump: 140, vol: 1 },    // rifle
    { f: 3200, end: 400, len: 0.12, thump: 180, vol: 0.8 },  // pistola
    { f: 1600, end: 120, len: 0.35, thump: 90, vol: 1.3 },   // escopeta
    { f: 2200, end: 80, len: 0.6, thump: 60, vol: 1.5 }      // sniper
  ];
  function sfxShot(vol, w) {
    if (!AC || vol < 0.02) return;
    var s = SHOT_SND[w] || SHOT_SND[0], t = AC.currentTime;
    var src = AC.createBufferSource(); src.buffer = noiseBuf;
    var f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(s.f, t); f.frequency.exponentialRampToValueAtTime(s.end, t + s.len);
    var g = AC.createGain(); g.gain.setValueAtTime(vol * s.vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + s.len);
    src.connect(f); f.connect(g); g.connect(master); src.start(t); src.stop(t + s.len + 0.05);
    var o = AC.createOscillator(), og = AC.createGain(); o.frequency.setValueAtTime(s.thump, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.12);
    og.gain.setValueAtTime(vol * 0.9 * s.vol, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    o.connect(og); og.connect(master); o.start(t); o.stop(t + 0.16);
  }
  function click(freq, delay, vol) {
    if (!AC) return;
    var t = AC.currentTime + (delay || 0);
    var src = AC.createBufferSource(); src.buffer = noiseBuf;
    var f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 2500; f.Q.value = 3;
    var g = AC.createGain(); g.gain.setValueAtTime(vol || 0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    src.connect(f); f.connect(g); g.connect(master); src.start(t, Math.random() * 0.5); src.stop(t + 0.06);
  }
  function beep(freq, dur, vol, type, slide) {
    if (!AC) return;
    var t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }

  // ---------------- ESTADO ----------------
  var settings = {
    name: localStorage.getItem('ns_name') || '', char: +(localStorage.getItem('ns_char') || 0),
    sens: +(localStorage.getItem('ns_sens') || 1), map: +(localStorage.getItem('ns_map') || 0),
    voice: localStorage.getItem('ns_voice') || 'char'
  };
  var mode = 'menu';
  var net = null, room = null, myId = 0, online = false;
  var players = {};
  var me = {
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, onGround: true, yaw: 0, pitch: 0, hp: 100, dead: false,
    w: 0, ammo: W.map(function (w) { return w.mag; }), reloadT: 0, fireT: 0, dancing: false,
    kills: 0, deaths: 0, streak: 0, streakT: 0, swapT: 0, crouch: false, slideT: 0, sprint: false, eye: S.EYE, ads: false, adsT: 0, a: 0
  };
  var input = { mx: 0, my: 0, fire: false, keys: {}, jump: false };
  var sendT = 0, bobT = 0, matchTL = S.MATCH_TIME, ending = false;

  // ---------------- MAPA ----------------
  function loadMap(i) { MAP_VIEW.build(scene, LIGHTS, i); $('mapName').textContent = S.MAPS[S.mapIndex()].name; }

  // ---------------- PERSONAGENS EM CENA ----------------
  function hexCss(c) { return '#' + new T.Color(c).getHexString(); }
  function nameSprite(name, color) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 64;
    var g = c.getContext('2d');
    g.font = '800 30px Segoe UI, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,0.8)'; g.strokeText(name, 128, 32);
    g.fillStyle = hexCss(color); g.fillText(name, 128, 32);
    var sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true }));
    sp.scale.set(1.6, 0.4, 1); sp.position.y = 2.35;
    return sp;
  }
  var micTex = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill();
    g.font = '36px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🔊', 32, 34);
    return new T.CanvasTexture(c);
  })();
  function addPlayer(p) {
    if (players[p.id]) return players[p.id];
    var ch = new window.Character(C[p.char] || C[0]);
    var v = { id: p.id, name: p.name, char: p.char, bot: p.bot, ch: ch, x: p.x, y: p.y, z: p.z, ry: p.ry || 0, rx: 0, a: p.a || 0, w: p.w || 0, hp: p.hp, dead: p.dead, kills: p.kills || 0, deaths: p.deaths || 0, tx: p.x, ty: p.y, tz: p.z, tr: p.ry || 0, fwd: 0, spd: 0, talk: 0, voice: p.voice };
    ch.root.position.set(p.x, p.y, p.z);
    ch.setWeapon(v.w);
    v.label = nameSprite(p.name, C[p.char].ui); ch.root.add(v.label);
    v.mic = new T.Sprite(new T.SpriteMaterial({ map: micTex, transparent: true })); v.mic.scale.set(0.35, 0.35, 1); v.mic.position.y = 2.7; v.mic.visible = false; ch.root.add(v.mic);
    scene.add(ch.root);
    players[p.id] = v;
    if (online && !p.bot && p.id !== myId && myId && myId < p.id) VOICE.connect(p.id);
    return v;
  }
  function removePlayer(id) {
    var v = players[id]; if (!v) return;
    scene.remove(v.ch.root); v.ch.dispose(); delete players[id];
    VOICE.drop(id);
  }
  function clearPlayers() { Object.keys(players).forEach(function (id) { removePlayer(+id); }); }

  // ---------------- ARMAS EM PRIMEIRA PESSOA ----------------
  var VMS = 0.62; var vm = new T.Group(); vm.scale.setScalar(VMS); camera.add(vm);
  var vmWeapons = [], vmArms = null, flash = WEAPON_MODELS.flashMesh(); flash.visible = false;
  var muzzleLight = new T.PointLight(0xffc070, 0, 7); scene.add(muzzleLight);
  // pose de quadril / mira e apoio da mão esquerda (por arma)
  var VM_POSE = [
    { hip: [0.15, -0.19, -0.3], ads: [0, -0.13, -0.24], left: [0, -0.02, -0.4] },
    { hip: [0.13, -0.15, -0.36], ads: [0, -0.052, -0.36], left: [-0.025, -0.06, 0.01] },
    { hip: [0.15, -0.18, -0.28], ads: [0, -0.042, -0.24], left: [0, -0.03, -0.36] },
    { hip: [0.15, -0.18, -0.28], ads: [0, -0.085, -0.18], left: [0, -0.045, -0.32] }
  ];
  function limb(mat, a, b, thick, parent) { // caixa entre dois pontos
    var A = new T.Vector3().fromArray(a), Bv = new T.Vector3().fromArray(b), len = A.distanceTo(Bv);
    var m = new T.Mesh(new T.BoxGeometry(thick, thick, len), mat);
    m.position.copy(A).add(Bv).multiplyScalar(0.5); m.lookAt(Bv); parent.add(m); return m;
  }
  function buildViewModel(def) {
    while (vm.children.length) vm.remove(vm.children[0]);
    vmWeapons = [];
    for (var i = 0; i < W.length; i++) {
      var parts = WEAPON_MODELS.build(i, true);
      parts.group.visible = false;
      var jacket = new T.MeshStandardMaterial({ color: def.jacket, roughness: 0.8 }), skin = new T.MeshStandardMaterial({ color: def.skin, roughness: 0.7 });
      var glove = new T.MeshStandardMaterial({ color: 0x1a1a1e, roughness: 0.9 });
      // mão direita na empunhadura + antebraço
      var hand = new T.Mesh(new T.BoxGeometry(0.05, 0.075, 0.09), glove); hand.position.set(0.005, -0.05, 0.05); hand.rotation.x = 0.3; parts.group.add(hand);
      limb(jacket, [0.01, -0.07, 0.09], [0.11, -0.17, 0.32], 0.07, parts.group);
      // mão esquerda no apoio
      var L = VM_POSE[i].left;
      var lh = new T.Mesh(new T.BoxGeometry(0.06, 0.05, 0.1), glove); lh.position.set(L[0] - 0.02, L[1] - 0.02, L[2]); parts.group.add(lh);
      limb(jacket, [L[0] - 0.03, L[1] - 0.04, L[2] + 0.04], [-0.22, -0.25, L[2] + 0.4], 0.07, parts.group);
      var wrist = new T.Mesh(new T.BoxGeometry(0.062, 0.03, 0.03), skin); wrist.position.set(L[0] - 0.025, L[1] - 0.035, L[2] + 0.06); parts.group.add(wrist);
      parts.group.traverse(function (o) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; });
      vm.add(parts.group);
      vmWeapons.push(parts);
    }
    showWeapon();
  }
  function showWeapon() {
    vmWeapons.forEach(function (p, i) { p.group.visible = i === me.w; });
    var p = vmWeapons[me.w]; p.tip.add(flash);
  }

  // ---------------- EFEITOS ----------------
  var tracers = [], sparks = [], shells = [];
  var tracerMat = new T.LineBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: 1, blending: T.AdditiveBlending });
  var sparkGeo = new T.SphereGeometry(0.05, 6, 4), shellGeo = new T.CylinderGeometry(0.006, 0.006, 0.03, 6);
  var shellMat = WEAPON_MODELS.mats().brass;
  function tracer(a, b, color) {
    var tr = tracers.find(function (x) { return x.life <= 0; });
    if (!tr) {
      var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3));
      tr = { line: new T.Line(geo, tracerMat.clone()), life: 0 };
      tr.line.frustumCulled = false; scene.add(tr.line); tracers.push(tr);
    }
    var p = tr.line.geometry.attributes.position.array;
    p[0] = a.x; p[1] = a.y; p[2] = a.z; p[3] = b.x; p[4] = b.y; p[5] = b.z;
    tr.line.geometry.attributes.position.needsUpdate = true;
    tr.line.material.color.setHex(color || 0xfff2a8);
    tr.life = 0.06; tr.line.visible = true;
  }
  function spark(pos, color, n) {
    for (var i = 0; i < (n || 5); i++) {
      var s = sparks.find(function (x) { return x.life <= 0; });
      if (!s) { s = { m: new T.Mesh(sparkGeo, new T.MeshBasicMaterial({ color: 0xffffff })), life: 0, v: new T.Vector3() }; scene.add(s.m); sparks.push(s); }
      s.m.material.color.setHex(color || 0xffd27a);
      s.m.position.copy(pos); s.m.visible = true; s.life = 0.25 + Math.random() * 0.2;
      s.v.set(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).multiplyScalar(5);
    }
  }
  var _sv = new T.Vector3(), _sq = new T.Quaternion();
  function ejectShell() {
    var s = shells.find(function (x) { return x.life <= 0; });
    if (!s) { s = { m: new T.Mesh(shellGeo, shellMat), life: 0, v: new T.Vector3(), r: new T.Vector3() }; scene.add(s.m); shells.push(s); }
    vmWeapons[me.w].eject.getWorldPosition(s.m.position);
    camera.getWorldQuaternion(_sq);
    s.v.set(1.6 + Math.random(), 1.4 + Math.random(), 0.3).applyQuaternion(_sq);
    s.v.x += me.vx; s.v.z += me.vz;
    s.r.set(Math.random() * 20, Math.random() * 20, Math.random() * 20);
    s.life = 0.9; s.m.visible = true; s.m.scale.setScalar(me.w === 2 ? 2.2 : me.w === 3 ? 1.6 : 1);
  }
  function updateFx(dt) {
    tracers.forEach(function (t) { if (t.life > 0) { t.life -= dt; t.line.material.opacity = Math.max(0, t.life / 0.06); if (t.life <= 0) t.line.visible = false; } });
    sparks.forEach(function (s) {
      if (s.life > 0) { s.life -= dt; s.v.y -= 15 * dt; s.m.position.addScaledVector(s.v, dt); s.m.scale.setScalar(Math.max(0.01, s.life * 2.5)); if (s.life <= 0) s.m.visible = false; }
    });
    shells.forEach(function (s) {
      if (s.life > 0) {
        s.life -= dt; s.v.y -= 12 * dt; s.m.position.addScaledVector(s.v, dt);
        s.m.rotation.x += s.r.x * dt; s.m.rotation.y += s.r.y * dt;
        if (s.m.position.y < 0.02) { s.m.position.y = 0.02; s.v.multiplyScalar(0.3); s.v.y = Math.abs(s.v.y); }
        if (s.life <= 0) s.m.visible = false;
      }
    });
  }

  // ---------------- HUD ----------------
  var vignetteA = 0, hitT = 0, announceT = 0;
  function hud() {
    $('hpText').textContent = Math.ceil(me.hp);
    $('hpFill').style.width = me.hp + '%';
    $('hpFill').style.background = me.hp > 50 ? 'linear-gradient(90deg,#3ee07a,#b6ff5f)' : me.hp > 25 ? 'linear-gradient(90deg,#ffb020,#ffd23f)' : 'linear-gradient(90deg,#ff2d55,#ff6b6b)';
    var w = W[me.w];
    $('ammo').textContent = me.ammo[me.w] + ' / ' + w.mag;
    $('ammo').style.color = me.ammo[me.w] <= w.mag * 0.25 ? '#ff6b6b' : '#fff';
    $('wname').textContent = w.name + '  ⟳';
    $('kd').textContent = '⚔ ' + me.kills + '   ☠ ' + me.deaths;
    var tl = Math.max(0, matchTL), mm = Math.floor(tl / 60), ss = tl % 60;
    $('timer').textContent = mm + ':' + (ss < 10 ? '0' : '') + ss;
    $('reloadMsg').classList.toggle('hidden', me.reloadT <= 0);
    $('scope').classList.toggle('hidden', !(w.scope && me.adsT > 0.85 && !me.dead && !me.dancing));
    $('cross').style.display = (w.scope && me.adsT > 0.85) || (me.adsT > 0.5 && !w.scope) ? 'none' : 'block';
    var spr = currentSpread() * 900; $('cross').style.transform = 'translate(-50%,-50%) scale(' + Math.min(2.6, 0.8 + spr) + ')';
    $('bCrouch').classList.toggle('on', me.crouch || me.slideT > 0);
    $('bAim').classList.toggle('on', me.ads);
  }
  function feed(html, mine) {
    var d = document.createElement('div'); d.innerHTML = html; if (mine) d.className = 'me';
    $('feed').prepend(d);
    setTimeout(function () { d.remove(); }, 5000);
    while ($('feed').children.length > 5) $('feed').lastChild.remove();
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function announce(text) { var a = $('announce'); a.textContent = text; a.style.opacity = 1; announceT = 1.6; }
  function toast(text) { var a = $('toast'); a.textContent = text; a.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(function () { a.style.opacity = 0; }, 4500); }
  function showHit(head) { var h = $('hitmark'); h.classList.toggle('head', !!head); h.style.opacity = 1; hitT = 0.15; }
  function renderBoard() {
    var list = Object.values(players).sort(function (a, b) { return b.kills - a.kills || a.deaths - b.deaths; });
    $('boardBody').innerHTML = list.map(function (p, i) {
      return '<tr class="' + (p.id === myId ? 'me' : '') + '"><td>' + (i + 1) + '</td><td>' + esc(p.name) + (p.voice ? ' 🎤' : '') + '</td><td style="color:' + hexCss(C[p.char].ui) + '">' + C[p.char].name + '</td><td>' + p.kills + '</td><td>' + p.deaths + '</td></tr>';
    }).join('');
  }

  // ---------------- REDE ----------------
  function resetMeAt(p) {
    me.x = p.x; me.y = p.y; me.z = p.z; me.yaw = p.ry; me.pitch = 0; me.vx = me.vy = me.vz = 0;
    me.hp = 100; me.dead = false; me.crouch = false; me.slideT = 0; me.reloadT = 0;
    me.ammo = W.map(function (w) { return w.mag; });
    $('deathScreen').classList.add('hidden');
  }
  function onMsg(m) {
    switch (m.t) {
      case 'welcome':
        myId = m.id; matchTL = m.tl;
        loadMap(m.map);
        m.players.forEach(addPlayer);
        resetMeAt(players[myId]);
        break;
      case 'join': addPlayer(m.p); break;
      case 'leave': removePlayer(m.id); break;
      case 'snap':
        matchTL = m.tl;
        m.ps.forEach(function (a) {
          var v = players[a[0]]; if (!v) return;
          v.hp = a[7]; v.dead = !!a[8]; v.kills = a[9]; v.deaths = a[10];
          if (a[0] === myId) { me.hp = a[7]; me.kills = a[9]; me.deaths = a[10]; return; }
          v.tx = a[1]; v.ty = a[2]; v.tz = a[3]; v.tr = a[4]; v.rx = a[5]; v.a = a[6]; v.w = a[11] | 0; v.talk = a[12] | 0;
        });
        if (!$('board').classList.contains('hidden')) renderBoard();
        break;
      case 'shot':
        if (m.id === myId) return;
        var shooter = players[m.id];
        var a = new T.Vector3(m.o[0], m.o[1], m.o[2]);
        if (shooter && !shooter.dead) { shooter.ch.setWeapon(m.w | 0); shooter.ch.shoot(); shooter.ch.tipWorld(a); }
        var e = new T.Vector3(m.e[0], m.e[1], m.e[2]);
        tracer(a, e, 0xffb0d8);
        spark(e, 0xffd27a, 3);
        sfxShot(Math.min(0.6, 5 / (a.distanceTo(camera.position) + 3)), m.w | 0);
        break;
      case 'dmg':
        var tv = players[m.id];
        if (tv) tv.hp = m.hp;
        if (m.id === myId) {
          me.hp = m.hp; vignetteA = Math.min(1, vignetteA + 0.55);
          beep(140, 0.12, 0.25, 'sawtooth', 70);
          me.dancing = false;
        } else if (tv) tv.ch.flash();
        break;
      case 'kill':
        var killer = players[m.k], victim = players[m.v];
        var kc = killer ? hexCss(C[killer.char].ui) : '#fff', vc = victim ? hexCss(C[victim.char].ui) : '#fff';
        feed('<b style="color:' + kc + '">' + esc(m.kn) + '</b> ' + (m.head ? '🎯' : '🔫') + ' <b style="color:' + vc + '">' + esc(m.vn) + '</b>', m.k === myId || m.v === myId);
        if (victim) { victim.dead = true; victim.a = 4; }
        if (m.v === myId) {
          me.dead = true; me.dancing = false; me.ads = false; me.streak = 0; me.respawnAt = performance.now() + 3500;
          $('deathBy').textContent = 'por ' + m.kn; $('deathScreen').classList.remove('hidden');
          input.fire = false;
        }
        if (m.k === myId) {
          beep(880, 0.08, 0.2, 'square'); setTimeout(function () { beep(1320, 0.12, 0.2, 'square'); }, 70);
          me.streak = me.streakT > 0 ? me.streak + 1 : 1; me.streakT = 4;
          var names = ['', m.head ? 'HEADSHOT!' : 'ABATE!', 'DOUBLE KILL!', 'TRIPLE KILL!', 'MEGA KILL!', 'IMPARÁVEL!'];
          announce(names[Math.min(me.streak, 5)]);
        }
        break;
      case 'respawn':
        var rv = players[m.id];
        if (rv) { rv.dead = false; rv.hp = 100; rv.x = rv.tx = m.x; rv.y = rv.ty = m.y; rv.z = rv.tz = m.z; rv.ry = rv.tr = m.ry; rv.a = 0; }
        if (m.id === myId) resetMeAt(m);
        break;
      case 'end':
        ending = true; input.fire = false; me.ads = false;
        $('endTop').innerHTML = m.top.map(function (t, i) { return '<div class="pod p' + i + '"><span>' + ['🥇', '🥈', '🥉'][i] + '</span><b style="color:' + hexCss(C[t[2]].ui) + '">' + esc(t[0]) + '</b><i>' + t[1] + ' abates</i></div>'; }).join('');
        $('endNext').textContent = 'Próximo mapa: ' + m.nextName;
        $('endScreen').classList.remove('hidden');
        break;
      case 'map':
        ending = false; matchTL = m.tl;
        $('endScreen').classList.add('hidden');
        loadMap(m.map);
        m.players.forEach(function (p) {
          var v = players[p.id] || addPlayer(p);
          v.x = v.tx = p.x; v.y = v.ty = p.y; v.z = v.tz = p.z; v.ry = v.tr = p.ry; v.dead = false; v.hp = 100; v.kills = 0; v.deaths = 0;
          if (p.id === myId) resetMeAt(p);
        });
        announce(S.MAPS[m.map].name);
        break;
      case 'voice':
        if (players[m.id]) players[m.id].voice = m.on;
        break;
      case 'rtc':
        VOICE.onSignal(m.from, m.d);
        break;
    }
  }

  function startOnline() {
    var url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
    $('status').textContent = 'Conectando...';
    var ws;
    try { ws = new WebSocket(url); } catch (e) { $('status').textContent = 'Falha ao conectar.'; return; }
    var opened = false;
    ws.onopen = function () {
      opened = true; online = true;
      net = { send: function (m) { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }, close: function () { ws.onclose = null; ws.close(); } };
      VOICE.init({ send: net.send, myId: function () { return myId; } });
      ws.send(JSON.stringify({ t: 'hello', name: settings.name || 'Jogador', char: settings.char }));
      enterGame();
    };
    ws.onmessage = function (ev) { try { onMsg(JSON.parse(ev.data)); } catch (e) { console.error(e); } };
    ws.onclose = function () {
      if (!opened) $('status').textContent = 'Servidor não encontrado. Rode o servidor (veja LEIA-ME) e abra o endereço dele.';
      else { leaveGame(); $('status').textContent = 'Conexão com o servidor perdida.'; }
    };
  }
  function startBots() {
    var queue = [];
    online = false;
    room = new S.Room({
      send: function (id, m) { if (id === myId || myId === 0) queue.push(m); },
      broadcast: function (m) { queue.push(m); }
    }, { map: settings.map, rotate: true });
    var p = room.add(settings.name || 'Você', settings.char, false);
    myId = p.id;
    var used = {}; used[settings.char] = 1;
    for (var i = 0; i < 5; i++) {
      var c; do { c = Math.floor(Math.random() * 8); } while (used[c]);
      used[c] = 1;
      room.add(C[c].name + ' (BOT)', c, true);
    }
    queue.length = 0;
    room.welcome(myId);
    net = {
      send: function (m) { room.handle(myId, m); },
      close: function () { room = null; },
      pump: function () { var q = queue.splice(0); q.forEach(onMsg); }
    };
    net.pump();
    enterGame();
  }

  // ---------------- MENU / FLUXO ----------------
  var preview = null;
  function setPreview() {
    if (preview) { scene.remove(preview.root); preview.dispose(); }
    var d = C[settings.char];
    preview = new window.Character(d);
    preview.root.position.set(0, 1.22, 0);
    scene.add(preview.root);
    $('charName').textContent = d.name;
    $('charName').style.color = hexCss(d.ui);
    $('charTag').textContent = d.tag + ' • voz ' + d.voice.label;
    $('dots').innerHTML = C.map(function (_, i) { return '<i class="' + (i === settings.char ? 'on' : '') + '"></i>'; }).join('');
    localStorage.setItem('ns_char', settings.char);
    VOICE.setMode(settings.voice, d);
  }
  $('nameIn').value = settings.name;
  $('nameIn').addEventListener('input', function () { settings.name = this.value.trim(); localStorage.setItem('ns_name', settings.name); });
  $('sensIn').value = settings.sens; $('sensV').textContent = settings.sens.toFixed(1);
  $('sensIn').addEventListener('input', function () { settings.sens = +this.value; $('sensV').textContent = settings.sens.toFixed(1); localStorage.setItem('ns_sens', settings.sens); });
  $('mapIn').innerHTML = S.MAPS.map(function (m, i) { return '<option value="' + i + '">' + m.name + '</option>'; }).join('');
  $('mapIn').value = settings.map;
  $('mapIn').addEventListener('change', function () { settings.map = +this.value; localStorage.setItem('ns_map', settings.map); loadMap(settings.map); });
  $('voiceIn').value = settings.voice;
  $('voiceIn').addEventListener('change', function () { settings.voice = this.value; VOICE.setMode(settings.voice, C[settings.char]); });
  $('prevC').addEventListener('click', function () { settings.char = (settings.char + 7) % 8; setPreview(); beep(600, 0.05, 0.1); });
  $('nextC').addEventListener('click', function () { settings.char = (settings.char + 1) % 8; setPreview(); beep(700, 0.05, 0.1); });
  var canOnline = location.protocol === 'http:' || location.protocol === 'https:';
  if (!canOnline) { $('bOnline').disabled = true; $('status').textContent = 'Para jogar online, rode o servidor (veja LEIA-ME).'; }
  function goFull() {
    var el = document.documentElement;
    try {
      if (IS_TOUCH && !document.fullscreenElement && el.requestFullscreen) {
        el.requestFullscreen({ navigationUI: 'hide' }).then(function () {
          if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {});
        }).catch(function () {});
      }
    } catch (e) {}
  }
  $('bOnline').addEventListener('click', function () { initAudio(); goFull(); startOnline(); });
  $('bBots').addEventListener('click', function () { initAudio(); goFull(); startBots(); });

  function enterGame() {
    mode = 'game'; ending = false;
    if (preview) { scene.remove(preview.root); preview.dispose(); preview = null; }
    $('menu').classList.add('hidden'); $('hud').classList.remove('hidden');
    if (IS_TOUCH) $('touch').classList.remove('hidden');
    document.body.classList.add('playing');
    $('status').textContent = '';
    me.w = 0; me.reloadT = 0; me.kills = me.deaths = 0; me.dancing = false; me.ads = false; me.adsT = 0;
    buildViewModel(C[settings.char]);
    $('bMic').classList.toggle('hidden', !online);
    if (!IS_TOUCH) renderer.domElement.requestPointerLock && renderer.domElement.requestPointerLock();
  }
  function leaveGame() {
    if (net) { net.close(); net = null; }
    VOICE.stop(); $('bMic').classList.remove('on');
    room = null; myId = 0; mode = 'menu'; online = false;
    clearPlayers();
    $('menu').classList.remove('hidden'); $('hud').classList.add('hidden'); $('touch').classList.add('hidden');
    $('deathScreen').classList.add('hidden'); $('board').classList.add('hidden'); $('endScreen').classList.add('hidden');
    document.body.classList.remove('playing');
    if (document.pointerLockElement) document.exitPointerLock();
    camera.fov = 75; camera.updateProjectionMatrix();
    loadMap(settings.map);
    setPreview();
  }
  $('bMenu').addEventListener('pointerdown', function (e) { e.stopPropagation(); if (confirm('Sair da partida?')) leaveGame(); });
  $('bBoard').addEventListener('pointerdown', function (e) { e.stopPropagation(); $('board').classList.toggle('hidden'); renderBoard(); });
  $('bMic').addEventListener('pointerdown', function (e) { e.stopPropagation(); toggleMic(); });
  $('bDance').addEventListener('pointerdown', function (e) { e.stopPropagation(); toggleDance(); });
  $('ammoBox').addEventListener('pointerdown', function (e) { e.stopPropagation(); swap((me.w + 1) % W.length); });

  function toggleMic() {
    if (!online) return;
    VOICE.toggleMic().then(function (on) {
      $('bMic').classList.toggle('on', on);
      $('bMic').textContent = on ? '🎤' : '🔇';
      if (!on && VOICE.error) { toast(VOICE.error); VOICE.error = ''; }
      else if (on) toast(settings.voice === 'char' ? 'Microfone ligado: voz de ' + C[settings.char].name + ' (' + C[settings.char].voice.label + ')' : 'Microfone ligado: sua voz real');
    });
  }

  // ---------------- CONTROLES: TECLADO E MOUSE ----------------
  addEventListener('keydown', function (e) {
    if (mode !== 'game') return;
    if (e.repeat) return;
    input.keys[e.code] = true;
    if (e.code === 'Space') { input.jump = true; e.preventDefault(); }
    if (e.code === 'KeyR') reload();
    if (e.code === 'KeyQ') swap((me.w + 1) % W.length);
    if (e.code.indexOf('Digit') === 0) { var n = +e.code.slice(5) - 1; if (n >= 0 && n < W.length) swap(n); }
    if (e.code === 'KeyG') toggleDance();
    if (e.code === 'KeyV') toggleMic();
    if (e.code === 'KeyC' || e.code === 'ControlLeft') crouchPress();
    if (e.code === 'Tab') { e.preventDefault(); $('board').classList.remove('hidden'); renderBoard(); }
  });
  addEventListener('keyup', function (e) {
    input.keys[e.code] = false;
    if (e.code === 'Tab') $('board').classList.add('hidden');
  });
  renderer.domElement.addEventListener('mousedown', function (e) {
    if (mode !== 'game' || IS_TOUCH) return;
    if (!document.pointerLockElement) { renderer.domElement.requestPointerLock(); return; }
    if (e.button === 0) input.fire = true;
    if (e.button === 2) me.ads = true;
  });
  addEventListener('mouseup', function (e) { if (IS_TOUCH) return; if (e.button === 0) input.fire = false; if (e.button === 2) me.ads = false; });
  addEventListener('mousemove', function (e) {
    if (mode !== 'game' || !document.pointerLockElement) return;
    look(e.movementX * 0.0022, e.movementY * 0.0022);
  });
  function look(dx, dy) {
    var z = camera.fov / 75;
    me.yaw -= dx * settings.sens * z;
    me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch - dy * settings.sens * z));
  }

  // ---------------- CONTROLES DE TOQUE ----------------
  var stick = { id: null, ox: 0, oy: 0 }, looks = {};
  var R = 55;
  $('moveZone').addEventListener('pointerdown', function (e) {
    if (stick.id !== null) return;
    stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY;
    var b = $('stickBase'); b.classList.remove('hidden'); b.style.left = e.clientX + 'px'; b.style.top = e.clientY + 'px';
    $('stickKnob').style.transform = 'translate(0,0)';
    this.setPointerCapture(e.pointerId);
  });
  $('moveZone').addEventListener('pointermove', function (e) {
    if (e.pointerId !== stick.id) return;
    var dx = e.clientX - stick.ox, dy = e.clientY - stick.oy, l = Math.sqrt(dx * dx + dy * dy);
    if (l > R) { dx = dx / l * R; dy = dy / l * R; }
    input.mx = dx / R; input.my = dy / R;
    $('stickKnob').style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    $('stickBase').classList.toggle('run', input.my < -0.85);
  });
  function stickEnd(e) {
    if (e.pointerId !== stick.id) return;
    stick.id = null; input.mx = input.my = 0; $('stickBase').classList.add('hidden'); $('stickBase').classList.remove('run');
  }
  $('moveZone').addEventListener('pointerup', stickEnd);
  $('moveZone').addEventListener('pointercancel', stickEnd);

  function lookStart(e) { looks[e.pointerId] = { x: e.clientX, y: e.clientY }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) {} }
  function lookMove(e) {
    var l = looks[e.pointerId]; if (!l) return;
    look((e.clientX - l.x) * 0.0055, (e.clientY - l.y) * 0.0055);
    l.x = e.clientX; l.y = e.clientY;
  }
  function lookEnd(e) { delete looks[e.pointerId]; }
  ['lookZone', 'bFire', 'bFire2'].forEach(function (id) {
    var el = $(id);
    el.addEventListener('pointerdown', lookStart);
    el.addEventListener('pointermove', lookMove);
    el.addEventListener('pointerup', lookEnd);
    el.addEventListener('pointercancel', lookEnd);
  });
  var fireTouches = {};
  ['bFire', 'bFire2'].forEach(function (id) {
    var el = $(id);
    el.addEventListener('pointerdown', function (e) { fireTouches[e.pointerId] = 1; input.fire = true; el.classList.add('on'); });
    var up = function (e) { delete fireTouches[e.pointerId]; input.fire = Object.keys(fireTouches).length > 0; el.classList.remove('on'); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
  function tap(id, fn) { $(id).addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); fn(); var el = this; el.classList.add('press'); setTimeout(function () { el.classList.remove('press'); }, 120); }); }
  tap('bJump', function () { input.jump = true; });
  tap('bReload', function () { reload(); });
  tap('bSwap', function () { swap((me.w + 1) % W.length); });
  tap('bCrouch', function () { crouchPress(); });
  tap('bAim', function () { me.ads = !me.ads; });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ---------------- AÇÕES ----------------
  function reload() {
    var w = W[me.w];
    if (me.dead || me.reloadT > 0 || me.ammo[me.w] >= w.mag) return;
    me.reloadT = w.reload; click(1800, 0, 0.25); click(1200, w.reload * 0.45, 0.3); click(2600, w.reload * 0.85, 0.3);
  }
  function swap(i) {
    if (i === me.w || me.dead) return;
    me.w = i; me.reloadT = 0; me.swapT = 0.4; me.fireT = 0.35; me.ads = false; showWeapon(); click(2000, 0, 0.2); click(1400, 0.15, 0.2);
  }
  function toggleDance() { if (me.dead) return; me.dancing = !me.dancing; me.ads = false; }
  function speedXZ() { return Math.sqrt(me.vx * me.vx + me.vz * me.vz); }
  function crouchPress() {
    if (me.dead) return;
    me.dancing = false;
    if (me.slideT > 0) { me.slideT = 0; me.crouch = false; return; }
    if (!me.crouch && me.onGround && me.sprint && speedXZ() > 6.5) { // deslizar
      var sp = speedXZ();
      me.vx = me.vx / sp * 13; me.vz = me.vz / sp * 13; me.slideT = 0.8; me.crouch = true;
      click(500, 0, 0.3); return;
    }
    me.crouch = !me.crouch;
  }
  function currentSpread() {
    var w = W[me.w], moving = speedXZ() > 1;
    var s = w.spread * (moving ? 1.8 : 1) * (me.onGround ? 1 : 2.5) * (me.crouch ? 0.6 : 1);
    if (w.scope) s = me.adsT > 0.85 ? 0.0008 * (moving ? 6 : 1) : w.spread;
    else if (me.adsT > 0.5) s *= w.pellets > 1 ? 0.75 : 0.35;
    return s;
  }

  var _o = new T.Vector3(), _d = new T.Vector3(), _e = new T.Vector3(), _tip = new T.Vector3(), _dir = new T.Vector3();
  var vmKick = 0, flashT = 0, actionT = 0;
  function shoot() {
    var w = W[me.w];
    me.ammo[me.w]--; me.fireT = w.rate; me.dancing = false;
    camera.getWorldPosition(_o);
    camera.getWorldDirection(_dir);
    // ajuda de mira no celular (fraca)
    if (IS_TOUCH && !w.scope) {
      var bestAng = 0.04;
      for (var id in players) {
        var p = players[id]; if (+id === myId || p.dead) continue;
        var to = new T.Vector3(p.x - _o.x, p.y + (p.a >= 5 ? 0.7 : 1.1) - _o.y, p.z - _o.z), dist = to.length();
        var ang = to.normalize().angleTo(_dir);
        if (ang < bestAng && dist < 40 && S.rayMap([_o.x, _o.y, _o.z], [to.x, to.y, to.z], dist) >= dist - 0.2) { bestAng = ang; _dir.lerp(to, 0.6).normalize(); }
      }
    }
    var spread = currentSpread(), o = [_o.x, _o.y, _o.z];
    var hits = {}, lastEnd = null;
    for (var k = 0; k < w.pellets; k++) {
      _d.copy(_dir);
      _d.x += (Math.random() - 0.5) * spread * 2; _d.y += (Math.random() - 0.5) * spread * 2; _d.z += (Math.random() - 0.5) * spread * 2; _d.normalize();
      var d = [_d.x, _d.y, _d.z];
      var tMap = S.rayMap(o, d, 150), best = null, bestT = Infinity, bestHead = false;
      for (var id2 in players) {
        var q = players[id2]; if (+id2 === myId || q.dead) continue;
        var r = S.rayPlayer(o, d, q);
        if (r.t < bestT) { bestT = r.t; best = q; bestHead = r.head; }
      }
      var tEnd = tMap;
      if (best && bestT < tMap) {
        tEnd = bestT;
        var h = hits[best.id] || (hits[best.id] = { n: 0, head: false, v: best });
        h.n++; h.head = h.head || bestHead;
        _e.set(o[0] + d[0] * tEnd, o[1] + d[1] * tEnd, o[2] + d[2] * tEnd); spark(_e, 0xff3b5c, 4);
      } else {
        _e.set(o[0] + d[0] * tEnd, o[1] + d[1] * tEnd, o[2] + d[2] * tEnd); spark(_e, 0xffd27a, w.pellets > 1 ? 1 : 4);
      }
      vmWeapons[me.w].tip.getWorldPosition(_tip);
      if (!(w.scope && me.adsT > 0.85)) tracer(_tip, _e); else tracer(_o.clone().add(new T.Vector3(0, -0.05, 0)), _e);
      lastEnd = _e.clone();
    }
    var anyHead = false;
    for (var hid in hits) {
      var hh = hits[hid];
      net.send({ t: 'hit', id: hh.v.id, w: me.w, n: hh.n, head: hh.head });
      hh.v.ch.flash(); anyHead = anyHead || hh.head;
    }
    if (Object.keys(hits).length) { showHit(anyHead); beep(anyHead ? 1500 : 1100, 0.05, 0.15, 'square'); }
    vmWeapons[me.w].tip.getWorldPosition(_tip);
    net.send({ t: 'shot', o: [+_tip.x.toFixed(2), +_tip.y.toFixed(2), +_tip.z.toFixed(2)], e: [+lastEnd.x.toFixed(2), +lastEnd.y.toFixed(2), +lastEnd.z.toFixed(2)], w: me.w });
    sfxShot(0.55, me.w);
    vmKick = 1; actionT = me.w >= 2 ? 0.55 : 0.08;
    if (me.w === 0 || me.w === 1) ejectShell();
    else setTimeout(function () { if (mode === 'game') { ejectShell(); click(me.w === 2 ? 900 : 1600, 0, 0.35); click(me.w === 2 ? 700 : 2200, 0.12, 0.3); } }, 220);
    me.pitch = Math.min(1.45, me.pitch + w.kick * (me.crouch ? 0.6 : 1) * (me.adsT > 0.5 ? 0.7 : 1));
    me.yaw += (Math.random() - 0.5) * w.kick * 0.5;
    if (!(w.scope && me.adsT > 0.85)) { flash.visible = true; flash.rotation.z = Math.random() * 6; flash.scale.setScalar(me.w === 2 ? 1.6 : me.w === 1 ? 0.7 : 1); }
    flashT = 0.045;
    muzzleLight.position.copy(_tip); muzzleLight.intensity = 3;
    if (me.ammo[me.w] <= 0) setTimeout(reload, 250);
  }

  // ---------------- LOOP ----------------
  var clock = new T.Clock(), menuT = 0;
  function frame() {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, clock.getDelta());
    MAP_VIEW.update(dt, clock.elapsedTime);
    if (mode === 'menu') {
      menuT += dt;
      camera.fov = 75; camera.updateProjectionMatrix();
      var pz0 = S.mapIndex() === 0 ? 0 : 7, gy = S.groundAt(0, pz0, 5);
      camera.position.set(Math.sin(menuT * 0.25) * 0.8, gy + 1.13, pz0 + 3.2);
      camera.lookAt(0, gy + 0.93, pz0);
      if (preview) {
        preview.root.position.set(0, gy, pz0);
        preview.root.rotation.y = Math.PI + Math.sin(menuT * 0.4) * 0.5; preview.update(dt, { state: 3 });
      }
      vm.visible = false;
      renderer.render(scene, camera);
      return;
    }
    if (room) { room.tick(dt); net.pump(); }
    updateMe(dt);
    updateOthers(dt);
    updateFx(dt);
    updateCamera(dt);
    vignetteA = Math.max(me.hp < 30 && !me.dead ? 0.35 : 0, vignetteA - dt * 1.5);
    $('vignette').style.opacity = vignetteA;
    if (hitT > 0) { hitT -= dt; if (hitT <= 0) $('hitmark').style.opacity = 0; }
    if (announceT > 0) { announceT -= dt; if (announceT <= 0) $('announce').style.opacity = 0; }
    if (me.dead) $('deathT').textContent = 'Renascendo em ' + Math.max(0, Math.ceil((me.respawnAt - performance.now()) / 1000)) + '...';
    hud();
    renderer.render(scene, camera);
  }

  function updateMe(dt) {
    if (me.streakT > 0) me.streakT -= dt;
    var mx = input.mx, my = input.my, k = input.keys;
    if (k.KeyW || k.ArrowUp) my -= 1; if (k.KeyS || k.ArrowDown) my += 1;
    if (k.KeyA || k.ArrowLeft) mx -= 1; if (k.KeyD || k.ArrowRight) mx += 1;
    var l = Math.sqrt(mx * mx + my * my); if (l > 1) { mx /= l; my /= l; }
    if (me.dead || ending) { mx = my = 0; input.jump = false; }
    if (l > 0.15 && me.dancing) me.dancing = false;
    // correr: Shift no PC, joystick empurrado todo para frente no celular
    me.sprint = !me.crouch && !me.ads && my < -0.6 && (k.ShiftLeft || (IS_TOUCH && l > 0.9 && my < -0.85));
    var speed = me.sprint ? 9 : me.crouch ? 3.2 : 6.3;
    if (me.ads) speed *= 0.6;
    if (me.w === 1) speed *= 1.06; if (me.w === 3) speed *= 0.92;
    var sy = Math.sin(me.yaw), cy = Math.cos(me.yaw);
    var wx = (sy * my + cy * mx) * speed, wz = (cy * my - sy * mx) * speed;
    if (me.slideT > 0) {
      me.slideT -= dt;
      me.vx *= Math.pow(0.35, dt); me.vz *= Math.pow(0.35, dt);
      if (me.slideT <= 0) me.crouch = !me.sprint;
    } else {
      var acc = me.onGround ? 14 : 4;
      me.vx += (wx - me.vx) * Math.min(1, acc * dt);
      me.vz += (wz - me.vz) * Math.min(1, acc * dt);
    }
    if (input.jump && me.onGround && !me.dead) {
      me.vy = 8; me.dancing = false; me.crouch = false;
      if (me.slideT > 0) { me.slideT = 0; me.vy = 8.6; } // pulo saindo do deslize mantém a velocidade
    }
    input.jump = false;
    if (!me.dead) S.move(me, dt);
    if (me.y < -5) me.y = 5;
    var eyeT = me.slideT > 0 ? 0.85 : me.crouch ? 1.05 : S.EYE;
    me.eye += (eyeT - me.eye) * Math.min(1, dt * 12);
    // mira (zoom)
    me.adsT += ((me.ads && !me.dead && !me.dancing && me.reloadT <= 0 && !me.sprint ? 1 : 0) - me.adsT) * Math.min(1, dt * 12);
    var fovT = 75 + (W[me.w].zoom - 75) * me.adsT;
    if (Math.abs(camera.fov - fovT) > 0.05) { camera.fov = fovT; camera.updateProjectionMatrix(); }
    // armas
    var w = W[me.w];
    me.fireT -= dt; me.swapT = Math.max(0, me.swapT - dt); actionT = Math.max(0, actionT - dt);
    if (me.reloadT > 0) { me.reloadT -= dt; if (me.reloadT <= 0) me.ammo[me.w] = w.mag; }
    var canFire = !me.dead && !ending && me.fireT <= 0 && me.reloadT <= 0 && me.swapT <= 0 && me.slideT <= 0.6;
    if (input.fire && canFire && me.ammo[me.w] > 0) {
      if (me.sprint) me.sprint = false;
      shoot();
      if (!w.auto && !IS_TOUCH) input.fire = false;
    } else if (input.fire && me.ammo[me.w] <= 0 && me.reloadT <= 0) reload();
    // estado de animação para os outros
    var moving = speedXZ() > 0.8;
    var a = me.dancing ? 3 : me.slideT > 0 ? 7 : me.crouch ? (moving ? 6 : 5) : !me.onGround ? 2 : (moving ? 1 : 0);
    me.a = a;
    var talking = online && VOICE.isTalking();
    $('bMic').classList.toggle('talk', talking);
    sendT -= dt;
    if (sendT <= 0 && net && !me.dead) {
      sendT = 0.05;
      net.send({ t: 's', x: +me.x.toFixed(2), y: +me.y.toFixed(2), z: +me.z.toFixed(2), ry: +me.yaw.toFixed(3), rx: +me.pitch.toFixed(3), a: a, w: me.w, k: talking ? 1 : 0 });
    }
    var mine = players[myId];
    if (mine) {
      mine.x = me.x; mine.y = me.y; mine.z = me.z; mine.ry = me.yaw; mine.rx = me.pitch; mine.a = a;
      var third = me.dancing || me.dead;
      mine.ch.root.visible = third; mine.label.visible = false; mine.mic.visible = false;
      mine.ch.root.position.set(me.x, me.y, me.z); mine.ch.root.rotation.y = me.yaw;
      mine.ch.setWeapon(me.w);
      if (third) mine.ch.update(dt, { state: me.dead ? 4 : 3, rx: 0 });
    }
  }

  function updateOthers(dt) {
    for (var id in players) {
      if (+id === myId) continue;
      var v = players[id];
      var f = Math.min(1, dt * 14);
      var ox = v.x, oz = v.z;
      var dx = v.tx - v.x, dz = v.tz - v.z;
      if (dx * dx + dz * dz > 25) { v.x = v.tx; v.z = v.tz; v.y = v.ty; }
      v.x += dx * f; v.y += (v.ty - v.y) * f; v.z += dz * f;
      v.ry = S.lerpAngle(v.ry, v.tr, f);
      var vx = (v.x - ox) / dt, vz = (v.z - oz) / dt;
      v.spd = Math.sqrt(vx * vx + vz * vz);
      v.fwd = -(vx * Math.sin(v.ry) + vz * Math.cos(v.ry));
      v.ch.root.position.set(v.x, v.y, v.z);
      v.ch.root.rotation.y = v.ry;
      v.ch.setWeapon(v.w);
      v.ch.setTalking(!!v.talk && !v.dead);
      v.ch.update(dt, { state: v.dead ? 4 : v.a, rx: v.rx, fwd: v.fwd, speed: v.spd });
      v.label.visible = !v.dead;
      v.label.position.y = v.a === 7 ? 1.4 : (v.a === 5 || v.a === 6) ? 1.85 : 2.35;
      v.mic.visible = !!v.talk && !v.dead; v.mic.position.y = v.label.position.y + 0.35;
      if (online && !v.bot) VOICE.setVolume(v.id, Math.hypot(v.x - me.x, v.z - me.z), v.dead);
    }
  }

  var camPos = new T.Vector3(), swayX = 0, swayY = 0, lastYaw = 0, lastPitch = 0;
  function updateCamera(dt) {
    var third = me.dancing || me.dead;
    if (third) {
      vm.visible = false;
      var yaw = me.dead ? me.yaw + 0.6 : me.yaw + performance.now() * 0.0003;
      var dist = me.dead ? 4.5 : 3.4, h = me.dead ? 3 : 1.9;
      var tgt = new T.Vector3(me.x, me.y + (me.dead ? 0.4 : 1.2), me.z);
      var dir = [Math.sin(yaw), (h - 1.2) / dist, Math.cos(yaw)];
      var len = Math.sqrt(dir[0] * dir[0] + dir[1] * dir[1] + dir[2] * dir[2]);
      dir = [dir[0] / len, dir[1] / len, dir[2] / len];
      var t = Math.min(dist, S.rayMap([tgt.x, tgt.y, tgt.z], dir, dist) - 0.2);
      camPos.set(tgt.x + dir[0] * t, tgt.y + dir[1] * t, tgt.z + dir[2] * t);
      camera.position.lerp(camPos, Math.min(1, dt * 6));
      camera.lookAt(tgt);
      camera.rotation.z = 0;
      return;
    }
    var w = W[me.w];
    vm.visible = !(w.scope && me.adsT > 0.85);
    var sp = speedXZ();
    if (me.onGround && me.slideT <= 0) bobT += dt * sp * (me.sprint ? 1.9 : 1.6);
    var bobAmt = Math.min(1, sp / 6) * (1 - me.adsT * 0.85);
    var bob = Math.sin(bobT) * 0.03 * bobAmt;
    camera.position.set(me.x, me.y + me.eye + Math.abs(bob) * 0.5, me.z);
    camera.rotation.set(me.pitch, me.yaw, me.slideT > 0 ? 0.08 : 0);
    // balanço da arma ao virar a mira
    var dyaw = S.lerpAngle(lastYaw, me.yaw, 1) - lastYaw, dp = me.pitch - lastPitch; lastYaw = me.yaw; lastPitch = me.pitch;
    swayX += (Math.max(-0.04, Math.min(0.04, dyaw * 0.6)) - swayX) * Math.min(1, dt * 10);
    swayY += (Math.max(-0.04, Math.min(0.04, dp * 0.6)) - swayY) * Math.min(1, dt * 10);
    vmKick = Math.max(0, vmKick - dt * (me.w >= 2 ? 6 : 12));
    var pose = VM_POSE[me.w], A = me.adsT;
    var px = pose.hip[0] + (pose.ads[0] - pose.hip[0]) * A, py = pose.hip[1] + (pose.ads[1] * VMS - pose.hip[1]) * A, pz = pose.hip[2] + (pose.ads[2] * VMS - pose.hip[2]) * A;
    var rl = me.reloadT > 0 ? Math.sin((1 - me.reloadT / w.reload) * Math.PI) : 0;
    var sw = me.swapT > 0 ? me.swapT / 0.4 : 0;
    var run = me.sprint ? 1 : 0;
    vm.position.set(px + bob * 0.7 + swayX + run * -0.05, py + Math.abs(bob) * 0.4 - rl * 0.12 - sw * 0.35 + swayY - run * 0.04, pz + vmKick * (me.w >= 2 ? 0.08 : 0.035));
    vm.rotation.set(vmKick * (me.w >= 2 ? 0.25 : 0.06) + rl * 0.5 + run * -0.25, run * 0.7 + swayX * 2, rl * 0.6 + bob * 0.4 + run * 0.2);
    // animações das peças: carregador, bomba, ferrolho, ferrolho da pistola
    var parts = vmWeapons[me.w];
    if (parts.mag) {
      var mp = me.reloadT > 0 ? 1 - me.reloadT / w.reload : 0;
      var drop = mp > 0.15 && mp < 0.65 ? Math.min(1, (mp - 0.15) / 0.12) : mp >= 0.65 ? Math.max(0, 1 - (mp - 0.65) / 0.15) : 0;
      parts.mag.position.y = parts.mag.userData.home.y - drop * 0.3;
      parts.mag.visible = drop < 0.95;
    }
    if (parts.pump) { var pa = actionT > 0 ? Math.sin((1 - actionT / 0.55) * Math.PI) : 0; parts.pump.position.z = pa * 0.09; }
    if (parts.bolt) { var ba = actionT > 0 ? Math.sin((1 - actionT / 0.55) * Math.PI) : 0; parts.bolt.rotation.z = ba * 1.1; parts.bolt.position.z = 0.03 + Math.max(0, ba - 0.4) * 0.12; }
    if (parts.slide) parts.slide.position.z = actionT > 0 ? actionT / 0.08 * 0.03 : (me.ammo[1] === 0 ? 0.03 : 0);
    if (flashT > 0) { flashT -= dt; if (flashT <= 0) flash.visible = false; }
    muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * 60);
  }

  // ---------------- INÍCIO ----------------
  loadMap(settings.map);
  setPreview();
  frame();
})();
