/* Ember Sigil Duel — synthesized sound effects (WebAudio, no audio files). */
'use strict';

var Sfx = (function () {
  var ctx = null;
  var muted = false;

  function ensureCtx() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted) return;
    var ac = ensureCtx();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.16, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, delay) {
    if (muted) return;
    var ac = ensureCtx();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(ac.sampleRate * dur));
    var buffer = ac.createBuffer(1, len, ac.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ac.createBufferSource();
    src.buffer = buffer;
    var filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    var gain = ac.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  }

  return {
    unlock: function () { ensureCtx(); },
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },
    draw:    function () { noise(0.12, 0.08); tone(660, 0.09, 'triangle', 0.06, 880); },
    play:    function () { tone(392, 0.14, 'triangle', 0.16, 587); noise(0.08, 0.1); },
    summon:  function () { tone(262, 0.2, 'sawtooth', 0.07, 523); tone(523, 0.24, 'triangle', 0.14, 784, 0.07); },
    attack:  function () { noise(0.16, 0.22); tone(180, 0.18, 'square', 0.1, 70); },
    hurt:    function () { tone(220, 0.22, 'sawtooth', 0.13, 110); },
    heal:    function () { tone(523, 0.3, 'sine', 0.13, 784); tone(784, 0.34, 'sine', 0.1, 1046, 0.1); },
    shield:  function () { tone(880, 0.22, 'triangle', 0.12, 660); },
    combo:   function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.14, null, i * 0.07); }); },
    death:   function () { tone(330, 0.4, 'sawtooth', 0.1, 55); noise(0.3, 0.14); },
    turn:    function () { tone(440, 0.12, 'triangle', 0.1, 440); tone(660, 0.16, 'triangle', 0.1, 660, 0.1); },
    error:   function () { tone(160, 0.16, 'square', 0.09, 130); },
    win:     function () { [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone(f, 0.5, 'triangle', 0.16, null, i * 0.13); }); },
    lose:    function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.55, 'triangle', 0.15, null, i * 0.17); }); },
  };
})();
