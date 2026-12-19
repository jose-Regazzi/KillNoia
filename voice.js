// voice.js — chat de voz em tempo real pelo próprio servidor do jogo (funciona em qualquer rede, inclusive 4G).
// O áudio sai do microfone, passa pelo efeito escolhido ("voz do personagem" ou voz real),
// é comprimido (16 kHz, μ-law) e vai pelo WebSocket para os outros jogadores.
(function () {
  'use strict';
  var RATE = 16000, CHUNK = 640; // 40 ms por pacote

  var WORKLET = [
    'class PitchShift extends AudioWorkletProcessor {',
    '  constructor(){ super(); this.N = 2048; this.L = 8192; this.buf = new Float32Array(this.L); this.w = 0; this.ph = 0; this.pitch = 1;',
    '    this.port.onmessage = (e) => { this.pitch = e.data; }; }',
    '  read(d){ let p = this.w - d; while (p < 0) p += this.L; const i = Math.floor(p), f = p - i; const a = this.buf[i % this.L], b = this.buf[(i + 1) % this.L]; return a + (b - a) * f; }',
    '  process(inputs, outputs){',
    '    const inp = inputs[0] && inputs[0][0], out = outputs[0][0]; if (!out) return true;',
    '    const N = this.N, rate = (1 - this.pitch) / N;',
    '    for (let i = 0; i < out.length; i++) {',
    '      this.buf[this.w] = inp ? inp[i] : 0;',
    '      if (this.pitch === 1) out[i] = this.buf[this.w];',
    '      else { this.ph += rate; if (this.ph >= 1) this.ph -= 1; if (this.ph < 0) this.ph += 1;',
    '        const p2 = (this.ph + 0.5) % 1, g1 = 1 - Math.abs(2 * this.ph - 1), g2 = 1 - Math.abs(2 * p2 - 1);',
    '        out[i] = this.read(this.ph * N + 2) * g1 + this.read(p2 * N + 2) * g2; }',
    '      this.w = (this.w + 1) % this.L; }',
    '    return true; } }',
    "registerProcessor('pitch-shift', PitchShift);",
    'class Capture extends AudioWorkletProcessor {',
    '  process(inputs){ const c = inputs[0] && inputs[0][0]; if (c) this.port.postMessage(c.slice(0)); return true; } }',
    "registerProcessor('capture', Capture);"
  ].join('\n');

  var V = {
    ctx: null, mic: null, src: null, sink: null, capture: null, chainNodes: [], on: false,
    mode: localStorage.getItem('ns_voice') || 'char', charDef: null, sendBin: null, error: '',
    level: 0, peers: {}, acc: [], phase: 0, talkT: 0
  };

  V.init = function (opts) { V.sendBin = opts.sendBin; V.sendJson = opts.send; };
  V.micAllowed = function () { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.isSecureContext); };
  V.unlock = function () { // chamar num toque (início do jogo) para poder tocar as vozes
    if (!V.ctx) V.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (V.ctx.state === 'suspended') V.ctx.resume();
    return V.ctx;
  };

  // ---------- μ-law ----------
  function encMu(x) {
    var s = Math.max(-1, Math.min(1, x)) * 32635, sign = s < 0 ? 0x80 : 0; if (sign) s = -s;
    s += 132; var exp = 7;
    for (var m = 0x4000; (s & m) === 0 && exp > 0; m >>= 1) exp--;
    var man = (s >> (exp + 3)) & 0x0f;
    return ~(sign | (exp << 4) | man) & 0xff;
  }
  var MU = new Float32Array(256);
  for (var i = 0; i < 256; i++) { var u = ~i & 0xff, sg = u & 0x80, e = (u >> 4) & 7, mm = u & 0x0f; var v = ((mm << 3) + 132) << e; v -= 132; MU[i] = (sg ? -v : v) / 32768; }

  // ---------- efeitos ----------
  function buildChain() {
    var ctx = V.ctx;
    V.chainNodes.forEach(function (n) { try { n.disconnect(); } catch (e) {} if (n.stop) try { n.stop(); } catch (e) {} });
    V.chainNodes = [];
    if (!V.src) return;
    try { V.src.disconnect(); } catch (e) {}
    var last = V.src;
    function link(n) { last.connect(n); last = n; V.chainNodes.push(n); return n; }
    var vc = (V.mode === 'char' && V.charDef) ? V.charDef.voice : null;
    if (vc) {
      var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = vc.hp || 80; link(hp);
      if (V.workletReady && vc.pitch !== 1) { var ps = new AudioWorkletNode(ctx, 'pitch-shift'); ps.port.postMessage(vc.pitch); link(ps); }
      if (vc.robot) {
        var ring = ctx.createGain(); ring.gain.value = 0;
        var osc = ctx.createOscillator(); osc.frequency.value = vc.robot; osc.connect(ring.gain); osc.start(); V.chainNodes.push(osc);
        link(ring);
      }
      if (vc.drive) {
        var ws = ctx.createWaveShaper(), curve = new Float32Array(1024), k = vc.drive;
        for (var i = 0; i < 1024; i++) { var x = i / 512 - 1; curve[i] = (1 + k) * x / (1 + k * Math.abs(x)); }
        ws.curve = curve; link(ws);
        var tame = ctx.createGain(); tame.gain.value = 0.55; link(tame);
      }
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(7500, vc.lp || 7500); link(lp);
      if (vc.echo) {
        var dl = ctx.createDelay(1); dl.delayTime.value = vc.echo;
        var fb = ctx.createGain(); fb.gain.value = 0.3;
        last.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(V.sink);
        V.chainNodes.push(dl, fb);
      }
    } else {
      var lp2 = ctx.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 7500; link(lp2);
    }
    var out = ctx.createGain(); out.gain.value = vc ? 1.5 : 1.2; link(out);
    out.connect(V.sink);
  }
  V.setMode = function (mode, charDef) {
    V.mode = mode; if (charDef) V.charDef = charDef;
    localStorage.setItem('ns_voice', mode);
    if (V.src) buildChain();
  };

  // recebe blocos de áudio, reamostra para 16 kHz e envia pacotes de 40 ms
  function onSamples(f32) {
    var s = 0; for (var i = 0; i < f32.length; i++) s += f32[i] * f32[i];
    V.level = V.level * 0.85 + Math.sqrt(s / f32.length) * 0.15;
    if (!V.on) { V.acc.length = 0; return; }
    for (var j = 0; j < f32.length; j++) V.acc.push(f32[j]);
    var ratio = V.ctx.sampleRate / RATE;
    while (V.acc.length >= CHUNK * ratio + 2) {
      var pkt = new Uint8Array(CHUNK + 1); pkt[0] = 1;
      var loud = V.level > 0.012;
      for (var n = 0; n < CHUNK; n++) {
        var pos = V.phase + n * ratio, i0 = Math.floor(pos), fr = pos - i0;
        var x = V.acc[i0] + (V.acc[i0 + 1] - V.acc[i0]) * fr;
        pkt[n + 1] = encMu(x);
      }
      var used = V.phase + CHUNK * ratio, drop = Math.floor(used);
      V.phase = used - drop;
      V.acc.splice(0, drop);
      if (loud) { V.talkT = 0.35; V.sendBin(pkt.buffer); }
    }
  }

  V.toggleMic = function () {
    if (!V.micAllowed()) {
      V.error = 'Para falar, abra o jogo pelo endereço online (https). Na rede de casa (http) o celular bloqueia o microfone.';
      return Promise.resolve(false);
    }
    if (V.mic) {
      V.on = !V.on;
      V.sendJson({ t: 'voice', on: V.on });
      return Promise.resolve(V.on);
    }
    var ctx = V.unlock();
    var p = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    var w = ctx.audioWorklet
      ? ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }))).then(function () { V.workletReady = true; }).catch(function () {})
      : Promise.resolve();
    return Promise.all([p, w]).then(function (r) {
      V.mic = r[0];
      V.src = ctx.createMediaStreamSource(V.mic);
      V.sink = ctx.createGain();
      if (V.workletReady) {
        V.capture = new AudioWorkletNode(ctx, 'capture');
        V.capture.port.onmessage = function (e) { onSamples(e.data); };
      } else {
        V.capture = ctx.createScriptProcessor(2048, 1, 1);
        V.capture.onaudioprocess = function (e) { onSamples(e.inputBuffer.getChannelData(0)); };
      }
      var mute = ctx.createGain(); mute.gain.value = 0; // não toca a própria voz
      V.sink.connect(V.capture); V.capture.connect(mute); mute.connect(ctx.destination);
      buildChain();
      V.on = true;
      V.sendJson({ t: 'voice', on: true });
      return true;
    }).catch(function (e) {
      V.error = 'Microfone não liberado: ' + (e && e.message ? e.message : e);
      return false;
    });
  };
  V.isTalking = function (dt) { V.talkT = Math.max(0, V.talkT - (dt || 0)); return V.on && V.talkT > 0; };

  // ---------- reprodução das vozes dos outros ----------
  V.onAudio = function (from, bytes) {
    var ctx = V.ctx; if (!ctx || ctx.state !== 'running') { if (ctx) ctx.resume(); return; }
    var peer = V.peers[from];
    if (!peer) { peer = V.peers[from] = { gain: ctx.createGain(), next: 0 }; peer.gain.connect(ctx.destination); }
    var n = bytes.length, buf = ctx.createBuffer(1, n, RATE), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = MU[bytes[i]];
    var src = ctx.createBufferSource(); src.buffer = buf; src.connect(peer.gain);
    var now = ctx.currentTime;
    if (peer.next < now + 0.03 || peer.next > now + 0.5) peer.next = now + 0.09; // buffer anti-falhas
    src.start(peer.next);
    peer.next += buf.duration;
  };
  V.setVolume = function (id, dist) {
    var p = V.peers[id]; if (!p) return;
    p.gain.gain.value = Math.max(0.35, Math.min(1.3, 1.5 - dist / 40));
  };
  V.drop = function (id) { var p = V.peers[id]; if (p) { try { p.gain.disconnect(); } catch (e) {} delete V.peers[id]; } };
  V.stop = function () {
    Object.keys(V.peers).forEach(V.drop);
    if (V.mic) V.mic.getTracks().forEach(function (t) { t.stop(); });
    V.chainNodes.forEach(function (n) { try { n.disconnect(); } catch (e) {} });
    if (V.capture) try { V.capture.disconnect(); } catch (e) {}
    V.mic = V.src = V.sink = V.capture = null; V.on = false; V.chainNodes = []; V.acc = [];
  };

  window.VOICE = V;
})();
