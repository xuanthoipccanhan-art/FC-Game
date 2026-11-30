/* Mô phỏng trận đấu 2D kiểu NGƯỜI QUE (canvas)
 * Đọc sự kiện từ FC.MatchSim và diễn lại: chuyền bóng, tấn công, sút, cứu thua,
 * phạt đền, phạm lỗi/thẻ, chấn thương, thay người, ăn mừng bàn thắng.
 */
(function () {
  const FC = window.FC;
  const U = FC.util;
  const L = 105, W = 68, CY = W / 2, POST = 3.66;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  const rgb = (h) => {
    h = String(h || "#888").replace("#", "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    const n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const cdist = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  const lum = (h) => { const c = rgb(h); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; };
  const GRASS = "#2e8b3d";

  function kits(home, away) {
    const hc = home.colors || ["#d00", "#fff"], ac = away.colors || ["#00d", "#fff"];
    const okGrass = (c) => cdist(c, GRASS) > 80;
    const hs = okGrass(hc[0]) ? hc[0] : hc[1] || "#ffffff";
    const cand = [ac[0], ac[1], ac[2], "#ffffff", "#111111", "#ff8c00"].filter(Boolean);
    const as = cand.find((c) => cdist(c, hs) > 150 && okGrass(c)) || "#ffffff";
    const trim = (shirt, list) => list.find((c) => c && cdist(c, shirt) > 110) || (lum(shirt) > 0.5 ? "#111111" : "#ffffff");
    const gkOpts = ["#f5e100", "#ff5fb0", "#00e5ff", "#a4ff3c", "#ff7b00"];
    const gk1 = gkOpts.find((c) => cdist(c, hs) > 140 && cdist(c, as) > 140) || "#f5e100";
    const gk2 = gkOpts.find((c) => c !== gk1 && cdist(c, hs) > 140 && cdist(c, as) > 140 && cdist(c, gk1) > 140) || "#00e5ff";
    return [
      { shirt: hs, trim: trim(hs, [hc[1], hc[2]]), gk: gk1 },
      { shirt: as, trim: trim(as, [ac[1], ac[2], ac[0]]), gk: gk2 },
    ];
  }

  // Mức độ diễn hoạt theo tốc độ: sự kiện nào được dựng lại
  const LEVEL = [
    { goal: 1, pen: 1, save: 1, miss: 1, yellow: 1, red: 1, injury: 1, corner: 1 },
    { goal: 1, pen: 1, save: 1, miss: 1, yellow: 1, red: 1, injury: 1, corner: 0.5 },
    { goal: 1, pen: 1, save: 0.7, miss: 0.5, yellow: 0.6, red: 1, injury: 0.5 },
    { goal: 1, pen: 1, red: 1 },
  ];
  const TIMESCALE = [1, 1.5, 2.6, 4.5];

  class StickMatch {
    constructor(canvas, sim, opts = {}) {
      this.cv = canvas;
      this.ctx = canvas.getContext("2d");
      this.sim = sim;
      this.P = sim.P;
      this.onReveal = opts.onReveal || null;
      this.kit = kits(sim.sides[0].club, sim.sides[1].club);
      this.figs = [];
      this.slotMap = new Map();
      this.ball = { x: L / 2, y: CY, z: 0, owner: null, fl: null, spin: 0 };
      this.queue = [];
      this.script = null;
      this.banners = [];
      this.seen = 0;
      this.revealed = 0;
      this.t = 0;
      this.level = 1;
      this.paused = false;
      this.enabled = true;
      this.poss = 0;
      this.push = [0, 0];
      this.mode = "idle"; // idle | play | reset
      this.kickTeam = 0;
      this.pendingPen = -1;
      this.half = sim.half;
      this.pressT = 0;
      this.pressers = [];
      this.holdT = 0.6;
      this.ref = this.mkFig(-1, null, { x: 50, y: 100, pos: "REF" });
      this.ref.x = L / 2 - 6; this.ref.y = CY + 10;
      this.sync(true);
      this.snapKickoff(0);
      this.resize();
      if (window.ResizeObserver) {
        this.ro = new ResizeObserver(() => this.resize());
        this.ro.observe(canvas.parentElement || canvas);
      } else window.addEventListener("resize", (this._rs = () => this.resize()));
      this.last = performance.now();
      const loop = (now) => {
        if (this.dead) return;
        const dt = Math.min(0.05, (now - this.last) / 1000);
        this.last = now;
        if (this.enabled) {
          if (!this.paused) this.update(dt * TIMESCALE[this.level]);
          this.draw();
        } else this.poll();
        this.raf = requestAnimationFrame(loop);
      };
      this.raf = requestAnimationFrame(loop);
    }

    // ===== API cho giao diện =====
    setSpeed(i) { this.level = clamp(i | 0, 0, 3); }
    setPaused(p) { this.paused = !!p; }
    setEnabled(on) {
      this.enabled = !!on;
      if (!on) this.flush();
      else { this.sync(true); this.snapKickoff(this.kickTeam); }
    }
    busy() { return this.enabled && (!!this.script || this.queue.length > 0); }
    flush() {
      this.queue = [];
      this.endScript();
      this.seen = this.sim.events.length;
      this.reveal(this.seen);
    }
    destroy() {
      this.dead = true;
      cancelAnimationFrame(this.raf);
      if (this.ro) this.ro.disconnect();
      if (this._rs) window.removeEventListener("resize", this._rs);
    }
    reveal(n) {
      if (n > this.revealed) {
        this.revealed = n;
        if (this.onReveal) this.onReveal();
      }
    }

    // ===== Hình học sân =====
    dir(i) { const b = i === 0 ? 1 : -1; return this.sim.half === 2 ? -b : b; }
    goalX(i) { return this.dir(i) > 0 ? L : 0; } // khung thành đội i tấn công
    prog(i, x) { return this.dir(i) > 0 ? x / L : 1 - x / L; }
    fromProg(i, p) { return this.dir(i) > 0 ? p * L : L - p * L; }
    latY(i, sx) { const f = this.dir(i) > 0 ? sx / 100 : 1 - sx / 100; return 4 + f * (W - 8); }

    // ===== Cầu thủ =====
    mkFig(side, pid, slot) {
      const f = {
        side, pid, slot: slot || { x: 50, y: 50, pos: "CM" }, x: L / 2, y: CY, phase: Math.random() * 6, face: side === 1 ? -1 : 1,
        seed: Math.random() * 100, state: "run", stateT: 0, ov: null, leaving: false, moving: 0, z: 0, card: null, dive: 0,
      };
      return f;
    }
    isGK(f) { return f.slot && f.slot.pos === "GK"; }
    active(side) { return this.figs.filter((f) => f.side === side && !f.leaving); }
    figBy(pid) { return pid ? this.figs.find((f) => f.pid === pid && !f.gone) || null : null; }
    keeper(side) { return this.active(side).find((f) => this.isGK(f)) || this.active(side)[0] || null; }
    name(f) { const p = f && this.P[f.pid]; return p ? p.name.split(" ").slice(-1)[0] : ""; }

    sync(initial) {
      const present = new Set();
      for (const side of this.sim.sides) {
        const pidsNow = new Set(this.figs.filter((f) => f.side === side.idx && !f.leaving).map((f) => f.pid));
        for (const sl of side.onPitch) {
          present.add(sl);
          let f = this.slotMap.get(sl);
          if (!f) {
            f = this.mkFig(side.idx, sl.pid, sl);
            const k = this.kickoffPos(f);
            f.x = k.x; f.y = k.y;
            if (!initial) { f.x = L / 2 + rand(-4, 4); f.y = W + 2; }
            this.slotMap.set(sl, f);
            this.figs.push(f);
          } else if (f.pid !== sl.pid) {
            if (!pidsNow.has(sl.pid)) {
              // Thay người: người cũ rời sân, người mới chạy vào từ đường biên
              const old = Object.assign({}, f, { leaving: true, ov: null, slot: Object.assign({}, f.slot) });
              this.figs.push(old);
              f.x = L / 2 + rand(-3, 3); f.y = W + 2; f.state = "run";
            }
            f.pid = sl.pid;
          }
          f.slot = sl;
        }
      }
      for (const [sl, f] of this.slotMap) {
        if (!present.has(sl)) { f.leaving = true; this.slotMap.delete(sl); }
      }
    }

    kickoffPos(f) {
      const i = f.side;
      const d = (100 - f.slot.y) / 100;
      let along = this.isGK(f) ? 0.03 : clamp(0.06 + d * 0.42, 0.05, 0.47);
      let y = this.latY(i, f.slot.x);
      if (i === this.kickTeam && f.slot.pos === "ST") { along = 0.495; y = CY + (f.slot.x < 50 ? -1.5 : f.slot.x > 50 ? 1.5 : 0); }
      return { x: this.fromProg(i, along), y };
    }
    snapKickoff(team) {
      this.kickTeam = team;
      for (const f of this.figs) {
        if (f.side < 0 || f.leaving) continue;
        const k = this.kickoffPos(f);
        f.x = k.x; f.y = k.y; f.ov = null; f.state = "run"; f.card = null;
      }
      this.figs = this.figs.filter((f) => !f.leaving);
      this.ball.x = L / 2; this.ball.y = CY; this.ball.z = 0; this.ball.fl = null; this.ball.owner = null;
      this.poss = team;
      this.push = [0, 0];
      this.ref.x = L / 2 - 4; this.ref.y = CY + 12;
    }

    homePos(f) {
      const i = f.side, b = this.ball;
      if (this.mode !== "play") return this.kickoffPos(f);
      const bp = this.prog(i, b.x);
      const inPoss = this.poss === i;
      const T = FC.tactics, sh = T && f.slot.role ? T.vizShift(f.slot) : { pa: 0, da: 0, l: 0 };
      const tac = (this.sim.sides[i] && this.sim.sides[i].tactics) || {};
      if (this.isGK(f)) {
        const p = 0.035 + clamp(bp, 0, 1) * 0.09 + (inPoss ? sh.pa : sh.da) + (tac.line === 2 ? 0.02 : 0);
        return { x: this.fromProg(i, p), y: CY + (b.y - CY) * 0.22 };
      }
      const d = (100 - f.slot.y) / 100;
      let a = 0.1 + d * 0.52 + (inPoss ? 0.1 : -0.03) + (bp - 0.5) * 0.36 + this.push[i];
      a += (inPoss ? sh.pa : sh.da) + ((tac.line != null ? tac.line : 1) - 1) * (inPoss ? 0.03 : 0.055);
      a = clamp(a, 0.06, 0.93);
      let ly = this.latY(i, f.slot.x);
      ly = CY + (ly - CY) * [0.8, 1, 1.12][tac.width != null ? tac.width : 1];
      ly += (CY - ly) * clamp(inPoss ? sh.l : sh.l * 0.35, -0.6, 0.85);
      ly = clamp(ly, 2, W - 2);
      const y = ly + (b.y - ly) * 0.24 + Math.sin(this.t * 0.6 + f.seed) * 1.8;
      return { x: this.fromProg(i, a) + Math.cos(this.t * 0.45 + f.seed) * 1.5, y: clamp(y, 1.5, W - 1.5) };
    }

    // ===== Bóng =====
    give(f) {
      const b = this.ball;
      b.fl = null; b.owner = f;
      if (f) { this.poss = f.side >= 0 ? f.side : this.poss; this.holdT = rand(0.35, 1.2); }
    }
    kick(tx, ty, opts = {}) {
      const b = this.ball;
      const dist = Math.hypot(tx - b.x, ty - b.y);
      const dur = opts.dur || clamp(dist / (opts.speed || 20), 0.18, 1.6);
      b.fl = { fx: b.x, fy: b.y, fz: b.z, tx, ty, tz: opts.tz || 0, peak: opts.peak != null ? opts.peak : dist > 26 ? 4 : dist > 14 ? 0.8 : 0, dur, t: 0, to: opts.to || null };
      b.owner = null;
    }
    pass(to, opts = {}) {
      // dẫn trước người nhận theo hướng anh ta đang chạy
      this.kick(to.x, to.y, Object.assign({ to }, opts));
    }
    stepBall(dt) {
      const b = this.ball;
      if (b.fl) {
        const fl = b.fl;
        fl.t += dt;
        const k = Math.min(1, fl.t / fl.dur);
        if (fl.to && !fl.to.gone) { fl.tx += (fl.to.x - fl.tx) * 0.25; fl.ty += (fl.to.y - fl.ty) * 0.25; }
        b.x = fl.fx + (fl.tx - fl.fx) * k;
        b.y = fl.fy + (fl.ty - fl.fy) * k;
        b.z = fl.fz + (fl.tz - fl.fz) * k + fl.peak * 4 * k * (1 - k);
        b.spin += dt * 20;
        if (k >= 1) {
          b.fl = null;
          if (fl.to && !fl.to.gone) this.give(fl.to);
          else b.z = Math.max(0, fl.tz);
        }
      } else if (b.owner) {
        const o = b.owner;
        b.x = o.x + o.face * 0.7; b.y = o.y + 0.25; b.z = 0;
        b.spin += o.moving * dt * 3;
      }
    }

    // ===== Đọc sự kiện từ engine =====
    poll() {
      const evs = this.sim.events;
      if (!this.enabled) { this.seen = evs.length; this.reveal(evs.length); return; }
      for (; this.seen < evs.length; this.seen++) {
        const e = evs[this.seen];
        this.queue.push({ e, idx: this.seen });
      }
      // gộp bớt khi dồn quá nhiều (vd. hiệp phụ mô phỏng một lèo)
      if (this.queue.length > 6) {
        this.queue = this.queue.filter((q, k) => k < 1 || q.e.type === "goal" || q.e.type === "red" || q.e.type === "ft" || q.e.type === "half");
      }
    }
    nextFromQueue() {
      while (!this.script && this.queue.length) {
        const { e, idx } = this.queue.shift();
        const sc = this.makeScript(e, idx);
        if (sc) { this.script = sc; this.mode = "play"; }
        else this.reveal(idx + 1);
      }
    }
    allowed(kind) {
      const p = LEVEL[this.level][kind] || 0;
      return p >= 1 || Math.random() < p;
    }

    makeScript(e, idx) {
      const sim = this.sim;
      switch (e.type) {
        case "info":
        case "flavor":
          if (/phạt góc/i.test(e.text || "") && e.side != null && this.allowed("corner")) return this.cornerScript(e, idx);
          if (/khai cuộc|bắt đầu/i.test(e.text || "")) { this.mode = "play"; this.banner("Khai cuộc!", "#fff", 1.2); }
          if (/hiệp phụ/i.test(e.text || "")) this.banner("Hiệp phụ", "#fff", 1.6);
          if (/luân lưu/i.test(e.text || "")) this.banner(e.text.replace("Loạt sút luân lưu: ", "Luân lưu "), "#ffcc33", 3);
          return null;
        case "chance":
          if (e.side != null) this.pendingPen = e.side;
          return null;
        case "half":
          this.banner("Hết hiệp 1", "#fff", 2);
          return null;
        case "ft":
          this.banner("Hết giờ!", "#fff", 3);
          return null;
        case "sub": {
          const s = sim.sides[e.side];
          this.banner(`🔁 ${this.pn(e.pid)} vào · ${this.pn(e.pid2)} ra`, this.kit[e.side].shirt, 1.8, s.club.short);
          return null;
        }
        case "goal":
        case "save":
        case "miss":
        case "penmiss": {
          const isPen = e.pen || e.type === "penmiss" || this.pendingPen === e.side;
          this.pendingPen = -1;
          const out = e.type === "goal" ? "goal" : e.type === "miss" ? "miss" : "save";
          if (!this.allowed(isPen ? "pen" : out)) return null;
          return isPen ? this.penScript(e, idx, out) : this.attackScript(e, idx, out);
        }
        case "yellow":
        case "red":
          if (!this.allowed(e.type)) return null;
          return this.foulScript(e, idx);
        case "injury":
          if (!this.allowed("injury")) return null;
          return this.injuryScript(e, idx);
      }
      return null;
    }
    pn(pid) { const p = this.P[pid]; return p ? p.name.split(" ").slice(-1)[0] : "?"; }

    banner(text, color, ttl = 1.6, tag) { this.banners.push({ text, color, ttl, max: ttl, tag }); if (this.banners.length > 3) this.banners.shift(); }

    // Script: chuỗi bước {d, s(), u(k)}
    run(steps, idx) { return { steps, i: 0, t: 0, idx, started: false }; }
    endScript() {
      if (this.script) this.reveal(this.script.idx + 1);
      this.script = null;
      for (const f of this.figs) { f.ov = null; if (f.state !== "run") f.state = "run"; f.card = null; }
      this.ref.ov = null; this.ref.card = null;
      this.push = [0, 0];
    }
    stepScript(dt) {
      const sc = this.script;
      if (!sc) return;
      const st = sc.steps[sc.i];
      if (!st) { this.endScript(); return; }
      if (!sc.started) { sc.started = true; st.s && st.s(); }
      sc.t += dt;
      st.u && st.u(Math.min(1, sc.t / st.d), dt);
      if (sc.t >= st.d) {
        sc.i++; sc.t = 0; sc.started = false;
        if (sc.i >= sc.steps.length) this.endScript();
      }
    }
    go(f, x, y, sp = 1) { if (f) f.ov = { x: clamp(x, -1, L + 1), y: clamp(y, -1, W + 3), sp }; }

    pickAttacker(side, exclude, pref) {
      const c = this.active(side).filter((f) => f !== exclude && !this.isGK(f));
      if (!c.length) return null;
      const pr = c.filter((f) => pref.includes(f.slot.pos));
      return pick(pr.length ? pr : c);
    }

    attackScript(e, idx, out) {
      const i = e.side, o = 1 - i, dirI = this.dir(i), gx = this.goalX(i);
      const shooter = this.figBy(e.pid) || this.pickAttacker(i, null, ["ST", "LW", "RW", "CAM"]);
      if (!shooter) return null;
      let helper = e.pid2 ? this.figBy(e.pid2) : null;
      if (!helper && Math.random() < 0.6) helper = this.pickAttacker(i, shooter, ["LW", "RW", "LM", "RM", "CAM", "CM", "LB", "RB"]);
      if (helper === shooter) helper = null;
      const kp = this.keeper(o);
      const wide = Math.random() < 0.5 ? 9 : W - 9;
      const sY = CY + rand(-9, 9);
      const sX = this.fromProg(i, rand(0.83, 0.89));
      const steps = [];
      const carrier = helper || shooter;
      steps.push({
        d: 0.55,
        s: () => {
          this.poss = i; this.push[i] = 0.13; this.push[o] = -0.07;
          const dst = helper ? { x: this.fromProg(i, 0.62), y: Math.abs(helper.y - CY) > 8 ? helper.y : wide } : { x: this.fromProg(i, 0.6), y: CY + rand(-12, 12) };
          this.go(carrier, dst.x, dst.y, 1.2);
          if (this.ball.owner !== carrier) this.pass(carrier, { speed: 26 });
        },
      });
      if (helper) {
        const hx = this.fromProg(i, rand(0.74, 0.82)), hy = Math.abs(helper.y - CY) > 8 ? clamp(helper.y, 6, W - 6) : wide;
        steps.push({ d: 1.0, s: () => { this.go(helper, hx, hy, 1.3); this.go(shooter, sX - dirI * 4, sY, 1.1); } });
        steps.push({
          d: 0.5,
          s: () => {
            this.go(shooter, sX, sY, 1.4);
            if (!this.ball.owner) this.give(helper);
            this.kick(sX, sY, { to: shooter, speed: 24, peak: Math.abs(hy - CY) > 15 ? 2.5 : 0.3 });
          },
        });
      } else {
        steps.push({ d: 1.1, s: () => { if (!this.ball.owner) this.give(shooter); this.go(shooter, sX, sY, 1.35); } });
      }
      // Dứt điểm
      let tx, ty, tz;
      if (out === "goal") { ty = CY + (Math.random() < 0.5 ? -1 : 1) * rand(1.2, 3.1); tz = rand(0.15, 2.1); tx = gx + dirI * 1.6; }
      else if (out === "save") { ty = CY + rand(-2.6, 2.6); tz = rand(0.2, 1.8); tx = gx - dirI * 0.7; }
      else if (Math.random() < 0.4) { ty = CY + rand(-2.5, 2.5); tz = 3.4; tx = gx + dirI * 3; }
      else { ty = CY + (Math.random() < 0.5 ? -1 : 1) * rand(4.3, 7); tz = rand(0.3, 1.5); tx = gx + dirI * 3; }
      steps.push(this.shotStep(i, shooter, kp, tx, ty, tz, out));
      this.outcomeSteps(steps, i, shooter, kp, out, e, idx);
      return this.run(steps, idx);
    }

    shotStep(i, shooter, kp, tx, ty, tz, out) {
      const gx = this.goalX(i), dirI = this.dir(i);
      return {
        d: 0.42,
        s: () => {
          if (!this.ball.owner && !this.ball.fl) this.give(shooter);
          if (this.ball.fl && this.ball.fl.to === shooter) this.give(shooter);
          this.go(shooter, shooter.x, shooter.y);
          shooter.state = "kick"; shooter.stateT = 0;
          this.kick(tx, ty, { dur: 0.36, tz, peak: tz > 3 ? 0.6 : 0.25 });
          if (kp) {
            const reach = out === "save" ? 1 : out === "goal" ? 0.55 : 0.4;
            const dy = (ty - kp.y) * reach;
            kp.state = Math.abs(ty - kp.y) > 1.2 ? "dive" : "run";
            kp.dive = dy < 0 ? -1 : 1;
            this.go(kp, gx - dirI * 0.6, kp.y + dy, 3);
          }
        },
      };
    }

    outcomeSteps(steps, i, shooter, kp, out, e, idx) {
      const o = 1 - i, dirI = this.dir(i), gx = this.goalX(i);
      if (out === "goal") {
        steps.push({
          d: 2.6,
          s: () => {
            this.reveal(idx + 1);
            const sc = this.sim;
            this.banner(`VÀO!!! ⚽ ${this.pn(e.pid)}`, this.kit[i].shirt, 2.6, sc.sides[i].club.short);
            this.netShake = { side: gx, t: 0.8 };
            const fy = shooter.y < CY ? 1.5 : W - 1.5;
            const fx = gx - dirI * 2;
            shooter.state = "celebrate";
            this.go(shooter, fx, fy, 1.1);
            for (const f of this.active(i)) {
              if (f === shooter || this.isGK(f)) continue;
              if (Math.hypot(f.x - shooter.x, f.y - shooter.y) < 40) { this.go(f, fx - dirI * rand(2, 6), fy + (fy < CY ? rand(1, 5) : -rand(1, 5)), 1); f.state = "celebrate"; }
            }
            for (const f of this.active(o)) f.state = "sad";
            if (kp) kp.state = "fall";
          },
        });
        if (this.replayStep) steps.push(this.replayStep());
        steps.push({
          d: 1.1,
          s: () => {
            for (const f of this.figs) { f.ov = null; f.state = "run"; }
            this.mode = "reset"; this.kickTeam = o;
            this.ball.fl = null; this.ball.owner = null;
            this.kick(L / 2, CY, { dur: 0.9, peak: 2 });
          },
          u: (k) => { if (k >= 1) { this.snapKickoff(o); this.mode = "play"; const st = this.active(o).find((f) => f.slot.pos === "ST") || this.active(o)[0]; if (st) this.give(st); } },
        });
      } else if (out === "save") {
        steps.push({
          d: 0.9,
          s: () => {
            this.reveal(idx + 1);
            this.banner(`🧤 ${this.name(kp) || "Thủ môn"} cứu thua!`, this.kit[o].gk, 1.4);
            if (kp) { kp.state = "fall"; this.give(kp); this.poss = o; }
          },
        });
        steps.push({
          d: 0.6,
          s: () => {
            if (kp) { kp.state = "run"; kp.ov = null; }
            this.push = [0, 0];
            const t = this.pickAttacker(o, kp, ["CB", "LB", "RB", "CDM", "CM"]);
            if (t) this.pass(t, { speed: 22 });
          },
        });
      } else {
        steps.push({
          d: 0.9,
          s: () => {
            this.reveal(idx + 1);
            this.banner(pick(["Ra ngoài!", "Chệch cột!", "Vọt xà!"]), "#fff", 1.1);
            for (const f of this.active(i)) if (Math.hypot(f.x - shooter.x, f.y - shooter.y) < 12) f.state = "sad";
            if (kp) kp.state = "run";
          },
        });
        steps.push({
          d: 0.9,
          s: () => {
            for (const f of this.figs) f.state = "run";
            this.ball.fl = null; this.ball.owner = null;
            this.ball.x = gx - dirI * 5.5; this.ball.y = CY + (Math.random() < 0.5 ? -8 : 8); this.ball.z = 0;
            if (kp) this.go(kp, this.ball.x - dirI * 1, this.ball.y, 1.8);
            this.push = [0, 0]; this.poss = o;
          },
        });
        steps.push({
          d: 0.5,
          s: () => {
            if (kp) { this.give(kp); kp.ov = null; }
            const t = this.pickAttacker(o, kp, ["ST", "CM", "CAM", "LM", "RM"]);
            if (t) this.pass(t, { speed: 26 });
          },
        });
      }
    }

    penScript(e, idx, out) {
      const i = e.side, o = 1 - i, dirI = this.dir(i), gx = this.goalX(i);
      const shooter = this.figBy(e.pid) || this.pickAttacker(i, null, ["ST"]);
      if (!shooter) return null;
      const kp = this.keeper(o);
      const spotX = gx - dirI * 11;
      const steps = [];
      steps.push({
        d: 1.5,
        s: () => {
          this.banner("PHẠT ĐỀN!", "#ffcc33", 1.5);
          this.ball.fl = null; this.ball.owner = null;
          this.kick(spotX, CY, { dur: 0.6, peak: 1 });
          this.go(shooter, spotX - dirI * 2.5, CY + 0.6, 1.4);
          if (kp) this.go(kp, gx - dirI * 0.3, CY, 1.6);
          const others = this.figs.filter((f) => !f.leaving && f.side >= 0 && f !== shooter && f !== kp);
          others.forEach((f, k) => {
            if (this.isGK(f)) return;
            const n = others.length;
            this.go(f, gx - dirI * rand(19, 23), 10 + (k / Math.max(1, n - 1)) * (W - 20) + rand(-1, 1), 1.6);
          });
          this.go(this.ref, spotX - dirI * 6, CY - 9, 1.5);
        },
      });
      steps.push({ d: 0.45, s: () => this.go(shooter, spotX - dirI * 0.6, CY + 0.2, 0.7) });
      const side = Math.random() < 0.5 ? -1 : 1;
      let tx, ty, tz;
      if (out === "goal") { ty = CY + side * rand(1.6, 3.1); tz = rand(0.2, 1.8); tx = gx + dirI * 1.6; }
      else if (out === "save") { ty = CY + side * rand(0.8, 2.4); tz = rand(0.2, 1.2); tx = gx - dirI * 0.6; }
      else { ty = CY + side * rand(3.9, 5); tz = rand(0.5, 2.8); tx = gx + dirI * 3; }
      const st = this.shotStep(i, shooter, kp, tx, ty, tz, out);
      const s0 = st.s;
      st.s = () => {
        s0();
        if (kp && out === "goal") { kp.state = "dive"; kp.dive = side < 0 ? 1 : -1; this.go(kp, gx - dirI * 0.6, CY - side * 2.5, 3); }
      };
      steps.push(st);
      this.outcomeSteps(steps, i, shooter, kp, out, e, idx);
      return this.run(steps, idx);
    }

    cornerScript(e, idx) {
      const i = e.side, o = 1 - i, dirI = this.dir(i), gx = this.goalX(i);
      const taker = this.pickAttacker(i, null, ["LW", "RW", "CAM", "LM", "RM", "CM"]);
      if (!taker) return null;
      const cy = Math.random() < 0.5 ? 0.5 : W - 0.5;
      const cx = gx - dirI * 0.5;
      const kp = this.keeper(o);
      const steps = [
        {
          d: 1.1,
          s: () => {
            this.reveal(idx + 1);
            this.banner("Phạt góc", this.kit[i].shirt, 1.1, this.sim.sides[i].club.short);
            this.ball.fl = null; this.ball.owner = null; this.ball.x = cx; this.ball.y = cy; this.ball.z = 0;
            this.go(taker, cx - dirI * 0.8, cy + (cy < CY ? -0.6 : 0.6), 1.8);
            this.push[i] = 0.2; this.push[o] = -0.12; this.poss = i;
            for (const f of this.active(i)) if (f !== taker && ["ST", "CB", "CAM", "LW", "RW"].includes(f.slot.pos)) this.go(f, gx - dirI * rand(6, 13), CY + rand(-9, 9), 1.5);
            for (const f of this.active(o)) if (!this.isGK(f) && ["CB", "LB", "RB", "CDM", "ST"].includes(f.slot.pos)) this.go(f, gx - dirI * rand(4, 10), CY + rand(-8, 8), 1.5);
            if (kp) this.go(kp, gx - dirI * 1, CY + (cy < CY ? -1.5 : 1.5), 1.5);
          },
        },
        {
          d: 0.9,
          s: () => {
            this.give(taker);
            taker.state = "kick";
            this.kick(gx - dirI * rand(5, 9), CY + rand(-5, 5), { dur: 0.85, peak: 5 });
          },
        },
        {
          d: 0.6,
          s: () => {
            const near = this.figs.filter((f) => !f.leaving && f.side >= 0).sort((a, b) => Math.hypot(a.x - this.ball.x, a.y - this.ball.y) - Math.hypot(b.x - this.ball.x, b.y - this.ball.y))[0];
            if (near) {
              near.state = "head";
              const away = this.active(near.side === i ? i : o).filter((f) => f !== near && !this.isGK(f));
              const t = pick(away.length ? away : [near]);
              this.kick(t.x, t.y, { to: t, speed: 20, peak: 3, tz: 0 });
            }
            this.push = [0, 0];
          },
        },
      ];
      return this.run(steps, idx);
    }

    foulScript(e, idx) {
      const i = e.side, o = 1 - i;
      const fouler = this.figBy(e.pid);
      if (!fouler) return null;
      let victim = null, best = 1e9;
      for (const f of this.active(o)) {
        if (this.isGK(f)) continue;
        const d = Math.hypot(f.x - fouler.x, f.y - fouler.y);
        if (d < best) { best = d; victim = f; }
      }
      if (!victim) return null;
      const red = e.type === "red";
      const steps = [
        {
          d: 0.7,
          s: () => {
            this.poss = o;
            if (best > 6) this.go(victim, (victim.x + fouler.x) / 2, (victim.y + fouler.y) / 2, 1.1);
            this.pass(victim, { speed: 28 });
          },
          u: () => { this.go(fouler, victim.x - victim.face * 0.6, victim.y, 1.5); },
        },
        {
          d: 1.0,
          s: () => {
            victim.state = "fall"; fouler.state = "kick";
            this.ball.owner = null;
            this.kick(victim.x + victim.face * 2.5, victim.y + 1, { dur: 0.5 });
            this.banner("Phạm lỗi! 📣", "#fff", 1);
            this.go(this.ref, fouler.x - 3, fouler.y - 2.5, 1.8);
            this.go(fouler, fouler.x, fouler.y);
          },
        },
        {
          d: 1.4,
          s: () => {
            this.reveal(idx + 1);
            this.ref.card = red ? "red" : "yellow";
            fouler.state = red ? "sad" : "run";
            this.banner(`${red ? "🟥 Thẻ đỏ" : "🟨 Thẻ vàng"} · ${this.pn(e.pid)}`, red ? "#ff4d6d" : "#ffcc33", 1.6, this.sim.sides[i].club.short);
          },
        },
        {
          d: 0.4,
          s: () => {
            this.ref.card = null; victim.state = "run";
            if (red) { fouler.leaving = true; fouler.ov = null; }
            this.give(victim);
            this.ref.ov = null;
          },
        },
      ];
      return this.run(steps, idx);
    }

    injuryScript(e, idx) {
      const f = this.figBy(e.pid);
      if (!f) return null;
      const steps = [
        {
          d: 1.7,
          s: () => {
            this.reveal(idx + 1);
            f.state = "fall";
            this.go(f, f.x, f.y);
            this.ball.owner = null;
            this.kick(clamp(this.ball.x, 3, L - 3), W + 1.5, { dur: 0.6 });
            this.banner(`🩹 ${this.pn(e.pid)} chấn thương`, "#ff9f43", 1.7);
            this.go(this.ref, f.x - 2, f.y - 2, 1.2);
          },
        },
        {
          d: 0.4,
          s: () => {
            f.state = "run"; f.ov = null;
            const t = this.pickAttacker(1 - e.side, null, ["LB", "RB", "CM"]);
            if (t) { this.ball.x = clamp(t.x, 2, L - 2); this.ball.y = W; this.give(t); }
          },
        },
      ];
      return this.run(steps, idx);
    }

    // ===== Lối chơi "nền" giữa các sự kiện =====
    ambient(dt) {
      const b = this.ball;
      if (b.fl) return;
      if (!b.owner || b.owner.gone || b.owner.leaving) {
        // trao bóng cho cầu thủ gần nhất của đội đang cầm
        const c = this.active(this.poss);
        if (!c.length) return;
        let best = c[0], bd = 1e9;
        for (const f of c) { const d = Math.hypot(f.x - b.x, f.y - b.y); if (d < bd) { bd = d; best = f; } }
        if (bd < 2) this.give(best);
        else this.pass(best, { speed: 16 });
        return;
      }
      const o = b.owner;
      this.holdT -= dt;
      if (this.holdT > 0) return;
      const i = o.side;
      const bp = this.prog(i, b.x);
      const tm = this.active(i).filter((f) => f !== o);
      if (!tm.length) return;
      const st = this.sim.stats;
      const tot = st.poss[0] + st.poss[1];
      const share = tot > 0 ? st.poss[i] / tot : 0.5;
      const turnover = clamp(0.2 * (1.2 - share) * 1.6, 0.08, 0.38) + (bp > 0.78 ? 0.18 : 0);
      if (Math.random() < turnover) {
        // bị cắt bóng: đối thủ gần đường chuyền nhất
        const target = pick(tm);
        const mx = (o.x + target.x) / 2, my = (o.y + target.y) / 2;
        let ic = null, d0 = 1e9;
        for (const f of this.active(1 - i)) { const d = Math.hypot(f.x - mx, f.y - my); if (d < d0) { d0 = d; ic = f; } }
        if (ic) { this.pass(ic, { speed: 19 }); return; }
      }
      const w = tm.map((f) => {
        const d = Math.hypot(f.x - o.x, f.y - o.y);
        const fwd = this.prog(i, f.x) - bp;
        let s = Math.exp(-Math.pow((d - 15) / 12, 2)) + 0.05;
        s *= bp > 0.75 ? (fwd < 0.02 ? 1.6 : 0.3) : 1 + clamp(fwd * 5, -0.6, 1.4);
        if (this.isGK(f)) s *= bp < 0.35 ? 0.4 : 0.02;
        return s;
      });
      const target = U.weightedPick ? U.weightedPick(tm, (f) => w[tm.indexOf(f)]) : pick(tm);
      this.pass(target, { speed: rand(17, 24) });
    }

    // ===== Cập nhật =====
    update(dt) {
      this.t += dt;
      this.sync(false);
      this.poll();
      if (this.sim.half !== this.half) {
        this.half = this.sim.half;
        this.queue = this.queue.filter((q) => q.e.type !== "info");
        this.endScript();
        this.snapKickoff(this.half === 2 ? 1 : 0);
      }
      const ph = this.sim.phase;
      if (!this.script) this.nextFromQueue();
      if (!this.script) {
        if (ph === "ht" || ph === "ft" || ph === "pre") {
          if (this.mode !== "idle") { this.mode = "idle"; this.ball.owner = null; this.kick(L / 2, CY, { dur: 1.2, peak: 1.5 }); }
        } else if (this.mode !== "reset") {
          this.mode = "play";
          this.ambient(dt);
        }
      }
      this.stepScript(dt);
      this.stepBall(dt);

      // pressing: 2 cầu thủ gần bóng nhất của đội phòng ngự
      this.pressT -= dt;
      if (this.pressT <= 0) {
        this.pressT = 0.35;
        const def = this.active(1 - this.poss).filter((f) => !this.isGK(f));
        def.sort((a, b) => Math.hypot(a.x - this.ball.x, a.y - this.ball.y) - Math.hypot(b.x - this.ball.x, b.y - this.ball.y));
        this.pressers = this.mode === "play" ? def.slice(0, 2) : [];
      }
      const b = this.ball;
      for (const f of this.figs) {
        let tx, ty, sp = 6.5;
        if (f.ov) { tx = f.ov.x; ty = f.ov.y; sp *= f.ov.sp; }
        else if (f.leaving) { tx = f.x; ty = W + 3; sp = 2.6; }
        else if (b.owner === f && this.mode === "play") { tx = f.x + this.dir(f.side) * 3; ty = f.y + Math.sin(this.t + f.seed) * 2; sp = 4.2; }
        else if (b.fl && b.fl.to === f) { tx = b.fl.tx; ty = b.fl.ty; sp = 7; }
        else if (this.pressers.includes(f)) { tx = b.x - this.dir(f.side) * 1.2; ty = b.y; sp = 6.2; }
        else { const h = this.homePos(f); tx = h.x; ty = h.y; sp = this.mode === "reset" ? 14 : this.mode === "idle" ? 3 : 5.5; }
        if (f.state === "fall" || f.state === "kick" && f.stateT < 0.25) sp = f.state === "fall" ? 0.4 : 1.5;
        if (f.state === "dive") sp = Math.max(sp, 12);
        const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy);
        const mv = Math.min(d, sp * dt);
        if (d > 0.001) { f.x += (dx / d) * mv; f.y += (dy / d) * mv; }
        f.moving = dt > 0 ? mv / dt : 0;
        f.phase += mv * 1.35;
        if (Math.abs(dx) > 0.3 && f.moving > 0.5) f.face = dx > 0 ? 1 : -1;
        else if (f.moving < 0.5 && f.state === "run") f.face = b.x > f.x ? 1 : -1;
        f.stateT += dt;
        if (f.state === "kick" && f.stateT > 0.45) f.state = "run";
        if (f.state === "head" && f.stateT > 0.5) f.state = "run";
        if (f.leaving && !f.ov && f.y > W + 2.5) f.gone = true;
      }
      this.figs = this.figs.filter((f) => !f.gone);
      // trọng tài theo bóng
      const r = this.ref;
      const rtx = r.ov ? r.ov.x : clamp(b.x - 7, 4, L - 4), rty = r.ov ? r.ov.y : clamp(b.y + (b.y < CY ? 10 : -10), 3, W - 3);
      const rdx = rtx - r.x, rdy = rty - r.y, rd = Math.hypot(rdx, rdy);
      const rmv = Math.min(rd, 5.5 * (r.ov ? r.ov.sp : 1) * dt);
      if (rd > 0.001) { r.x += (rdx / rd) * rmv; r.y += (rdy / rd) * rmv; }
      r.moving = dt > 0 ? rmv / dt : 0; r.phase += rmv * 1.35;
      r.face = b.x > r.x ? 1 : -1;
      for (const bn of this.banners) bn.ttl -= dt;
      this.banners = this.banners.filter((bn) => bn.ttl > 0);
      if (this.netShake) { this.netShake.t -= dt; if (this.netShake.t <= 0) this.netShake = null; }
    }

    // ===== Vẽ =====
    resize() {
      const cv = this.cv;
      const w = Math.max(260, (cv.parentElement || cv).clientWidth || 600);
      const h = Math.round(w * 0.6);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.style.width = w + "px";
      cv.style.height = h + "px";
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      this.cw = w; this.ch = h; this.dpr = dpr;
      this.mt = h * 0.1; this.mb = h * 0.05;
      this.wf = w * 0.8; this.wn = w * 0.94;
    }
    pj(x, y) {
      const v = y / W;
      const w = this.wf + (this.wn - this.wf) * v;
      return [this.cw / 2 + (x / L - 0.5) * w, this.mt + v * (this.ch - this.mt - this.mb), w / L];
    }
    line(pts) {
      const c = this.ctx;
      c.beginPath();
      pts.forEach(([x, y], k) => { const p = this.pj(x, y); k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); });
      c.stroke();
    }
    arc(cx, cy, r, a0, a1, n = 28) {
      const pts = [];
      for (let k = 0; k <= n; k++) { const a = a0 + ((a1 - a0) * k) / n; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
      this.line(pts);
    }

    drawPitch() {
      const c = this.ctx;
      const g = c.createLinearGradient(0, 0, 0, this.ch);
      g.addColorStop(0, "#1d5f2a"); g.addColorStop(1, "#227233");
      c.fillStyle = g;
      c.fillRect(0, 0, this.cw, this.ch);
      // khán đài phía xa
      c.fillStyle = "rgba(0,0,0,0.25)";
      c.fillRect(0, 0, this.cw, this.mt * 0.55);
      c.fillStyle = "rgba(255,255,255,0.05)";
      for (let k = 0; k < 60; k++) c.fillRect((k / 60) * this.cw, (k % 3) * 3 + 2, this.cw / 90, 2);
      // sọc cỏ
      const N = 14;
      for (let k = 0; k < N; k++) {
        const x0 = (k / N) * L, x1 = ((k + 1) / N) * L;
        const a = this.pj(x0, 0), b = this.pj(x1, 0), d = this.pj(x1, W), e = this.pj(x0, W);
        c.fillStyle = k % 2 ? "#2f8f3e" : "#2a8338";
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.closePath(); c.fill();
      }
      c.strokeStyle = "rgba(255,255,255,0.85)";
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
        if (s) this.arc(L - 11, CY, 9.15, Math.PI - a, Math.PI + a, 16);
        else this.arc(11, CY, 9.15, -a, a, 16);
        for (const yy of [0, W]) this.arc(x0, yy, 1, yy ? (s ? Math.PI : -Math.PI / 2) : s ? Math.PI / 2 : 0, yy ? (s ? Math.PI * 1.5 : 0) : s ? Math.PI : Math.PI / 2, 6);
      }
      c.fillStyle = "#fff";
      for (const [x, y] of [[11, CY], [L - 11, CY], [L / 2, CY]]) {
        const p = this.pj(x, y);
        c.beginPath(); c.arc(p[0], p[1], Math.max(1.5, p[2] * 0.3), 0, Math.PI * 2); c.fill();
      }
    }

    drawGoal(gx, front) {
      const c = this.ctx;
      const d = gx === 0 ? -1 : 1;
      const shake = this.netShake && this.netShake.side === gx ? Math.sin(this.netShake.t * 40) * 0.4 : 0;
      const H = 2.44;
      const top = (x, y) => { const p = this.pj(x, y); return [p[0], p[1] - H * p[2] * 0.95]; };
      const gnd = (x, y) => this.pj(x, y);
      const y0 = CY - POST, y1 = CY + POST, bx = gx + d * (2 + shake);
      if (!front) {
        // lưới phía sau + nóc
        c.fillStyle = "rgba(255,255,255,0.14)";
        c.strokeStyle = "rgba(255,255,255,0.35)";
        c.lineWidth = 1;
        const poly = (pts) => { c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); c.stroke(); };
        poly([gnd(bx, y0), gnd(bx, y1), top(bx, y1), top(bx, y0)]);
        poly([top(gx, y0), top(bx, y0), top(bx, y1), top(gx, y1)]);
        poly([gnd(gx, y0), gnd(bx, y0), top(bx, y0), top(gx, y0)]);
        for (let k = 1; k < 6; k++) {
          const yy = y0 + ((y1 - y0) * k) / 6;
          const a = gnd(bx, yy), b = top(bx, yy);
          c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
        }
      } else {
        c.strokeStyle = "#fff";
        c.lineWidth = Math.max(2, this.cw / 280);
        const a = gnd(gx, y0), b = top(gx, y0), e = top(gx, y1), f = gnd(gx, y1);
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(e[0], e[1]); c.lineTo(f[0], f[1]); c.stroke();
        c.fillStyle = "rgba(255,255,255,0.12)";
        const p = this.pj(bx, y1);
        c.beginPath(); c.moveTo(f[0], f[1]); c.lineTo(e[0], e[1]); c.lineTo(top(bx, y1)[0], top(bx, y1)[1]); c.lineTo(p[0], p[1]); c.closePath(); c.fill();
      }
    }

    drawFig(f) {
      const c = this.ctx;
      const [sx, sy, sc] = this.pj(f.x, f.y);
      const h = Math.max(22, sc * 4.6);
      const isRef = f.side < 0;
      const kit = isRef ? { shirt: "#151515", trim: "#c6ff00" } : this.kit[f.side];
      const shirt = isRef ? kit.shirt : this.isGK(f) ? kit.gk : kit.shirt;
      const limb = "#141414";
      const alpha = f.leaving ? 0.6 : 1;
      c.save();
      c.globalAlpha = alpha;
      // bóng đổ
      c.fillStyle = "rgba(0,0,0,0.28)";
      c.beginPath(); c.ellipse(sx, sy, h * 0.24, h * 0.07, 0, 0, Math.PI * 2); c.fill();
      let lift = 0;
      if (f.state === "celebrate") lift = Math.abs(Math.sin(this.t * 9 + f.seed)) * h * 0.22;
      c.translate(sx, sy - lift);
      let rot = 0;
      if (f.state === "fall") rot = (f.face > 0 ? 1 : -1) * Math.PI * 0.46;
      if (f.state === "dive") rot = f.dive * Math.PI * 0.38 * (f.face || 1);
      if (f.state === "sad") rot = 0;
      if (rot) { c.translate(0, -h * 0.12); c.rotate(rot); }
      const run = f.moving > 0.4 && f.state === "run" ? Math.sin(f.phase) : 0;
      const ln = Math.max(1.4, h * 0.075);
      const hipY = -h * 0.42, neckY = -h * 0.8, shY = -h * 0.76;
      c.lineCap = "round"; c.lineJoin = "round";
      // chân
      c.strokeStyle = limb; c.lineWidth = ln;
      const leg = (s) => {
        let fx = run * s * h * 0.2, kx = run * s * h * 0.12 + f.face * h * 0.04 * Math.abs(run);
        if (f.state === "kick" && s > 0) { fx = f.face * h * 0.34; kx = f.face * h * 0.18; }
        c.beginPath(); c.moveTo(0, hipY); c.lineTo(kx, hipY * 0.48); c.lineTo(fx, 0); c.stroke();
      };
      leg(1); leg(-1);
      // quần
      c.strokeStyle = isRef ? "#111" : kit.trim; c.lineWidth = ln * 1.6;
      c.beginPath(); c.moveTo(-h * 0.04, hipY); c.lineTo(h * 0.04, hipY); c.stroke();
      // thân (áo)
      c.strokeStyle = shirt; c.lineWidth = h * 0.2;
      c.beginPath(); c.moveTo(0, hipY - h * 0.02); c.lineTo(0, neckY + h * 0.04); c.stroke();
      c.strokeStyle = isRef ? kit.trim : kit.trim; c.lineWidth = Math.max(1, h * 0.035);
      c.beginPath(); c.moveTo(-h * 0.1, hipY - h * 0.02); c.lineTo(h * 0.1, hipY - h * 0.02); c.stroke();
      // tay
      c.strokeStyle = limb; c.lineWidth = ln;
      const arm = (s) => {
        let hx, hy, ex, ey;
        if (f.state === "celebrate" || f.state === "dive" || (isRef && f.card && s > 0)) { hx = s * h * 0.16; hy = shY - h * 0.34; ex = s * h * 0.12; ey = shY - h * 0.16; }
        else if (f.state === "sad") { hx = s * h * 0.05; hy = shY - h * 0.2; ex = s * h * 0.14; ey = shY - h * 0.08; }
        else { const sw = -run * s; hx = sw * h * 0.18 + s * h * 0.05; hy = shY + h * 0.3; ex = sw * h * 0.1 + s * h * 0.07; ey = shY + h * 0.14; }
        c.beginPath(); c.moveTo(0, shY); c.lineTo(ex, ey); c.lineTo(hx, hy); c.stroke();
        return [hx, hy];
      };
      arm(-1);
      const hand = arm(1);
      // đầu
      const hr = h * 0.105;
      const hy = f.state === "sad" ? neckY - hr * 0.7 : neckY - hr * 0.95;
      const hx = f.state === "sad" ? f.face * hr * 0.5 : 0;
      c.fillStyle = "#f4f1ea"; c.strokeStyle = limb; c.lineWidth = Math.max(1.2, ln * 0.8);
      c.beginPath(); c.arc(hx, hy, hr, 0, Math.PI * 2); c.fill(); c.stroke();
      // thẻ phạt
      if (isRef && f.card) {
        c.fillStyle = f.card === "red" ? "#ff2b4a" : "#ffd400";
        c.strokeStyle = "#000"; c.lineWidth = 1;
        c.fillRect(hand[0] - h * 0.07, hand[1] - h * 0.2, h * 0.14, h * 0.19);
        c.strokeRect(hand[0] - h * 0.07, hand[1] - h * 0.2, h * 0.14, h * 0.19);
      }
      c.restore();
    }

    drawBall() {
      const c = this.ctx, b = this.ball;
      const [sx, sy, sc] = this.pj(b.x, b.y);
      const r = Math.max(2.6, sc * 0.42);
      c.fillStyle = "rgba(0,0,0,0.35)";
      c.beginPath(); c.ellipse(sx, sy, r * 1.1, r * 0.45, 0, 0, Math.PI * 2); c.fill();
      const by = sy - b.z * sc * 0.95 - r;
      c.fillStyle = "#fff"; c.strokeStyle = "#111"; c.lineWidth = 1;
      c.beginPath(); c.arc(sx, by, r, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = "#222";
      c.beginPath(); c.arc(sx + Math.cos(b.spin) * r * 0.45, by + Math.sin(b.spin) * r * 0.3, r * 0.32, 0, Math.PI * 2); c.fill();
    }

    drawLabel(f, txt, color) {
      if (!txt) return;
      const c = this.ctx;
      const [sx, sy, sc] = this.pj(f.x, f.y);
      const h = Math.max(22, sc * 4.6);
      c.font = `700 ${Math.max(10, Math.round(this.cw / 62))}px "Be Vietnam Pro", system-ui, sans-serif`;
      const w = c.measureText(txt).width + 8;
      const y = sy - h * 1.15;
      c.fillStyle = "rgba(0,0,0,0.6)";
      c.fillRect(sx - w / 2, y - 12, w, 15);
      c.fillStyle = color || "#fff";
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(txt, sx, y - 4.5);
    }

    draw() {
      const c = this.ctx;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.drawPitch();
      this.drawGoal(0, false);
      this.drawGoal(L, false);
      const items = this.figs.map((f) => ({ y: f.y, f }));
      items.push({ y: this.ref.y, f: this.ref });
      items.push({ y: this.ball.y + 0.01, ball: true });
      items.sort((a, b) => a.y - b.y);
      for (const it of items) (it.ball ? this.drawBall() : this.drawFig(it.f));
      this.drawGoal(0, true);
      this.drawGoal(L, true);
      // tên người cầm bóng / người sút
      const o = this.ball.owner || (this.ball.fl && this.ball.fl.to);
      if (o && o.side >= 0) this.drawLabel(o, this.name(o), lum(this.kit[o.side].shirt) < 0.25 ? "#fff" : this.kit[o.side].shirt);
      for (const f of this.figs) if (f.state === "celebrate" && f.ov && this.script && f === this.figBy(this.sim.events[this.script.idx] && this.sim.events[this.script.idx].pid)) this.drawLabel(f, "⚽ " + this.name(f), "#ffcc33");
      // HUD: hướng tấn công
      c.font = `800 ${Math.max(10, Math.round(this.cw / 60))}px "Be Vietnam Pro", system-ui, sans-serif`;
      c.textBaseline = "middle";
      const sides = this.sim.sides;
      const leftTeam = this.dir(0) > 0 ? 0 : 1;
      [leftTeam, 1 - leftTeam].forEach((i, k) => {
        const txt = `${k === 0 ? "" : "◀ "}${sides[i].club.short}${k === 0 ? " ▶" : ""}`;
        c.textAlign = k === 0 ? "left" : "right";
        const x = k === 0 ? 8 : this.cw - 8;
        c.fillStyle = this.kit[i].shirt;
        c.fillRect(k === 0 ? x : x - 6, this.mt * 0.18, 6, this.mt * 0.4);
        c.fillStyle = "#fff";
        c.fillText(txt, k === 0 ? x + 10 : x - 10, this.mt * 0.38);
      });
      // banner
      this.banners.forEach((bn, k) => {
        const a = Math.min(1, bn.ttl * 3, (bn.max - bn.ttl) * 6 + 0.2);
        const big = /VÀO|PHẠT ĐỀN|Hết giờ|Luân lưu/.test(bn.text);
        const fs = Math.round(this.cw / (big ? 22 : 38));
        c.font = `900 ${fs}px "Be Vietnam Pro", system-ui, sans-serif`;
        const txt = bn.tag ? `${bn.tag} · ${bn.text}` : bn.text;
        const tw = c.measureText(txt).width + fs * 1.4;
        const y = this.ch * 0.2 + k * fs * 1.7;
        c.globalAlpha = a;
        c.fillStyle = "rgba(5,10,25,0.78)";
        c.fillRect(this.cw / 2 - tw / 2, y - fs * 0.8, tw, fs * 1.6);
        c.fillStyle = bn.color && lum(bn.color) > 0.18 ? bn.color : "#fff";
        c.fillRect(this.cw / 2 - tw / 2, y - fs * 0.8, 5, fs * 1.6);
        c.fillStyle = "#fff";
        c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(txt, this.cw / 2, y + 1);
        c.globalAlpha = 1;
      });
      if (this.paused) {
        c.fillStyle = "rgba(0,0,0,0.25)";
        c.fillRect(0, 0, this.cw, this.ch);
        c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
        c.font = `800 ${Math.round(this.cw / 30)}px "Be Vietnam Pro", system-ui, sans-serif`;
        c.fillText("⏸", this.cw / 2, this.ch / 2);
      }
    }
  }

  FC.StickMatch = StickMatch;
})();
