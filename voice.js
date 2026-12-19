// voice.js — chat de voz entre jogadores (WebRTC) com opção "voz do personagem" (modificador de voz).
(function () {
  'use strict';

  // Processador de mudança de tom (duas leituras de atraso com crossfade)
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
    '      if (this.pitch === 1) { out[i] = this.buf[this.w]; }',
    '      else {',
    '        this.ph += rate; if (this.ph >= 1) this.ph -= 1; if (this.ph < 0) this.ph += 1;',
    '        const p2 = (this.ph + 0.5) % 1;',
    '        const g1 = 1 - Math.abs(2 * this.ph - 1), g2 = 1 - Math.abs(2 * p2 - 1);',
    '        out[i] = this.read(this.ph * N + 2) * g1 + this.read(p2 * N + 2) * g2;',
    '      }',
    '      this.w = (this.w + 1) % this.L;',
    '    }',
    '    return true; } }',
    "registerProcessor('pitch-shift', PitchShift);"
  ].join('\n');

  var ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] };

  var V = {
    ctx: null, mic: null, src: null, dest: null, outTrack: null, analyser: null, chainNodes: [],
    peers: {}, on: false, mode: localStorage.getItem('ns_voice') || 'char', charDef: null,
    send: null, myId: function () { return 0; }, level: 0, workletReady: false, error: ''
  };

  V.init = function (opts) {
    V.send = opts.send; V.myId = opts.myId;
  };
  V.supported = function () { return !!(window.RTCPeerConnection); };
  V.micAllowed = function () { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.isSecureContext); };

  function ensureCtx() {
    if (!V.ctx) V.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (V.ctx.state === 'suspended') V.ctx.resume();
    return V.ctx;
  }

  // ---------- cadeia de efeitos ----------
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
      if (V.workletReady && vc.pitch !== 1) {
        var ps = new AudioWorkletNode(ctx, 'pitch-shift'); ps.port.postMessage(vc.pitch); link(ps);
      }
      if (vc.robot) {
        var ring = ctx.createGain(); ring.gain.value = 0;
        var osc = ctx.createOscillator(); osc.frequency.value = vc.robot; osc.connect(ring.gain); osc.start();
        V.chainNodes.push(osc);
        link(ring);
      }
      if (vc.drive) {
        var ws = ctx.createWaveShaper(), curve = new Float32Array(1024), k = vc.drive;
        for (var i = 0; i < 1024; i++) { var x = i / 512 - 1; curve[i] = (1 + k) * x / (1 + k * Math.abs(x)); }
        ws.curve = curve; link(ws);
        var tame = ctx.createGain(); tame.gain.value = 0.55; link(tame);
      }
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = vc.lp || 8000; link(lp);
      if (vc.echo) {
        var dl = ctx.createDelay(1); dl.delayTime.value = vc.echo;
        var fb = ctx.createGain(); fb.gain.value = 0.35;
        last.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(V.dest); dl.connect(V.analyser);
        V.chainNodes.push(dl, fb);
      }
    }
    var out = ctx.createGain(); out.gain.value = vc ? 1.4 : 1; link(out);
    out.connect(V.dest); out.connect(V.analyser);
  }

  V.setMode = function (mode, charDef) {
    V.mode = mode; if (charDef) V.charDef = charDef;
    localStorage.setItem('ns_voice', mode);
    if (V.src) buildChain();
  };

  // liga/desliga o microfone; retorna Promise<boolean>
  V.toggleMic = function () {
    if (!V.micAllowed()) {
      V.error = 'Para falar, abra o jogo pelo endereço online (https). Na rede de casa (http) o celular bloqueia o microfone.';
      return Promise.resolve(false);
    }
    if (V.mic) {
      V.on = !V.on;
      V.outTrack.enabled = V.on;
      V.send({ t: 'voice', on: V.on });
      return Promise.resolve(V.on);
    }
    var ctx = ensureCtx();
    var p = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    var w = (ctx.audioWorklet && !V.workletReady)
      ? ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }))).then(function () { V.workletReady = true; }).catch(function () {})
      : Promise.resolve();
    return Promise.all([p, w]).then(function (r) {
      V.mic = r[0];
      V.src = ctx.createMediaStreamSource(V.mic);
      V.dest = ctx.createMediaStreamDestination();
      V.analyser = ctx.createAnalyser(); V.analyser.fftSize = 512;
      buildChain();
      V.outTrack = V.dest.stream.getAudioTracks()[0];
      V.on = true; V.outTrack.enabled = true;
      for (var id in V.peers) attachTrack(V.peers[id]);
      V.send({ t: 'voice', on: true });
      return true;
    }).catch(function (e) {
      V.error = 'Microfone não liberado: ' + (e && e.message ? e.message : e);
      return false;
    });
  };

  var lvlBuf = null;
  V.isTalking = function () {
    if (!V.on || !V.analyser) return false;
    if (!lvlBuf) lvlBuf = new Uint8Array(V.analyser.fftSize);
    V.analyser.getByteTimeDomainData(lvlBuf);
    var s = 0; for (var i = 0; i < lvlBuf.length; i++) { var v = (lvlBuf[i] - 128) / 128; s += v * v; }
    var rms = Math.sqrt(s / lvlBuf.length);
    V.level = V.level * 0.7 + rms * 0.3;
    return V.level > 0.025;
  };

  // ---------- conexões com outros jogadores ----------
  function attachTrack(peer) {
    if (!peer.tr || !V.outTrack) return;
    try { peer.tr.sender.replaceTrack(V.outTrack); } catch (e) {}
  }
  function makePeer(id) {
    var pc = new RTCPeerConnection(ICE);
    var peer = { id: id, pc: pc, tr: null, queue: [], audio: new Audio(), ready: false };
    peer.audio.autoplay = true; peer.audio.setAttribute('playsinline', '');
    pc.onicecandidate = function (e) { if (e.candidate) V.send({ t: 'rtc', to: id, d: { c: e.candidate } }); };
    pc.ontrack = function (e) {
      peer.audio.srcObject = (e.streams && e.streams[0]) || new MediaStream([e.track]);
      var pr = peer.audio.play(); if (pr && pr.catch) pr.catch(function () {});
    };
    V.peers[id] = peer;
    return peer;
  }
  V.connect = function (id) { // eu inicio a conexão
    if (!V.supported() || V.peers[id]) return;
    var peer = makePeer(id);
    peer.tr = peer.pc.addTransceiver('audio', { direction: 'sendrecv' });
    attachTrack(peer);
    peer.pc.createOffer().then(function (o) { return peer.pc.setLocalDescription(o); }).then(function () {
      V.send({ t: 'rtc', to: id, d: { sdp: peer.pc.localDescription } });
    }).catch(function () {});
  };
  V.onSignal = function (from, d) {
    if (!V.supported()) return;
    var peer = V.peers[from];
    if (d.sdp) {
      if (d.sdp.type === 'offer') {
        if (peer) V.drop(from);
        peer = makePeer(from);
        peer.pc.setRemoteDescription(d.sdp).then(function () {
          peer.tr = peer.pc.getTransceivers()[0];
          if (peer.tr) peer.tr.direction = 'sendrecv';
          attachTrack(peer);
          peer.ready = true; flush(peer);
          return peer.pc.createAnswer();
        }).then(function (a) { return peer.pc.setLocalDescription(a); }).then(function () {
          V.send({ t: 'rtc', to: from, d: { sdp: peer.pc.localDescription } });
        }).catch(function () {});
      } else if (peer) {
        peer.pc.setRemoteDescription(d.sdp).then(function () { peer.ready = true; flush(peer); }).catch(function () {});
      }
    } else if (d.c) {
      if (!peer) return;
      if (peer.ready) peer.pc.addIceCandidate(d.c).catch(function () {});
      else peer.queue.push(d.c);
    }
  };
  function flush(peer) { peer.queue.splice(0).forEach(function (c) { peer.pc.addIceCandidate(c).catch(function () {}); }); }
  V.drop = function (id) {
    var p = V.peers[id]; if (!p) return;
    try { p.pc.close(); } catch (e) {}
    p.audio.srcObject = null;
    delete V.peers[id];
  };
  // volume pela distância (chat de proximidade, mas sempre audível)
  V.setVolume = function (id, dist, dead) {
    var p = V.peers[id]; if (!p) return;
    p.audio.volume = Math.max(0.25, Math.min(1, 1.2 - dist / 45));
  };
  V.stop = function () {
    Object.keys(V.peers).forEach(V.drop);
    if (V.mic) V.mic.getTracks().forEach(function (t) { t.stop(); });
    V.chainNodes.forEach(function (n) { try { n.disconnect(); } catch (e) {} });
    V.mic = V.src = V.dest = V.outTrack = V.analyser = null; V.on = false; V.chainNodes = [];
  };

  window.VOICE = V;
})();
