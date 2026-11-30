/* Engine sân cỏ 2D chuẩn truyền hình (60 FPS) + Chế độ Khoảnh khắc quyết định tương tác */
(function () {
  const FC = (window.FC = window.FC || {});
  const U = FC.util;

  const L = 105;
  const W = 68;
  const CY = W / 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rand = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, t) => a + (b - a) * t;

  function parseHex(hex) {
    let h = String(hex || "#888888").replace("#", "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    const n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function colorDist(a, b) {
    const x = parseHex(a), y = parseHex(b);
    return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
  }
  function lum(hex) {
    const [r, g, b] = parseHex(hex);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }

  function resolveKits(home, away) {
    const hc = home.colors || ["#dc2626", "#ffffff", "#111111"];
    const ac = away.colors || ["#2563eb", "#ffffff", "#111111"];
    const grass = "#19663a";
    const okGrass = (c) => colorDist(c, grass) > 88;
    const hPrimary = okGrass(hc[0]) ? hc[0] : (hc[1] || "#ffffff");
    const candidates = [ac[0], ac[1], ac[2], "#f8fafc", "#111827", "#f59e0b"].filter(Boolean);
    const aPrimary = candidates.find((c) => colorDist(c, hPrimary) > 155 && okGrass(c)) || "#f8fafc";
    const pickTrim = (shirt, list) => list.find((c) => c && colorDist(c, shirt) > 110) || (lum(shirt) > 0.55 ? "#0f172a" : "#ffffff");
    const hText = lum(hPrimary) > 0.58 ? "#0b1115" : "#ffffff";
    const aText = lum(aPrimary) > 0.58 ? "#0b1115" : "#ffffff";
    return [
      { primary: hPrimary, trim: pickTrim(hPrimary, [hc[1], hc[2]]), text: hText, gk: "#f59e0b" },
      { primary: aPrimary, trim: pickTrim(aPrimary, [ac[1], ac[2], ac[0]]), text: aText, gk: "#38bdf8" },
    ];
  }

  // ==================== 1. BROADCAST 2D PITCH ENGINE ====================
  class PitchEngine {
    constructor(canvas, sim, opts = {}) {
      this.cv = canvas;
      this.ctx = canvas.getContext("2d");
      this.sim = sim;
      this.P = sim.P;
      this.kits = resolveKits(sim.sides[0].club, sim.sides[1].club);
      this.tokens = [];
      this.slotMap = new Map();
      this.ball = { x: L / 2, y: CY, z: 0, vx: 0, vy: 0, trail: [], spin: 0, owner: null, flight: null };
      this.particles = [];
      this.netShake = [0, 0];
      this.cam = { x: L / 2, y: CY, zoom: 1, shake: 0 };
      this.banner = null;
      this.poss = 0;
      this.seen = 0;
      this.paused = false;
      this.speed = 1;
      this.t = 0;
      this.holdT = 0.5;
      this.onReveal = opts.onReveal || null;

      this.syncPlayers(true);
      this.resize();
      if (window.ResizeObserver) {
        this.ro = new ResizeObserver(() => this.resize());
        this.ro.observe(canvas.parentElement || canvas);
      } else {
        this._rs = () => this.resize();
        window.addEventListener("resize", this._rs);
      }

      this.last = performance.now();
      const frame = (now) => {
        if (this.dead) return;
        const dt = Math.min(0.05, (now - this.last) / 1000);
        this.last = now;
        if (!this.paused) this.update(dt);
        this.draw();
        this.raf = requestAnimationFrame(frame);
      };
      this.raf = requestAnimationFrame(frame);
    }

    setPaused(p) { this.paused = !!p; }
    setSpeed(mult) { this.speed = clamp(mult || 1, 0.5, 4); }
    destroy() {
      this.dead = true;
      cancelAnimationFrame(this.raf);
      if (this.ro) this.ro.disconnect();
      if (this._rs) window.removeEventListener("resize", this._rs);
    }

    dir(sideIdx) {
      const base = sideIdx === 0 ? 1 : -1;
      return this.sim.half === 2 ? -base : base;
    }
    goalX(sideIdx) { return this.dir(sideIdx) > 0 ? L : 0; }
    fromProg(sideIdx, p) { return this.dir(sideIdx) > 0 ? p * L : L - p * L; }
    latY(sideIdx, slotX) {
      const f = this.dir(sideIdx) > 0 ? slotX / 100 : 1 - slotX / 100;
      return 5 + f * (W - 10);
    }

    syncPlayers(initial) {
      const activeSlots = new Set();
      for (const side of this.sim.sides) {
        for (const sl of side.onPitch) {
          activeSlots.add(sl);
          let tk = this.slotMap.get(sl);
          if (!tk) {
            const pos = this.basePos(side.idx, sl, true);
            tk = {
              side: side.idx,
              pid: sl.pid,
              slot: sl,
              x: pos.x,
              y: pos.y,
              vx: 0,
              vy: 0,
              face: side.idx === 0 ? 0 : Math.PI,
              seed: Math.random() * 100,
              boostT: 0,
            };
            if (!initial) {
              tk.x = L / 2;
              tk.y = W - 1;
            }
            this.slotMap.set(sl, tk);
            this.tokens.push(tk);
          } else {
            tk.pid = sl.pid;
            tk.slot = sl;
          }
        }
      }
      for (const [sl, tk] of this.slotMap) {
        if (!activeSlots.has(sl)) {
          this.slotMap.delete(sl);
          this.tokens = this.tokens.filter((x) => x !== tk);
        }
      }
    }

    basePos(sideIdx, sl, kickoff) {
      const isGK = sl.pos === "GK";
      const depth = (100 - sl.y) / 100;
      if (kickoff) {
        const along = isGK ? 0.04 : clamp(0.08 + depth * 0.39, 0.06, 0.46);
        return { x: this.fromProg(sideIdx, along), y: this.latY(sideIdx, sl.x) };
      }
      const bProg = this.dir(sideIdx) > 0 ? this.ball.x / L : 1 - this.ball.x / L;
      const inPoss = this.poss === sideIdx;
      const tac = this.sim.sides[sideIdx].tactics || {};
      const men = (tac.mentality || 0) * 0.04;
      if (isGK) {
        return {
          x: this.fromProg(sideIdx, 0.035 + clamp(bProg, 0, 1) * 0.08),
          y: CY + (this.ball.y - CY) * 0.25,
        };
      }
      let along = 0.12 + depth * 0.54 + (inPoss ? 0.09 : -0.04) + (bProg - 0.5) * 0.34 + men;
      along = clamp(along, 0.07, 0.92);
      const y = clamp(this.latY(sideIdx, sl.x) + (this.ball.y - CY) * 0.18, 4, W - 4);
      return { x: this.fromProg(sideIdx, along), y };
    }

    tokenByPid(pid) {
      return pid ? this.tokens.find((t) => t.pid === pid) || null : null;
    }

    // Chạy hoạt ảnh trực tiếp cho sự kiện mới nhất từ MatchSim
    triggerEvent(ev) {
      this.syncPlayers(false);
      if (!ev) return;
      const side = ev.side != null ? ev.side : this.poss;
      const gx = this.goalX(side);
      const atkToken = this.tokenByPid(ev.pid) || this.tokens.find((t) => t.side === side && t.slot.pos !== "GK");
      const astToken = this.tokenByPid(ev.pid2);

      if (ev.type === "goal") {
        this.poss = side;
        const fromX = atkToken ? atkToken.x : this.fromProg(side, 0.84);
        const fromY = atkToken ? atkToken.y : CY + rand(-8, 8);
        const targetY = CY + rand(-3.1, 3.1);
        this.launchBall(fromX, fromY, gx, targetY, 0.38, 1.8, () => {
          const netIdx = gx > L / 2 ? 1 : 0;
          this.netShake[netIdx] = 1.0;
          this.cam.shake = 1.0;
          this.spawnBurst(gx, targetY, this.kits[side].primary, 36);
          this.spawnBurst(gx, targetY, "#fbbf24", 18);
          if (FC.audio) FC.audio.goal();
        });
        if (FC.audio) FC.audio.kick(1.0);
        const p = this.P[ev.pid];
        const scorer = p ? p.name : this.sim.sides[side].club.short;
        this.showBanner("VÀO!!!", `${scorer} · ${this.sim.sides[side].club.name}`, this.kits[side].primary, 2.4);
        if (atkToken) {
          atkToken.x = this.fromProg(side, 0.84);
          atkToken.y = clamp(fromY, 16, W - 16);
          atkToken.boostT = 1.6;
        }
        if (astToken) astToken.boostT = 1.0;
      } else if (ev.type === "save" || ev.type === "penmiss") {
        this.poss = side;
        const fromX = this.fromProg(side, 0.82);
        const fromY = CY + rand(-11, 11);
        const targetY = CY + rand(-3.4, 3.4);
        this.launchBall(fromX, fromY, gx - this.dir(side) * 2.2, targetY, 0.42, 1.6, () => {
          this.spawnBurst(gx - this.dir(side) * 2.5, targetY, "#ffffff", 14);
          if (FC.audio) FC.audio.save();
          this.poss = 1 - side;
        });
        if (FC.audio) FC.audio.kick(0.9);
        this.showBanner("CẢN PHÁ!", ev.text ? ev.text.slice(0, 62) : "Thủ môn bay người cứu thua", "#38bdf8", 1.5);
      } else if (ev.type === "miss") {
        this.poss = side;
        const fromX = this.fromProg(side, 0.8);
        const fromY = CY + rand(-12, 12);
        const isWood = /xà ngang|cột dọc/i.test(ev.text || "");
        const targetY = isWood ? CY + (Math.random() < 0.5 ? -3.7 : 3.7) : CY + (Math.random() < 0.5 ? -8.5 : 8.5);
        this.launchBall(fromX, fromY, gx, targetY, 0.48, 2.1, () => {
          if (isWood) {
            this.cam.shake = 0.55;
            this.spawnBurst(gx, targetY, "#fbbf24", 16);
            if (FC.audio) FC.audio.post();
            this.showBanner("DỘI KHUNG GỖ!", "Bóng bật cột dọc/xà ngang đầy tiếc nuối", "#f59e0b", 1.6);
          }
          this.poss = 1 - side;
        });
        if (FC.audio) FC.audio.kick(0.82);
      } else if (ev.type === "yellow" || ev.type === "red") {
        if (FC.audio) FC.audio.whistle(ev.type === "red" ? 0.55 : 0.3);
        const p = this.P[ev.pid];
        this.showBanner(
          ev.type === "red" ? "THẺ ĐỎ!" : "THẺ VÀNG",
          p ? `${p.name} (${this.sim.sides[side].club.short})` : "",
          ev.type === "red" ? "#ef4444" : "#eab308",
          1.7
        );
      } else if (ev.type === "half" || ev.type === "ft") {
        if (FC.audio) FC.audio.whistle(0.7);
      } else if (ev.type === "sub") {
        this.syncPlayers(false);
        this.showBanner("THAY NGƯỜI", ev.text || "", "#10b981", 1.4);
      } else if (ev.type === "flavor" || ev.type === "chance") {
        this.poss = side;
        if (ev.type === "chance" && FC.audio) FC.audio.crowdSwell(0.75);
      }
    }

    showBanner(title, subtitle, color, duration = 1.8) {
      this.banner = { title, subtitle, color: color || "#10b981", t: duration, max: duration };
    }

    launchBall(x0, y0, x1, y1, dur, maxZ, onDone) {
      this.ball.owner = null;
      this.ball.flight = { x0, y0, x1, y1, t: 0, dur: Math.max(0.18, dur), maxZ: maxZ || 0.8, onDone };
    }

    spawnBurst(x, y, color, count = 20) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = rand(4, 22);
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: rand(0.35, 0.95),
          maxLife: 0.95,
          size: rand(0.35, 0.85),
          color,
        });
      }
    }

    update(dt) {
      const scaled = dt * Math.min(2.2, this.speed);
      this.t += scaled;

      // Đồng bộ sự kiện mới
      while (this.seen < this.sim.events.length) {
        const ev = this.sim.events[this.seen++];
        this.triggerEvent(ev);
        if (this.onReveal) this.onReveal(this.seen);
      }

      // Cập nhật bóng bay hoặc luân chuyển mượt giữa các cầu thủ
      if (this.ball.flight) {
        const fl = this.ball.flight;
        fl.t += dt;
        const k = clamp(fl.t / fl.dur, 0, 1);
        const ease = 1 - Math.pow(1 - k, 2);
        this.ball.x = lerp(fl.x0, fl.x1, ease);
        this.ball.y = lerp(fl.y0, fl.y1, ease);
        this.ball.z = Math.sin(k * Math.PI) * fl.maxZ;
        this.ball.spin += dt * 18;
        this.ball.trail.push({ x: this.ball.x, y: this.ball.y, z: this.ball.z, a: 1 });
        if (this.ball.trail.length > 14) this.ball.trail.shift();
        if (k >= 1) {
          const cb = fl.onDone;
          this.ball.flight = null;
          this.ball.z = 0;
          if (cb) cb();
        }
      } else {
        this.holdT -= scaled;
        if (!this.ball.owner || !this.tokens.includes(this.ball.owner)) {
          const pool = this.tokens.filter((t) => t.side === this.poss);
          this.ball.owner = pool.length ? U.pick(pool) : this.tokens[0] || null;
        }
        if (this.ball.owner) {
          const ow = this.ball.owner;
          const targetX = ow.x + Math.cos(ow.face) * 1.1;
          const targetY = ow.y + Math.sin(ow.face) * 1.1;
          this.ball.x = lerp(this.ball.x, targetX, clamp(dt * 12, 0, 1));
          this.ball.y = lerp(this.ball.y, targetY, clamp(dt * 12, 0, 1));
          this.ball.z = 0;
          if (this.holdT <= 0) {
            this.holdT = rand(0.45, 1.05);
            if (Math.random() < 0.22) this.poss = 1 - this.poss;
            const mates = this.tokens.filter((t) => t.side === this.poss && t !== ow);
            if (mates.length) {
              // Ưu tiên chuyền lên gần bóng hoặc lên tuyến trên
              mates.sort((a, b) => {
                const da = Math.hypot(a.x - ow.x, a.y - ow.y);
                const db = Math.hypot(b.x - ow.x, b.y - ow.y);
                return Math.abs(da - 18) - Math.abs(db - 18);
              });
              const target = mates[Math.floor(Math.random() * Math.min(4, mates.length))];
              const dist = Math.hypot(target.x - ow.x, target.y - ow.y);
              this.launchBall(this.ball.x, this.ball.y, target.x, target.y, clamp(dist / 42, 0.22, 0.65), dist > 26 ? 1.5 : 0.2, () => {
                this.ball.owner = target;
              });
              if (FC.audio && Math.random() < 0.35) FC.audio.kick(0.32);
            }
          }
        }
      }

      // Làm mờ vệt bóng
      for (let i = this.ball.trail.length - 1; i >= 0; i--) {
        this.ball.trail[i].a -= dt * 3.2;
        if (this.ball.trail[i].a <= 0) this.ball.trail.splice(i, 1);
      }

      // Di chuyển 22 cầu thủ theo chiến thuật + bóng
      for (const tk of this.tokens) {
        if (tk.boostT > 0) tk.boostT = Math.max(0, tk.boostT - dt);
        const home = this.basePos(tk.side, tk.slot, this.sim.phase === "pre");
        let tx = home.x + Math.sin(this.t * 1.4 + tk.seed) * 1.8;
        let ty = home.y + Math.cos(this.t * 1.1 + tk.seed * 1.3) * 1.6;

        // Cầu thủ cầm bóng dâng lên hướng khung thành
        if (this.ball.owner === tk) {
          tx = clamp(tk.x + this.dir(tk.side) * 7, 6, L - 6);
          ty = clamp(tk.y + Math.sin(this.t * 2 + tk.seed) * 4, 5, W - 5);
        } else if (tk.side !== this.poss && tk.slot.pos !== "GK") {
          const distBall = Math.hypot(tk.x - this.ball.x, tk.y - this.ball.y);
          if (distBall < 14) {
            tx = lerp(tx, this.ball.x, 0.55);
            ty = lerp(ty, this.ball.y, 0.55);
          }
        }

        const dx = tx - tk.x;
        const dy = ty - tk.y;
        const maxSpd = tk.slot.pos === "GK" ? 9 : 13;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.15) {
          const spd = Math.min(maxSpd, dist * 2.4);
          tk.vx = lerp(tk.vx, (dx / dist) * spd, clamp(dt * 6, 0, 1));
          tk.vy = lerp(tk.vy, (dy / dist) * spd, clamp(dt * 6, 0, 1));
          tk.x = clamp(tk.x + tk.vx * dt, 1.5, L - 1.5);
          tk.y = clamp(tk.y + tk.vy * dt, 1.5, W - 1.5);
          if (Math.hypot(tk.vx, tk.vy) > 0.6) tk.face = Math.atan2(tk.vy, tk.vx);
        } else {
          tk.vx *= 0.85;
          tk.vy *= 0.85;
          tk.face = Math.atan2(this.ball.y - tk.y, this.ball.x - tk.x);
        }
      }

      // Lưới rung + rung camera + hạt
      this.netShake[0] = Math.max(0, this.netShake[0] - dt * 1.8);
      this.netShake[1] = Math.max(0, this.netShake[1] - dt * 1.8);
      this.cam.shake = Math.max(0, this.cam.shake - dt * 2.6);

      // Camera mượt hướng theo bóng nhẹ nhàng
      const targetZoom = Math.abs(this.ball.x - L / 2) > 30 ? 1.08 : 1.0;
      this.cam.zoom = lerp(this.cam.zoom, targetZoom, clamp(dt * 2.5, 0, 1));
      this.cam.x = lerp(this.cam.x, lerp(L / 2, this.ball.x, 0.22), clamp(dt * 3, 0, 1));
      this.cam.y = lerp(this.cam.y, lerp(CY, this.ball.y, 0.16), clamp(dt * 3, 0, 1));

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      if (this.banner) {
        this.banner.t -= dt;
        if (this.banner.t <= 0) this.banner = null;
      }
    }

    resize() {
      const box = this.cv.parentElement;
      if (!box) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, box.clientWidth);
      const h = Math.round(w * 0.58);
      this.cv.width = Math.round(w * dpr);
      this.cv.height = Math.round(h * dpr);
      this.cv.style.width = w + "px";
      this.cv.style.height = h + "px";
      this.dpr = dpr;
      this.w = w;
      this.h = h;
    }

    draw() {
      const ctx = this.ctx;
      if (!this.w || !this.h) return;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // Nền viền sân tối sang trọng
      ctx.fillStyle = "#0b1713";
      ctx.fillRect(0, 0, this.w, this.h);

      const padX = this.w * 0.055;
      const padY = this.h * 0.075;
      const scaleX = (this.w - padX * 2) / L;
      const scaleY = (this.h - padY * 2) / W;
      const sc = Math.min(scaleX, scaleY);
      const ox = (this.w - L * sc) / 2;
      const oy = (this.h - W * sc) / 2;

      // Camera transform (zoom nhẹ + rung khi ghi bàn)
      const shakeX = this.cam.shake > 0 ? Math.sin(this.t * 58) * this.cam.shake * 5 : 0;
      const shakeY = this.cam.shake > 0 ? Math.cos(this.t * 47) * this.cam.shake * 3.5 : 0;
      ctx.translate(this.w / 2 + shakeX, this.h / 2 + shakeY);
      ctx.scale(this.cam.zoom, this.cam.zoom);
      ctx.translate(-(ox + this.cam.x * sc), -(oy + this.cam.y * sc));

      const px = (x) => ox + x * sc;
      const py = (y) => oy + y * sc;

      // 1. Thảm cỏ cắt sọc đậm/nhạt chuẩn Ngoại hạng Anh
      const stripes = 14;
      const sw = L / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#165c34" : "#1b6b3d";
        ctx.fillRect(px(i * sw), py(0), sw * sc + 0.6, W * sc);
      }

      // Ánh sáng đèn pha nhẹ từ 4 góc khán đài
      const glow = ctx.createRadialGradient(px(L / 2), py(CY), sc * 8, px(L / 2), py(CY), sc * 68);
      glow.addColorStop(0, "rgba(255,255,255,0.06)");
      glow.addColorStop(1, "rgba(0,0,0,0.28)");
      ctx.fillStyle = glow;
      ctx.fillRect(px(0), py(0), L * sc, W * sc);

      // 2. Đường kẻ vôi sân bóng
      ctx.strokeStyle = "rgba(255,255,255,0.78)";
      ctx.lineWidth = Math.max(1.2, sc * 0.16);
      ctx.strokeRect(px(0), py(0), L * sc, W * sc);

      // Vạch giữa sân & vòng tròn trung tâm
      ctx.beginPath();
      ctx.moveTo(px(L / 2), py(0));
      ctx.lineTo(px(L / 2), py(W));
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(px(L / 2), py(CY), 9.15 * sc, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath();
      ctx.arc(px(L / 2), py(CY), 0.45 * sc, 0, Math.PI * 2);
      ctx.fill();

      // Vòng cấm 16m50 & 5m50 hai bên
      const drawBox = (left) => {
        const bx = left ? 0 : L - 16.5;
        const sx = left ? 0 : L - 5.5;
        const penX = left ? 11 : L - 11;
        ctx.strokeRect(px(bx), py(CY - 20.16), 16.5 * sc, 40.32 * sc);
        ctx.strokeRect(px(sx), py(CY - 9.16), 5.5 * sc, 18.32 * sc);
        ctx.beginPath();
        ctx.arc(px(penX), py(CY), 0.4 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        if (left) ctx.arc(px(penX), py(CY), 9.15 * sc, -0.64, 0.64);
        else ctx.arc(px(penX), py(CY), 9.15 * sc, Math.PI - 0.64, Math.PI + 0.64);
        ctx.stroke();
      };
      drawBox(true);
      drawBox(false);

      // 3. Khung thành + lưới có hiệu ứng rung khi bóng vào lưới
      const drawGoal = (left) => {
        const idx = left ? 0 : 1;
        const shake = this.netShake[idx];
        const depth = 2.6 + Math.sin(this.t * 36) * shake * 0.9;
        const gx = left ? -depth : L;
        const gw = depth;
        const gy = CY - 3.66;
        const gh = 7.32;

        ctx.fillStyle = shake > 0.05 ? "rgba(251, 191, 36, 0.24)" : "rgba(255,255,255,0.12)";
        ctx.fillRect(px(gx), py(gy), gw * sc, gh * sc);

        // Lưới đan ô nhỏ
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.lineWidth = 0.8;
        for (let k = 1; k < 5; k++) {
          ctx.beginPath();
          ctx.moveTo(px(gx), py(gy + (gh * k) / 5));
          ctx.lineTo(px(gx + gw), py(gy + (gh * k) / 5));
          ctx.stroke();
        }
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(2, sc * 0.26);
        ctx.strokeRect(px(gx), py(gy), gw * sc, gh * sc);
      };
      drawGoal(true);
      drawGoal(false);

      // 4. Hạt hiệu ứng (bụi cỏ, pháo giấy ghi bàn)
      for (const pt of this.particles) {
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(px(pt.x), py(pt.y), pt.size * sc, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 5. Cầu thủ (Token áo đấu thể thao sắc nét + vòng thể lực + số áo)
      const rad = Math.max(6.5, sc * 1.48);
      for (const tk of this.tokens) {
        const x = px(tk.x);
        const y = py(tk.y);
        const kit = this.kits[tk.side];
        const isGK = tk.slot.pos === "GK";
        const shirt = isGK ? kit.gk : kit.primary;
        const textCol = isGK ? "#0b1115" : kit.text;
        const isOwner = this.ball.owner === tk;
        const fit = this.sim.sides[tk.side].fit[tk.pid] != null ? this.sim.sides[tk.side].fit[tk.pid] : 100;
        const player = this.P[tk.pid];

        // Bóng đổ trên cỏ
        ctx.fillStyle = "rgba(0,0,0,0.34)";
        ctx.beginPath();
        ctx.ellipse(x + 1.5, y + rad * 0.65, rad * 0.95, rad * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();

        // Vòng sáng vàng nếu đang cầm bóng hoặc vừa ghi bàn
        if (isOwner || tk.boostT > 0) {
          ctx.strokeStyle = tk.boostT > 0 ? "#fbbf24" : "rgba(255,255,255,0.85)";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(x, y, rad + 3.5, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Vòng cung thể lực
        const fitCol = fit >= 70 ? "#10b981" : fit >= 45 ? "#f59e0b" : "#ef4444";
        ctx.strokeStyle = fitCol;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, rad + 1.5, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * clamp(fit, 5, 100)) / 100);
        ctx.stroke();

        // Mũi tên hướng chạy nhỏ
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.beginPath();
        ctx.arc(x + Math.cos(tk.face) * (rad + 2.2), y + Math.sin(tk.face) * (rad + 2.2), 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Thân áo đấu
        ctx.fillStyle = shirt;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();

        // Viền cổ áo
        ctx.strokeStyle = kit.trim;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Số áo
        ctx.fillStyle = textCol;
        ctx.font = `700 ${Math.round(rad * 1.15)}px "Barlow Condensed", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(player && player.num ? String(player.num) : "", x, y + 0.5);

        // Hiện tên cầu thủ đang cầm bóng hoặc vừa tỏa sáng
        if (isOwner || tk.boostT > 0) {
          const shortName = player ? player.name.split(" ").slice(-1)[0] : "";
          if (shortName) {
            ctx.font = `600 10px "Be Vietnam Pro", sans-serif`;
            const tw = ctx.measureText(shortName).width + 10;
            ctx.fillStyle = "rgba(11, 17, 21, 0.82)";
            ctx.fillRect(x - tw / 2, y + rad + 4, tw, 15);
            ctx.fillStyle = "#f8fafc";
            ctx.fillText(shortName, x, y + rad + 11.5);
          }
        }
      }

      // 6. Vệt bóng & Trái bóng 3D theo độ cao
      for (const tr of this.ball.trail) {
        ctx.fillStyle = `rgba(255, 255, 255, ${clamp(tr.a * 0.35, 0, 0.4)})`;
        ctx.beginPath();
        ctx.arc(px(tr.x), py(tr.y) - tr.z * sc * 0.8, Math.max(2, sc * 0.45 * tr.a), 0, Math.PI * 2);
        ctx.fill();
      }

      const bx = px(this.ball.x);
      const by = py(this.ball.y);
      const bz = this.ball.z * sc * 0.9;
      const brad = Math.max(3.6, sc * (0.58 + this.ball.z * 0.08));

      // Bóng đổ trái bóng
      ctx.fillStyle = "rgba(0,0,0,0.42)";
      ctx.beginPath();
      ctx.ellipse(bx + bz * 0.25, by + 2.5, brad * 1.05, brad * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Trái bóng
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(bx, by - bz, brad, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Họa tiết xoay bóng
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(bx + Math.cos(this.ball.spin) * brad * 0.38, by - bz + Math.sin(this.ball.spin) * brad * 0.38, brad * 0.32, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // 7. Broadcast Banner (VÀO!!! / CẢN PHÁ / THẺ ĐỎ) nằm ở cạnh dưới khung hình
      if (this.banner) {
        ctx.save();
        ctx.scale(this.dpr, this.dpr);
        const alpha = Math.min(1, this.banner.t * 3, (this.banner.max - this.banner.t) * 6 + 0.15);
        ctx.globalAlpha = clamp(alpha, 0, 1);
        const bw = Math.min(this.w - 32, 380);
        const bh = 54;
        const bx0 = (this.w - bw) / 2;
        const by0 = this.h - bh - 16;

        ctx.fillStyle = "rgba(11, 17, 21, 0.92)";
        ctx.fillRect(bx0, by0, bw, bh);
        ctx.fillStyle = this.banner.color;
        ctx.fillRect(bx0, by0, bw, 3);

        ctx.fillStyle = this.banner.color;
        ctx.font = `800 22px "Barlow Condensed", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(this.banner.title, this.w / 2, by0 + 21);

        ctx.fillStyle = "#e2e8f0";
        ctx.font = `500 12px "Be Vietnam Pro", sans-serif`;
        ctx.fillText(this.banner.subtitle, this.w / 2, by0 + 41);
        ctx.restore();
      }
    }
  }

  // ==================== 2. INTERACTIVE KEY MOMENT MINI-GAME ====================
  // Cho phép người chơi TỰ SÚT (1v1 / Phạt đền / Sút phạt) và TỰ BẮT BÓNG (Cản phá)
  class KeyMomentArena {
    constructor(hostEl, cfg, onFinish) {
      this.host = hostEl;
      this.cfg = cfg; // { mode: 'shoot'|'save', kind: 'big'|'pen'|'fk', shooter, gk, atkClub, defClub, minute }
      this.onFinish = onFinish;
      this.state = "aim"; // aim -> flight -> done
      this.aimX = 0.5; // 0..1 ngang khung thành
      this.aimY = 0.38; // 0..1 dọc khung thành
      this.powerPhase = 0;
      this.powerVal = 0.5;
      this.gkX = 0.5;
      this.gkTargetX = 0.5;
      this.gkTargetY = 0.58;
      this.ballPos = { x: 0.5, y: 1.08, s: 1 };
      this.flightT = 0;
      this.shotTarget = { x: 0.5, y: 0.4 };
      this.outcome = null;
      this.countdown = cfg.mode === "save" ? 3.2 : 6.0;
      // Hướng đối thủ chuẩn bị sút (ở chế độ save)
      this.aiDir = U.pick([-1, 0, 1]); // -1 trái, 0 giữa, 1 phải
      this.userDive = null;

      this.buildDOM();
      this.bindEvents();
      this.last = performance.now();
      const tick = (now) => {
        if (this.dead) return;
        const dt = Math.min(0.05, (now - this.last) / 1000);
        this.last = now;
        this.update(dt);
        this.draw();
        this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    }

    buildDOM() {
      const c = this.cfg;
      const isShoot = c.mode === "shoot";
      const badgeText = isShoot
        ? (c.kind === "pen" ? "PHẠT ĐỀN 11M · BẠN THỰC HIỆN" : c.kind === "fk" ? "ĐÁ PHẠT TRỰC TIẾP · BẠN DỨT ĐIỂM" : "CƠ HỘI ĐỐI MẶT · BẠN DỨT ĐIỂM")
        : (c.kind === "pen" ? "CẢN PHÁ PHẠT ĐỀN · BẠN LÀ THỦ MÔN" : "NGUY HIỂM! CỨU THUA QUYẾT ĐỊNH");

      const hint = isShoot
        ? "Di chuột vào góc khung thành và bấm đúng vùng xanh trên thanh lực để cứa lòng hiểm hóc."
        : "Quan sát hướng nghiêng người của tiền đạo đối phương rồi chọn hướng đổ người kịp lúc (hoặc bấm phím A / S / D).";

      this.host.innerHTML = `
        <div class="km-modal">
          <div class="km-head">
            <div>
              <div class="km-kicker">${badgeText} · PHÚT ${c.minute}'</div>
              <div class="km-title">${U.esc(c.shooter.name)} <span class="muted">(${c.shooter.ovr})</span> vs ${U.esc(c.gk.name)} <span class="muted">(${c.gk.ovr})</span></div>
            </div>
            <div class="km-timer" id="km-timer">${this.countdown.toFixed(1)}s</div>
          </div>
          <div class="km-stage">
            <canvas id="km-cv"></canvas>
            <div class="km-result" id="km-res"></div>
          </div>
          <div class="km-foot">
            <div class="km-hint">${hint}</div>
            ${isShoot
              ? `<div class="km-power-wrap">
                  <span class="km-power-lbl">Lực sút</span>
                  <div class="km-power-bar"><div class="km-sweet"></div><div class="km-needle" id="km-needle"></div></div>
                  <button class="btn primary sm" id="km-shoot-btn">Sút ngay (Space)</button>
                </div>`
              : `<div class="km-dive-btns">
                  <button class="btn km-dive" data-dive="-1">← Bay trái (A)</button>
                  <button class="btn km-dive" data-dive="0">↓ Đứng giữa (S)</button>
                  <button class="btn km-dive" data-dive="1">Bay phải (D) →</button>
                </div>`
            }
          </div>
        </div>`;

      this.cv = this.host.querySelector("#km-cv");
      this.ctx = this.cv.getContext("2d");
      this.timerEl = this.host.querySelector("#km-timer");
      this.resEl = this.host.querySelector("#km-res");
      this.needleEl = this.host.querySelector("#km-needle");
      this.resize();
    }

    resize() {
      const box = this.cv.parentElement;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, box.clientWidth);
      const h = Math.round(Math.min(340, w * 0.52));
      this.cv.width = Math.round(w * dpr);
      this.cv.height = Math.round(h * dpr);
      this.cv.style.width = w + "px";
      this.cv.style.height = h + "px";
      this.dpr = dpr;
      this.w = w;
      this.h = h;
    }

    goalRect() {
      const gw = this.w * 0.66;
      const gh = this.h * 0.52;
      return { x: (this.w - gw) / 2, y: this.h * 0.14, w: gw, h: gh };
    }

    bindEvents() {
      const updateAim = (clientX, clientY) => {
        if (this.state !== "aim" || this.cfg.mode !== "shoot") return;
        const r = this.cv.getBoundingClientRect();
        const g = this.goalRect();
        const lx = clientX - r.left;
        const ly = clientY - r.top;
        this.aimX = clamp((lx - g.x) / g.w, -0.08, 1.08);
        this.aimY = clamp((ly - g.y) / g.h, -0.1, 1.02);
      };

      this._onMove = (e) => updateAim(e.clientX, e.clientY);
      this._onDown = (e) => {
        if (this.state !== "aim") return;
        if (this.cfg.mode === "shoot") {
          updateAim(e.clientX, e.clientY);
          this.executeShot();
        } else {
          const r = this.cv.getBoundingClientRect();
          const rel = (e.clientX - r.left) / r.width;
          this.executeDive(rel < 0.36 ? -1 : rel > 0.64 ? 1 : 0);
        }
      };
      this._onKey = (e) => {
        if (this.state !== "aim") return;
        if (this.cfg.mode === "shoot" && (e.code === "Space" || e.code === "Enter")) {
          e.preventDefault();
          this.executeShot();
        } else if (this.cfg.mode === "save") {
          if (e.key === "a" || e.key === "A" || e.key === "ArrowLeft") this.executeDive(-1);
          else if (e.key === "s" || e.key === "S" || e.key === "ArrowDown") this.executeDive(0);
          else if (e.key === "d" || e.key === "D" || e.key === "ArrowRight") this.executeDive(1);
        }
      };

      this.cv.addEventListener("pointermove", this._onMove);
      this.cv.addEventListener("pointerdown", this._onDown);
      window.addEventListener("keydown", this._onKey);

      const shootBtn = this.host.querySelector("#km-shoot-btn");
      if (shootBtn) shootBtn.onclick = () => this.executeShot();
      this.host.querySelectorAll(".km-dive").forEach((btn) => {
        btn.onclick = () => this.executeDive(+btn.dataset.dive);
      });
    }

    executeShot() {
      if (this.state !== "aim") return;
      this.state = "flight";
      this.flightT = 0;
      if (FC.audio) FC.audio.kick(0.75 + this.powerVal * 0.45);

      const pwr = this.powerVal; // Vùng chuẩn (sweet spot): 0.56 .. 0.78
      const inSweet = pwr >= 0.54 && pwr <= 0.80;
      const overHit = pwr > 0.89;
      const weakShot = pwr < 0.32;

      const shooterSkill = ((this.cfg.shooter.attrs && this.cfg.shooter.attrs[1]) || this.cfg.shooter.ovr || 75) / 100;
      const gkSkill = ((this.cfg.gk.attrs && this.cfg.gk.attrs[0]) || this.cfg.gk.ovr || 74) / 100;

      // Sai số thực tế theo lực sút + kỹ năng cầu thủ
      const spread = overHit ? 0.17 : inSweet ? 0.03 : 0.08;
      const tx = this.aimX + rand(-spread, spread);
      const ty = this.aimY - (overHit ? rand(0.14, 0.28) : 0) + rand(-spread * 0.7, spread * 0.7);
      this.shotTarget = { x: tx, y: ty };

      // Thủ môn phán đoán
      const gkGuessCorrect = Math.random() < (0.34 + gkSkill * 0.34 + (weakShot ? 0.25 : 0) - (inSweet ? 0.14 : 0));
      this.gkTargetX = gkGuessCorrect ? clamp(tx, 0.12, 0.88) : (tx < 0.5 ? rand(0.65, 0.88) : rand(0.12, 0.35));
      this.gkTargetY = clamp(ty, 0.28, 0.78);

      // Xác định kết quả vật lý
      const outWide = tx < -0.02 || tx > 1.02 || ty < -0.03;
      const hitPost = !outWide && (tx < 0.035 || tx > 0.965 || ty < 0.04);
      const gkReach = Math.hypot((tx - this.gkTargetX) * 1.15, (ty - this.gkTargetY) * 0.85);
      const reachLimit = 0.20 + gkSkill * 0.09 + (weakShot ? 0.16 : 0) - (inSweet ? 0.07 : 0) - shooterSkill * 0.05;

      if (outWide) this.outcome = "miss";
      else if (hitPost) this.outcome = "post";
      else if (gkReach < reachLimit) this.outcome = "save";
      else this.outcome = "goal";
    }

    executeDive(dir) {
      if (this.state !== "aim") return;
      this.state = "flight";
      this.flightT = 0;
      this.userDive = dir;
      if (FC.audio) FC.audio.kick(0.95);

      const xMap = { "-1": 0.16, 0: 0.5, 1: 0.84 };
      this.shotTarget = { x: xMap[this.aiDir] + rand(-0.04, 0.04), y: rand(0.26, 0.68) };
      this.gkTargetX = xMap[dir];
      this.gkTargetY = 0.52;

      const gkSkill = (this.cfg.gk.ovr || 75) / 100;
      if (dir === this.aiDir) {
        // Đoán đúng hướng → tỉ lệ cản phá cực cao!
        this.outcome = Math.random() < 0.84 + gkSkill * 0.12 ? "save" : "goal";
      } else {
        this.outcome = Math.random() < 0.12 ? "miss" : "goal";
      }
    }

    update(dt) {
      if (this.state === "aim") {
        this.countdown -= dt;
        if (this.timerEl) this.timerEl.textContent = Math.max(0, this.countdown).toFixed(1) + "s";

        if (this.cfg.mode === "shoot") {
          this.powerPhase += dt * 3.1;
          this.powerVal = (Math.sin(this.powerPhase) + 1) / 2;
          if (this.needleEl) this.needleEl.style.left = (this.powerVal * 100).toFixed(1) + "%";
          this.gkX = 0.5 + Math.sin(this.powerPhase * 0.72) * 0.22;
        } else {
          // Nhấp nhẹ người của tiền đạo theo hướng chuẩn bị sút để người chơi đọc vị
          this.gkX = 0.5;
        }

        if (this.countdown <= 0) {
          if (this.cfg.mode === "shoot") this.executeShot();
          else this.executeDive(0);
        }
      } else if (this.state === "flight") {
        this.flightT += dt;
        const k = clamp(this.flightT / 0.55, 0, 1);
        const ease = 1 - Math.pow(1 - k, 2.2);
        this.ballPos.x = lerp(0.5, this.shotTarget.x, ease);
        this.ballPos.y = lerp(1.12, this.shotTarget.y, ease) - Math.sin(k * Math.PI) * 0.12;
        this.ballPos.s = lerp(1.0, 0.44, ease);
        this.gkX = lerp(0.5, this.gkTargetX, clamp(k * 1.25, 0, 1));

        if (k >= 1) {
          this.state = "done";
          this.showOutcome();
        }
      }
    }

    showOutcome() {
      const isShoot = this.cfg.mode === "shoot";
      let title = "", color = "#10b981";
      if (this.outcome === "goal") {
        title = isShoot ? "TUYỆT PHẨM! VÀO!!!" : "BÓNG VÀO LƯỚI!";
        color = isShoot ? "#10b981" : "#ef4444";
        if (FC.audio) FC.audio.goal();
      } else if (this.outcome === "save") {
        title = isShoot ? "THỦ MÔN CẢN PHÁ!" : "CỨU THUA XUẤT THẦN!";
        color = isShoot ? "#f59e0b" : "#10b981";
        if (FC.audio) FC.audio.save();
      } else if (this.outcome === "post") {
        title = "DỘI CỘT DỌC / XÀ NGANG!";
        color = "#f59e0b";
        if (FC.audio) FC.audio.post();
      } else {
        title = isShoot ? "BÓNG ĐI RA NGOÀI!" : "ĐỐI THỦ SÚT HỎNG!";
        color = isShoot ? "#94a3b8" : "#10b981";
      }

      if (this.resEl) {
        this.resEl.innerHTML = `<div class="km-res-banner" style="border-color:${color};color:${color}">${title}</div>`;
        this.resEl.classList.add("show");
      }

      setTimeout(() => {
        const res = this.outcome;
        this.destroy();
        if (this.onFinish) this.onFinish(res);
      }, 1150);
    }

    draw() {
      const ctx = this.ctx;
      if (!this.w || !this.h) return;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // Bầu trời khán đài đêm + ánh đèn pha
      const sky = ctx.createLinearGradient(0, 0, 0, this.h * 0.66);
      sky.addColorStop(0, "#070c10");
      sky.addColorStop(1, "#13232c");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, this.w, this.h);

      // Mặt cỏ phối cảnh 3D
      const g = this.goalRect();
      const horizon = g.y + g.h;
      const grass = ctx.createLinearGradient(0, horizon, 0, this.h);
      grass.addColorStop(0, "#14532d");
      grass.addColorStop(1, "#1b703d");
      ctx.fillStyle = grass;
      ctx.fillRect(0, horizon, this.w, this.h - horizon);

      // Vạch vôi khung thành & chấm 11m
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, horizon);
      ctx.lineTo(this.w, horizon);
      ctx.stroke();

      // Khung thành + lưới
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(g.x, g.y, g.w, g.h);
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 1;
      for (let i = 1; i < 12; i++) {
        ctx.beginPath();
        ctx.moveTo(g.x + (g.w * i) / 12, g.y);
        ctx.lineTo(g.x + (g.w * i) / 12, g.y + g.h);
        ctx.stroke();
      }
      for (let j = 1; j < 6; j++) {
        ctx.beginPath();
        ctx.moveTo(g.x, g.y + (g.h * j) / 6);
        ctx.lineTo(g.x + g.w, g.y + (g.h * j) / 6);
        ctx.stroke();
      }

      // Gợi ý góc chữ A (chế độ sút)
      if (this.state === "aim" && this.cfg.mode === "shoot") {
        ctx.fillStyle = "rgba(16, 185, 129, 0.16)";
        ctx.fillRect(g.x + 8, g.y + 8, g.w * 0.22, g.h * 0.34);
        ctx.fillRect(g.x + g.w * 0.78 - 8, g.y + 8, g.w * 0.22, g.h * 0.34);
      }

      // Khung sắt trắng cột dọc & xà ngang
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(g.x, g.y + g.h);
      ctx.lineTo(g.x, g.y);
      ctx.lineTo(g.x + g.w, g.y);
      ctx.lineTo(g.x + g.w, g.y + g.h);
      ctx.stroke();

      // Thủ môn (nhân vật thể thao gọn gàng)
      const gxPos = g.x + this.gkX * g.w;
      const gyPos = g.y + g.h - 14;
      const diveTilt = this.state === "flight" ? (this.gkTargetX - 0.5) * 1.45 : 0;

      ctx.save();
      ctx.translate(gxPos, gyPos);
      ctx.rotate(diveTilt);
      // Bóng thủ môn
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.ellipse(0, 12, 22, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      // Áo thủ môn
      ctx.fillStyle = this.cfg.mode === "shoot" ? "#f59e0b" : "#10b981";
      ctx.beginPath();
      ctx.roundRect(-14, -42, 28, 34, 8);
      ctx.fill();
      // Tay dang rộng cản phá
      ctx.strokeStyle = this.cfg.mode === "shoot" ? "#fbbf24" : "#34d399";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-28, -32);
      ctx.lineTo(28, -32);
      ctx.stroke();
      // Găng tay trắng
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-30, -32, 6, 0, Math.PI * 2);
      ctx.arc(30, -32, 6, 0, Math.PI * 2);
      ctx.fill();
      // Đầu
      ctx.fillStyle = "#f1c27d";
      ctx.beginPath();
      ctx.arc(0, -52, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Gợi ý hướng sút (telegraph) khi bạn làm thủ môn
      if (this.cfg.mode === "save" && this.state === "aim") {
        const leanX = this.w / 2 + this.aiDir * 34;
        const hintAlpha = clamp((3.2 - this.countdown) * 0.55, 0.15, 0.85);
        ctx.fillStyle = `rgba(245, 158, 11, ${hintAlpha})`;
        ctx.beginPath();
        ctx.arc(leanX, this.h - 32, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f8fafc";
        ctx.font = `700 11px "Be Vietnam Pro", sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(this.aiDir < 0 ? "Ánh mắt nhìn trái" : this.aiDir > 0 ? "Ánh mắt nhìn phải" : "Lấy đà trực diện", this.w / 2, this.h - 10);
      }

      // Tâm ngắm của bạn khi sút
      if (this.cfg.mode === "shoot" && this.state === "aim") {
        const ax = g.x + this.aimX * g.w;
        const ay = g.y + this.aimY * g.h;
        ctx.strokeStyle = "#10b981";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ax, ay, 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ax - 20, ay); ctx.lineTo(ax - 8, ay);
        ctx.moveTo(ax + 8, ay); ctx.lineTo(ax + 20, ay);
        ctx.moveTo(ax, ay - 20); ctx.lineTo(ax, ay - 8);
        ctx.moveTo(ax, ay + 8); ctx.lineTo(ax, ay + 20);
        ctx.stroke();
      }

      // Trái bóng bay 3D
      const bx = g.x + this.ballPos.x * g.w;
      const by = g.y + this.ballPos.y * g.h;
      const br = 15 * this.ballPos.s;
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.ellipse(bx, Math.min(this.h - 8, by + br * 1.15), br * 0.9, br * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();
    }

    destroy() {
      this.dead = true;
      cancelAnimationFrame(this.raf);
      this.cv.removeEventListener("pointermove", this._onMove);
      this.cv.removeEventListener("pointerdown", this._onDown);
      window.removeEventListener("keydown", this._onKey);
      this.host.innerHTML = "";
    }
  }

  // Hỗ trợ ghi trực tiếp kết quả Khoảnh khắc quyết định vào MatchSim
  FC.applyInteractiveResult = function (sim, cfg, outcome) {
    const atkIdx = cfg.atkSide;
    const defIdx = 1 - atkIdx;
    const atk = sim.sides[atkIdx];
    const def = sim.sides[defIdx];
    const shooter = cfg.shooter;
    const gk = cfg.gk;
    const isPen = cfg.kind === "pen";
    const xg = isPen ? 0.78 : cfg.kind === "fk" ? 0.24 : 0.42;

    sim.stats.shots[atkIdx]++;
    sim.stats.xg[atkIdx] += xg;

    if (outcome === "goal") {
      sim.stats.sot[atkIdx]++;
      sim.score[atkIdx]++;
      sim.momentum[atkIdx] += 1.4;
      const assist = !isPen ? sim.pickAssister(atk, shooter.id) : null;
      sim.addRating(atk, shooter.id, 1.15);
      if (assist) sim.addRating(atk, assist, 0.6);
      sim.addRating(def, gk.id, -0.28);
      atk.goals.push({ pid: shooter.id, assist, min: sim.minLabel(), pen: isPen });
      const astTxt = assist ? ` Kiến tạo bởi ${sim.pname(assist)}.` : "";
      sim.log({
        type: "goal",
        side: atkIdx,
        pid: shooter.id,
        pid2: assist,
        pen: isPen,
        text: isPen
          ? `VÀO!!! ${shooter.name} thực hiện lạnh lùng quả phạt đền 11m! (${sim.scoreText()})`
          : `SIÊU PHẨM TƯƠNG TÁC! ${shooter.name} dứt điểm hạ gục ${gk.name}!${astTxt} (${sim.scoreText()})`,
      });
    } else if (outcome === "save") {
      sim.stats.sot[atkIdx]++;
      sim.stats.saves[defIdx]++;
      sim.momentum[defIdx] += 0.9;
      sim.addRating(def, gk.id, 0.52);
      sim.stats.corners[atkIdx]++;
      sim.log({
        type: isPen ? "penmiss" : "save",
        side: atkIdx,
        pid: shooter.id,
        text: `${gk.name} bay người cản phá ngoạn mục cú sút của ${shooter.name}!`,
      });
    } else if (outcome === "post") {
      sim.addRating(atk, shooter.id, 0.08);
      sim.log({
        type: "miss",
        side: atkIdx,
        pid: shooter.id,
        text: `CỘT DỌC TỪ CHỐI BÀN THẮNG! Cú sút cực căng của ${shooter.name} dội khung gỗ bật ra!`,
      });
    } else {
      sim.addRating(atk, shooter.id, -0.14);
      sim.log({
        type: "miss",
        side: atkIdx,
        pid: shooter.id,
        text: `Đáng tiếc! ${shooter.name} đưa bóng đi chệch khung thành trong gang tấc.`,
      });
    }
  };

  FC.PitchEngine = PitchEngine;
  FC.KeyMomentArena = KeyMomentArena;
})();
