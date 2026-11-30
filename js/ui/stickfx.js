/* Lớp đồ họa & âm thanh cho sân 2D người que:
 * sân vận động + khán giả, bảng LED, thời tiết / ngày-đêm, máy quay truyền hình (bám bóng, zoom, rung),
 * phát lại chậm bàn thắng, vệt bóng, bụi cỏ, pháo giấy, bảng tỉ số kiểu TV, bản đồ nhỏ, âm thanh tổng hợp. */
(function () {
  const FC = window.FC;
  const SM = FC.StickMatch;
  if (!SM) return;
  const P = SM.prototype;
  const L = 105, W = 68, CY = W / 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rand = (a, b) => a + Math.random() * (b - a);
  const rgb = (h) => { h = String(h || "#888").replace("#", ""); if (h.length === 3) h = h.split("").map((c) => c + c).join(""); const n = parseInt(h, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return `rgb(${Math.round(x[0] + (y[0] - x[0]) * t)},${Math.round(x[1] + (y[1] - x[1]) * t)},${Math.round(x[2] + (y[2] - x[2]) * t)})`; };
  const lum = (h) => { const c = rgb(h); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; };
  const hash = (s) => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
  const FONT = '"Be Vietnam Pro", system-ui, sans-serif';

  // ================= ÂM THANH (WebAudio, tự tổng hợp) =================
  class Sound {
    constructor() { this.on = false; this.ac = null; }
    enable(on) {
      this.on = !!on;
      if (this.on && !this.ac) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) { this.on = false; return; }
          this.ac = new AC();
          const n = this.ac.sampleRate * 2;
          const buf = this.ac.createBuffer(1, n, this.ac.sampleRate);
          const d = buf.getChannelData(0);
          for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
          this.noise = buf;
          this.master = this.ac.createGain();
          this.master.gain.value = 0.7;
          this.master.connect(this.ac.destination);
          // nền tiếng khán giả
          const src = this.ac.createBufferSource(); src.buffer = buf; src.loop = true;
          const bp = this.ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 520; bp.Q.value = 0.6;
          const lp = this.ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1600;
          this.crowd = this.ac.createGain(); this.crowd.gain.value = 0;
          src.connect(bp); bp.connect(lp); lp.connect(this.crowd); this.crowd.connect(this.master);
          src.start();
        } catch (e) { this.on = false; }
      }
      if (this.ac) {
        if (this.on && this.ac.state === "suspended") this.ac.resume();
        this.master.gain.setTargetAtTime(this.on ? 0.7 : 0, this.ac.currentTime, 0.05);
      }
    }
    ok() { return this.on && this.ac && this.ac.state === "running"; }
    bed(level) { if (this.ok()) this.crowd.gain.setTargetAtTime(0.035 + level * 0.11, this.ac.currentTime, 0.4); }
    burst(dur, freq, q, peak, attack = 0.15) {
      if (!this.ok()) return;
      const a = this.ac, t = a.currentTime;
      const s = a.createBufferSource(); s.buffer = this.noise;
      const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
      const g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + dur + 0.05);
    }
    roar() { this.burst(4.2, 650, 0.5, 0.55, 0.25); this.burst(3.2, 1400, 0.8, 0.18, 0.2); }
    ooh() { this.burst(1.3, 480, 1.2, 0.22, 0.25); }
    net() { this.burst(0.35, 3200, 0.7, 0.12, 0.01); }
    kick(power = 1) {
      if (!this.ok()) return;
      const a = this.ac, t = a.currentTime;
      const o = a.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.09);
      const g = a.createGain(); g.gain.setValueAtTime(0.25 * power, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.14);
    }
    whistle(blasts = 1, long = false) {
      if (!this.ok()) return;
      const a = this.ac;
      let t = a.currentTime + 0.02;
      for (let i = 0; i < blasts; i++) {
        const dur = long && i === blasts - 1 ? 0.9 : 0.22;
        const g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.02); g.gain.setValueAtTime(0.09, t + dur - 0.04); g.gain.linearRampToValueAtTime(0, t + dur);
        const lfo = a.createOscillator(); lfo.frequency.value = 32; const lg = a.createGain(); lg.gain.value = 90; lfo.connect(lg);
        for (const fr of [2750, 2890]) { const o = a.createOscillator(); o.type = "triangle"; o.frequency.value = fr; lg.connect(o.frequency); o.connect(g); o.start(t); o.stop(t + dur); }
        lfo.start(t); lfo.stop(t + dur);
        g.connect(this.master);
        t += dur + 0.12;
      }
    }
  }
  const SOUND = new Sound();
  FC.matchSound = SOUND;

  // ================= Khởi tạo khung cảnh =================
  P.initFx = function () {
    const sim = this.sim;
    const f = sim.fx || {};
    const seed = hash(String(f.id || "") + (f.date || "") + sim.sides[0].club.id);
    const r = (k) => ((hash(seed + ":" + k) % 1000) / 1000);
    const month = +((f.date || "2026-10-01").slice(5, 7));
    const country = sim.sides[0].club.country;
    const cold = ["ENG", "SCO", "GER", "NOR", "SWE", "DEN", "POL", "CZE", "AUT", "SUI", "NED", "BEL", "KOR", "CHN", "JPN", "USA", "CRO"].includes(country);
    const winter = [12, 1, 2].includes(month);
    let weather = "clear";
    if (cold && winter && r("snow") < 0.22) weather = "snow";
    else if (r("rain") < 0.2) weather = "rain";
    else if (r("cloud") < 0.25) weather = "cloud";
    const tod = r("tod") < 0.5 ? "night" : r("tod2") < 0.5 ? "dusk" : "day";
    this.fx = {
      weather, tod, zoom: 1, camX: null, camY: null, shake: 0, mode: (FC.Game.s && FC.Game.s.settings && FC.Game.s.settings.cam) || "tv",
      trail: [], parts: [], confetti: [], flashes: [], hype: 0.2, cheer: [0, 0], led: null, ledT: 0,
      frames: [], replay: null, lastReal: performance.now(), drops: [], recT: 0,
    };
    const n = weather === "rain" ? 240 : weather === "snow" ? 170 : 0;
    for (let i = 0; i < n; i++) this.fx.drops.push({ x: Math.random(), y: Math.random(), s: rand(0.6, 1.4) });
    this.buildScene();
  };
  P.weatherLabel = function () {
    const fx = this.fx;
    return `${{ day: "☀️ Ban ngày", dusk: "🌇 Hoàng hôn", night: "🌙 Đêm" }[fx.tod]} · ${{ clear: "Trời quang", cloud: "Nhiều mây", rain: "🌧️ Mưa", snow: "❄️ Tuyết" }[fx.weather]}`;
  };

  // Bố cục mới: chừa chỗ cho khán đài phía trên
  const oResize = P.resize;
  P.resize = function () {
    oResize.call(this);
    const w = this.cw, h = Math.round(w * 0.62);
    const dpr = this.dpr;
    this.cv.style.height = h + "px";
    this.cv.height = Math.round(h * dpr);
    this.ch = h;
    this.mt = h * 0.22; this.mb = h * 0.035;
    this.wf = w * 0.74; this.wn = w * 0.97;
    if (this.fx) this.buildScene();
  };

  // Khán giả (toạ độ màn hình ở mức zoom 1)
  P.buildScene = function () {
    const fx = this.fx;
    const k0 = this.kit[0], k1 = this.kit[1];
    const neutral = !!(this.sim.fx && this.sim.fx.neutral);
    const fans = [];
    const add = (x, y, side) => {
      const p = this.pj(x, y);
      const col = side === 1 ? (Math.random() < 0.7 ? k1.shirt : k1.trim) : Math.random() < 0.65 ? k0.shirt : Math.random() < 0.5 ? k0.trim : ["#2b2b33", "#3a3f55", "#d9d9d9", "#553333"][(Math.random() * 4) | 0];
      fans.push({ x: p[0] + rand(-0.3, 0.3) * p[2], y: p[1], s: p[2] * rand(0.95, 1.2), col: fx.weather === "rain" && Math.random() < 0.35 ? "#20232c" : col, side, ph: Math.random() * 6.28, sp: rand(4, 7) });
    };
    // Khán đài chính phía xa: 2 tầng
    for (let row = 0; row < 12; row++) {
      if (row === 6) continue; // hành lang giữa 2 tầng
      const y = -2.4 - row * 1.15;
      for (let x = -12; x <= 117; x += 1.05) {
        const away = neutral ? x > 52.5 : x > 92;
        if (Math.random() < 0.06) continue;
        add(x + (row % 2) * 0.5, y, away ? 1 : 0);
      }
    }
    // Khán đài sau 2 khung thành
    for (const sideX of [-1, 1]) {
      for (let col = 0; col < 7; col++) {
        const x = sideX < 0 ? -3.5 - col * 1.25 : L + 3.5 + col * 1.25;
        for (let y = -1; y <= W + 1; y += 1.2) {
          if (Math.random() < 0.08) continue;
          add(x, y, !neutral && sideX > 0 && this.dir(1) < 0 ? 1 : neutral ? (sideX > 0 ? 1 : 0) : 0);
        }
      }
    }
    fans.sort((a, b) => a.y - b.y);
    const groups = new Map();
    fans.forEach((f, i) => { if (!groups.has(f.col)) groups.set(f.col, []); groups.get(f.col).push(i); });
    fx.fans = fans; fx.fanGroups = groups;
    fx.static = null;
  };

  // ================= Lớp tĩnh (bầu trời, khán đài, mặt sân) được vẽ sẵn =================
  P.buildStatic = function () {
    const fx = this.fx;
    const res = Math.min(3, this.dpr * 1.8);
    const cv = document.createElement("canvas");
    cv.width = Math.round(this.cw * res); cv.height = Math.round(this.ch * res);
    const c = cv.getContext("2d");
    c.scale(res, res);
    const real = this.ctx;
    this.ctx = c;
    try { this.drawSky(); this.drawStands(); this.drawPitchFx(); } finally { this.ctx = real; }
    fx.static = cv;
  };

  P.drawSky = function () {
    const c = this.ctx, fx = this.fx;
    const g = c.createLinearGradient(0, 0, 0, this.mt);
    if (fx.tod === "night") { g.addColorStop(0, "#04060f"); g.addColorStop(1, "#141a33"); }
    else if (fx.tod === "dusk") { g.addColorStop(0, "#2b2050"); g.addColorStop(0.6, "#c2577a"); g.addColorStop(1, "#f3a35a"); }
    else if (fx.weather === "rain" || fx.weather === "cloud" || fx.weather === "snow") { g.addColorStop(0, "#67707e"); g.addColorStop(1, "#a9b1bc"); }
    else { g.addColorStop(0, "#3f86d6"); g.addColorStop(1, "#a9d3f5"); }
    c.fillStyle = g;
    c.fillRect(0, 0, this.cw, this.ch);
    if (fx.tod === "night") {
      c.fillStyle = "rgba(255,255,255,0.7)";
      for (let i = 0; i < 40; i++) c.fillRect(Math.random() * this.cw, Math.random() * this.mt * 0.4, 1, 1);
    }
    if (fx.weather !== "clear" || fx.tod === "day") {
      c.fillStyle = fx.weather === "clear" ? "rgba(255,255,255,0.55)" : "rgba(220,225,232,0.45)";
      for (let i = 0; i < (fx.weather === "clear" ? 4 : 9); i++) {
        const x = Math.random() * this.cw, y = Math.random() * this.mt * 0.3, s = rand(20, 60) * (this.cw / 900);
        for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(x + k * s * 0.5, y + (k % 2) * s * 0.12, s * 0.5, s * 0.22, 0, 0, Math.PI * 2); c.fill(); }
      }
    }
  };

  P.quad = function (pts, fill, stroke) {
    const c = this.ctx;
    c.beginPath();
    pts.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.stroke(); }
  };

  P.drawStands = function () {
    const fx = this.fx, c = this.ctx;
    const dark = fx.tod === "night" ? 0.55 : fx.tod === "dusk" ? 0.3 : 0.12;
    const base = mix("#6d7380", "#0b0d14", dark);
    const pj = (x, y) => this.pj(x, y);
    // mái che
    const roofY = -16.2;
    const a = pj(-16, roofY), b = pj(121, roofY);
    this.quad([[a[0], a[1]], [b[0], b[1]], [b[0] + 6, b[1] - this.ch * 0.05], [a[0] - 6, a[1] - this.ch * 0.05]], mix("#30343f", "#05060a", dark));
    c.fillStyle = mix("#9aa1ad", "#1a1d26", dark);
    c.fillRect(a[0], a[1] - 3, b[0] - a[0], 3);
    // khán đài chính
    this.quad([pj(-14, -1.5), pj(119, -1.5), pj(119, roofY), pj(-14, roofY)], base);
    // dải trang trí giữa 2 tầng (màu CLB chủ nhà)
    this.quad([pj(-14, -9.0), pj(119, -9.0), pj(119, -10.1), pj(-14, -10.1)], mix(this.kit[0].shirt, "#000", 0.25 + dark * 0.5));
    // khán đài 2 bên sau khung thành
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? -2.5 : L + 2.5, x1 = s < 0 ? -13.5 : L + 13.5;
      this.quad([pj(x0, -1.5), pj(x1, -1.5), pj(x1, W + 3), pj(x0, W + 3)], mix("#5d6370", "#090a10", dark));
    }
    // tháp đèn
    if (fx.tod !== "day") {
      for (const x of [-10, 30, 75, 115]) {
        const p = pj(x, roofY - 0.5);
        const gl = c.createRadialGradient(p[0], p[1] - 8, 1, p[0], p[1] - 8, this.cw * 0.09);
        gl.addColorStop(0, "rgba(255,255,240,0.95)"); gl.addColorStop(0.15, "rgba(255,250,220,0.45)"); gl.addColorStop(1, "rgba(255,250,220,0)");
        c.fillStyle = gl; c.fillRect(p[0] - this.cw * 0.1, p[1] - 8 - this.cw * 0.1, this.cw * 0.2, this.cw * 0.2);
        c.fillStyle = "#fffdf0"; c.fillRect(p[0] - 7, p[1] - 11, 14, 5);
      }
    }
  };

  P.drawPitchFx = function () {
    const c = this.ctx, fx = this.fx;
    const pj = (x, y) => this.pj(x, y);
    const g1 = fx.weather === "snow" ? "#3d8a4a" : "#2f8f3e", g2 = fx.weather === "snow" ? "#37804a" : "#2a8338";
    // vùng cỏ quanh sân
    this.quad([pj(-4, -1.4), pj(L + 4, -1.4), pj(L + 4, W + 3), pj(-4, W + 3)], "#276f33");
    // sọc cắt cỏ dọc + ngang (ô bàn cờ nhẹ)
    const N = 16;
    for (let k = 0; k < N; k++) {
      const x0 = (k / N) * L, x1 = ((k + 1) / N) * L;
      this.quad([pj(x0, 0), pj(x1, 0), pj(x1, W), pj(x0, W)], k % 2 ? g1 : g2);
    }
    for (let k = 0; k < 8; k++) {
      if (k % 2) continue;
      const y0 = (k / 8) * W, y1 = ((k + 1) / 8) * W;
      this.quad([pj(0, y0), pj(L, y0), pj(L, y1), pj(0, y1)], "rgba(255,255,255,0.035)");
    }
    // hạt cỏ
    for (let i = 0; i < 1400; i++) {
      const p = pj(Math.random() * L, Math.random() * W);
      c.fillStyle = Math.random() < 0.5 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.05)";
      c.fillRect(p[0], p[1], 1.2, 1.2);
    }
    // vạch kẻ (dùng hàm vẽ sân gốc phần vạch)
    c.strokeStyle = "rgba(255,255,255,0.9)";
    c.lineWidth = Math.max(1, this.cw / 520);
    c.lineCap = "round"; c.lineJoin = "round";
    this.line([[0, 0], [L, 0], [L, W], [0, W], [0, 0]]);
    this.line([[L / 2, 0], [L / 2, W]]);
    this.arc(L / 2, CY, 9.15, 0, Math.PI * 2, 48);
    for (const s of [0, 1]) {
      const x0 = s ? L : 0, d = s ? -1 : 1;
      this.line([[x0, CY - 20.16], [x0 + d * 16.5, CY - 20.16], [x0 + d * 16.5, CY + 20.16], [x0, CY + 20.16]]);
      this.line([[x0, CY - 9.16], [x0 + d * 5.5, CY - 9.16], [x0 + d * 5.5, CY + 9.16], [x0, CY + 9.16]]);
      const a = Math.acos(5.5 / 9.15);
      if (s) this.arc(L - 11, CY, 9.15, Math.PI - a, Math.PI + a, 16); else this.arc(11, CY, 9.15, -a, a, 16);
    }
    c.fillStyle = "#fff";
    for (const [x, y] of [[11, CY], [L - 11, CY], [L / 2, CY]]) { const p = pj(x, y); c.beginPath(); c.arc(p[0], p[1], Math.max(1.5, p[2] * 0.3), 0, Math.PI * 2); c.fill(); }
    // cờ góc
    for (const [x, y] of [[0, 0], [L, 0], [0, W], [L, W]]) {
      const p = pj(x, y);
      c.strokeStyle = "#ddd"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - p[2] * 1.8); c.stroke();
      c.fillStyle = "#ffd21f"; c.beginPath(); c.moveTo(p[0], p[1] - p[2] * 1.8); c.lineTo(p[0] + p[2] * 0.8, p[1] - p[2] * 1.55); c.lineTo(p[0], p[1] - p[2] * 1.3); c.fill();
    }
    // bóng râm mái che (ban ngày) / ánh đèn (đêm)
    if (fx.tod === "day" && fx.weather === "clear") this.quad([pj(-4, -1.4), pj(L + 4, -1.4), pj(L + 4, 9), pj(-4, 15)], "rgba(0,0,0,0.13)");
    if (fx.tod === "dusk") this.quad([pj(-4, -1.4), pj(L + 4, -1.4), pj(L + 4, W + 3), pj(-4, W + 3)], "rgba(255,140,60,0.07)");
    if (fx.weather === "rain") {
      const g = c.createLinearGradient(0, this.mt, 0, this.ch);
      g.addColorStop(0, "rgba(180,200,230,0.12)"); g.addColorStop(1, "rgba(20,30,50,0.1)");
      this.quad([pj(-4, -1.4), pj(L + 4, -1.4), pj(L + 4, W + 3), pj(-4, W + 3)], g);
    }
    if (fx.weather === "snow") {
      for (let i = 0; i < 900; i++) {
        const edge = Math.random() < 0.5;
        const p = pj(edge ? (Math.random() < 0.5 ? rand(-4, 3) : rand(L - 3, L + 4)) : Math.random() * L, edge ? Math.random() * W : Math.random() < 0.5 ? rand(-1.4, 2) : rand(W - 2, W + 3));
        c.fillStyle = "rgba(255,255,255,0.55)"; c.fillRect(p[0], p[1], 2, 1.5);
      }
    }
  };

  // ================= Bảng LED =================
  const ADS = ["PITCH BOSS 27", "BÓNG ĐÁ LÀ ĐAM MÊ", "FAIR PLAY", "CỔ VŨ VĂN MINH", "MÙA GIẢI 2026/27", "VÌ MỘT SÂN CỎ XANH"];
  P.drawLED = function () {
    const c = this.ctx, fx = this.fx;
    const segs = 8;
    const glow = fx.tod === "night" ? 1 : 0.85;
    for (let i = 0; i < segs; i++) {
      const x0 = -2 + (i / segs) * (L + 4), x1 = -2 + ((i + 1) / segs) * (L + 4) - 0.3;
      const a = this.pj(x0, -1.1), b = this.pj(x1, -1.1);
      const hgt = a[2] * 0.95;
      const goal = fx.led && fx.led.t > 0;
      const col = goal ? (Math.floor(fx.led.t * 6) % 2 ? fx.led.col : "#111") : "#0b0f1d";
      c.fillStyle = col;
      c.fillRect(a[0], a[1] - hgt, b[0] - a[0], hgt);
      c.save();
      c.beginPath(); c.rect(a[0], a[1] - hgt, b[0] - a[0], hgt); c.clip();
      c.font = `900 ${Math.max(6, hgt * 0.72)}px ${FONT}`;
      c.textBaseline = "middle";
      const txt = goal ? "VÀO!!!   VÀO!!!   VÀO!!!   " : ADS[Math.floor(fx.ledT / 9) % ADS.length] + "   ·   " + this.sim.sides[0].club.name.toUpperCase() + "   ·   ";
      const tw = c.measureText(txt).width;
      const rib0 = this.pj(-2, -1.1)[0];
      let xs = rib0 - ((fx.ledT * 45) % tw);
      while (xs + tw < a[0]) xs += tw;
      c.fillStyle = goal ? (lum(fx.led.col) > 0.6 ? "#111" : "#fff") : `rgba(255,215,90,${glow})`;
      for (; xs < b[0]; xs += tw) c.fillText(txt, xs, a[1] - hgt / 2);
      c.restore();
    }
  };

  // ================= Khán giả =================
  P.drawCrowd = function () {
    const c = this.ctx, fx = this.fx, t = this.t;
    const dark = fx.tod === "night" ? 0.35 : fx.tod === "dusk" ? 0.2 : 0;
    const hype = fx.hype;
    for (const [col, idx] of fx.fanGroups) {
      c.fillStyle = dark ? mix(col, "#000", dark) : col;
      c.beginPath();
      for (const i of idx) {
        const f = fx.fans[i];
        const cheer = f.side >= 0 ? fx.cheer[f.side] : 0;
        const amp = (0.06 + hype * 0.25 + cheer * 1.1) * f.s;
        const dy = Math.abs(Math.sin(t * f.sp * (0.6 + cheer) + f.ph)) * amp;
        c.rect(f.x - f.s * 0.32, f.y - f.s * 0.85 - dy, f.s * 0.64, f.s * 0.62);
        if (cheer > 0.3) c.rect(f.x - f.s * 0.45, f.y - f.s * 1.35 - dy, f.s * 0.9, f.s * 0.18); // khăn/tay giơ cao
      }
      c.fill();
    }
    c.fillStyle = dark ? mix("#e8c7a4", "#000", dark) : "#e8c7a4";
    c.beginPath();
    for (const f of fx.fans) {
      const cheer = f.side >= 0 ? fx.cheer[f.side] : 0;
      const amp = (0.06 + hype * 0.25 + cheer * 1.1) * f.s;
      const dy = Math.abs(Math.sin(t * f.sp * (0.6 + cheer) + f.ph)) * amp;
      c.rect(f.x - f.s * 0.2, f.y - f.s * 1.12 - dy, f.s * 0.4, f.s * 0.3);
    }
    c.fill();
    // đèn flash máy ảnh
    if (fx.tod !== "day" || hype > 0.5) {
      const n = Math.random() < 0.15 + hype * 0.6 ? 1 + ((hype * 4) | 0) : 0;
      for (let i = 0; i < n; i++) { const f = fx.fans[(Math.random() * fx.fans.length) | 0]; fx.flashes.push({ x: f.x, y: f.y - f.s, t: 0.08 }); }
      c.fillStyle = "rgba(255,255,255,0.95)";
      for (const fl of fx.flashes) { c.beginPath(); c.arc(fl.x, fl.y, 1.6, 0, 6.28); c.fill(); }
    }
  };

  // ================= Hiệu ứng (vệt bóng, bụi, pháo giấy, thời tiết) =================
  P.fxUpdate = function (dt, rdt) {
    const fx = this.fx, b = this.ball;
    fx.ledT += rdt;
    if (fx.led) { fx.led.t -= rdt; if (fx.led.t <= 0) fx.led = null; }
    fx.hype = Math.max(0.15, fx.hype - rdt * 0.08);
    const near = Math.min(b.x, L - b.x);
    if (near < 18 && b.y > 12 && b.y < W - 12) fx.hype = Math.min(1, fx.hype + rdt * 0.25);
    fx.cheer = fx.cheer.map((v) => Math.max(0, v - rdt * 0.18));
    fx.shake = Math.max(0, fx.shake - rdt * 1.8);
    fx.flashes = fx.flashes.filter((f) => (f.t -= rdt) > 0);
    // vệt bóng
    const sp = b.fl ? Math.hypot(b.fl.tx - b.fl.fx, b.fl.ty - b.fl.fy) / Math.max(0.05, b.fl.dur) : 0;
    if (sp > 18 || b.z > 1.2) fx.trail.push({ x: b.x, y: b.y, z: b.z, a: 1 });
    fx.trail.forEach((p) => (p.a -= rdt * 3.2));
    fx.trail = fx.trail.filter((p) => p.a > 0).slice(-24);
    // hạt
    for (const p of fx.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 9 * dt; p.life -= dt; if (p.z < 0) { p.z = 0; p.vz *= -0.3; } }
    fx.parts = fx.parts.filter((p) => p.life > 0);
    for (const p of fx.confetti) { p.y += p.vy * rdt; p.x += Math.sin(p.ph + this.t * 3) * 20 * rdt + p.vx * rdt; p.rot += p.vr * rdt; p.life -= rdt; }
    fx.confetti = fx.confetti.filter((p) => p.life > 0 && p.y < this.ch + 20);
    for (const d of fx.drops) {
      if (fx.weather === "rain") { d.y += rdt * 1.6 * d.s; d.x -= rdt * 0.25; } else { d.y += rdt * 0.12 * d.s; d.x += Math.sin(this.t + d.s * 9) * rdt * 0.03; }
      if (d.y > 1) { d.y -= 1; d.x = Math.random(); }
      if (d.x < 0) d.x += 1;
    }
    // ghi lại khung hình cho phát lại
    if (!fx.replay) {
      fx.recT += dt;
      if (fx.recT >= 1 / 30) {
        fx.recT = 0;
        fx.frames.push({
          t: this.t,
          figs: this.figs.map((f) => ({ f, x: f.x, y: f.y, state: f.state, face: f.face, phase: f.phase, moving: f.moving, dive: f.dive, stateT: f.stateT, card: f.card })),
          ref: { x: this.ref.x, y: this.ref.y, face: this.ref.face, phase: this.ref.phase, moving: this.ref.moving, card: this.ref.card, state: this.ref.state },
          ball: { x: b.x, y: b.y, z: b.z, spin: b.spin, owner: b.owner },
        });
        const cut = this.t - 8;
        while (fx.frames.length && fx.frames[0].t < cut) fx.frames.shift();
      }
    }
    SOUND.bed(fx.hype);
  };
  P.dust = function (x, y, n = 6, col = "rgba(90,70,40,0.55)") {
    for (let i = 0; i < n; i++) this.fx.parts.push({ x, y, z: 0.1, vx: rand(-2, 2), vy: rand(-2, 2), vz: rand(1, 3), life: rand(0.3, 0.6), col });
  };
  P.goalFx = function (side) {
    const fx = this.fx;
    const col = this.kit[side].shirt, col2 = this.kit[side].trim;
    fx.cheer[side] = 1;
    fx.hype = 1;
    fx.shake = 1;
    fx.led = { t: 5, col };
    for (let i = 0; i < 160; i++) fx.confetti.push({ x: Math.random() * this.cw, y: rand(-this.ch * 0.6, 0), vx: rand(-15, 15), vy: rand(50, 110), ph: Math.random() * 6, rot: Math.random() * 6, vr: rand(-6, 6), life: 6, col: Math.random() < 0.6 ? col : col2, s: rand(3, 6) });
    SOUND.net(); SOUND.roar();
  };

  // Hook: cú sút / chuyền → bụi cỏ + tiếng sút
  const oKick = P.kick;
  P.kick = function (tx, ty, opts = {}) {
    const b = this.ball;
    const d = Math.hypot(tx - b.x, ty - b.y);
    if (this.fx && (b.owner || d > 3)) {
      const power = opts.dur && d / opts.dur > 25 ? 1.3 : 0.6;
      if (power > 1) this.dust(b.x, b.y, 8);
      SOUND.kick(power);
    }
    return oKick.call(this, tx, ty, opts);
  };
  // Hook: biểu ngữ → còi, tiếng khán giả, hiệu ứng bàn thắng
  const oBanner = P.banner;
  P.banner = function (text, color, ttl, tag) {
    oBanner.call(this, text, color, ttl, tag);
    if (!this.fx) return;
    const sideOf = (t) => (t === this.sim.sides[0].club.short ? 0 : t === this.sim.sides[1].club.short ? 1 : -1);
    if (/VÀO/.test(text)) {
      const s = sideOf(tag);
      if (s >= 0) { this.goalFx(s); this.fx.goalT = this.t; this.fx.goalSide = s; }
    } else if (/PHẠT ĐỀN|Phạm lỗi|Khai cuộc/.test(text)) { SOUND.whistle(/PHẠT ĐỀN/.test(text) ? 2 : 1); if (/PHẠT ĐỀN/.test(text)) this.fx.hype = 0.9; }
    else if (/Hết hiệp|Hết giờ/.test(text)) SOUND.whistle(3, true);
    else if (/cứu thua|Ra ngoài|Chệch|Vọt/.test(text)) { SOUND.ooh(); this.fx.hype = Math.min(1, this.fx.hype + 0.3); }
    else if (/Thẻ đỏ/.test(text)) { this.fx.hype = Math.min(1, this.fx.hype + 0.4); SOUND.ooh(); }
  };

  // Bước phát lại chậm (được chèn sau màn ăn mừng)
  P.replayStep = function () {
    const self = this;
    return {
      d: 3.6,
      s() {
        const fx = self.fx;
        if (!fx || self.level >= 2 || !fx.goalT || fx.frames.length < 20) { fx && (fx.replay = null); return; }
        const t1 = fx.goalT + 0.3, t0 = fx.goalT - 3.2;
        const fr = fx.frames.filter((f) => f.t >= t0 && f.t <= t1);
        fx.replay = fr.length > 10 ? { frames: fr, k: 0 } : null;
      },
      u(k) { if (self.fx && self.fx.replay) self.fx.replay.k = k; if (k >= 1 && self.fx) self.fx.replay = null; },
    };
  };

  // ================= Máy quay =================
  P.camera = function (rdt) {
    const fx = this.fx, b = this.ball;
    let tx, ty, z;
    let fb = b;
    if (fx.replay) {
      const fr = fx.replay.frames[Math.min(fx.replay.frames.length - 1, Math.floor(fx.replay.k * (fx.replay.frames.length - 1)))];
      fb = fr.ball;
    }
    const p = this.pj(fb.x, fb.y);
    tx = p[0]; ty = p[1] - fb.z * p[2];
    const script = this.script;
    const focus = fx.replay || (script && (this.banners.some((x) => /VÀO|PHẠT ĐỀN/.test(x.text))));
    if (fx.mode === "full" && !fx.replay) { z = 1; tx = this.cw / 2; ty = this.ch / 2; }
    else {
      z = fx.replay ? 1.95 : focus ? 1.65 : this.cw < 520 ? 1.4 : 1.22;
      if (!focus && this.poss >= 0 && this.mode === "play") tx += this.dir(this.poss) * this.cw * 0.06;
    }
    if (fx.camX == null) { fx.camX = tx; fx.camY = ty; fx.zoom = z; }
    const k = 1 - Math.exp(-rdt * (fx.replay ? 6 : 2.6));
    fx.camX += (tx - fx.camX) * k; fx.camY += (ty - fx.camY) * k;
    fx.zoom += (z - fx.zoom) * (1 - Math.exp(-rdt * 2));
    const hw = this.cw / (2 * fx.zoom), hh = this.ch / (2 * fx.zoom);
    fx.camX = clamp(fx.camX, hw, this.cw - hw);
    fx.camY = clamp(fx.camY, hh, this.ch - hh);
  };

  // ================= Vẽ =================
  P.drawShadows = function (list) {
    const c = this.ctx, fx = this.fx;
    if (fx.tod === "night") {
      c.fillStyle = "rgba(0,0,0,0.11)";
      for (const f of list) {
        const [sx, sy, sc] = this.pj(f.x, f.y);
        const h = Math.max(22, sc * 4.6);
        for (const ang of [-0.9, -0.3, 0.3, 0.9]) { c.beginPath(); c.ellipse(sx + Math.sin(ang) * h * 0.35, sy + h * 0.06, h * 0.32, h * 0.05, ang * 0.5, 0, 6.28); c.fill(); }
      }
    } else if (fx.weather === "clear") {
      c.fillStyle = "rgba(0,0,0,0.16)";
      for (const f of list) {
        const [sx, sy, sc] = this.pj(f.x, f.y);
        const h = Math.max(22, sc * 4.6);
        c.beginPath(); c.ellipse(sx + h * 0.3, sy + h * 0.05, h * 0.42, h * 0.07, 0.25, 0, 6.28); c.fill();
      }
    }
  };

  P.drawWorld = function (figs, ref, ball) {
    const c = this.ctx, fx = this.fx;
    this.drawLED();
    this.drawGoal(0, false); this.drawGoal(L, false);
    const realBall = this.ball;
    this.ball = ball;
    // vòng sáng dưới người cầm bóng
    if (ball.owner && ball.owner.side >= 0 && !fx.replay) {
      const [sx, sy, sc] = this.pj(ball.owner.x, ball.owner.y);
      c.strokeStyle = this.kit[ball.owner.side].shirt; c.globalAlpha = 0.85; c.lineWidth = 2;
      c.beginPath(); c.ellipse(sx, sy, sc * 1.4, sc * 0.45, 0, 0, 6.28); c.stroke(); c.globalAlpha = 1;
    }
    this.drawShadows(figs.concat([ref]));
    // vệt bóng
    if (fx.trail.length > 1 && !fx.replay) {
      c.lineCap = "round";
      for (let i = 1; i < fx.trail.length; i++) {
        const a = fx.trail[i - 1], b = fx.trail[i];
        const pa = this.pj(a.x, a.y), pb = this.pj(b.x, b.y);
        c.strokeStyle = `rgba(255,255,255,${0.35 * b.a})`;
        c.lineWidth = Math.max(1, pb[2] * 0.5 * b.a);
        c.beginPath(); c.moveTo(pa[0], pa[1] - a.z * pa[2] * 0.95 - pa[2] * 0.4); c.lineTo(pb[0], pb[1] - b.z * pb[2] * 0.95 - pb[2] * 0.4); c.stroke();
      }
    }
    const items = figs.map((f) => ({ y: f.y, f }));
    items.push({ y: ref.y, f: ref });
    items.push({ y: ball.y + 0.01, ball: true });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) (it.ball ? this.drawBall() : this.drawFig(it.f));
    // bụi cỏ
    for (const p of fx.parts) { const q = this.pj(p.x, p.y); c.fillStyle = p.col; c.globalAlpha = Math.min(1, p.life * 2); c.fillRect(q[0], q[1] - p.z * q[2], 2, 2); }
    c.globalAlpha = 1;
    this.drawGoal(0, true); this.drawGoal(L, true);
    this.ball = realBall;
  };

  P.draw = function () {
    if (!this.fx) this.initFx();
    const now = performance.now();
    const rdt = Math.min(0.05, (now - this.fx.lastReal) / 1000);
    this.fx.lastReal = now;
    if (!this.paused) this.fxUpdate(rdt * (this.level >= 2 ? 2 : 1), rdt);
    const c = this.ctx, fx = this.fx;
    if (!fx.static) this.buildStatic();
    this.camera(rdt);
    const z = fx.zoom;
    const sh = fx.shake > 0 ? fx.shake * 5 : 0;
    const ox = sh ? rand(-sh, sh) : 0, oy = sh ? rand(-sh, sh) : 0;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.fillStyle = "#0b0d14"; c.fillRect(0, 0, this.cw, this.ch);
    c.setTransform(this.dpr * z, 0, 0, this.dpr * z, this.dpr * (this.cw / 2 - fx.camX * z + ox), this.dpr * (this.ch / 2 - fx.camY * z + oy));
    c.drawImage(fx.static, 0, 0, this.cw, this.ch);
    this.drawCrowd();

    // Thế giới: trực tiếp hoặc phát lại
    let figs = this.figs, ref = this.ref, ball = this.ball;
    if (fx.replay) {
      const frs = fx.replay.frames;
      const fr = frs[Math.min(frs.length - 1, Math.floor(fx.replay.k * (frs.length - 1)))];
      figs = fr.figs.map((s) => Object.assign(Object.create(s.f), s, { f: undefined }));
      ref = Object.assign(Object.create(this.ref), fr.ref);
      ball = Object.assign({}, fr.ball, { fl: null, owner: null });
    }
    this.drawWorld(figs, ref, ball);
    if (!fx.replay) {
      const o = this.ball.owner || (this.ball.fl && this.ball.fl.to);
      if (o && o.side >= 0) this.drawLabel(o, this.name(o), lum(this.kit[o.side].shirt) < 0.25 ? "#fff" : this.kit[o.side].shirt);
    }

    // ===== Lớp màn hình (không theo máy quay) =====
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawWeather();
    if (fx.tod !== "day") {
      const g = c.createRadialGradient(this.cw / 2, this.ch / 2, this.ch * 0.3, this.cw / 2, this.ch / 2, this.cw * 0.75);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, fx.tod === "night" ? "rgba(0,0,10,0.45)" : "rgba(30,0,20,0.25)");
      c.fillStyle = g; c.fillRect(0, 0, this.cw, this.ch);
    }
    for (const p of fx.confetti) {
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore();
    }
    this.drawHUD();
    if (fx.replay) this.drawReplayOverlay();
    this.drawBanners();
    if (this.paused) {
      c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(0, 0, this.cw, this.ch);
      c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
      c.font = `800 ${Math.round(this.cw / 30)}px ${FONT}`; c.fillText("⏸", this.cw / 2, this.ch / 2);
    }
  };

  P.drawWeather = function () {
    const c = this.ctx, fx = this.fx;
    if (fx.weather === "rain") {
      c.strokeStyle = "rgba(200,215,240,0.45)"; c.lineWidth = 1;
      c.beginPath();
      for (const d of fx.drops) { const x = d.x * this.cw, y = d.y * this.ch; c.moveTo(x, y); c.lineTo(x - 3 * d.s, y + 12 * d.s); }
      c.stroke();
      c.fillStyle = "rgba(60,70,90,0.12)"; c.fillRect(0, 0, this.cw, this.ch);
    } else if (fx.weather === "snow") {
      c.fillStyle = "rgba(255,255,255,0.85)";
      c.beginPath();
      for (const d of fx.drops) { const x = d.x * this.cw, y = d.y * this.ch; c.moveTo(x + 2 * d.s, y); c.arc(x, y, 1.6 * d.s, 0, 6.28); }
      c.fill();
    }
  };

  P.shownScore = function () {
    const sc = [0, 0], ev = this.sim.events;
    for (let i = 0; i < Math.min(this.revealed, ev.length); i++) if (ev[i].type === "goal") sc[ev[i].side]++;
    return sc;
  };

  P.drawHUD = function () {
    const c = this.ctx, fx = this.fx, sim = this.sim;
    const fs = Math.max(10, Math.round(this.cw / 58));
    c.font = `800 ${fs}px ${FONT}`;
    c.textBaseline = "middle";
    const sc = this.shownScore();
    const a = sim.sides[0].club.short, b = sim.sides[1].club.short;
    const ph = sim.phase;
    const clock = ph === "ht" ? "HT" : ph === "ft" ? "FT" : ph === "pre" ? "0'" : sim.half === 3 ? `HP ${sim.minute}'` : sim.minLabel() + "'";
    const pad = fs * 0.6, h = fs * 1.9;
    const wTeam = Math.max(c.measureText(a).width, c.measureText(b).width) + pad * 2;
    const wScore = c.measureText("0 - 0").width + pad * 2;
    const wClock = c.measureText("90+5'").width + pad * 2;
    let x = 8, y = 8;
    c.fillStyle = "rgba(8,12,24,0.88)"; c.fillRect(x, y, wTeam * 2 + wScore + wClock + 10, h);
    c.fillStyle = this.kit[0].shirt; c.fillRect(x, y, 5, h);
    c.fillStyle = "#fff"; c.textAlign = "center";
    c.fillText(a, x + 5 + wTeam / 2, y + h / 2);
    c.fillStyle = "#f4f6ff"; c.fillRect(x + 5 + wTeam, y, wScore, h);
    c.fillStyle = "#0b0f1d"; c.fillText(`${sc[0]} - ${sc[1]}`, x + 5 + wTeam + wScore / 2, y + h / 2);
    c.fillStyle = "#fff"; c.fillText(b, x + 5 + wTeam + wScore + wTeam / 2, y + h / 2);
    c.fillStyle = this.kit[1].shirt; c.fillRect(x + 5 + wTeam * 2 + wScore, y, 5, h);
    c.fillStyle = "#00e07a"; c.fillRect(x + 10 + wTeam * 2 + wScore, y, wClock, h);
    c.fillStyle = "#04121f"; c.fillText(clock, x + 10 + wTeam * 2 + wScore + wClock / 2, y + h / 2);
    // nhãn trực tiếp + thời tiết
    c.font = `700 ${Math.round(fs * 0.75)}px ${FONT}`;
    c.textAlign = "left";
    c.fillStyle = "rgba(8,12,24,0.7)";
    const wl = this.weatherLabel();
    const ww = c.measureText(wl).width + 34;
    c.fillRect(x, y + h + 4, ww, fs * 1.3);
    c.fillStyle = fx.replay ? "#ffcc33" : Math.floor(this.t * 2) % 2 ? "#ff3b5c" : "#ff7a8e";
    c.beginPath(); c.arc(x + 10, y + h + 4 + fs * 0.65, 3.5, 0, 6.28); c.fill();
    c.fillStyle = "#fff"; c.fillText(wl, x + 20, y + h + 4 + fs * 0.66);
    // bản đồ nhỏ
    if (this.cw >= 420) {
      const mw = Math.round(this.cw * 0.17), mh = Math.round(mw * W / L);
      const mx = this.cw - mw - 8, my = this.ch - mh - 8;
      c.fillStyle = "rgba(10,40,20,0.8)"; c.fillRect(mx, my, mw, mh);
      c.strokeStyle = "rgba(255,255,255,0.5)"; c.lineWidth = 1; c.strokeRect(mx + 0.5, my + 0.5, mw - 1, mh - 1);
      c.beginPath(); c.moveTo(mx + mw / 2, my); c.lineTo(mx + mw / 2, my + mh); c.stroke();
      const list = fx.replay ? [] : this.figs;
      for (const f of list) {
        if (f.leaving) continue;
        c.fillStyle = this.isGK(f) ? this.kit[f.side].gk : this.kit[f.side].shirt;
        c.fillRect(mx + (f.x / L) * mw - 1.5, my + (f.y / W) * mh - 1.5, 3, 3);
      }
      c.fillStyle = "#fff";
      c.beginPath(); c.arc(mx + (this.ball.x / L) * mw, my + (this.ball.y / W) * mh, 2.2, 0, 6.28); c.fill();
    }
  };

  P.drawReplayOverlay = function () {
    const c = this.ctx, fx = this.fx;
    const k = fx.replay.k;
    const col = this.kit[fx.goalSide || 0].shirt;
    // màn chuyển cảnh chéo
    const wipe = k < 0.08 ? 1 - k / 0.08 : k > 0.92 ? (k - 0.92) / 0.08 : 0;
    if (wipe > 0) {
      c.fillStyle = col;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(this.cw * wipe * 1.4, 0); c.lineTo(this.cw * wipe * 1.4 - this.ch * 0.4, this.ch); c.lineTo(0, this.ch); c.fill();
    }
    c.fillStyle = "rgba(0,0,0,0.12)"; c.fillRect(0, 0, this.cw, this.ch);
    const fs = Math.max(12, Math.round(this.cw / 40));
    c.font = `900 ${fs}px ${FONT}`;
    c.textAlign = "right"; c.textBaseline = "middle";
    const txt = "⟲ PHÁT LẠI";
    const w = c.measureText(txt).width + fs;
    c.fillStyle = "rgba(8,12,24,0.85)"; c.fillRect(this.cw - w - 8, 8, w, fs * 1.6);
    c.fillStyle = col; c.fillRect(this.cw - w - 8, 8, 4, fs * 1.6);
    c.fillStyle = "#ffcc33"; c.fillText(txt, this.cw - 8 - fs * 0.5, 8 + fs * 0.8);
    // khung viền kiểu máy quay
    c.strokeStyle = "rgba(255,255,255,0.5)"; c.lineWidth = 2;
    const m = 14, l = 22;
    for (const [x, y, dx, dy] of [[m, m + 40, 1, 1], [this.cw - m, m + 40, -1, 1], [m, this.ch - m, 1, -1], [this.cw - m, this.ch - m, -1, -1]]) {
      c.beginPath(); c.moveTo(x, y + dy * l); c.lineTo(x, y); c.lineTo(x + dx * l, y); c.stroke();
    }
  };

  P.drawBanners = function () {
    const c = this.ctx;
    this.banners.forEach((bn, k) => {
      const a = Math.min(1, bn.ttl * 3, (bn.max - bn.ttl) * 6 + 0.2);
      const big = /VÀO|PHẠT ĐỀN|Hết giờ|Luân lưu/.test(bn.text);
      const fs = Math.round(this.cw / (big ? 20 : 38));
      const intro = Math.min(1, (bn.max - bn.ttl) * 5);
      const sc = big ? 0.6 + 0.4 * (1 - Math.pow(1 - intro, 3)) + (bn.ttl > bn.max - 0.35 ? 0.15 * Math.sin(intro * Math.PI) : 0) : 1;
      c.save();
      c.translate(this.cw / 2, this.ch * 0.42 + k * fs * 1.8);
      c.scale(sc, sc);
      c.font = `900 ${fs}px ${FONT}`;
      const txt = bn.tag ? `${bn.tag} · ${bn.text}` : bn.text;
      const tw = c.measureText(txt).width + fs * 1.6;
      c.globalAlpha = a;
      c.transform(1, 0, -0.18, 1, 0, 0);
      const col = bn.color && lum(bn.color) > 0.18 ? bn.color : "#00e07a";
      if (big) { c.fillStyle = col; c.fillRect(-tw / 2 - 6, -fs * 0.85 - 4, tw + 12, fs * 1.7 + 8); }
      c.fillStyle = "rgba(5,10,25,0.9)";
      c.fillRect(-tw / 2, -fs * 0.85, tw, fs * 1.7);
      c.fillStyle = col; c.fillRect(-tw / 2, -fs * 0.85, 6, fs * 1.7);
      c.transform(1, 0, 0.18, 1, 0, 0);
      c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(txt, 0, 1);
      c.restore();
    });
  };

  // Điều khiển từ giao diện
  P.setCamMode = function (m) { if (!this.fx) this.initFx(); this.fx.mode = m; };
})();
