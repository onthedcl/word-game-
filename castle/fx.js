/* Castle's Gammon Salmon: pageantry. Sounds (made on the fly, no files), banners, pops, sparkles,
 * confetti and board shakes. Everything here is decoration: the game works the same without it. */
(function () {
  'use strict';
  const MUTE_KEY = 'castle-muted';
  let muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}
  let ac = null;
  function ctx() {
    if (muted) return null;
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  // browsers only allow sound after a tap, so wake the audio on the first one
  document.addEventListener('pointerdown', () => { if (!muted) ctx(); }, { once: true });

  function tone(freq, start, dur, type, vol, slideTo) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + start;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(start, dur, vol, freq) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + start;
    const buf = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * dur)), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 2500; f.Q.value = 1.2;
    const g = a.createGain(); g.gain.value = vol || 0.4;
    src.connect(f).connect(g).connect(a.destination);
    src.start(t);
  }

  const SOUNDS = {
    dice() { let t = 0; for (let i = 0; i < 6; i++) { noise(t, 0.05, 0.5, 1800 + Math.random() * 2200); t += 0.04 + Math.random() * 0.05; } },
    clack() { noise(0, 0.04, 0.6, 3200); tone(700, 0, 0.06, 'triangle', 0.12); },
    hit() { tone(180, 0, 0.35, 'sine', 0.5, 50); noise(0, 0.12, 0.7, 900); },
    ouch() { tone(420, 0, 0.18, 'square', 0.12, 220); tone(300, 0.16, 0.3, 'square', 0.1, 140); noise(0, 0.12, 0.6, 900); },
    off() { tone(880, 0, 0.18, 'sine', 0.18); tone(1320, 0.09, 0.3, 'sine', 0.16); },
    doubles() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.22, 'triangle', 0.16)); },
    turn() { tone(660, 0, 0.12, 'sine', 0.1); tone(990, 0.08, 0.16, 'sine', 0.08); },
    win() {
      const n = [523, 659, 784, 1047, 784, 1047];
      const d = [0, .12, .24, .36, .56, .68];
      n.forEach((f, i) => { tone(f, d[i], i === 5 ? 0.8 : 0.2, 'sawtooth', 0.09); tone(f * 2, d[i], i === 5 ? 0.8 : 0.2, 'triangle', 0.05); });
    },
    lose() { [392, 370, 349, 294].forEach((f, i) => tone(f, i * 0.32, i === 3 ? 0.9 : 0.3, 'sawtooth', 0.09, i === 3 ? 262 : null)); }
  };
  function sound(name) { try { if (!muted && SOUNDS[name]) SOUNDS[name](); } catch (e) {} }

  // ---------- visual layer ----------
  const layer = document.createElement('div');
  layer.className = 'fx-layer';
  document.body.appendChild(layer);
  const canvas = document.createElement('canvas');
  canvas.className = 'fx-canvas';
  document.body.appendChild(canvas);
  const c2 = canvas.getContext('2d');
  let parts = [], running = false;
  function size() { const r = window.devicePixelRatio || 1; canvas.width = innerWidth * r; canvas.height = innerHeight * r; c2.setTransform(r, 0, 0, r, 0, 0); }
  size(); window.addEventListener('resize', size);
  const COLORS = ['#ffd400', '#fa8072', '#fff4c4', '#f5b700', '#ff8c69', '#ffffff'];
  function tick() {
    c2.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life > 0);
    for (const p of parts) {
      p.vy += p.g; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
      c2.save(); c2.globalAlpha = Math.min(1, p.life / 30); c2.translate(p.x, p.y); c2.rotate(p.rot);
      if (p.emoji) { c2.font = `${p.s}px serif`; c2.fillText(p.emoji, -p.s / 2, p.s / 2); }
      else if (p.star) { c2.fillStyle = p.c; c2.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? p.s / 2.5 : p.s; c2.lineTo(Math.cos(k * Math.PI / 5) * r, Math.sin(k * Math.PI / 5) * r); } c2.fill(); }
      else { c2.fillStyle = p.c; c2.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); }
      c2.restore();
    }
    if (parts.length) requestAnimationFrame(tick); else { running = false; c2.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function go() { if (!running) { running = true; requestAnimationFrame(tick); } }

  // a little starburst at a screen point
  function burst(x, y, n, opts) {
    opts = opts || {};
    for (let i = 0; i < (n || 24); i++) {
      const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * (opts.speed || 5);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, g: 0.12, rot: Math.random() * 6, vr: (Math.random() - .5) * .3,
        s: 6 + Math.random() * 8, c: COLORS[i % COLORS.length], life: 50 + Math.random() * 30, star: opts.star !== false, emoji: null });
    }
    go();
  }
  // confetti raining down the whole screen, with the odd fish
  function confetti(big) {
    const n = big ? 260 : 150;
    for (let i = 0; i < n; i++) {
      parts.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.6, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 3,
        g: 0.05, rot: Math.random() * 6, vr: (Math.random() - .5) * .25, s: 8 + Math.random() * 10, c: COLORS[i % COLORS.length],
        life: 220 + Math.random() * 80, star: false, emoji: i % 14 === 0 ? (i % 28 === 0 ? '🐟' : '⭐') : null });
    }
    go();
  }

  function banner(text, kind) {
    const el = document.createElement('div');
    el.className = 'fx-banner ' + (kind || '');
    el.innerHTML = text;
    layer.appendChild(el);
    setTimeout(() => el.remove(), kind === 'huge' ? 2600 : 1700);
  }
  function pop(x, y, text, kind) {
    const el = document.createElement('div');
    el.className = 'fx-pop ' + (kind || '');
    el.textContent = text;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  }
  function shake(el, hard) {
    if (!el) return;
    el.classList.remove('fx-shake', 'fx-shake-hard'); void el.offsetWidth;
    el.classList.add(hard ? 'fx-shake-hard' : 'fx-shake');
  }

  window.FX = {
    sound, burst, confetti, banner, pop, shake,
    get muted() { return muted; },
    toggleMute() { muted = !muted; try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) {} if (!muted) { ctx(); sound('turn'); } return muted; }
  };
})();
