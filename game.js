// game.js — NEON STRIKE: cliente do jogo (renderização, controles, rede, HUD, voz).
(function () {
  'use strict';
  var S = window.SHARED, T = THREE, C = S.CHARACTERS, W = S.WEAPONS, VOICE = window.VOICE;
  var $ = function (id) { return document.getElementById(id); };
  var IS_TOUCH = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  if (IS_TOUCH) document.body.classList.add('touch');

  // ---------------- RENDERIZAÇÃO ----------------
  var GFX = localStorage.getItem('ns_gfx') || (IS_TOUCH ? 'medio' : 'alto'); // baixo | medio | alto
  var POST = GFX !== 'baixo' && !!window.FX;
  var renderer = new T.WebGLRenderer({ antialias: !POST && (!IS_TOUCH || devicePixelRatio < 2), powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, GFX === 'alto' ? 2 : GFX === 'medio' ? 1.5 : 1));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = GFX === 'baixo' ? T.PCFShadowMap : T.PCFSoftShadowMap;
  document.body.prepend(renderer.domElement);

  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(75, innerWidth / innerHeight, 0.03, 900);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  addEventListener('resize', function () {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    if (composer) resizePost();
  });
  var hemi = new T.HemisphereLight(0xffffff, 0x444444, 0.8); scene.add(hemi);
  var sun = new T.DirectionalLight(0xffffff, 1);
  var SM = GFX === 'baixo' ? 1024 : 2048;
  sun.castShadow = true; sun.shadow.mapSize.set(SM, SM); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  var sc = sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.near = 1; sc.far = 160; sc.updateProjectionMatrix();
  scene.add(sun); scene.add(sun.target);
  var LIGHTS = { hemi: hemi, sun: sun, renderer: renderer, sunDir: new T.Vector3(0.5, 1, 0.3).normalize() };
  // sombra acompanha o jogador (mais nítida e cobre mapas longos)
  function followSun(px, pz) {
    var d = LIGHTS.sunDir;
    sun.target.position.set(px, 0, pz);
    sun.position.set(px + d.x * 80, d.y * 80, pz + d.z * 80);
  }

  // ---------- pós-processamento: oclusão de ambiente, brilho, cor de cinema, antisserrilhado ----------
  var composer = null, fxaaPass = null, gradePass = null, saoPass = null;
  var GradeShader = {
    uniforms: { tDiffuse: { value: null }, exposure: { value: 1.0 }, vig: { value: 0.28 }, sat: { value: 1.08 }, contrast: { value: 1.05 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'uniform sampler2D tDiffuse; uniform float exposure; uniform float vig; uniform float sat; uniform float contrast; varying vec2 vUv;',
      'vec3 aces(vec3 x){ x *= 0.6; return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }',
      'vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }',
      'void main(){ vec4 t = texture2D(tDiffuse, vUv); vec3 c = aces(t.rgb * exposure * 1.67);',
      ' float l = dot(c, vec3(0.2126,0.7152,0.0722)); c = mix(vec3(l), c, sat); c = (c - 0.5) * contrast + 0.5;',
      ' c = toSRGB(clamp(c, 0.0, 1.0));',
      ' vec2 d = vUv - 0.5; c *= 1.0 - vig * dot(d, d) * 2.2;',
      ' gl_FragColor = vec4(c, 1.0); }'
    ].join('\n')
  };
  function setupPost() {
    if (!POST) return;
    renderer.toneMapping = T.NoToneMapping; renderer.outputEncoding = T.LinearEncoding;
    var rt = new T.WebGLRenderTarget(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio(), { type: T.HalfFloatType });
    composer = new FX.EffectComposer(renderer, rt);
    composer.addPass(new FX.RenderPass(scene, camera));
    if (false && GFX === 'alto') { // SAO desligado: gerava manchas escuras em tetos grandes (Castelão)
      saoPass = new FX.SAOPass(scene, camera, false, true);
      saoPass.params.saoIntensity = 0.012; saoPass.params.saoScale = 6; saoPass.params.saoKernelRadius = 18; saoPass.params.saoBlurRadius = 6; saoPass.params.saoMinResolution = 0;
      composer.addPass(saoPass);
    }
    composer.addPass(new FX.UnrealBloomPass(new T.Vector2(innerWidth / 2, innerHeight / 2), 0.32, 0.5, 0.92));
    gradePass = new FX.ShaderPass(GradeShader); composer.addPass(gradePass);
    fxaaPass = new FX.ShaderPass(FX.FXAAShader); composer.addPass(fxaaPass);
    resizePost();
  }
  function resizePost() {
    var pr = renderer.getPixelRatio();
    composer.setSize(innerWidth, innerHeight);
    fxaaPass.material.uniforms.resolution.value.set(1 / (innerWidth * pr), 1 / (innerHeight * pr));
  }
  function draw() {
    var ex = (LIGHTS.exposure || 1) * (window.__expMul || 1);
    if (composer) { gradePass.uniforms.exposure.value = ex; composer.render(); } else { renderer.toneMappingExposure = ex * 1.05; renderer.render(scene, camera); }
  }

  // reflexos para o metal das armas
  (function () {
    var pm = new T.PMREMGenerator(renderer), es = new T.Scene();
    es.background = new T.Color(0x555566);
    var panel = function (c, x, y, z, s) { var m = new T.Mesh(new T.PlaneGeometry(s, s), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
    panel(0xffffff, 0, 10, 0, 12); panel(0xffe0c0, 10, 4, 4, 8); panel(0x9ab8ff, -10, 3, -4, 8); panel(0x222222, 0, -10, 0, 20);
    scene.environment = pm.fromScene(es, 0.04).texture;
  })();

  // ---------------- ÁUDIO (sons sintetizados realistas, com eco do ambiente) ----------------
  var AC = null, noiseBuf = null, master = null, reverb = null, revSend = null;
  function initAudio() {
    if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      var comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.2;
      master = AC.createGain(); master.gain.value = 0.7; master.connect(comp); comp.connect(AC.destination);
      noiseBuf = AC.createBuffer(1, AC.sampleRate * 1.0, AC.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // resposta de impulso sintética (eco de ambiente aberto)
      var len = AC.sampleRate * 1.6, ir = AC.createBuffer(2, len, AC.sampleRate);
      for (var c = 0; c < 2; c++) { var ch = ir.getChannelData(c); for (var j = 0; j < len; j++) { var t = j / AC.sampleRate; ch[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / len, 3.2) * (t < 0.012 ? 0.2 : 1) * (1 + 0.6 * Math.exp(-t * 18)); } }
      reverb = AC.createConvolver(); reverb.buffer = ir;
      revSend = AC.createGain(); revSend.gain.value = 0.32;
      revSend.connect(reverb); reverb.connect(master);
    } catch (e) { AC = null; }
  }
  function noise(t, dur, type, freq, q, vol, attack, decay, dest, freqEnd) {
    var src = AC.createBufferSource(); src.buffer = noiseBuf;
    var f = AC.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur); f.Q.value = q || 0.7;
    var g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (attack || 0.001)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest || master);
    src.start(t, Math.random() * 0.4); src.stop(t + dur + 0.05);
    return g;
  }
  function boom(t, f0, f1, dur, vol, dest) {
    var o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + 0.02);
  }
  // perfil de cada arma: estalo (crack), corpo, grave, cauda
  var GUN_SND = [
    { crack: 5200, body: 1300, bodyLen: 0.16, low: [120, 42, 0.22], vol: 1.0, tail: 1.0 },  // AK-47
    { crack: 6200, body: 1700, bodyLen: 0.12, low: [140, 50, 0.17], vol: 0.85, tail: 0.85 }, // M4
    { crack: 6800, body: 2200, bodyLen: 0.09, low: [170, 60, 0.12], vol: 0.7, tail: 0.6 },  // pistola
    { crack: 3800, body: 900, bodyLen: 0.32, low: [95, 32, 0.35], vol: 1.25, tail: 1.3 },   // escopeta
    { crack: 4600, body: 1000, bodyLen: 0.3, low: [80, 28, 0.45], vol: 1.4, tail: 1.6 },    // sniper
    { crack: 3000, body: 1600, bodyLen: 0.07, low: [160, 70, 0.08], vol: 0.55, tail: 0.4 },  // SMG com supressor
    { crack: 5600, body: 1100, bodyLen: 0.2, low: [100, 36, 0.3], vol: 1.2, tail: 1.2 }      // revólver
  ];
  function sfxShot(vol, w, far) {
    if (!AC || vol < 0.02) return;
    var s = GUN_SND[w] || GUN_SND[0], t = AC.currentTime + 0.001, v = vol * s.vol;
    var out = AC.createGain(); out.gain.value = 1;
    if (far) { var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800 + 6000 * (1 - far); out.connect(lp); lp.connect(master); var rs = AC.createGain(); rs.gain.value = 0.6 + far; lp.connect(rs); rs.connect(revSend); }
    else { out.connect(master); var rs2 = AC.createGain(); rs2.gain.value = s.tail * 0.8; out.connect(rs2); rs2.connect(revSend); }
    noise(t, 0.025, 'highpass', s.crack, 0.8, v * 1.1, 0.0005, 0.02, out);           // estalo supersônico
    noise(t, s.bodyLen, 'lowpass', s.body * 2.2, 0.9, v * 1.3, 0.001, 0, out, s.body * 0.35); // explosão do disparo
    noise(t + 0.004, s.bodyLen * 0.8, 'bandpass', s.body, 1.2, v * 0.7, 0.002, 0, out);
    boom(t, s.low[0], s.low[1], s.low[2], v * 1.1, out);                              // pressão / grave
    if (!far) noise(t + 0.03, 0.03, 'bandpass', 3200, 4, v * 0.12, 0.001, 0, out);    // mecanismo
  }
  function click(freq, delay, vol) { // sons mecânicos (recarregar, trocar arma)
    if (!AC) return;
    var t = AC.currentTime + (delay || 0);
    noise(t, 0.035, 'bandpass', freq || 2500, 5, vol || 0.25, 0.0008);
    noise(t + 0.012, 0.05, 'bandpass', (freq || 2500) * 0.45, 3, (vol || 0.25) * 0.6, 0.001);
  }
  function sfxHit(head) { if (!AC) return; var t = AC.currentTime; noise(t, 0.06, 'bandpass', head ? 2600 : 1500, 2, head ? 0.35 : 0.25, 0.001); boom(t, head ? 900 : 600, head ? 500 : 300, 0.05, 0.12); }
  function sfxKill() { if (!AC) return; var t = AC.currentTime; boom(t, 1250, 1240, 0.35, 0.12); boom(t + 0.07, 1870, 1860, 0.4, 0.09); }
  function sfxHurt() { if (!AC) return; var t = AC.currentTime; noise(t, 0.18, 'lowpass', 900, 1, 0.35, 0.002, 0, null, 200); boom(t, 90, 40, 0.2, 0.3); }
  function sfxUi(f) { if (!AC) return; var t = AC.currentTime; noise(t, 0.04, 'bandpass', f || 1800, 6, 0.2, 0.001); }
  function beep() {} // (sons antigos removidos)

  // ---------------- ESTADO ----------------
  var settings = {
    name: localStorage.getItem('ns_name') || '', char: +(localStorage.getItem('ns_char') || 0),
    sens: +(localStorage.getItem('ns_sens') || 1), map: +(localStorage.getItem('ns_map') || 0),
    voice: localStorage.getItem('ns_voice') || 'char',
    xhair: localStorage.getItem('ns_xhair') || 'ponto', xsize: +(localStorage.getItem('ns_xsize') || 1),
    mode: localStorage.getItem('ns_mode') === 'vida' ? 'vida' : 'um',
    skin: +(localStorage.getItem('ns_skin') || 0) % S.SKINS.length
  };
  try { settings.lo = S.cleanLo(JSON.parse(localStorage.getItem('ns_lo') || 'null')); } catch (e) { settings.lo = S.cleanLo(null); }
  var roomMode = 'um';
  function TYPE() { return W[me.w].type; }
  if (/[?&]dbg/.test(location.search)) { window.__dbg = function () { return me; }; window.__L = function () { return LIGHTS; }; window.__R = function () { return renderer; }; window.__V = function () { return { vehs: vehs, room: room, players: players, lock: lockV, lockT: lockT }; }; }
  var mode = 'menu';
  var net = null, room = null, myId = 0, online = false;
  var players = {};
  var me = {
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, onGround: true, yaw: 0, pitch: 0, hp: 100, dead: false,
    w: 0, ammo: W.map(function (w) { return w.mag; }), reloadT: 0, fireT: 0, dancing: false,
    kills: 0, deaths: 0, streak: 0, streakT: 0, swapT: 0, crouch: false, slideT: 0, sprint: false, eye: S.EYE, ads: false, adsT: 0, a: 0,
    gren: 2, slots: [0, 5, 2, 7, 8], knifeT: 0
  };
  var input = { mx: 0, my: 0, fire: false, keys: {}, jump: false };
  var sendT = 0, bobT = 0, matchTL = S.MATCH_TIME, ending = false;

  // ---------------- MAPA ----------------
  function loadMap(i) { MAP_VIEW.build(scene, LIGHTS, i); clearFx(); $('mapName').textContent = S.MAPS[S.mapIndex()].name + (mode === 'game' || net ? ' • ' + S.MODES[roomMode] : ''); }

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
    var ch = new window.Character(C[p.char] || C[0], p.skin | 0);
    var v = { id: p.id, name: p.name, char: p.char, bot: p.bot, ch: ch, x: p.x, y: p.y, z: p.z, ry: p.ry || 0, rx: 0, a: p.a || 0, w: p.w || 0, hp: p.hp, dead: p.dead, kills: p.kills || 0, deaths: p.deaths || 0, tx: p.x, ty: p.y, tz: p.z, tr: p.ry || 0, fwd: 0, spd: 0, talk: 0, voice: p.voice };
    ch.root.position.set(p.x, p.y, p.z);
    ch.setWeapon(v.w);
    v.label = nameSprite(p.name, C[p.char].ui); ch.root.add(v.label);
    v.mic = new T.Sprite(new T.SpriteMaterial({ map: micTex, transparent: true })); v.mic.scale.set(0.35, 0.35, 1); v.mic.position.y = 2.7; v.mic.visible = false; ch.root.add(v.mic);
    scene.add(ch.root);
    players[p.id] = v;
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
    { hip: [0.13, -0.15, -0.27], ads: [0, 0, -0.22], left: [0, -0.03, -0.38] },
    { hip: [0.13, -0.15, -0.27], ads: [0, 0, -0.2], left: [0, 0.0, -0.36] },
    { hip: [0.11, -0.115, -0.3], ads: [0, 0, -0.36], left: [-0.025, -0.06, 0.01] },
    { hip: [0.13, -0.15, -0.26], ads: [0, 0, -0.24], left: [0, -0.03, -0.37] },
    { hip: [0.13, -0.15, -0.26], ads: [0, 0, -0.18], left: [0, -0.045, -0.32] },
    { hip: [0.13, -0.15, -0.27], ads: [0, 0, -0.24], left: [0, -0.02, -0.3] },
    { hip: [0.11, -0.115, -0.3], ads: [0, 0, -0.36], left: [-0.025, -0.06, 0.01] },
    { hip: [0.13, -0.14, -0.3], ads: [0.13, -0.14, -0.3], left: [-0.35, -0.45, 0.25] },
    { hip: [0.12, -0.12, -0.28], ads: [0.12, -0.12, -0.28], left: [-0.35, -0.45, 0.25] },
    null, null, null,
    { hip: [0.16, -0.12, -0.1], ads: [0.0, 0, -0.06], left: [0, -0.035, -0.25] },
    { hip: [0.16, -0.12, -0.1], ads: [0.0, 0, -0.06], left: [0, -0.035, -0.25] }
  ];
  function limb(mat, a, b, thick, parent) { // caixa entre dois pontos
    var A = new T.Vector3().fromArray(a), Bv = new T.Vector3().fromArray(b), len = A.distanceTo(Bv);
    var m = new T.Mesh(new T.BoxGeometry(thick, thick, len), mat);
    m.position.copy(A).add(Bv).multiplyScalar(0.5); m.lookAt(Bv); parent.add(m); return m;
  }
  // ---------- braços em 1ª pessoa: luva tática e manga de tecido ----------
  var armCache = {};
  function fabricTex(base) {
    var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
    var col = new T.Color(base); g.fillStyle = '#' + col.getHexString(); g.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 40; i++) { g.fillStyle = 'rgba(0,0,0,' + (0.06 + Math.random() * 0.1) + ')'; g.beginPath(); g.ellipse(Math.random() * 128, Math.random() * 128, 6 + Math.random() * 16, 4 + Math.random() * 10, Math.random() * 3, 0, 6.3); g.fill(); }
    for (var y = 0; y < 128; y += 2) { g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(0, y, 128, 1); }
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 3); t.encoding = T.sRGBEncoding; return t;
  }
  function armMats(def) {
    var skn = S.SKINS[settings.skin] || S.SKINS[0], topC = skn.top === null ? def.hood : skn.top;
    var key = def.id + '_' + settings.skin;
    if (armCache[key]) return armCache[key];
    var glove = new T.MeshStandardMaterial({ color: 0x24221f, roughness: 0.75, metalness: 0.05 });
    var knuckle = new T.MeshStandardMaterial({ color: 0x141414, roughness: 0.5 });
    var sleeve = new T.MeshStandardMaterial({ map: fabricTex(new T.Color(topC || 0x556b4a).lerp(new T.Color(0x4a4a40), skn.top === null ? 0.45 : 0.15).getHex()), roughness: 0.95 });
    var cuff = new T.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.9 });
    return (armCache[key] = { glove: glove, knuckle: knuckle, sleeve: sleeve, cuff: cuff });
  }
  var FING = new T.TorusGeometry(0.019, 0.0085, 8, 14, Math.PI * 1.35), CAPS = new T.CapsuleGeometry(0.009, 0.03, 4, 8);
  function gripHand(A, right) { // mão fechada num cabo vertical (eixo y)
    var g = new T.Group();
    for (var k = 0; k < 4; k++) { var f = new T.Mesh(FING, A.glove); f.rotation.set(Math.PI / 2, 0, -0.6); f.position.y = -k * 0.019; f.scale.setScalar(1 - k * 0.06); g.add(f); }
    var palm = new T.Mesh(new T.BoxGeometry(0.05, 0.085, 0.03), A.glove); palm.position.set(right ? 0.012 : -0.012, -0.03, 0.026); g.add(palm);
    var kn = new T.Mesh(new T.BoxGeometry(0.052, 0.07, 0.008), A.knuckle); kn.position.set(right ? 0.03 : -0.03, -0.03, 0.006); kn.rotation.y = Math.PI / 2; g.add(kn);
    var th = new T.Mesh(CAPS, A.glove); th.position.set(right ? -0.022 : 0.022, 0.006, 0.0); th.rotation.set(0.2, 0, right ? -1.2 : 1.2); g.add(th);
    var cf = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.025, 12), A.cuff); cf.position.set(right ? 0.01 : -0.01, -0.085, 0.035); cf.rotation.x = 0.5; g.add(cf);
    return g;
  }
  function guardHand(A, r) { // mão segurando o guarda-mão (eixo z)
    var g = new T.Group(), fg = new T.TorusGeometry(r, 0.0085, 8, 14, Math.PI * 1.1);
    for (var k = 0; k < 4; k++) { var f = new T.Mesh(fg, A.glove); f.rotation.set(0, 0, -0.3); f.position.z = (k - 1.5) * 0.019; g.add(f); }
    var palm = new T.Mesh(new T.BoxGeometry(0.03, 0.03, 0.085), A.glove); palm.position.set(-r * 0.6, -r - 0.008, 0.0); palm.rotation.z = 0.5; g.add(palm);
    var th = new T.Mesh(CAPS, A.glove); th.position.set(r * 0.9, -r * 0.2, 0.01); th.rotation.x = Math.PI / 2; g.add(th);
    return g;
  }
  function arm(A, a, b, parent) {
    var va = new T.Vector3().fromArray(a), vb = new T.Vector3().fromArray(b), len = va.distanceTo(vb);
    var m = new T.Mesh(new T.CylinderGeometry(0.036, 0.05, len, 14, 1, true), A.sleeve);
    m.position.copy(va).add(vb).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vb.clone().sub(va).normalize()); parent.add(m);
    var cuff = new T.Mesh(new T.CylinderGeometry(0.038, 0.038, 0.035, 14), A.cuff); cuff.position.copy(va).lerp(vb, 0.04); cuff.quaternion.copy(m.quaternion); parent.add(cuff);
    return m;
  }
  function buildViewModel(def) {
    while (vm.children.length) vm.remove(vm.children[0]);
    vmWeapons = [];
    for (var i = 0; i < VM_POSE.length; i++) {
      if (!VM_POSE[i]) { vmWeapons.push(null); continue; }
      var parts = WEAPON_MODELS.build(i, true, i === S.KNIFE ? settings.lo.k : i === S.GREN ? settings.lo.g : 0);
      parts.group.visible = false;
      var A = armMats(def), L = VM_POSE[i].left, ty = W[i].type;
      // mão direita fechada na empunhadura (dedos enrolados) + manga
      var rh = gripHand(A, true); rh.position.set(0.0, -0.035, 0.012); rh.rotation.x = ty === 'knife' || ty === 'grenade' ? 0 : -0.42; parts.group.add(rh);
      arm(A, [0.012, -0.1, 0.06], [0.12, -0.28, 0.42], parts.group);
      if (ty !== 'knife' && ty !== 'grenade') {
        var lh = ty === 'pistol' ? gripHand(A, false) : guardHand(A, ty === 'pump' ? 0.03 : 0.036);
        if (ty === 'pistol') { lh.position.set(-0.012, -0.06, 0.02); lh.rotation.set(-0.42, 0.25, 0); }
        else lh.position.set(L[0], L[1] - 0.005, L[2]);
        parts.group.add(lh);
        arm(A, [L[0] - 0.03, L[1] - 0.05, L[2] + 0.05], [-0.24, -0.3, L[2] + 0.48], parts.group);
      }
      parts.fade = [];
      parts.group.traverse(function (o) {
        o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
        if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.userData.baseOp = o.material.opacity; parts.fade.push(o.material); }
      });
      vm.add(parts.group);
      vmWeapons.push(parts);
    }
    showWeapon();
  }
  function showWeapon() {
    vmWeapons.forEach(function (p, i) { if (p) p.group.visible = i === me.w; });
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
    s.life = 0.9; s.m.visible = true; s.m.scale.setScalar(TYPE() === 'pump' ? 2.2 : TYPE() === 'bolt' ? 1.6 : 1);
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
    var isK = w.type === 'knife', isG = w.type === 'grenade';
    $('ammo').textContent = isK ? '∞' : isG ? '💣 ' + me.gren : me.ammo[me.w] + ' / ' + w.mag;
    $('ammo').style.color = isG ? (me.gren ? '#fff' : '#ff6b6b') : !isK && me.ammo[me.w] <= w.mag * 0.25 ? '#ff6b6b' : '#fff';
    $('wname').textContent = (isK ? S.KNIVES[settings.lo.k] : isG ? 'GRANADA ' + S.GRENADES[settings.lo.g].name : w.name) + '  ⟳';
    $('grenN').textContent = me.gren; $('bGren').style.opacity = me.gren > 0 ? 1 : 0.35;
    $('hpBox').style.display = roomMode === 'vida' ? '' : 'none';
    $('kd').textContent = '⚔ ' + me.kills + '   ☠ ' + me.deaths;
    var tl = Math.max(0, matchTL), mm = Math.floor(tl / 60), ss = tl % 60;
    $('timer').textContent = mm + ':' + (ss < 10 ? '0' : '') + ss;
    $('reloadMsg').classList.toggle('hidden', me.reloadT <= 0 || !!me.veh);
    $('scope').classList.toggle('hidden', !(w.scope && me.adsT > 0.85 && !me.dead && !me.dancing));
    $('cross').style.display = (w.scope && me.adsT > 0.85) || (me.adsT > 0.6 && !w.scope) ? 'none' : 'block';
    $('cross').style.setProperty('--gap', Math.min(14, currentSpread() * 260) + 'px');
    $('cross').classList.toggle('enemy', !!aimTarget);
    $('adsDot').style.opacity = (!w.scope && me.adsT > 0.6 && !me.dead) ? Math.min(1, (me.adsT - 0.6) * 3) : 0;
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
  // avisos de combo animados
  var COMBO = [null, ['ABATE', '#ffffff'], ['ABATE DUPLO', '#3ee07a'], ['ABATE TRIPLO', '#2fa8ff'], ['QUÁDRUPLO', '#b36bff'], ['MASSACRE', '#ff7a1a'], ['LENDÁRIO', '#ffd23f']];
  function showCombo(title, color, tag, pips) {
    var c = $('combo');
    c.style.setProperty('--tier', color);
    c.innerHTML = '<div class="badge stencil">' + esc(title) + '<div class="shine"></div></div>' + (tag ? '<div class="tag">' + esc(tag) + '</div>' : '') +
      (pips ? '<div class="pips">' + new Array(pips + 1).join('<i></i>') + '</div>' : '');
    c.classList.remove('show'); void c.offsetWidth; c.classList.add('show');
  }
  function announce(text) { showCombo(text, '#e9e6da', '', 0); }
  function sfxCombo(tier) {
    if (!AC) return;
    var t = AC.currentTime, base = [0, 523, 587, 659, 784, 880, 1047][Math.min(tier, 6)];
    noise(t, 0.35, 'bandpass', 900, 0.7, 0.12, 0.08, 0, null, 3000); // whoosh
    for (var i = 0; i < Math.min(tier, 4); i++) { boom(t + 0.05 + i * 0.07, base * (1 + i * 0.25), base * (1 + i * 0.25) * 0.995, 0.45, 0.08); boom(t + 0.05 + i * 0.07, base * 2 * (1 + i * 0.25), base * 2 * (1 + i * 0.25), 0.25, 0.03); }
  }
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
    me.gren = S.GREN_PER_LIFE; me.w = me.slots[0];
    if (vmWeapons.length) showWeapon();
    $('deathScreen').classList.add('hidden');
  }
  function onMsg(m) {
    switch (m.t) {
      case 'welcome':
        myId = m.id; matchTL = m.tl; roomMode = m.mode || 'um';
        loadMap(m.map);
        m.players.forEach(addPlayer);
        resetMeAt(players[myId]);
        initVehicles(m.veh && m.veh.length ? m.veh : vehsFromMap(m.map));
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
        if (m.vs) m.vs.forEach(function (a) { var vv = vehs[a[0]]; if (!vv) return; if (a[6] !== vv.driver && a[6] !== myId && vv.driver !== myId) vv.driver = a[6]; if (vv.driver === myId && me.veh === vv) return; vv.tx = a[1]; vv.ty = a[2]; vv.tz = a[3]; vv.tr = a[4]; vv.trx = a[5]; });
        if (!$('board').classList.contains('hidden')) renderBoard();
        break;
      case 'veh': vehMsg(m); break;
      case 'vhp': if (vehs[m.id]) { var vh = vehs[m.id]; if (m.hp < (vh.hp === undefined ? S.HELI_HP : vh.hp) && vh.driver === myId) { vignetteA = Math.min(0.6, vignetteA + 0.15); shake = Math.min(0.6, shake + 0.15); } vh.hp = m.hp; } break;
      case 'missile': missileFx(m); break;
      case 'rocket': rocketFx(m); break;
      case 'shot':
        if (m.id === myId) return;
        var shooter = players[m.id];
        var a = new T.Vector3(m.o[0], m.o[1], m.o[2]);
        if (shooter && !shooter.dead) { if (!shooter.inVeh) { shooter.ch.setWeapon(m.w | 0); shooter.ch.shoot(); shooter.ch.tipWorld(a); } shooter.firedAt = performance.now(); }
        var e = new T.Vector3(m.e[0], m.e[1], m.e[2]);
        tracer(a, e, 0xffb0d8);
        spark(e, 0xffd27a, 3);
        var dd = a.distanceTo(camera.position); sfxShot(Math.min(0.75, 7 / (dd + 4)), m.w | 0, Math.min(1, dd / 45));
        break;
      case 'dmg':
        var tv = players[m.id];
        if (tv) tv.hp = m.hp;
        if (m.id === myId) {
          me.hp = m.hp; vignetteA = Math.min(1, vignetteA + 0.55);
          sfxHurt();
          me.dancing = false;
        } else if (tv) tv.ch.flash();
        break;
      case 'kill':
        var killer = players[m.k], victim = players[m.v];
        var kc = killer ? hexCss(C[killer.char].ui) : '#fff', vc = victim ? hexCss(C[victim.char].ui) : '#fff';
        feed('<b style="color:' + kc + '">' + esc(m.kn) + '</b> ' + (m.w === -1 ? '💣' : m.w === S.KNIFE ? '🔪' : m.head ? '🎯' : '🔫') + ' <b style="color:' + vc + '">' + esc(m.vn) + '</b>', m.k === myId || m.v === myId);
        if (victim) { victim.dead = true; victim.a = 4; }
        if (m.v === myId) {
          me.dead = true; me.dancing = false; me.ads = false; me.streak = 0; me.respawnAt = performance.now() + 3500;
          $('deathBy').textContent = 'por ' + m.kn; $('deathScreen').classList.remove('hidden');
          input.fire = false;
        }
        if (m.k === myId) {
          sfxKill();
          me.streak = me.streakT > 0 ? me.streak + 1 : 1; me.streakT = 4;
          var tier = Math.min(me.streak, 6), cb = COMBO[tier];
          showCombo(cb[0], cb[1], m.head ? '🎯 TIRO NA CABEÇA' : (me.streak > 1 ? 'SEQUÊNCIA x' + me.streak : ''), me.streak);
          sfxCombo(tier);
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
        initVehicles(vehsFromMap(m.map));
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
      case 'chat':
        showChat(m.id, m.name, m.text);
        break;
      case 'gren':
        if (m.id === myId) me.gren = m.left;
        throwFx(m);
        break;
      case 'boom':
        boomFx(m);
        break;
    }
  }

  var lobbyWs = null, lobbyRooms = [], lobbyTab = 'all', waitRoom = -1;
  function openLobby(retry) {
    if (!retry) openLobby.tries = 0;
    $('lobby').classList.remove('hidden'); $('menu').classList.add('hidden');
    if (!retry) { $('lobbyStatus').textContent = 'Conectando ao servidor...'; $('roomList').innerHTML = ''; }
    if (lobbyWs && lobbyWs.readyState <= 1) { lobbyWs.send(JSON.stringify({ t: 'lobby' })); return; }
    var url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
    var ws;
    try { ws = new WebSocket(url); } catch (e) { $('lobbyStatus').textContent = 'Falha ao conectar.'; return; }
    lobbyWs = ws; ws.binaryType = 'arraybuffer';
    var opened = false;
    ws.onopen = function () {
      opened = true; openLobby.tries = 0; $('lobbyStatus').textContent = 'Conectado.';
      ws.send(JSON.stringify({ t: 'lobby' }));
      net = { send: function (m) { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }, close: function () { ws.onclose = null; ws.close(); if (lobbyWs === ws) lobbyWs = null; } };
      net.sendBin = function (b) { if (ws.readyState === 1 && ws.bufferedAmount < 64000) ws.send(b); };
      VOICE.init({ send: net.send, sendBin: net.sendBin });
    };
    ws.onmessage = function (ev) {
      if (typeof ev.data !== 'string') { var u = new Uint8Array(ev.data); if (u[0] === 1 && u.length > 3) { var from = (u[1] << 8) | u[2]; VOICE.onAudio(from, u.subarray(3)); if (players[from]) players[from].heardT = 0.4; } return; }
      var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === 'rooms') { lobbyRooms = m.rooms; renderRooms(); renderWait(); return; }
      try { onMsg(m); } catch (e) { console.error(e); }
    };
    ws.onclose = function () {
      lobbyWs = null;
      if (mode === 'game' && online) { leaveGame(); $('status').textContent = 'Conexão com o servidor perdida.'; return; }
      net = null;
      if (location.protocol === 'file:') { $('lobbyStatus').textContent = 'O jogo foi aberto direto do arquivo. Para jogar online, abra o endereço do servidor (o link do Render, ou http://localhost:3000 com o INICIAR-SERVIDOR.bat rodando).'; return; }
      openLobby.tries = (openLobby.tries || 0) + 1;
      if (!opened && openLobby.tries <= 6 && !$('lobby').classList.contains('hidden')) {
        $('lobbyStatus').textContent = 'Acordando o servidor... tentativa ' + openLobby.tries + ' de 6 (no plano grátis pode levar até 1 minuto)';
        setTimeout(function () { if (!$('lobby').classList.contains('hidden')) openLobby(true); }, 8000);
        return;
      }
      $('lobbyStatus').textContent = opened ? 'Conexão perdida. Toque em VOLTAR e tente de novo.' : 'Servidor não encontrado. Confira se abriu o endereço do servidor (link do Render) e se todos os arquivos foram enviados ao GitHub.';
    };
  }
  function closeLobby() {
    $('lobby').classList.add('hidden'); $('wait').classList.add('hidden'); $('menu').classList.remove('hidden');
    if (mode !== 'game' && net) { net.close(); net = null; }
  }
  var MAP_COLORS = ['#c45cff', '#ffb020', '#ff7a1a', '#3ee07a', '#e0503a', '#9aa4b0', '#d8b070'];
  function renderRooms() {
    $('lobbyStatus').textContent = 'Escolha uma sala. Cada mapa tem a sua sala de espera, nos dois modos.';
    var list = lobbyRooms.filter(function (r) { return lobbyTab === 'all' || r.mode === lobbyTab; });
    $('roomList').innerHTML = list.map(function (r) {
      var humans = r.players.filter(function (p) { return !p[2]; });
      var who = humans.length ? humans.map(function (p) { return '<span style="color:' + hexCss(C[p[1]].ui) + '">' + esc(p[0]) + '</span>'; }).join(', ') : '<i style="opacity:.6">Sala vazia: entre e chame os amigos!</i>';
      return '<button class="room" data-i="' + r.i + '" style="--rc:' + MAP_COLORS[r.map % MAP_COLORS.length] + '"><span class="mode ' + r.mode + '">' + esc(r.modeName) + '</span><b class="stencil">' + esc(r.mapName) + '</b>' +
        '<span class="cnt">👤 ' + humans.length + ' jogador' + (humans.length === 1 ? '' : 'es') + (r.players.length > humans.length ? ' + ' + (r.players.length - humans.length) + ' bots' : '') + '</span>' +
        '<span class="who">' + who + '</span><span class="live">' + (humans.length ? '⏱ ' + Math.floor(r.tl / 60) + ':' + ('0' + r.tl % 60).slice(-2) + ' restando' : 'Aguardando jogadores') + '</span></button>';
    }).join('');
    Array.prototype.forEach.call($('roomList').querySelectorAll('.room'), function (b) { b.addEventListener('click', function () { sfxUi(1500); openWait(+b.dataset.i); }); });
  }
  ['all', 'um', 'vida'].forEach(function (t) {
    var id = { all: 'tabAll', um: 'tabUm', vida: 'tabVida' }[t];
    $(id).addEventListener('click', function () { lobbyTab = t; ['tabAll', 'tabUm', 'tabVida'].forEach(function (x) { $(x).classList.toggle('on', x === id); }); renderRooms(); });
  });
  function openWait(i) {
    waitRoom = i; $('lobby').classList.add('hidden'); $('wait').classList.remove('hidden');
    renderLoadout($('loWait')); renderWait();
    var r = lobbyRooms[i]; if (r) { setTrainPreviewMap(r.map); }
  }
  function renderWait() {
    if (waitRoom < 0 || $('wait').classList.contains('hidden')) return;
    var r = lobbyRooms.filter(function (x) { return x.i === waitRoom; })[0]; if (!r) return;
    $('waitTitle').innerHTML = esc(r.mapName) + ' <span>• ' + esc(r.modeName) + '</span>';
    var humans = r.players.filter(function (p) { return !p[2]; });
    $('waitPlayers').innerHTML = (humans.length ? humans.map(function (p) { return '<div><b style="color:' + hexCss(C[p[1]].ui) + '">' + esc(p[0]) + '</b><i>' + C[p[1]].name + ' • ' + p[3] + ' abates</i></div>'; }).join('') : '<div><i>Ninguém ainda. Você será o primeiro!</i></div>') +
      (r.players.length > humans.length ? '<div><i>+ ' + (r.players.length - humans.length) + ' bots completando a sala</i></div>' : '');
    $('waitInfo').textContent = r.mode === 'vida' ? 'Barra de vida: precisa de vários tiros, a vida não volta sozinha' : '1 tiro: qualquer acerto elimina';
  }
  function setTrainPreviewMap(i) { if (mode !== 'game') loadMap(i); }
  $('bLobbyBack').addEventListener('click', function () { sfxUi(1200); closeLobby(); });
  $('bWaitBack').addEventListener('click', function () { sfxUi(1200); $('wait').classList.add('hidden'); $('lobby').classList.remove('hidden'); waitRoom = -1; loadMap(settings.map); });
  $('bJoinRoom').addEventListener('click', function () {
    if (!net || !lobbyWs || lobbyWs.readyState !== 1) { $('wait').classList.add('hidden'); openLobby(); return; }
    initAudio(); VOICE.unlock(); goFull();
    online = true;
    net.send({ t: 'hello', room: waitRoom, name: settings.name || 'Jogador', char: settings.char, lo: settings.lo, skin: settings.skin });
    $('wait').classList.add('hidden');
    enterGame();
  });
  // ---------- equipamento ----------
  function renderLoadout(el) {
    var lo = settings.lo;
    function sec(title, key, items) {
      return '<div class="sec"><label>' + title + '</label><div class="chips">' + items.map(function (it) {
        return '<button class="chip2 stencil' + (lo[key] === it.v ? ' on' : '') + '" data-k="' + key + '" data-v="' + it.v + '">' + esc(it.n) + (it.d ? '<small>' + esc(it.d) + '</small>' : '') + '</button>';
      }).join('') + '</div></div>';
    }
    var desc = { 0: 'Fuzil potente', 1: 'Fuzil preciso, mira holográfica', 5: 'Metralhadora, rajada rápida', 3: 'Devastadora de perto', 4: 'Luneta, longo alcance', 2: 'Rápida e leve', 6: 'Lenta e muito forte' };
    el.innerHTML = sec('LONGA DISTÂNCIA', 'p', S.LONGS.map(function (i) { return { v: i, n: W[i].name, d: desc[i] }; })) +
      sec('MÉDIA / CURTA DISTÂNCIA', 'm', S.MIDS.map(function (i) { return { v: i, n: W[i].name, d: desc[i] }; })) +
      sec('PISTOLA', 's', S.SECONDARIES.map(function (i) { return { v: i, n: W[i].name, d: desc[i] }; })) +
      sec('LANÇADOR', 'b', S.LAUNCHERS.map(function (i) { return { v: i, n: W[i].name, d: i === S.BAZ_AT ? 'Destrói carros e tanques' : 'Trava e derruba helicópteros' }; })) +
      sec('FACA', 'k', S.KNIVES.map(function (n, i) { return { v: i, n: n, d: ['Equilibrada', 'Lâmina curva', 'Golpe pesado'][i] }; })) +
      sec('GRANADA (' + S.GREN_PER_LIFE + ' por vida)', 'g', S.GRENADES.map(function (g, i) { return { v: i, n: g.name, d: g.desc }; }));
    Array.prototype.forEach.call(el.querySelectorAll('.chip2'), function (b) {
      b.addEventListener('click', function () {
        settings.lo[b.dataset.k] = +b.dataset.v; settings.lo = S.cleanLo(settings.lo);
        localStorage.setItem('ns_lo', JSON.stringify(settings.lo)); sfxUi(1600); renderLoadout(el);
      });
    });
  }
  $('bLoadout').addEventListener('click', function () { renderLoadout($('loMenu')); $('loadout').classList.remove('hidden'); });
  $('bCloseLo').addEventListener('click', function () { $('loadout').classList.add('hidden'); });
  function setTrainMode(m) { settings.mode = m; localStorage.setItem('ns_mode', m); $('modeLabel').textContent = S.MODES[m]; }
  setTrainMode(settings.mode);
  $('bModeNext').addEventListener('click', function () { setTrainMode(settings.mode === 'um' ? 'vida' : 'um'); sfxUi(1500); });

  function startBots() {
    var queue = [];
    online = false;
    room = new S.Room({
      send: function (id, m) { if (id === myId || myId === 0) queue.push(m); },
      broadcast: function (m) { queue.push(m); }
    }, { map: settings.map, rotate: true, mode: settings.mode });
    roomMode = settings.mode;
    var p = room.add(settings.name || 'Você', settings.char, false, settings.lo, settings.skin);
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
    preview = new window.Character(d, settings.skin);
    $('skinName').textContent = 'SKIN: ' + S.SKINS[settings.skin].name;
    localStorage.setItem('ns_skin', settings.skin);
    if (!$('chars').classList.contains('hidden')) renderChars();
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
  function setTrainMap(i) { settings.map = i; $('mapIn').value = i; localStorage.setItem('ns_map', i); $('mapLabel').textContent = S.MAPS[i].name; if (mode !== 'game') loadMap(i); }
  $('mapIn').addEventListener('change', function () { setTrainMap(+this.value); });
  $('bMapNext').addEventListener('click', function () { setTrainMap((settings.map + 1) % S.MAPS.length); sfxUi(1500); });
  $('mapLabel').textContent = S.MAPS[settings.map].name;
  function applyCross() {
    ['cross'].forEach(function (id) { var el = $(id); el.className = settings.xhair; el.style.transform = 'translate(-50%,-50%) scale(' + settings.xsize + ')'; });
    var pv = $('xprev'); pv.innerHTML = $('cross').outerHTML.replace('id="cross"', 'id="crossPrev"');
    var cp = $('crossPrev'); cp.className = settings.xhair; cp.style.transform = 'translate(-50%,-50%) scale(' + settings.xsize + ')';
    $('xsizeV').textContent = settings.xsize.toFixed(1);
  }
  $('xhairIn').value = settings.xhair; $('xsizeIn').value = settings.xsize;
  $('xhairIn').addEventListener('change', function () { settings.xhair = this.value; localStorage.setItem('ns_xhair', settings.xhair); applyCross(); });
  $('xsizeIn').addEventListener('input', function () { settings.xsize = +this.value; localStorage.setItem('ns_xsize', settings.xsize); applyCross(); });
  $('gfxIn').value = GFX;
  $('gfxIn').addEventListener('change', function () { localStorage.setItem('ns_gfx', this.value); if (mode !== 'game') location.reload(); else toast('A qualidade nova vale quando o jogo reiniciar.'); });
  $('voiceIn').value = settings.voice;
  $('voiceIn').addEventListener('change', function () { settings.voice = this.value; VOICE.setMode(settings.voice, C[settings.char]); });
  $('prevS').addEventListener('click', function () { settings.skin = (settings.skin + S.SKINS.length - 1) % S.SKINS.length; setPreview(); sfxUi(1300); });
  $('nextS').addEventListener('click', function () { settings.skin = (settings.skin + 1) % S.SKINS.length; setPreview(); sfxUi(1600); });
  function renderChars() {
    $('charGrid').innerHTML = C.map(function (c, i) {
      return '<button class="ccard' + (i === settings.char ? ' on' : '') + '" data-c="' + i + '" style="--cc:' + hexCss(c.ui) + '"><b>' + esc(c.name) + '</b><span>' + esc(c.tag) + '</span></button>';
    }).join('');
    $('skinGrid').innerHTML = S.SKINS.map(function (k, i) {
      var sw = [k.top === null ? C[settings.char].hood : k.top, k.pants, k.vest || k.top2 || 0x333333].map(function (c) { return '<i style="background:' + hexCss(c === null ? C[settings.char].hood2 : c) + '"></i>'; }).join('');
      return '<button class="scard' + (i === settings.skin ? ' on' : '') + '" data-s="' + i + '"><div class="sw">' + sw + '</div><b>' + esc(k.name) + '</b><span>' + esc(k.desc) + '</span></button>';
    }).join('');
  }
  $('charGrid').addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (!b) return; settings.char = +b.dataset.c; setPreview(); renderChars(); sfxUi(1500); });
  $('skinGrid').addEventListener('click', function (e) { var b = e.target.closest('[data-s]'); if (!b) return; settings.skin = +b.dataset.s; setPreview(); renderChars(); sfxUi(1700); });
  $('bChars').addEventListener('click', function () { $('chars').classList.remove('hidden'); renderChars(); });
  $('bCloseChars').addEventListener('click', function () { $('chars').classList.add('hidden'); });
  $('prevC').addEventListener('click', function () { settings.char = (settings.char + 7) % 8; setPreview(); sfxUi(1400); });
  $('nextC').addEventListener('click', function () { settings.char = (settings.char + 1) % 8; setPreview(); sfxUi(1700); });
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
  $('bOnline').addEventListener('click', function () { initAudio(); VOICE.unlock(); sfxUi(1500); openLobby(); });
  $('bBots').addEventListener('click', function () { initAudio(); goFull(); startBots(); });

  function enterGame() {
    mode = 'game'; ending = false;
    if (preview) { scene.remove(preview.root); preview.dispose(); preview = null; }
    $('menu').classList.add('hidden'); $('hud').classList.remove('hidden');
    if (IS_TOUCH) $('touch').classList.remove('hidden');
    document.body.classList.add('playing');
    $('status').textContent = '';
    me.slots = [settings.lo.p, settings.lo.m, settings.lo.s, settings.lo.b, S.KNIFE, S.GREN]; me.w = me.slots[0]; me.gren = S.GREN_PER_LIFE;
    me.reloadT = 0; me.kills = me.deaths = 0; me.dancing = false; me.ads = false; me.adsT = 0;
    $('mapName').textContent = S.MAPS[S.mapIndex()].name + ' • ' + S.MODES[roomMode];
    buildViewModel(C[settings.char]);
    $('bMic').classList.toggle('hidden', !online);
    if (!IS_TOUCH) renderer.domElement.requestPointerLock && renderer.domElement.requestPointerLock();
  }
  function leaveGame() {
    if (net) { net.close(); net = null; }
    VOICE.stop(); $('bMic').classList.remove('on');
    room = null; myId = 0; mode = 'menu'; online = false; lobbyWs = null; waitRoom = -1; roomMode = 'um';
    $('flashWhite').style.opacity = 0;
    clearPlayers(); clearVehicles();
    $('menu').classList.remove('hidden'); $('hud').classList.add('hidden'); $('touch').classList.add('hidden');
    $('deathScreen').classList.add('hidden'); $('board').classList.add('hidden'); $('endScreen').classList.add('hidden');
    document.body.classList.remove('playing');
    if (document.pointerLockElement) document.exitPointerLock();
    camera.fov = 75; camera.updateProjectionMatrix();
    loadMap(settings.map);
    setPreview();
  }
  // ---------- pausa / telas ----------
  function openPause() { if (mode !== 'game') return; $('pause').classList.remove('hidden'); input.fire = false; if (document.pointerLockElement) document.exitPointerLock(); }
  function closePause() { $('pause').classList.add('hidden'); if (!IS_TOUCH && mode === 'game') renderer.domElement.requestPointerLock(); }
  $('bMenu').addEventListener('pointerdown', function (e) { e.stopPropagation(); openPause(); });
  $('bResume').addEventListener('click', closePause);
  $('bPauseSet').addEventListener('click', function () { $('pause').classList.add('hidden'); openSettings(); });
  $('bToServer').addEventListener('click', function () { $('pause').classList.add('hidden'); leaveGame(); openLobby(); });
  $('bLeaveMap').addEventListener('click', function () { $('pause').classList.add('hidden'); leaveGame(); });
  $('bGoHome').addEventListener('click', function () { $('pause').classList.add('hidden'); leaveGame(); showHome(); });
  $('bExitGame').addEventListener('click', function () { $('pause').classList.add('hidden'); leaveGame(); exitGame(); });
  function showHome() { mode = 'home'; $('menu').classList.add('hidden'); $('home').classList.remove('hidden'); document.body.classList.add('home'); }
  function exitGame() {
    if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    try { window.close(); } catch (e) {}
    $('bye').classList.remove('hidden');
  }
  $('home').addEventListener('click', function () { initAudio(); $('home').classList.add('hidden'); document.body.classList.remove('home'); $('menu').classList.remove('hidden'); mode = 'menu'; sfxUi(1200); });
  $('bHomeMenu').addEventListener('click', showHome);
  $('bExitMenu').addEventListener('click', exitGame);
  $('bByeBack').addEventListener('click', function () { $('bye').classList.add('hidden'); });
  var settingsFromGame = false;
  function openSettings() { settingsFromGame = mode === 'game'; applyCross(); $('settings').classList.remove('hidden'); }
  $('bSettings').addEventListener('click', openSettings);
  $('bCloseSet').addEventListener('click', function () { $('settings').classList.add('hidden'); if (settingsFromGame) closePause(); });

  // ---------- chat de texto ----------
  function sendChat(text) {
    text = String(text || '').trim(); if (!text || !net) return;
    net.send({ t: 'chat', text: text.slice(0, 80) });
    $('chatIn').value = ''; $('chatPanel').classList.add('hidden');
  }
  $('bChat').addEventListener('pointerdown', function (e) { e.stopPropagation(); $('chatPanel').classList.toggle('hidden'); if (!$('chatPanel').classList.contains('hidden') && !IS_TOUCH) { if (document.pointerLockElement) document.exitPointerLock(); setTimeout(function () { $('chatIn').focus(); }, 50); } });
  Array.prototype.forEach.call(document.querySelectorAll('#chatPanel .quick button'), function (b) { b.addEventListener('click', function () { sendChat(b.textContent); }); });
  $('chatSend').addEventListener('click', function () { sendChat($('chatIn').value); });
  $('chatIn').addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') { sendChat(this.value); if (!IS_TOUCH) renderer.domElement.requestPointerLock(); } if (e.key === 'Escape') $('chatPanel').classList.add('hidden'); });
  function bubbleSprite(text) {
    var c = document.createElement('canvas'), g = c.getContext('2d');
    g.font = '700 30px Segoe UI, sans-serif';
    var w = Math.min(500, g.measureText(text).width + 40); c.width = w; c.height = 64;
    g.font = '700 30px Segoe UI, sans-serif';
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.moveTo(14, 4); g.lineTo(w - 14, 4); g.quadraticCurveTo(w - 2, 4, w - 2, 18); g.lineTo(w - 2, 40); g.quadraticCurveTo(w - 2, 54, w - 14, 54); g.lineTo(w / 2 + 8, 54); g.lineTo(w / 2, 63); g.lineTo(w / 2 - 8, 54); g.lineTo(14, 54); g.quadraticCurveTo(2, 54, 2, 40); g.lineTo(2, 18); g.quadraticCurveTo(2, 4, 14, 4); g.fill();
    g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 30);
    var sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthTest: false }));
    sp.scale.set(w / 64 * 0.4, 0.4, 1); sp.renderOrder = 20;
    return sp;
  }
  function showChat(id, name, text) {
    var p = players[id];
    var d = document.createElement('div');
    d.innerHTML = '<b style="color:' + (p ? hexCss(C[p.char].ui) : '#fff') + '">' + esc(name) + ':</b> ' + esc(text);
    $('chatLog').appendChild(d);
    setTimeout(function () { d.remove(); }, 9000);
    while ($('chatLog').children.length > 6) $('chatLog').firstChild.remove();
    if (p && id !== myId) {
      if (p.bubble) p.ch.root.remove(p.bubble);
      p.bubble = bubbleSprite(text.slice(0, 40)); p.bubble.position.y = 2.6; p.ch.root.add(p.bubble); p.bubbleT = 4;
    }
    sfxUi(2200);
  }

  // ---------- editor de botões ----------
  var BTN_IDS = ['bFire', 'bFire2', 'bJump', 'bCrouch', 'bAim', 'bReload', 'bSwap', 'bGren', 'bUse'];
  function defaultLayout() {
    var w = innerWidth, h = innerHeight, L = {};
    var R = function (id, r, b, s) { L[id] = { x: (w - r) / w, y: (h - b) / h, s: s }; };
    R('bJump', 70, 72, 76); R('bFire', 180, 86, 96); R('bCrouch', 66, 172, 60); R('bAim', 162, 196, 58); R('bReload', 276, 50, 50); R('bSwap', 272, 118, 50); R('bGren', 262, 200, 62); R('bUse', 70, 262, 62);
    L.bFire2 = { x: 70 / w, y: 0.42, s: 64 };
    return L;
  }
  var layout = null;
  try { layout = JSON.parse(localStorage.getItem('ns_layout') || 'null'); } catch (e) { layout = null; }
  if (!layout) layout = defaultLayout();
  (function () { var d = defaultLayout(); BTN_IDS.forEach(function (id) { if (!layout[id]) layout[id] = d[id]; }); })();
  function applyLayout() {
    BTN_IDS.forEach(function (id) {
      var el = $(id), L = layout[id] || defaultLayout()[id];
      el.style.left = (L.x * 100) + '%'; el.style.top = (L.y * 100) + '%'; el.style.right = 'auto'; el.style.bottom = 'auto';
      el.style.width = el.style.height = L.s + 'px';
    });
  }
  applyLayout();
  var editing = false, editSel = null, editDrag = null, editPrev = null;
  function startEdit() {
    editing = true; editPrev = { menu: !$('menu').classList.contains('hidden'), hud: !$('hud').classList.contains('hidden') };
    $('settings').classList.add('hidden'); $('menu').classList.add('hidden'); $('hud').classList.add('hidden');
    $('touch').classList.remove('hidden'); $('touch').classList.add('editing'); $('editBar').classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
    selectBtn('bFire');
  }
  function endEdit(save) {
    editing = false;
    if (save) localStorage.setItem('ns_layout', JSON.stringify(layout));
    $('touch').classList.remove('editing'); $('editBar').classList.add('hidden');
    BTN_IDS.forEach(function (id) { $(id).classList.remove('sel'); });
    if (editPrev.menu) { $('menu').classList.remove('hidden'); $('touch').classList.add('hidden'); }
    if (editPrev.hud) { $('hud').classList.remove('hidden'); if (!IS_TOUCH) $('touch').classList.add('hidden'); }
    if (!editPrev.menu && !editPrev.hud) $('touch').classList.add('hidden');
    $('settings').classList.remove('hidden');
  }
  function selectBtn(id) { editSel = id; BTN_IDS.forEach(function (b) { $(b).classList.toggle('sel', b === id); }); $('editSize').value = layout[id].s; }
  $('bEditBtns').addEventListener('click', startEdit);
  $('bEditSave').addEventListener('click', function () { endEdit(true); toast('Botões salvos!'); });
  $('bEditReset').addEventListener('click', function () { layout = defaultLayout(); applyLayout(); selectBtn(editSel || 'bFire'); });
  $('editSize').addEventListener('input', function () { if (editSel) { layout[editSel].s = +this.value; applyLayout(); } });
  window.addEventListener('pointerdown', function (e) {
    if (!editing) return;
    var t = e.target.closest ? e.target.closest('.tbtn') : null;
    if (!t || BTN_IDS.indexOf(t.id) < 0) return;
    e.stopPropagation(); e.preventDefault();
    selectBtn(t.id); editDrag = { id: t.id, pid: e.pointerId };
  }, true);
  window.addEventListener('pointermove', function (e) {
    if (!editing || !editDrag || e.pointerId !== editDrag.pid) return;
    e.stopPropagation();
    var L = layout[editDrag.id];
    L.x = Math.max(0.03, Math.min(0.97, e.clientX / innerWidth)); L.y = Math.max(0.12, Math.min(0.97, e.clientY / innerHeight));
    applyLayout();
  }, true);
  window.addEventListener('pointerup', function (e) { if (editing && editDrag && e.pointerId === editDrag.pid) { e.stopPropagation(); editDrag = null; } }, true);
  $('bBoard').addEventListener('pointerdown', function (e) { e.stopPropagation(); $('board').classList.toggle('hidden'); renderBoard(); });
  $('bMic').addEventListener('pointerdown', function (e) { e.stopPropagation(); toggleMic(); });
  $('bDance').addEventListener('pointerdown', function (e) { e.stopPropagation(); toggleDance(); });
  $('ammoBox').addEventListener('pointerdown', function (e) { e.stopPropagation(); nextSlot(); });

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
    if (mode !== 'game' || document.activeElement === $('chatIn')) return;
    if (e.repeat) return;
    input.keys[e.code] = true;
    if (e.code === 'Space') { input.jump = true; e.preventDefault(); }
    if (e.code === 'KeyR') reload();
    if (e.code === 'KeyE') useVehicle();
    if (e.code === 'KeyQ') { if (me.veh && me.veh.type === 'heli') switchHeliCam(); else nextSlot(); }
    if (e.code === 'KeyF') throwGrenade();
    if (e.code.indexOf('Digit') === 0) { var n = +e.code.slice(5) - 1; if (n >= 0 && n < me.slots.length) swap(me.slots[n]); }
    if (e.code === 'KeyG') toggleDance();
    if (e.code === 'Escape') { if ($('pause').classList.contains('hidden')) openPause(); else closePause(); }
    if (e.code === 'Enter') { $('chatPanel').classList.remove('hidden'); if (document.pointerLockElement) document.exitPointerLock(); setTimeout(function () { $('chatIn').focus(); }, 30); }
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
    if (e.button === 2) { if (me.veh) fireMissile(); else me.ads = !me.ads; }
  });
  addEventListener('mouseup', function (e) { if (IS_TOUCH) return; if (e.button === 0) input.fire = false; });
  addEventListener('mousemove', function (e) {
    if (mode !== 'game' || !document.pointerLockElement) return;
    look(e.movementX * 0.0022, e.movementY * 0.0022);
  });
  var lastMouseLook = 0;
  function look(dx, dy) {
    var z = camera.fov / 75; if (!IS_TOUCH) lastMouseLook = performance.now();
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
    var k = aimTarget ? 0.0034 : 0.0055; // mira "gruda" um pouco no inimigo
    look((e.clientX - l.x) * k, (e.clientY - l.y) * k);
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
  tap('bSwap', function () { if (me.veh && me.veh.type === 'heli') switchHeliCam(); else nextSlot(); });
  tap('bCrouch', function () { crouchPress(); });
  tap('bAim', function () { if (TYPE() !== 'knife' && TYPE() !== 'grenade') me.ads = !me.ads; });
  tap('bGren', function () { throwGrenade(); });
  tap('bUse', function () { useVehicle(); });
  ['bJump', 'bCrouch'].forEach(function (id) {
    var key = id === 'bJump' ? 'up' : 'down';
    $(id).addEventListener('pointerdown', function () { hold[key] = true; });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { $(id).addEventListener(ev, function () { hold[key] = false; }); });
  });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ---------------- MINIMAPA (radar transparente) ----------------
  var mmT = 0, mmCtx = $('minimap').getContext('2d');
  function drawMinimap(dt) {
    mmT -= dt; if (mmT > 0) return; mmT = 0.08;
    var g = mmCtx, R = 120, sc = 120 / 30; // 30 m de raio
    g.clearRect(0, 0, 240, 240);
    g.save();
    g.beginPath(); g.arc(R, R, R - 2, 0, 6.2832); g.closePath(); g.clip();
    g.fillStyle = 'rgba(10,14,10,0.38)'; g.fillRect(0, 0, 240, 240);
    g.translate(R, R); g.rotate(me.yaw); // o jogador sempre olhando para cima
    g.fillStyle = 'rgba(255,255,255,0.22)';
    for (var i = 0; i < S.BOXES.length; i++) {
      var b = S.BOXES[i]; if (b.max[1] < 0.8 || b.min[1] > me.y + 2.5) continue;
      var x0 = (b.min[0] - me.x) * sc, z0 = (b.min[2] - me.z) * sc, w = (b.max[0] - b.min[0]) * sc, h = (b.max[2] - b.min[2]) * sc;
      if (x0 > R * 1.5 || z0 > R * 1.5 || x0 + w < -R * 1.5 || z0 + h < -R * 1.5) continue;
      g.fillRect(x0, z0, w, h);
    }
    var now = performance.now(), eye = [me.x, me.y + 1.5, me.z];
    for (var id in players) {
      var v = players[id]; if (+id === myId || v.dead) continue;
      var dx = v.x - me.x, dz = v.z - me.z, d = Math.sqrt(dx * dx + dz * dz);
      var seen = (v.firedAt && now - v.firedAt < 3000) || d < 6;
      if (!seen && d < 45) { var dy = (v.y + 1.2) - eye[1], dl = Math.sqrt(d * d + dy * dy) || 1; seen = S.rayMap(eye, [dx / dl, dy / dl, dz / dl], dl) >= dl - 0.3; }
      if (!seen) continue;
      var px = Math.max(-R + 6, Math.min(R - 6, dx * sc)), pz = Math.max(-R + 6, Math.min(R - 6, dz * sc));
      g.fillStyle = hexCss(C[v.char].ui); g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 2;
      g.beginPath(); g.arc(px, pz, 6, 0, 6.2832); g.fill(); g.stroke();
    }
    g.restore();
    // eu no centro, com o cone de visão
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(R, R); g.arc(R, R, 46, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(R, R, 6, 0, 6.2832); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(R, R, R - 2, 0, 6.2832); g.stroke();
  }

  // ---------------- AÇÕES ----------------
  function nextSlot() { var i = me.slots.indexOf(me.w); swap(me.slots[(i + 1) % me.slots.length]); }
  function prevSlot() { var i = me.slots.indexOf(me.w); swap(me.slots[(i + me.slots.length - 1) % me.slots.length]); }
  // PC: rodinha do mouse troca de arma
  var wheelT = 0;
  addEventListener('wheel', function (e) {
    if (mode !== 'game' || IS_TOUCH && !document.pointerLockElement) return;
    var now = performance.now(); if (now - wheelT < 120) return; wheelT = now;
    if (e.deltaY > 0) nextSlot(); else if (e.deltaY < 0) prevSlot();
  }, { passive: true });
  function reload() {
    var w = W[me.w];
    if (w.type === 'knife') return;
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
    if (me.veh) return;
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
    var hits = {}, vhits = {}, lastEnd = null;
    for (var k = 0; k < w.pellets; k++) {
      _d.copy(_dir);
      _d.x += (Math.random() - 0.5) * spread * 2; _d.y += (Math.random() - 0.5) * spread * 2; _d.z += (Math.random() - 0.5) * spread * 2; _d.normalize();
      var d = [_d.x, _d.y, _d.z];
      var tMap = S.rayMap(o, d, 150), best = null, bestT = Infinity, bestHead = false;
      for (var id2 in players) {
        var q = players[id2]; if (+id2 === myId || q.dead || armoredOf(q.id)) continue;
        var r = S.rayPlayer(o, d, q);
        if (r.t < bestT) { bestT = r.t; best = q; bestHead = r.head; }
      }
      var tEnd = tMap;
      var vr = vehRay(o, d, Math.min(tMap, bestT));
      if (vr) {
        tEnd = vr.t;
        var vhh = vhits[vr.v.id] || (vhits[vr.v.id] = { n: 0, v: vr.v }); vhh.n++;
        _e.set(o[0] + d[0] * tEnd, o[1] + d[1] * tEnd, o[2] + d[2] * tEnd); spark(_e, 0xffe0a0, 5);
      } else if (best && bestT < tMap) {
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
    var anyV = sendVehHits(vhits, me.w);
    if (Object.keys(hits).length) { showHit(anyHead); sfxHit(anyHead); } else if (anyV) { showHit(false); if (AC) click(3200, 0, 0.25); }
    vmWeapons[me.w].tip.getWorldPosition(_tip);
    net.send({ t: 'shot', o: [+_tip.x.toFixed(2), +_tip.y.toFixed(2), +_tip.z.toFixed(2)], e: [+lastEnd.x.toFixed(2), +lastEnd.y.toFixed(2), +lastEnd.z.toFixed(2)], w: me.w });
    sfxShot(0.75, me.w);
    var ty = TYPE(), heavy = ty === 'pump' || ty === 'bolt';
    vmKick = 1; actionT = heavy ? 0.55 : 0.08;
    if (!heavy) ejectShell();
    else setTimeout(function () { if (mode === 'game') { ejectShell(); click(ty === 'pump' ? 900 : 1600, 0, 0.35); click(ty === 'pump' ? 700 : 2200, 0.12, 0.3); } }, 220);
    me.pitch = Math.min(1.45, me.pitch + w.kick * (me.crouch ? 0.6 : 1) * (me.adsT > 0.5 ? 0.7 : 1));
    me.yaw += (Math.random() - 0.5) * w.kick * 0.5;
    if (!(w.scope && me.adsT > 0.85)) { flash.visible = true; flash.rotation.z = Math.random() * 6; flash.scale.setScalar(TYPE() === 'pump' ? 1.6 : TYPE() === 'pistol' ? 0.7 : 1); }
    flashT = 0.045;
    muzzleLight.position.copy(_tip); muzzleLight.intensity = 3;
    if (me.ammo[me.w] <= 0) setTimeout(reload, 250);
  }

  function melee() {
    var w = W[me.w];
    me.fireT = w.rate; me.knifeT = 0.32; me.dancing = false;
    if (AC) { var t = AC.currentTime; noise(t, 0.16, 'bandpass', 2400, 1.2, 0.25, 0.01, 0, null, 900); }
    camera.getWorldPosition(_o); camera.getWorldDirection(_dir);
    var best = null, bd = w.range + 0.4;
    for (var id in players) {
      var q = players[id]; if (+id === myId || q.dead) continue;
      var to = new T.Vector3(q.x - _o.x, q.y + 1.0 - _o.y, q.z - _o.z), d = Math.sqrt(to.x * to.x + to.z * to.z);
      if (d > bd) continue;
      if (to.normalize().angleTo(_dir) > 0.75) continue;
      best = q; bd = d;
    }
    if (best) {
      net.send({ t: 'hit', id: best.id, w: S.KNIFE, n: 1, head: false });
      best.ch.flash(); showHit(false); sfxHit(false);
      if (AC) boom(AC.currentTime, 160, 60, 0.12, 0.35);
    }
  }
  function throwGrenade() {
    if (me.veh) { fireMissile(); return; }
    if (me.dead || ending || !net || mode !== 'game') return;
    if (me.gren <= 0) { toast('Sem granadas. Elas voltam quando você renasce.'); return; }
    camera.getWorldPosition(_o); camera.getWorldDirection(_dir);
    var o = [_o.x + _dir.x * 0.4, _o.y + _dir.y * 0.4 - 0.1, _o.z + _dir.z * 0.4];
    var v = [_dir.x * 15 + me.vx * 0.5, _dir.y * 15 + 3.5, _dir.z * 15 + me.vz * 0.5];
    me.gren--;
    net.send({ t: 'gren', o: o.map(function (c) { return +c.toFixed(2); }), v: v.map(function (c) { return +c.toFixed(2); }) });
    click(2600, 0, 0.3); click(1500, 0.08, 0.25);
    me.swapT = 0.35;
  }
  // ---------- efeitos de granada ----------
  var fx = [];
  var softTex = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  })();
  function clearFx() { (fx || []).forEach(function (f) { if (f.obj) scene.remove(f.obj); }); fx = []; }
  function throwFx(m) {
    var mesh = WEAPON_MODELS.grenade(m.g); mesh.scale.setScalar(1.4); scene.add(mesh);
    fx.push({ kind: 'nade', obj: mesh, path: S.simGrenade(m.o, m.v).path, t: 0 });
    var th = players[m.id]; if (th && m.id !== myId) th.ch.shoot && 0;
  }
  function boomFx(m) {
    var pos = new T.Vector3(m.x, m.y + 0.2, m.z), dist = pos.distanceTo(camera.position), vol = Math.min(1, 9 / (dist + 3));
    if (m.g === 0) {
      var spr = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: 0xffa040, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
      var big = m.big ? 2.2 : m.rk === undefined ? 1.8 : 1.4;
      spr.position.copy(pos); spr.scale.setScalar(1); scene.add(spr);
      fx.push({ kind: 'blast', obj: spr, t: 0, k: big });
      for (var fb = 0; fb < 5; fb++) { var fs = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: fb % 2 ? 0xff6a10 : 0xffd060, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); fs.position.set(pos.x + (Math.random() - 0.5) * 3 * big, pos.y + Math.random() * 2 * big, pos.z + (Math.random() - 0.5) * 3 * big); scene.add(fs); fx.push({ kind: 'blast', obj: fs, t: -Math.random() * 0.15, k: big * 0.6 }); }
      var sm = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: 0x3a3a3a, transparent: true, opacity: 0.8, depthWrite: false }));
      sm.position.copy(pos); scene.add(sm); fx.push({ kind: 'puff', obj: sm, t: 0, k: big });
      spark(pos, 0xffc060, 24); spark(pos, 0xff5020, 18);
      muzzleLight.position.copy(pos); muzzleLight.intensity = 8; muzzleLight.distance = 14;
      setTimeout(function () { muzzleLight.distance = 7; }, 200);
      if (AC) { var t = AC.currentTime; boom(t, 110, 30, 0.9, 0.9 * vol); noise(t, 1.2, 'lowpass', 2500, 0.7, 0.8 * vol, 0.002, 0, null, 120); }
      if (dist < 20) shake = Math.max(shake, (20 - dist) / 20 * 0.9);
    } else if (m.g === 1) {
      var grp = new T.Group(); grp.position.copy(pos); scene.add(grp);
      for (var i = 0; i < 18; i++) {
        var c = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: 0xd8dde0, transparent: true, opacity: 0, depthWrite: false }));
        c.position.set((Math.random() - 0.5) * 3, 0.4 + Math.random() * 2.2, (Math.random() - 0.5) * 3); c.userData.s = 2.5 + Math.random() * 2.5; grp.add(c);
      }
      fx.push({ kind: 'smoke', obj: grp, t: 0 });
      if (AC) noise(AC.currentTime, 2.5, 'bandpass', 1400, 0.6, 0.35 * vol, 0.05, 0, null, 500);
    } else {
      spark(pos, 0xffffff, 12);
      if (AC) { var t2 = AC.currentTime; boom(t2, 220, 80, 0.4, 0.6 * vol); noise(t2, 0.4, 'highpass', 3000, 0.7, 0.6 * vol, 0.001); }
      if (!me.dead && mode === 'game') {
        camera.getWorldDirection(_dir);
        var to = pos.clone().sub(camera.position), d = to.length(), ang = to.clone().normalize().angleTo(_dir);
        var clear = S.rayMap([camera.position.x, camera.position.y, camera.position.z], [to.x / d, to.y / d, to.z / d], d) >= d - 0.3;
        if (clear && d < 20 && (ang < 1.1 || d < 4)) {
          flashA = Math.max(flashA, (d < 6 ? 3.2 : 2.2) * (ang < 0.5 ? 1 : 0.6));
          if (AC) { var t3 = AC.currentTime, o = AC.createOscillator(), gn = AC.createGain(); o.frequency.value = 3200; gn.gain.setValueAtTime(0.08, t3); gn.gain.exponentialRampToValueAtTime(0.001, t3 + 2.5); o.connect(gn); gn.connect(master); o.start(t3); o.stop(t3 + 2.6); }
        }
      }
    }
  }
  var shake = 0, flashA = 0;
  function fxUpdate(dt) {
    for (var i = fx.length - 1; i >= 0; i--) {
      var f = fx[i]; f.t += dt; var done = false;
      if (f.kind === 'nade') {
        var k = Math.min(f.path.length - 1, Math.floor(f.t * 30)), p = f.path[k];
        if (p) f.obj.position.set(p[0], p[1], p[2]);
        f.obj.rotation.x += dt * 9; f.obj.rotation.z += dt * 5;
        done = f.t >= S.FUSE;
      } else if (f.kind === 'blast') {
        f.obj.scale.setScalar(Math.max(0.01, 1 + f.t * 30 * (f.k || 1))); f.obj.material.opacity = Math.max(0, Math.min(1, 1 - f.t / 0.45)); done = f.t > 0.45;
      } else if (f.kind === 'puff') {
        f.obj.scale.setScalar((2 + f.t * 4) * (f.k || 1)); f.obj.position.y += dt * 0.8; f.obj.material.opacity = Math.max(0, 0.8 - f.t / 2.5); done = f.t > 2;
      } else if (f.kind === 'smoke') {
        var life = 11, fade = f.t < 1 ? f.t : f.t > life - 2 ? (life - f.t) / 2 : 1;
        f.obj.children.forEach(function (c, j) { c.scale.setScalar(c.userData.s * Math.min(1.4, 0.4 + f.t * 0.5)); c.material.opacity = 0.92 * Math.max(0, fade); c.position.y += Math.sin(f.t + j) * dt * 0.05; });
        done = f.t > life;
      }
      if (done) { scene.remove(f.obj); fx.splice(i, 1); }
    }
    if (flashA > 0) { flashA = Math.max(0, flashA - dt); $('flashWhite').style.opacity = Math.min(1, flashA); }
    if (shake > 0) shake = Math.max(0, shake - dt * 1.2);
  }

  // ---------------- LOOP ----------------
  // ---------------- VEÍCULOS ----------------
  var vehs = {}, VTYPE = {
    car: { r: 1.25, h: 1.4, max: 24, rev: 7, acc: 9, steer: 1.9, name: 'CARRO', third: true, hide: true },
    heli: { r: 2.4, h: 2.6, max: 18, acc: 7, name: 'HELICÓPTERO', third: true, hide: true },
    bike: { r: 0.55, h: 1.2, max: 13, rev: 3, acc: 6, steer: 2.6, name: 'BICICLETA ELÉTRICA', third: true },
    scooter: { r: 0.45, h: 1.1, max: 9, rev: 2, acc: 5, steer: 3.0, name: 'PATINETE', third: true },
    tank: { r: 2.4, h: 2.4, max: 9, rev: 4, acc: 4, steer: 1.0, name: 'TANQUE', third: true, hide: true }
  };
  var ramT = {}, misT = 0, mgT = 0, missiles = [];
  function clearVehicles() { Object.keys(vehs).forEach(function (id) { scene.remove(vehs[id].obj); }); vehs = {}; me.veh = null; }
  function initVehicles(list) {
    clearVehicles();
    (list || []).forEach(function (d) {
      var mk = VEH_MODELS[d.type]; if (!mk) return;
      var obj = d.type === 'car' ? mk(d.color || 0xc0262b) : mk();
      var v = { id: d.id, type: d.type, x: d.x, y: d.y || 0, z: d.z, ry: d.ry || 0, rx: d.rx || 0, driver: d.driver || 0, obj: obj, spd: 0, vy: 0, tx: d.x, ty: d.y || 0, tz: d.z, tr: d.ry || 0, trx: 0, rot: 0, rz: 0 };
      obj.position.set(v.x, v.y, v.z); obj.rotation.y = v.ry; scene.add(obj);
      vehs[d.id] = v;
    });
  }
  function vehsFromMap(i) { return (S.MAPS[i].vehicles || []).map(function (v, k) { return { id: k + 1, type: v.type, color: v.color, x: v.x, y: 0, z: v.z, ry: v.ry || 0, driver: 0 }; }); }
  function vehMsg(m) {
    var v = vehs[m.id]; if (!v) return;
    var wasMine = v.driver === myId;
    v.driver = m.driver; v.x = v.tx = m.x; v.y = v.ty = m.y; v.z = v.tz = m.z; v.ry = v.tr = m.ry; v.spd = 0;
    if (m.driver === myId) { me.veh = v; me.ads = false; me.dancing = false; me.crouch = false; me.yaw = v.ry + Math.PI; sfxUi(900); toast(VTYPE[v.type].name + (v.type === 'heli' ? (IS_TOUCH ? ': joystick ↑↓ sobe/desce, ←→ gira; arraste a tela para inclinar (frente/trás) e mirar. TIRO metralhadora, 💣 míssil' : ': W/S sobe/desce, A/D gira, mouse inclina (frente/trás) e mira, botão esquerdo metralhadora, botão direito míssil') : (IS_TOUCH ? ': joystick acelera e vira. Passe por cima dos inimigos!' : ': W/S acelera/ré, A/D vira, Espaço freia. Passe por cima dos inimigos!'))); }
    else if (wasMine) leaveVehicleLocal(v);
  }
  function leaveVehicleLocal(v) {
    me.veh = null; $('vehArmor').classList.add('hidden');
    var sx = Math.cos(v.ry) * (VTYPE[v.type].r + 1), sz = -Math.sin(v.ry) * (VTYPE[v.type].r + 1);
    var spots = [[sx, sz], [-sx, -sz], [Math.sin(v.ry) * 3.5, Math.cos(v.ry) * 3.5], [-Math.sin(v.ry) * 3.5, -Math.cos(v.ry) * 3.5]];
    var ok = spots[0];
    for (var i = 0; i < spots.length; i++) { if (!S.vehBlocked(v.x + spots[i][0], v.z + spots[i][1], v.y, 1.8, 0.5)) { ok = spots[i]; break; } }
    me.x = v.x + ok[0]; me.z = v.z + ok[1]; me.y = Math.max(v.y, S.groundAt(me.x, me.z, v.y + 2)); me.vx = me.vy = me.vz = 0;
  }
  function nearVehicle() {
    if (me.dead || me.veh) return null;
    var best = null, bd = 12;
    for (var id in vehs) { var v = vehs[id]; if (v.driver) continue; var dx = v.x - me.x, dz = v.z - me.z, d = dx * dx + dz * dz, lim = (VTYPE[v.type].r + 2) * (VTYPE[v.type].r + 2); if (d < lim && d < bd * bd && Math.abs(v.y - me.y) < 3) { bd = Math.sqrt(d); best = v; } }
    return best;
  }
  function useVehicle() {
    if (!net || me.dead || ending) return;
    if (me.veh) { if (me.veh.type === 'heli' && me.veh.y > 6) { toast('Desça mais o helicóptero para sair.'); return; } net.send({ t: 'exit' }); return; }
    var v = nearVehicle(); if (v) net.send({ t: 'enter', v: v.id });
  }
  var _vf = new T.Vector3();
  function driveVehicle(dt, mx, my) {
    var v = me.veh, VT = VTYPE[v.type], k = input.keys;
    if (v.type === 'heli') {
      // estilo clássico: W/S (joystick p/ cima/baixo) sobe e desce, A/D (joystick p/ lados) gira,
      // mouse/arrasto inclina o nariz: inclinado para baixo anda para frente, para cima vai para trás
      var up = -my + (k.Space || hold.up ? 1 : 0) - (k.KeyC || k.ControlLeft || hold.down ? 1 : 0);
      up = Math.max(-1, Math.min(1, up));
      v.vy += (up * 8 - v.vy) * Math.min(1, dt * 3);
      v.y = Math.max(0, Math.min(45, v.y + v.vy * dt));
      var flying = v.y > 0.3;
      if (flying) me.yaw -= mx * 1.6 * dt;
      v.ry = S.lerpAngle(v.ry, me.yaw + Math.PI, Math.min(1, dt * (flying ? 4 : 1)));
      var tilt = flying ? Math.max(-0.6, Math.min(0.6, -me.pitch - 0.12)) / 0.6 : 0; // olhar um pouco p/ baixo = parado
      if (Math.abs(tilt) < 0.08) tilt = 0;
      var tvx = Math.sin(v.ry) * tilt * VT.max, tvz = Math.cos(v.ry) * tilt * VT.max;
      v.vx = (v.vx || 0) + (tvx - (v.vx || 0)) * Math.min(1, dt * 1.4); v.vz = (v.vz || 0) + (tvz - (v.vz || 0)) * Math.min(1, dt * 1.4);
      var nx = v.x + v.vx * dt, nz = v.z + v.vz * dt;
      var gy = S.groundAt(nx, nz, v.y + 3);
      if (!S.vehBlocked(nx, nz, Math.max(v.y, gy), VT.h, VT.r)) { v.x = nx; v.z = nz; } else { v.vx *= -0.3; v.vz *= -0.3; }
      v.y = Math.max(v.y, S.groundAt(v.x, v.z, v.y + 0.5));
      var fwd = v.vx * Math.sin(v.ry) + v.vz * Math.cos(v.ry);
      v.rx += (fwd / VT.max * 0.35 - (v.rx || 0)) * Math.min(1, dt * 4);
      v.rz += (mx * 0.3 * (flying ? 1 : 0) - (v.rz || 0)) * Math.min(1, dt * 4);
      v.spd = Math.hypot(v.vx, v.vz);
      v.rot += dt * (flying || up > 0 ? 28 : 6);
    } else {
      var thr = -my, st = mx;
      var target = thr > 0.1 ? VT.max * thr : thr < -0.1 ? -VT.rev * -thr : 0;
      var rate = (Math.sign(target) !== Math.sign(v.spd) && Math.abs(v.spd) > 0.5) ? VT.acc * 2.2 : (target === 0 ? VT.acc * 0.6 : VT.acc);
      if (k.Space) { target = 0; rate = VT.acc * 3; }
      v.spd += Math.max(-rate * dt, Math.min(rate * dt, target - v.spd));
      var turn = v.type === 'tank' ? st * VT.steer : st * VT.steer * Math.min(1, Math.abs(v.spd) / 5) * Math.sign(v.spd || 1);
      v.ry -= turn * dt;
      var nx2 = v.x + Math.sin(v.ry) * v.spd * dt, nz2 = v.z + Math.cos(v.ry) * v.spd * dt;
      if (!S.vehBlocked(nx2, nz2, 0.05, VT.h, VT.r)) { v.x = nx2; v.z = nz2; }
      else { if (Math.abs(v.spd) > 10) { shake = Math.min(1, shake + 0.6); sfxHurt(); } v.spd *= -0.25; }
      v.y = 0;
      v.rz = v.type === 'car' || v.type === 'tank' ? 0 : -turn * 0.18; if (v.type !== 'tank') v.rx = 0;
      v.rot += v.spd * dt / 0.34;
      // câmera acompanha a direção do veículo
      if (v.type === 'tank') me.yaw -= turn * dt; // a torre fica onde você mira
      else if (Math.abs(v.spd) > 2 && !camDrag) me.yaw = S.lerpAngle(me.yaw, v.ry + Math.PI, Math.min(1, dt * 1.8));
      if (v.type === 'tank') { var rel = me.yaw + Math.PI - v.ry; v.rx = Math.atan2(Math.sin(rel), Math.cos(rel)); }
      // atropelar
      if (Math.abs(v.spd) > 7) {
        for (var id in players) {
          var p = players[id]; if (+id === myId || p.dead) continue;
          var dx = p.x - v.x, dz = p.z - v.z;
          if (dx * dx + dz * dz < (VT.r + 0.7) * (VT.r + 0.7) && Math.abs(p.y - v.y) < 2 && (ramT[id] || 0) < performance.now()) {
            ramT[id] = performance.now() + 1000; net.send({ t: 'hit', id: p.id, w: S.RAM, n: 1, head: false }); p.ch.flash(); showHit(false); sfxHit(false); shake = Math.min(1, shake + 0.3);
          }
        }
      }
    }
    me.x = v.x; me.y = v.y + (v.type === 'heli' ? 0.6 : v.type === 'car' ? 0.2 : v.type === 'tank' ? 1.0 : 0.15); me.z = v.z; me.vx = me.vy = me.vz = 0;
    // armas do helicóptero
    if (v.type === 'heli') {
      mgT -= dt; misT -= dt;
      if (input.fire && mgT <= 0 && !ending) { mgT = S.WEAPONS[S.HELI_MG].rate; heliShoot(v); }
    }
    if (v.type === 'tank' && input.fire) { fireCannon(v); if (!IS_TOUCH) input.fire = false; }
  }
  var hold = { up: false, down: false }, camDrag = false;
  var heliCam = 0, HELI_CAMS = ['TRÁS', 'CABINE', 'LONGE', 'SÓ MIRA'];
  function switchHeliCam() { heliCam = (heliCam + 1) % 4; document.body.classList.toggle('hudmin', heliCam === 3); toast('Câmera: ' + HELI_CAMS[heliCam]); sfxUi(1200); }
  function aimPitch() { return Math.max(-0.5, Math.min(0.9, -me.pitch * 0.9 + 0.05)); }
  function gunDir(v, out) { var ap = aimPitch(), c = Math.cos(ap); return out.set(Math.sin(v.ry) * c, -Math.sin(ap), Math.cos(v.ry) * c); }
  function heliShoot(v) {
    v.obj.updateMatrixWorld(true);
    v.obj.userData.gun.getWorldPosition(_tip); _tip.add(gunDir(v, _d).clone().multiplyScalar(0.8));
    gunDir(v, _d); _d.x += (Math.random() - 0.5) * 0.025; _d.y += (Math.random() - 0.5) * 0.025; _d.z += (Math.random() - 0.5) * 0.025; _d.normalize();
    var go = [_tip.x, _tip.y, _tip.z], gd = [_d.x, _d.y, _d.z], tMap = S.rayMap(go, gd, 220), best = null, bt = Infinity, bh = false;
    for (var id in players) { var q = players[id]; if (+id === myId || q.dead || armoredOf(q.id)) continue; var r = S.rayPlayer(go, gd, q); if (r.t < bt) { bt = r.t; best = q; bh = r.head; } }
    var hvr = vehRay(go, gd, Math.min(tMap, bt));
    if (hvr) { _e.set(go[0] + gd[0] * hvr.t, go[1] + gd[1] * hvr.t, go[2] + gd[2] * hvr.t); tracer(_tip.clone(), _e.clone(), 0xffe080); spark(_e, 0xffe0a0, 5); var o1 = {}; o1[hvr.v.id] = { n: 1, v: hvr.v }; if (sendVehHits(o1, S.HELI_MG)) showHit(false); net.send({ t: 'shot', o: go.map(function (c) { return +c.toFixed(2); }), e: [+_e.x.toFixed(2), +_e.y.toFixed(2), +_e.z.toFixed(2)], w: 0 }); sfxShot(0.5, 0, 0); shake = Math.min(0.4, shake + 0.05); v.spin = 1; return; }
    var tEnd = best && bt < tMap ? bt : tMap;
    _e.set(go[0] + gd[0] * tEnd, go[1] + gd[1] * tEnd, go[2] + gd[2] * tEnd);
    tracer(_tip.clone(), _e.clone(), 0xffe080); spark(_e, best && bt < tMap ? 0xff3b5c : 0xffd27a, 4);
    if (best && bt < tMap) { net.send({ t: 'hit', id: best.id, w: S.HELI_MG, n: 1, head: bh }); best.ch.flash(); showHit(bh); sfxHit(bh); }
    net.send({ t: 'shot', o: go.map(function (c) { return +c.toFixed(2); }), e: [+_e.x.toFixed(2), +_e.y.toFixed(2), +_e.z.toFixed(2)], w: 0 });
    sfxShot(0.5, 0, 0); shake = Math.min(0.4, shake + 0.05); v.spin = 1;
  }
  // quem está dentro de veículo blindado (carro, helicóptero, tanque) não leva tiro direto
  function armoredOf(pid) { for (var id in vehs) { var v = vehs[id]; if (v.driver === pid && S.ARMORED[v.type]) return v; } return null; }
  function vehRay(o, d, tMax) {
    var best = null, bt = tMax;
    for (var id in vehs) {
      var v = vehs[id]; if (v === me.veh || (!S.ARMORED[v.type] && v.driver)) continue;
      var r = S.VEH_R[v.type] || [1.5, 1], t = S.raySphere(o, d, [v.x, v.y + r[1], v.z], r[0]);
      if (t < bt) { bt = t; best = v; }
    }
    return best ? { v: best, t: bt } : null;
  }
  // rifle e sniper atravessam o vidro e acertam o piloto; o resto só danifica a lataria
  function sendVehHits(vh, wi) {
    var any = false;
    for (var id in vh) {
      var e = vh[id], v = e.v; any = true;
      var drv = v.driver && players[v.driver];
      if (drv && v.type !== 'tank' && S.GLASS.indexOf(wi) >= 0) { net.send({ t: 'hit', id: v.driver, w: wi, n: e.n, head: false }); drv.ch.flash(); }
      else net.send({ t: 'vhit', v: v.id, w: wi, n: e.n });
    }
    return any;
  }
  // ---------- bazucas e canhão ----------
  var lockV = null, lockT = 0, canT = 0;
  function findLock() {
    camera.getWorldPosition(_o); camera.getWorldDirection(_dir);
    var best = null, bd = 0.975;
    for (var id in vehs) {
      var v = vehs[id]; if (v.type !== 'heli' || v.driver === myId) continue;
      var to = new T.Vector3(v.x - _o.x, v.y + 1.6 - _o.y, v.z - _o.z), dist = to.length(); if (dist > 220 || dist < 4) continue;
      var dot = to.normalize().dot(_dir);
      if (dot > bd && S.rayMap([_o.x, _o.y, _o.z], [to.x, to.y, to.z], dist) >= dist - 3) { bd = dot; best = v; }
    }
    return best;
  }
  function fireRocket() {
    var w = W[me.w]; if (me.dead || ending || !net) return;
    me.ammo[me.w]--; me.fireT = w.rate; me.dancing = false;
    camera.getWorldPosition(_o); camera.getWorldDirection(_dir);
    vmWeapons[me.w].tip.getWorldPosition(_tip);
    var tv = w.aa && lockV && lockT >= 1 ? lockV.id : 0;
    net.send({ t: 'rocket', w: me.w, o: [+_o.x.toFixed(2), +(_o.y - 0.1).toFixed(2), +_o.z.toFixed(2)], d: [+_dir.x.toFixed(3), +_dir.y.toFixed(3), +_dir.z.toFixed(3)], tv: tv });
    vmKick = 1; actionT = 0.55; shake = Math.min(0.8, shake + 0.35);
    flash.visible = true; flash.scale.setScalar(2.2); flashT = 0.08; muzzleLight.position.copy(_tip); muzzleLight.intensity = 5;
    me.pitch = Math.min(1.45, me.pitch + w.kick);
    if (AC) { var t = AC.currentTime; boom(t, 160, 50, 0.4, 0.7); noise(t, 0.6, 'bandpass', 1200, 0.8, 0.5, 0.005, 0, null, 400); }
    if (me.ammo[me.w] <= 0) setTimeout(reload, 400);
  }
  function fireCannon(v) {
    if (canT > 0 || ending) return;
    canT = S.WEAPONS[S.CANNON].rate;
    v.obj.updateMatrixWorld(true);
    var tipP = v.obj.userData.tip.getWorldPosition(new T.Vector3());
    camera.getWorldPosition(_o); camera.getWorldDirection(_dir);
    var tc = S.rayMap([_o.x, _o.y, _o.z], [_dir.x, _dir.y, _dir.z], 220);
    var aimP = _o.clone().add(_dir.clone().multiplyScalar(Math.max(12, tc)));
    var d = aimP.sub(tipP).normalize();
    net.send({ t: 'rocket', w: S.CANNON, o: [+tipP.x.toFixed(2), +tipP.y.toFixed(2), +tipP.z.toFixed(2)], d: [+d.x.toFixed(3), +d.y.toFixed(3), +d.z.toFixed(3)] });
    spark(tipP, 0xffc060, 10); muzzleLight.position.copy(tipP); muzzleLight.intensity = 8;
    var sm = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: 0x9a9a90, transparent: true, opacity: 0.7, depthWrite: false })); sm.position.copy(tipP); scene.add(sm); fx.push({ kind: 'puff', obj: sm, t: 0 });
    v.recoil = 1; shake = Math.min(1, shake + 0.5);
    if (AC) { var t = AC.currentTime; boom(t, 90, 25, 0.8, 1); noise(t, 1.0, 'lowpass', 1800, 0.7, 0.8, 0.002, 0, null, 150); }
  }
  function rocketFx(m) {
    missileFx(m);
    var ms = missiles[missiles.length - 1]; if (ms && m.tv) ms.tv = m.tv;
    if (ms && m.w === S.CANNON) { ms.obj.scale.setScalar(0.7); ms.fast = true; }
  }
  function fireMissile() {
    var v = me.veh; if (!v || v.type !== 'heli' || misT > 0 || ending) return;
    misT = 1.4;
    var d = gunDir(v, new T.Vector3());
    var o = [v.x + Math.cos(v.ry) * 1.05 + d.x * 1.2, v.y + 1.0 + d.y * 1.2, v.z - Math.sin(v.ry) * 1.05 + d.z * 1.2];
    net.send({ t: 'missile', o: o.map(function (c) { return +c.toFixed(2); }), d: [+d.x.toFixed(3), +d.y.toFixed(3), +d.z.toFixed(3)] });
  }
  var _hp = new T.Vector3(), ladderBuilt = false;
  function heliHud(v) {
    if (!ladderBuilt) { ladderBuilt = true; var h = ''; for (var a = -60; a <= 60; a += 10) h += '<div data-a="' + a + '" class="' + (a === 0 ? 'z' : '') + '"><span>' + Math.abs(a) + '</span><span class="r">' + Math.abs(a) + '</span></div>'; $('hLadder').innerHTML = h; var c = ''; for (var k = -2; k < 3; k++) for (var dgr = 0; dgr < 360; dgr += 15) c += '<span style="display:inline-block;width:30px;text-align:center">' + ({ 0: 'N', 90: 'L', 180: 'S', 270: 'O' }[dgr] || (dgr % 45 === 0 ? '|' : '·')) + '</span>'; $('hCompIn').innerHTML = c; }
    var ap = aimPitch() * 57.3, H = $('hLadder').clientHeight || 150;
    var lines = $('hLadder').children;
    for (var i = 0; i < lines.length; i++) { var a2 = +lines[i].dataset.a; lines[i].style.top = (H / 2 + (a2 - ap) * 3.2) + 'px'; }
    $('hSpd').textContent = ('00' + Math.round(v.spd * 3.6)).slice(-3);
    $('hAlt').textContent = ('00' + Math.round(v.y)).slice(-3);
    var hd = ((Math.atan2(Math.sin(v.ry), -Math.cos(v.ry)) * 57.3) + 360) % 360;
    $('hCompIn').style.left = (70 - (hd / 15) * 30 - 2 * 24 * 30 - 15) + 'px';
    $('hMis').textContent = misT > 0 ? misT.toFixed(1) + 's' : 'PRONTO';
    $('hArm').style.width = Math.max(0, (v.hp === undefined ? S.HELI_HP : v.hp) / S.HELI_HP * 100) + '%';
    // mira = para onde o nariz/metralhadora aponta
    v.obj.userData.gun.getWorldPosition(_hp); _hp.add(gunDir(v, _d).multiplyScalar(60)); _hp.project(camera);
    var r = $('hRet'); r.style.left = ((_hp.x + 1) / 2 * 100) + '%'; r.style.top = ((1 - _hp.y) / 2 * 100) + '%'; r.style.visibility = _hp.z < 1 ? 'visible' : 'hidden';
  }
  function missileFx(m) {
    var obj = VEH_MODELS.missile(); scene.add(obj);
    var a = new T.Vector3(m.o[0], m.o[1], m.o[2]), b = new T.Vector3(m.e[0], m.e[1], m.e[2]);
    obj.position.copy(a); obj.lookAt(b);
    missiles.push({ obj: obj, a: a, b: b, t: 0, dur: Math.max(0.05, m.dt) });
    if (AC) { var t = AC.currentTime; noise(t, 0.9, 'bandpass', 900, 1, 0.3, 0.02, 0, null, 300); }
  }
  function updateVehicles(dt) {
    for (var id in vehs) {
      var v = vehs[id], mine = v.driver === myId && me.veh === v;
      if (!mine) {
        var f = Math.min(1, dt * 10);
        var dx = v.tx - v.x, dz = v.tz - v.z;
        if (dx * dx + dz * dz > 400) { v.x = v.tx; v.z = v.tz; v.y = v.ty; }
        var ox = v.x, oz = v.z;
        v.x += dx * f; v.y += (v.ty - v.y) * f; v.z += dz * f; v.ry = S.lerpAngle(v.ry, v.tr, f); v.rx += (v.trx - v.rx) * f;
        var sp = Math.hypot(v.x - ox, v.z - oz) / Math.max(dt, 1e-3); v.spd = sp;
        v.rot += v.type === 'heli' ? dt * (v.driver ? 28 : 0) : sp * dt / 0.34;
      }
      var o = v.obj, ud = o.userData;
      o.position.set(v.x, v.y, v.z); o.rotation.set(0, v.ry, 0);
      if (ud.turret) {
        ud.turret.rotation.y = v.rx || 0;
        ud.barrel.rotation.x = mine ? Math.max(-0.15, Math.min(0.35, me.pitch * 0.9 + 0.05)) : 0;
        if (v.recoil > 0) { v.recoil = Math.max(0, v.recoil - dt * 3); } ud.barrel.position.z = 1.6 - (v.recoil || 0) * 0.5;
      } else { o.rotateX(v.rx || 0); o.rotateZ(v.rz || 0); }
      // dano: fumaça e fogo quando a blindagem está baixa
      var vmax = S.VEH_HP[v.type] || 800, hpf = (v.hp === undefined ? vmax : v.hp) / vmax;
      if (hpf < 0.5) {
        v.smT = (v.smT || 0) - dt;
        if (v.smT <= 0) {
          v.smT = hpf < 0.25 ? 0.09 : 0.2;
          var sp2 = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: hpf < 0.25 ? 0x222222 : 0x6a6a6a, transparent: true, opacity: 0.7, depthWrite: false }));
          sp2.position.set(v.x + (Math.random() - 0.5), v.y + (S.VEH_R[v.type] ? S.VEH_R[v.type][1] * 1.6 : 1.2), v.z + (Math.random() - 0.5)); scene.add(sp2); fx.push({ kind: 'puff', obj: sp2, t: 0 });
          if (hpf < 0.25) spark(sp2.position.clone(), 0xff6a20, 2);
        }
      }
      if (ud.rotor) { ud.rotor.rotation.y = v.rot; ud.tailRotor.rotation.x = v.rot * 1.6; if (v.spin > 0) { ud.gun.rotation.z += dt * 40 * v.spin; v.spin = Math.max(0, v.spin - dt * 2); } if (ud.beacon) ud.beacon.visible = (performance.now() % 1200) < 150; }
      if (ud.wheels) ud.wheels.forEach(function (w) { w.rotation.x = v.rot; });
      if (mine && v.type === 'tank') { canT -= dt; }
      if (mine) { var vmx = S.VEH_HP[v.type] || 800; $('vehArmor').classList.toggle('hidden', v.type === 'heli'); $('vehArmFill').style.width = Math.max(0, (v.hp === undefined ? vmx : v.hp) / vmx * 100) + '%'; $('vehArmLbl').textContent = 'BLINDAGEM ' + VTYPE[v.type].name + (v.type === 'tank' ? (canT > 0 ? '  •  CANHÃO ' + canT.toFixed(1) + 's' : '  •  CANHÃO PRONTO') : ''); }
      // quem está pilotando
      var dp = v.driver && players[v.driver];
      if (dp && v.driver !== myId) {
        dp.ch.root.visible = !VTYPE[v.type].hide && !dp.dead;
        if (!VTYPE[v.type].hide) { dp.ch.root.position.set(v.x, v.y + ud.seat.y - 0.95 + (v.type === 'scooter' ? 0.15 : 0), v.z); dp.ch.root.rotation.y = v.ry + Math.PI; }
        dp.inVeh = v;
      }
    }
    for (var i = missiles.length - 1; i >= 0; i--) {
      var ms = missiles[i]; ms.t += dt;
      if (ms.tv && vehs[ms.tv]) { var tvh = vehs[ms.tv]; ms.b.set(tvh.x, tvh.y + 1.6, tvh.z); ms.obj.lookAt(ms.b); }
      var k = Math.min(1, ms.t / ms.dur); ms.obj.position.lerpVectors(ms.a, ms.b, k);
      if (Math.random() < 0.6) spark(ms.obj.position.clone(), 0xffb040, 1);
      if (k >= 1) { scene.remove(ms.obj); missiles.splice(i, 1); }
    }
    // botão ENTRAR/SAIR
    var nv = nearVehicle(), show = !!(me.veh || nv) && mode === 'game' && !me.dead;
    $('bUse').classList.toggle('off', !show);
    $('useHint').classList.toggle('hidden', !show || IS_TOUCH);
    if (show) { var label = me.veh ? 'SAIR' : 'ENTRAR'; if ($('bUse').textContent !== label) $('bUse').textContent = label; $('useHint').textContent = 'E — ' + (me.veh ? 'SAIR DO ' + VTYPE[me.veh.type].name : 'ENTRAR: ' + VTYPE[nv.type].name); }
    document.body.classList.toggle('inveh', !!me.veh);
    document.body.classList.toggle('inheli', !!(me.veh && me.veh.type === 'heli'));
    $('heliHud').classList.toggle('hidden', !(me.veh && me.veh.type === 'heli' && !me.dead));
    document.body.classList.toggle('hudmin', heliCam === 3 && !!(me.veh && me.veh.type === 'heli'));
    if (me.veh && me.veh.type === 'heli' && !me.dead) heliHud(me.veh);
    var hl = me.veh && me.veh.type === 'heli';
    if (hl !== updateVehicles.hl) { updateVehicles.hl = hl; $('bJump').textContent = hl ? 'SOBE' : 'PULO'; $('bCrouch').textContent = hl ? 'DESCE' : 'AGACHAR'; $('bSwap').textContent = hl ? 'CÂMERA' : 'ARMA'; }
  }
  function vehCamera(dt) {
    var v = me.veh;
    vm.visible = false;
    if (Math.abs(camera.fov - 75) > 0.05) { camera.fov = 75; camera.updateProjectionMatrix(); }
    if (v.type === 'heli') {
      var gd = gunDir(v, new T.Vector3()), fx = Math.sin(v.ry), fz = Math.cos(v.ry);
      if (heliCam === 1 || heliCam === 3) { // cabine / só mira
        v.obj.updateMatrixWorld(true);
        var cp = v.obj.localToWorld(new T.Vector3(0.35, 1.85, 0.9));
        camera.position.copy(cp); camera.lookAt(cp.x + gd.x * 10, cp.y + gd.y * 10, cp.z + gd.z * 10);
        camera.rotateZ(-(v.rz || 0));
      } else {
        var dist = heliCam === 2 ? 26 : 13, hh = heliCam === 2 ? 8 : 3.6;
        var tgt = new T.Vector3(v.x, v.y + 1.8, v.z), bk = [-fx, 0.28 + hh / dist * 0.2, -fz], l = Math.hypot(bk[0], bk[1], bk[2]); bk = [bk[0] / l, bk[1] / l, bk[2] / l];
        var t = Math.min(dist, S.rayMap([tgt.x, tgt.y, tgt.z], bk, dist) - 0.3);
        camPos.set(tgt.x + bk[0] * t + Math.cos(v.ry) * -1.2, Math.max(0.6, tgt.y + bk[1] * t), tgt.z + bk[2] * t - Math.sin(v.ry) * -1.2);
        camera.position.lerp(camPos, Math.min(1, dt * 6));
        camera.lookAt(tgt.x + gd.x * 30, tgt.y + gd.y * 30 + 2, tgt.z + gd.z * 30);
      }
    } else {
      var dist2 = v.type === 'tank' ? 10 : v.type === 'car' ? 7 : 4.2, hgt = v.type === 'tank' ? 4.2 : v.type === 'car' ? 2.4 : 1.9;
      var tg2 = new T.Vector3(v.x, v.y + hgt * 0.6, v.z);
      var c2 = Math.cos(me.pitch), dir = [Math.sin(me.yaw) * c2, -Math.sin(me.pitch) + hgt / dist2 * 0.6, Math.cos(me.yaw) * c2];
      var len = Math.hypot(dir[0], dir[1], dir[2]); dir = [dir[0] / len, dir[1] / len, dir[2] / len];
      var t2 = Math.min(dist2, S.rayMap([tg2.x, tg2.y, tg2.z], dir, dist2) - 0.3);
      camPos.set(tg2.x + dir[0] * t2, Math.max(0.4, tg2.y + dir[1] * t2), tg2.z + dir[2] * t2);
      camera.position.lerp(camPos, Math.min(1, dt * 10));
      camera.lookAt(tg2.x - dir[0] * 20, tg2.y - dir[1] * 20 + 1.5, tg2.z - dir[2] * 20);
    }
    if (shake > 0) { camera.rotation.x += (Math.random() - 0.5) * shake * 0.03; camera.rotation.y += (Math.random() - 0.5) * shake * 0.03; }
  }

  var clock = new T.Clock(), menuT = 0;
  function frame() {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, clock.getDelta());
    MAP_VIEW.update(dt, clock.elapsedTime);
    fxUpdate(dt);
    if (mode === 'menu' || mode === 'home') {
      menuT += dt;
      camera.fov = 75; camera.updateProjectionMatrix();
      var pz0 = S.mapIndex() === 0 ? 0 : 7, gy = S.groundAt(0, pz0, 5);
      camera.position.set(Math.sin(menuT * 0.25) * 0.8, gy + 1.35, pz0 + 3.6);
      camera.lookAt(0, gy + 1.0, pz0);
      if (preview) {
        preview.root.position.set(0, gy, pz0);
        preview.root.rotation.y = Math.PI + Math.sin(menuT * 0.4) * 0.5; preview.update(dt, { state: 3 });
      }
      vm.visible = false;
      followSun(0, pz0);
      draw();
      return;
    }
    if (room) { room.tick(dt); net.pump(); }
    updateMe(dt);
    updateOthers(dt);
    updateVehicles(dt);
    findAimTarget();
    updateFx(dt);
    updateCamera(dt);
    vignetteA = Math.max(me.hp < 30 && !me.dead ? 0.35 : 0, vignetteA - dt * 1.5);
    $('vignette').style.opacity = vignetteA;
    if (hitT > 0) { hitT -= dt; if (hitT <= 0) $('hitmark').style.opacity = 0; }
    if (me.dead) $('deathT').textContent = 'Renascendo em ' + Math.max(0, Math.ceil((me.respawnAt - performance.now()) / 1000)) + '...';
    hud();
    drawMinimap(dt);
    followSun(me.x, me.z);
    draw();
  }

  function updateMe(dt) {
    if (me.streakT > 0) me.streakT -= dt;
    var mx = input.mx, my = input.my, k = input.keys;
    if (k.KeyW || k.ArrowUp) my -= 1; if (k.KeyS || k.ArrowDown) my += 1;
    if (k.KeyA || k.ArrowLeft) mx -= 1; if (k.KeyD || k.ArrowRight) mx += 1;
    var l = Math.sqrt(mx * mx + my * my); if (l > 1) { mx /= l; my /= l; }
    if (me.dead || ending) { mx = my = 0; input.jump = false; }
    if (l > 0.15 && me.dancing) me.dancing = false;
    camDrag = Object.keys(looks).length > 0 || performance.now() - lastMouseLook < 500;
    if (me.veh && !me.dead) {
      driveVehicle(dt, mx, my);
      input.jump = false; me.a = 0; me.adsT = 0;
      var talkingV = online && VOICE.isTalking(dt);
      $('bMic').classList.toggle('talk', talkingV);
      sendT -= dt;
      if (sendT <= 0 && net) {
        sendT = 0.05; var vv = me.veh;
        net.send({ t: 's', x: +me.x.toFixed(2), y: +me.y.toFixed(2), z: +me.z.toFixed(2), ry: +me.yaw.toFixed(3), rx: +me.pitch.toFixed(3), a: 0, w: me.w, k: talkingV ? 1 : 0, v: [+vv.x.toFixed(2), +vv.y.toFixed(2), +vv.z.toFixed(2), +vv.ry.toFixed(3), +(vv.rx || 0).toFixed(3)] });
      }
      var mineV = players[myId];
      if (mineV) {
        var VTm = VTYPE[me.veh.type];
        mineV.x = me.x; mineV.y = me.y; mineV.z = me.z;
        mineV.ch.root.visible = !VTm.hide; mineV.label.visible = false; mineV.mic.visible = false;
        if (!VTm.hide) { mineV.ch.root.position.set(me.veh.x, me.veh.y + me.veh.obj.userData.seat.y - 0.95 + (me.veh.type === 'scooter' ? 0.15 : 0), me.veh.z); mineV.ch.root.rotation.y = me.veh.ry + Math.PI; mineV.ch.update(dt, { state: 0, rx: 0 }); }
      }
      return;
    }
    // correr: Shift no PC, joystick empurrado todo para frente no celular
    me.sprint = !me.crouch && !me.ads && my < -0.6 && (k.ShiftLeft || (IS_TOUCH && l > 0.9 && my < -0.85));
    var speed = me.sprint ? 9 : me.crouch ? 3.2 : 6.3;
    if (me.ads) speed *= 0.6;
    if (TYPE() === 'pistol') speed *= 1.06; if (TYPE() === 'bolt') speed *= 0.92;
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
    me.adsT += ((me.ads && !me.dead && !me.dancing && me.reloadT <= 0 && !me.sprint && TYPE() !== 'knife' && TYPE() !== 'grenade' ? 1 : 0) - me.adsT) * Math.min(1, dt * 12);
    var fovT = 75 + (W[me.w].zoom - 75) * me.adsT;
    if (Math.abs(camera.fov - fovT) > 0.05) { camera.fov = fovT; camera.updateProjectionMatrix(); }
    // armas
    var w = W[me.w];
    me.fireT -= dt; me.swapT = Math.max(0, me.swapT - dt); actionT = Math.max(0, actionT - dt);
    if (me.reloadT > 0) { me.reloadT -= dt; if (me.reloadT <= 0) me.ammo[me.w] = w.mag; }
    var canFire = !me.dead && !ending && me.fireT <= 0 && me.reloadT <= 0 && me.swapT <= 0 && me.slideT <= 0.6;
    me.knifeT = Math.max(0, me.knifeT - dt);
    // bazuca antiaérea: segure a mira num helicóptero para travar
    if (w.aa && !me.veh && !me.dead) {
      var lv = findLock();
      if (lv && lv === lockV) { var was = lockT; lockT = Math.min(1, lockT + dt / 0.8); if (AC && Math.floor(was * 6) !== Math.floor(lockT * 6)) click(lockT >= 1 ? 2400 : 1500, 0, 0.2); }
      else { lockV = lv; lockT = 0; }
      var lb = $('lockBox'); lb.classList.toggle('hidden', !lockV); lb.textContent = lockT >= 1 ? '◆ TRAVADO ◆' : 'TRAVANDO...'; lb.classList.toggle('ok', lockT >= 1);
    } else if (lockV || !$('lockBox').classList.contains('hidden')) { lockV = null; lockT = 0; $('lockBox').classList.add('hidden'); }
    if (w.type === 'grenade') {
      if (input.fire && canFire) {
        input.fire = false;
        if (me.gren > 0) { throwGrenade(); me.fireT = w.rate; me.knifeT = 0.32; setTimeout(function () { if (me.gren <= 0 && TYPE() === 'grenade') swap(me.slots[0]); }, 500); }
        else { toast('Sem granadas. Elas voltam quando você renasce.'); swap(me.slots[0]); }
      }
    } else if (w.type === 'knife') {
      if (input.fire && canFire) { melee(); if (!IS_TOUCH) input.fire = false; }
    } else if (w.type === 'launcher') {
      if (input.fire && canFire && me.ammo[me.w] > 0) { input.fire = false; fireRocket(); }
      else if (input.fire && me.ammo[me.w] <= 0 && me.reloadT <= 0) reload();
    } else if (input.fire && canFire && me.ammo[me.w] > 0) {
      if (me.sprint) me.sprint = false;
      shoot();
      if (!w.auto && !IS_TOUCH) input.fire = false;
    } else if (input.fire && me.ammo[me.w] <= 0 && me.reloadT <= 0) reload();
    // estado de animação para os outros
    var moving = speedXZ() > 0.8;
    var a = me.dancing ? 3 : me.slideT > 0 ? 7 : me.crouch ? (moving ? 6 : 5) : !me.onGround ? 2 : (moving ? 1 : 0);
    me.a = a;
    var talking = online && VOICE.isTalking(dt);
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
      v.ch.root.rotation.y = v.ry; v.ch.root.visible = true; v.inVeh = null;
      v.ch.setWeapon(v.w);
      if (v.heardT > 0) v.heardT -= dt;
      var isTalk = (!!v.talk || v.heardT > 0) && !v.dead;
      v.ch.setTalking(isTalk);
      if (v.bubbleT > 0) { v.bubbleT -= dt; if (v.bubbleT <= 0) v.bubble.visible = false; }
      v.ch.update(dt, { state: v.dead ? 4 : v.a, rx: v.rx, fwd: v.fwd, speed: v.spd });
      v.label.visible = !v.dead;
      v.label.position.y = v.a === 7 ? 1.4 : (v.a === 5 || v.a === 6) ? 1.85 : 2.35;
      v.mic.visible = isTalk; if (v.bubble) v.bubble.position.y = v.label.position.y + 0.6; v.mic.position.y = v.label.position.y + 0.35;
      if (online && !v.bot) VOICE.setVolume(v.id, Math.hypot(v.x - me.x, v.z - me.z), v.dead);
    }
  }

  var aimTarget = null, _ao = new T.Vector3(), _ad = new T.Vector3(), _at = new T.Vector3();
  function findAimTarget() {
    aimTarget = null;
    if (me.dead) return;
    camera.getWorldPosition(_ao); camera.getWorldDirection(_ad);
    var best = 0.07 * (camera.fov / 75);
    for (var id in players) {
      var p = players[id]; if (+id === myId || p.dead) continue;
      _at.set(p.x - _ao.x, p.y + (p.a >= 5 ? 0.7 : 1.15) - _ao.y, p.z - _ao.z);
      var dist = _at.length(); if (dist > 60) continue;
      var ang = _at.normalize().angleTo(_ad);
      if (ang < best && S.rayMap([_ao.x, _ao.y, _ao.z], [_at.x, _at.y, _at.z], dist) >= dist - 0.3) { best = ang; aimTarget = p; }
    }
  }
  var camPos = new T.Vector3(), swayX = 0, swayY = 0, lastYaw = 0, lastPitch = 0;
  function updateCamera(dt) {
    if (me.veh && !me.dead) { vehCamera(dt); if (flashT > 0) { flashT -= dt; if (flashT <= 0) flash.visible = false; } return; }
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
    camera.rotation.set(me.pitch + (Math.random() - 0.5) * shake * 0.06, me.yaw + (Math.random() - 0.5) * shake * 0.06, (me.slideT > 0 ? 0.08 : 0) + (Math.random() - 0.5) * shake * 0.1);
    // balanço da arma ao virar a mira
    var dyaw = S.lerpAngle(lastYaw, me.yaw, 1) - lastYaw, dp = me.pitch - lastPitch; lastYaw = me.yaw; lastPitch = me.pitch;
    swayX += (Math.max(-0.04, Math.min(0.04, dyaw * 0.6)) - swayX) * Math.min(1, dt * 10);
    swayY += (Math.max(-0.04, Math.min(0.04, dp * 0.6)) - swayY) * Math.min(1, dt * 10);
    var heavyW = TYPE() === 'pump' || TYPE() === 'bolt';
    vmKick = Math.max(0, vmKick - dt * (heavyW ? 6 : 12));
    var pose = VM_POSE[me.w], A = me.adsT, parts0 = vmWeapons[me.w];
    // arma fica transparente ao mirar (menos a sniper, que usa a luneta)
    var op = w.scope ? 1 : 1 - A * 0.75;
    if (parts0.lastOp !== op) { parts0.fade.forEach(function (m) { m.opacity = m.userData.baseOp * op; m.depthWrite = op > 0.95; }); parts0.lastOp = op; }
    var px = pose.hip[0] + (pose.ads[0] - pose.hip[0]) * A, py = pose.hip[1] + (-parts0.sightY * VMS - pose.hip[1]) * A, pz = pose.hip[2] + (pose.ads[2] * VMS - pose.hip[2]) * A;
    var rl = me.reloadT > 0 ? Math.sin((1 - me.reloadT / w.reload) * Math.PI) : 0;
    var sw = me.swapT > 0 ? me.swapT / 0.4 : 0;
    var run = me.sprint ? 1 : 0;
    vm.position.set(px + bob * 0.7 + swayX + run * -0.05, py + Math.abs(bob) * 0.4 - rl * 0.12 - sw * 0.35 + swayY - run * 0.04, pz + vmKick * (heavyW ? 0.08 : 0.035));
    vm.rotation.set(vmKick * (heavyW ? 0.25 : 0.06) + rl * 0.5 + run * -0.25, run * 0.7 + swayX * 2, rl * 0.6 + bob * 0.4 + run * 0.2);
    if (me.knifeT > 0) { var kk = Math.sin((1 - me.knifeT / 0.32) * Math.PI); vm.rotation.y += kk * 1.1; vm.rotation.x -= kk * 0.5; vm.position.x -= kk * 0.14; vm.position.z -= kk * 0.08; }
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
    if (parts.slide) parts.slide.position.z = actionT > 0 ? actionT / 0.08 * 0.03 : (me.ammo[me.w] === 0 ? 0.03 : 0);
    if (flashT > 0) { flashT -= dt; if (flashT <= 0) flash.visible = false; }
    muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * (muzzleLight.distance > 8 ? 25 : 60));
  }

  // ---------------- INÍCIO ----------------
  mode = 'home';
  loadMap(settings.map);
  setPreview();
  applyCross();
  setupPost();
  frame();
})();
