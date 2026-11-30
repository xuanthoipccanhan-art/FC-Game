/* Trận đấu trực tiếp kiểu FC 27: Đường hầm trước trận, Sân cỏ 2D chuẩn truyền hình, Tự đá Khoảnh khắc quyết định, Chỉ đạo đường biên & Thay người tức thì */
(function () {
  const FC = (window.FC = window.FC || {});
  const U = FC.util;
  const PL = FC.players;
  const G = FC.Game;
  const CP = FC.comp;
  const App = FC.App;
  const esc = U.esc;
  const h = App.h;

  const SPEEDS = [
    { label: "1×", ms: 620, mult: 1.0 },
    { label: "2×", ms: 300, mult: 1.5 },
    { label: "4×", ms: 130, mult: 2.4 },
  ];

  // 5 khẩu lệnh chỉ đạo ngoài đường biên (Touchline Shouts)
  const SHOUTS = [
    { id: "allout", label: "Tất tay", desc: "Dâng đội hình tấn công tổng lực", apply: (s) => { s.tactics.mentality = 2; s.tactics.tempo = 2; } },
    { id: "press", label: "Pressing rát", desc: "Áp sát tầm cao đoạt bóng ngay", apply: (s) => { s.tactics.pressing = 2; s.tactics.line = 2; } },
    { id: "counter", label: "Phản công", desc: "Rình rập chuyển trạng thái tốc độ", apply: (s) => { s.tactics.mentality = -1; s.tactics.tempo = 2; s.tactics.build = 3; } },
    { id: "park", label: "Đổ bê tông", desc: "Lùi sâu bảo toàn tỉ số", apply: (s) => { s.tactics.mentality = -2; s.tactics.pressing = 0; s.tactics.line = 0; } },
    { id: "encourage", label: "Khích lệ", desc: "+Tinh thần & thế trận (hồi 15 phút)", boost: true },
  ];

  App.on("advance", function () {
    const s = G.s;
    if (s.careerOver) return this.showCareerOver();
    if (s.sacked) return this.showSacked();
    if (s.seasonEnded) return this.showSeasonEnd();
    if (s.pendingEvents.length) return this.checkEvents();
    const btn = document.getElementById("btn-advance");
    if (btn) { btn.disabled = true; btn.textContent = "Đang tiến lịch..."; }
    setTimeout(() => {
      const r = G.advance();
      if (r.type === "match") { this.render(); return this.preMatch(r.fixture); }
      G.save(this.slot);
      this.render();
      if (r.type === "event") return this.checkEvents();
      if (r.type === "sacked") return this.showSacked();
      if (r.type === "careerOver") return this.showCareerOver();
      if (r.type === "seasonEnd") return this.showSeasonEnd();
    }, 20);
  });

  // Sự kiện cần quyết định trong sự nghiệp
  App.checkEvents = function () {
    const s = G.s;
    if (!s || !s.pendingEvents.length) return;
    const ev = s.pendingEvents[0];
    const body = `<div class="mail-body">${ev.body}</div>
      <div class="col" style="margin-top:16px">${ev.options.map((o, i) => `<button class="btn choice-btn" data-opt="${i}">${esc(o)}</button>`).join("")}</div>`;
    const m = this.modal(esc(ev.title), body, { size: "narrow", noClose: true });
    m.querySelectorAll("[data-opt]").forEach((b) => (b.onclick = () => {
      const msg = FC.events.resolve(G, ev.id, +b.dataset.opt);
      this.closeModal(m);
      if (msg) this.toast(esc(msg));
      this.render();
      if (s.pendingEvents.length) setTimeout(() => this.checkEvents(), 150);
    }));
  };

  // ===== Đường hầm trước trận đấu (Matchday Tunnel FC 27) =====
  App.preMatch = function (f) {
    const s = G.s, u = G.user;
    const side = f.home === u.id ? 0 : 1;
    const opp = s.clubs[side === 0 ? f.away : f.home];
    const v = G.validateLineup(u);
    u.tactics.lineup = v.lineup;
    u.tactics.bench = v.bench;
    const slots = PL.FORMATIONS[u.tactics.formation];
    const oppXI = PL.autoLineup(G.squad(opp.id), opp.tactics.formation, { rotate: true });
    const oslots = PL.FORMATIONS[opp.tactics.formation];
    const om = s.managers[opp.mgr];
    const formOf = (id) => (CP.leagueTable(s, s.clubs[id].league).find((r) => r.id === id) || { form: [] }).form;
    const posOf = (id) => CP.position(s, id);
    const calcOvr = (ids, sl) => Math.round(ids.reduce((a, id, i) => a + (id ? PL.effective(s.players[id], sl[i][0]) : 0), 0) / 11);
    const home = s.clubs[f.home], away = s.clubs[f.away];
    const issues = G.lineupIssues(u);
    const interactiveOn = s.settings.interactive !== false;

    const xiList = (ids, sl, mine) => ids.map((id, i) => {
      const p = id ? s.players[id] : null;
      if (!p) return `<div class="list-item small">${h.pos(sl[i][0])} <span class="muted">Trống</span></div>`;
      const fam = PL.familiarity(p.pos, sl[i][0]);
      return `<div class="list-item small">
        ${h.pos(sl[i][0])}
        <div class="grow">
          <span>${mine ? h.pname(p) : esc(p.name)}</span>
          ${fam < 0.93 ? `<span class="meta-alert warn" style="margin-left:6px">Trái sở trường</span>` : ""}
          ${mine ? `<div style="width:92px;margin-top:3px">${h.bar(p.fitness)}</div>` : ""}
        </div>
        ${h.ovr(p.ovr)}
      </div>`;
    }).join("");

    const body = `
      <div class="tunnel-banner">
        <img src="${App.assets.tunnel}" alt="Đường hầm sân vận động" class="tunnel-bg" referrerPolicy="no-referrer" />
        <div class="tunnel-scrim"></div>
        <div class="tunnel-content">
          <div class="tunnel-comp">${FC.comp.compName(f)} · ${CP.roundLabel(s, f)} · ${U.fmtDate(f.date)}</div>
          <div class="vs">
            <div class="t">${FC.crest(home, 64)}<span class="vs-name">${esc(home.name)}</span><span class="tiny muted">${esc(FC.LEAGUES[home.league].short)} · Hạng ${posOf(home.id)}</span>${h.form(formOf(home.id))}</div>
            <div class="mid">VS</div>
            <div class="t">${FC.crest(away, 64)}<span class="vs-name">${esc(away.name)}</span><span class="tiny muted">${esc(FC.LEAGUES[away.league].short)} · Hạng ${posOf(away.id)}</span>${h.form(formOf(away.id))}</div>
          </div>
          <div class="tiny muted center" style="margin-top:8px">${f.neutral ? "Sân trung lập" : esc(home.stadium)}</div>
        </div>
      </div>

      <div class="prematch-controls">
        <div class="pm-block">
          <div class="small b" style="margin-bottom:6px">Chế độ điều khiển trận đấu</div>
          <div class="seg-group" id="pm-mode">
            <button class="seg-btn ${interactiveOn ? "on" : ""}" data-im="1">Playable Highlights (Tự sút &amp; Cản phá)</button>
            <button class="seg-btn ${!interactiveOn ? "on" : ""}" data-im="0">Tactical View (Chỉ đạo thuần)</button>
          </div>
        </div>
        <div class="pm-block">
          <div class="small b" style="margin-bottom:6px">Phát biểu phòng thay đồ</div>
          <div class="seg-group" id="pm-talk">
            ${[["none", "Giữ nguyên"], ["calm", "Bình tĩnh"], ["motivate", "Truyền lửa"], ["demand", "Đòi hỏi thắng"]].map(([k, l], i) => `<button class="seg-btn ${i === 0 ? "on" : ""}" data-k="${k}">${l}</button>`).join("")}
          </div>
        </div>
      </div>

      ${issues.length ? `<div class="warn-strip">${issues.map(esc).join(" · ")}</div>` : ""}

      <div class="grid g2" style="margin-top:14px">
        <div class="card flat">
          <div class="section-head"><h3>Đội hình xuất phát · ${u.tactics.formation}</h3><span class="b tabular">OVR ${calcOvr(v.lineup, slots)}</span></div>
          ${xiList(v.lineup, slots, true)}
        </div>
        <div class="card flat">
          <div class="section-head"><h3>Dự kiến đối thủ · ${opp.tactics.formation}</h3><span class="b tabular">OVR ${calcOvr(oppXI.lineup, oslots)}</span></div>
          ${om ? `<div class="tiny muted" style="margin-bottom:8px">HLV ${esc(om.name)} · ${esc(FC.PHILOSOPHIES[om.phil].name)}</div>` : ""}
          ${xiList(oppXI.lineup, oslots, false)}
        </div>
      </div>`;

    const m = this.modal("Chuẩn bị ra sân · Matchday", body, {
      size: "wide",
      noClose: true,
      footer: `<button class="btn" id="pm-tac">Chỉnh chiến thuật</button>
        <button class="btn" id="pm-quick">Mô phỏng nhanh</button>
        <button class="btn primary" id="pm-go">Bắt đầu trận đấu ▶</button>`,
    });

    let talk = "none";
    m.querySelectorAll("#pm-talk button").forEach((b) => {
      b.onclick = () => {
        m.querySelectorAll("#pm-talk button").forEach((x) => x.classList.remove("on"));
        b.classList.add("on");
        talk = b.dataset.k;
      };
    });
    m.querySelectorAll("#pm-mode button").forEach((b) => {
      b.onclick = () => {
        m.querySelectorAll("#pm-mode button").forEach((x) => x.classList.remove("on"));
        b.classList.add("on");
        s.settings.interactive = b.dataset.im === "1";
      };
    });
    m.querySelector("#pm-tac").onclick = () => {
      this.closeModal(m);
      this.go("tactics");
      this.toast("Chỉnh đội hình xong, bấm nút Trận tới ở góc trên để vào sân.");
    };
    m.querySelector("#pm-quick").onclick = () => {
      this.closeModal(m);
      const sim = G.createUserSim(f);
      if (talk !== "none") sim.teamTalk(sim.userSide, talk);
      sim.runToEnd();
      this.postMatch(f, sim);
    };
    m.querySelector("#pm-go").onclick = () => {
      this.closeModal(m);
      const sim = G.createUserSim(f);
      if (talk !== "none") sim.teamTalk(sim.userSide, talk);
      this.liveMatch(f, sim);
    };
  };

  // ===== MÀN HÌNH TRẬN ĐẤU TRỰC TIẾP FC 27 =====
  App.liveMatch = function (f, sim, opts = {}) {
    const s = sim.g;
    const me = sim.userSide;
    const home = s.clubs[f.home];
    const away = s.clubs[f.away];
    const isQuick = !!opts.quickMatch;

    const wrap = document.createElement("div");
    wrap.className = "match-screen";
    document.body.appendChild(wrap);
    document.body.style.overflow = "hidden";

    const ui = {
      speed: s.settings && s.settings.speed != null ? Math.min(2, s.settings.speed) : 1,
      interactive: s.settings ? s.settings.interactive !== false : true,
      paused: false,
      inKeyMoment: false,
      timer: null,
      shown: 0,
      finished: false,
      sideTab: "feed", // feed | subs | pitch
      subOutPid: null,
      shoutCd: 0,
      activeShout: null,
      kmCount: 0,
      lastKmMin: -10,
      muted: FC.audio ? FC.audio.muted : false,
    };

    const hCol = (home.colors && home.colors[0]) || "#10b981";
    const aCol = (away.colors && away.colors[0]) || "#38bdf8";

    wrap.innerHTML = `
      <div class="m-topbar">
        <div class="m-scorebug">
          <div class="m-sb-side home">
            <span class="m-kitbar" style="background:${hCol}"></span>
            ${FC.crest(home, 32)}
            <span class="m-tname">${esc(home.name)}</span>
          </div>
          <div class="m-sb-center">
            <div class="m-score tabular" id="m-sc">0 - 0</div>
            <div class="m-clock tabular" id="m-clock">0'</div>
          </div>
          <div class="m-sb-side away">
            <span class="m-tname">${esc(away.name)}</span>
            ${FC.crest(away, 32)}
            <span class="m-kitbar" style="background:${aCol}"></span>
          </div>
        </div>
        <div class="m-scorers-row">
          <div id="m-g0" class="m-sc-list"></div>
          <div class="m-comp-meta">${isQuick ? "Giao hữu Kick-Off" : `${FC.comp.compName(f)} · ${CP.roundLabel(s, f)}`}</div>
          <div id="m-g1" class="m-sc-list right"></div>
        </div>
      </div>

      <div class="m-layout">
        <div class="m-stage-col">
          <div class="m-pitch-frame">
            <canvas id="m-canvas"></canvas>
            <div id="km-host" class="km-host"></div>
          </div>

          <div class="m-control-bar">
            <div class="row wrap" style="gap:6px">
              <div class="seg-group">
                ${SPEEDS.map((sp, i) => `<button class="seg-btn ${ui.speed === i ? "on" : ""}" data-sp="${i}">${sp.label}</button>`).join("")}
              </div>
              <button class="btn sm" id="m-pause">Tạm dừng</button>
              <button class="btn sm ${ui.interactive ? "active" : ""}" id="m-inter" title="Bật/tắt tự sút & bắt bóng trong các tình huống nguy hiểm">Tự đá tình huống: ${ui.interactive ? "Bật" : "Tắt"}</button>
              <button class="btn sm" id="m-snd">${ui.muted ? "Âm thanh: Tắt" : "Âm thanh: Bật"}</button>
              <button class="btn sm ghost" id="m-skip">Tới cuối trận</button>
            </div>
            <div class="m-mom-wrap">
              <span class="tiny muted">${esc(home.short)}</span>
              <div class="m-mom-bar"><i id="m-mom" style="width:50%"></i></div>
              <span class="tiny muted">${esc(away.short)}</span>
            </div>
          </div>

          <div class="m-shout-deck">
            <div class="m-shout-label">Chỉ đạo đường biên</div>
            <div class="m-shouts">
              ${SHOUTS.map((sh) => `<button class="btn sm shout-btn" data-shout="${sh.id}" title="${esc(sh.desc)}">${sh.label}</button>`).join("")}
            </div>
          </div>
        </div>

        <aside class="m-side-col">
          <div class="seg-group full" id="m-side-tabs">
            <button class="seg-btn on" data-stab="feed">Diễn biến &amp; Chỉ số</button>
            <button class="seg-btn" data-stab="subs">Thay người (<span id="m-sub-n">0/5</span>)</button>
            <button class="seg-btn" data-stab="pitch">Đội hình</button>
          </div>

          <div class="m-side-pane" id="pane-feed">
            <div class="m-stats-box" id="m-stats"></div>
            <div class="m-feed" id="m-feed"></div>
          </div>

          <div class="m-side-pane hidden" id="pane-subs">
            <div class="small muted" id="sub-guide" style="margin-bottom:10px">Chọn 1 cầu thủ đang mệt trên sân, sau đó chọn cầu thủ dự bị để thay vào ngay.</div>
            <div id="m-subs-body"></div>
          </div>

          <div class="m-side-pane hidden" id="pane-pitch">
            <div class="pitch" id="m-pitch" style="${App.shirtStyle(s.clubs[me === 0 ? f.home : f.away])}"></div>
          </div>
        </aside>
      </div>
      <div id="m-overlay"></div>`;

    const $ = (id) => wrap.querySelector("#" + id);
    const pitch = new FC.PitchEngine($("m-canvas"), sim);
    pitch.setSpeed(SPEEDS[ui.speed].mult);

    let activeArena = null;

    const statRow = (lbl, a, b, fmt = (x) => x) => {
      const tot = a + b || 1;
      return `<div class="statrow">
        <b class="tabular">${fmt(a)}</b>
        <div>
          <div class="lbl">${lbl}</div>
          <div class="b2"><i style="width:${(a / tot) * 100}%"></i><i style="width:${(b / tot) * 100}%"></i></div>
        </div>
        <b class="right tabular">${fmt(b)}</b>
      </div>`;
    };

    const renderSubs = () => {
      const my = sim.sides[me];
      const left = my.maxSubs - my.subsUsed;
      $("m-sub-n").textContent = `${my.subsUsed}/${my.maxSubs}`;
      const onHtml = my.onPitch.map((sl) => {
        const p = s.players[sl.pid];
        const fit = Math.round(my.fit[sl.pid]);
        const sel = ui.subOutPid === sl.pid;
        return `<button class="sub-row ${sel ? "sel" : ""}" data-subout="${sl.pid}" ${left <= 0 ? "disabled" : ""}>
          ${h.pos(sl.pos)}
          <span class="grow left-txt">${esc(p.name)}${sl.injured ? " (Chấn thương)" : ""}${my.yellowed[sl.pid] ? " [Vàng]" : ""}</span>
          <span class="tabular tiny ${fit < 60 ? "meta-alert bad" : fit < 75 ? "meta-alert warn" : "muted"}">${fit}%</span>
          <b class="tabular" style="width:30px;text-align:right">${my.rating[sl.pid].toFixed(1)}</b>
        </button>`;
      }).join("");

      const benchHtml = my.bench.map((pid) => {
        const p = s.players[pid];
        return `<button class="sub-row bench ${ui.subOutPid ? "ready" : ""}" data-subin="${pid}" ${!ui.subOutPid || left <= 0 ? "disabled" : ""}>
          ${h.pos(p.pos)}
          <span class="grow left-txt">${esc(p.name)}</span>
          ${h.ovr(p.ovr)}
          <span class="tabular tiny meta-alert ok">${Math.round(my.fit[pid] || 100)}%</span>
        </button>`;
      }).join("") || `<div class="empty">Hết cầu thủ dự bị.</div>`;

      $("m-subs-body").innerHTML = `
        <div class="tiny muted" style="margin-bottom:6px">ĐANG TRÊN SÂN (còn ${left} lượt thay)</div>
        <div class="sub-list">${onHtml}</div>
        <div class="tiny muted" style="margin:12px 0 6px">GHẾ DỰ BỊ</div>
        <div class="sub-list">${benchHtml}</div>`;

      $("m-subs-body").querySelectorAll("[data-subout]").forEach((btn) => {
        btn.onclick = () => {
          ui.subOutPid = ui.subOutPid === btn.dataset.subout ? null : btn.dataset.subout;
          renderSubs();
        };
      });
      $("m-subs-body").querySelectorAll("[data-subin]").forEach((btn) => {
        btn.onclick = () => {
          if (!ui.subOutPid) return;
          if (sim.doSub(my, ui.subOutPid, btn.dataset.subin)) {
            if (FC.audio) FC.audio.uiClick(640);
            ui.subOutPid = null;
            pitch.syncPlayers(false);
            update();
            App.toast("Đã thay người thành công.");
          }
        };
      });
    };

    const update = () => {
      $("m-sc").textContent = `${sim.score[0]} - ${sim.score[1]}`;
      const ph = sim.phase;
      $("m-clock").textContent = ph === "ht"
        ? "NGHỈ GIỮA HIỆP"
        : ph === "ft"
          ? (sim.pens ? `PEN ${sim.pens[0]}-${sim.pens[1]}` : "HẾT GIỜ")
          : ph === "pre"
            ? "0'"
            : sim.minLabel() + "'";

      [0, 1].forEach((i) => {
        $("m-g" + i).innerHTML = sim.sides[i].goals.map((g) => {
          const nm = s.players[g.pid].name.split(" ").slice(-1)[0];
          return `<span>${esc(nm)} ${g.min}'${g.pen ? " (P)" : ""}</span>`;
        }).join(" · ");
      });

      // Cập nhật bình luận
      const feed = $("m-feed");
      for (; ui.shown < sim.events.length; ui.shown++) {
        const e = sim.events[ui.shown];
        if (!e.text) continue;
        const el = document.createElement("div");
        el.className = "ev " + e.type;
        el.innerHTML = `<span class="m tabular">${e.minLabel}'</span><span>${e.side != null ? `<b>${esc(sim.sides[e.side].club.short)}</b> · ` : ""}${esc(e.text)}</span>`;
        feed.prepend(el);
      }

      const st = sim.stats;
      const tot = st.poss[0] + st.poss[1] || 1;
      const p0 = Math.round((st.poss[0] / tot) * 100);
      $("m-stats").innerHTML =
        statRow("Kiểm soát bóng", p0, 100 - p0, (x) => x + "%") +
        statRow("Dứt điểm", st.shots[0], st.shots[1]) +
        statRow("Trúng đích", st.sot[0], st.sot[1]) +
        statRow("Bàn thắng kỳ vọng (xG)", st.xg[0], st.xg[1], (x) => x.toFixed(2)) +
        statRow("Cứu thua", st.saves[0], st.saves[1]) +
        statRow("Phạt góc", st.corners[0], st.corners[1]);

      const mom = U.clamp(0.5 + (sim.momentum[0] - sim.momentum[1]) * 0.14 + (p0 - 50) / 220, 0.12, 0.88);
      $("m-mom").style.width = mom * 100 + "%";

      const my = sim.sides[me];
      $("m-sub-n").textContent = `${my.subsUsed}/${my.maxSubs}`;
      if (ui.sideTab === "subs") renderSubs();

      $("m-pitch").innerHTML = `<div class="ln half"></div><div class="ln circle"></div><div class="ln box1"></div><div class="ln box2"></div>` +
        my.onPitch.map((sl) => {
          const p = s.players[sl.pid];
          const r = my.rating[sl.pid];
          const fit = my.fit[sl.pid];
          return `<div class="slot" style="left:${sl.x}%;top:${sl.y}%">
            <div class="dot">${r.toFixed(1)}</div>
            <div class="nm">${esc(p.name.split(" ").slice(-1)[0])}</div>
            <div class="fitbar"><i style="width:${fit}%;${fit < 60 ? "background:var(--red)" : fit < 75 ? "background:var(--gold)" : ""}"></i></div>
          </div>`;
        }).join("");

      $("m-pause").textContent = ui.finished ? "Xem tổng kết" : ui.paused ? "Tiếp tục" : "Tạm dừng";
      pitch.setPaused(ui.paused || ui.inKeyMoment || ui.finished || sim.phase === "ht");
    };

    // Kích hoạt Khoảnh khắc quyết định (Playable Highlight) ~3-4 lần mỗi trận
    const maybeTriggerKeyMoment = () => {
      if (!ui.interactive || ui.finished || ui.inKeyMoment) return false;
      if (sim.minute < 8 || sim.minute > 89) return false;
      if (ui.kmCount >= 4 || sim.minute - ui.lastKmMin < 14) return false;
      // Xác suất hợp lý theo nhịp trận
      const chance = sim.minute >= 75 ? 0.085 : 0.055;
      if (Math.random() > chance) return false;

      // 65% cơ hội tấn công cho người chơi, 35% thử thách bắt bóng bảo vệ khung thành
      const isUserAttack = Math.random() < 0.65;
      const atkSide = isUserAttack ? me : 1 - me;
      const defSide = 1 - atkSide;
      const atk = sim.sides[atkSide];
      const def = sim.sides[defSide];
      const shooterPid = sim.pickShooter(atk);
      const gkPid = sim.gkOf(def) || (def.onPitch[0] && def.onPitch[0].pid);
      if (!shooterPid || !gkPid) return false;

      ui.inKeyMoment = true;
      ui.kmCount++;
      ui.lastKmMin = sim.minute;
      stopLoop();
      pitch.setPaused(true);
      if (FC.audio) FC.audio.whistle(0.32);

      const roll = Math.random();
      const kind = roll < 0.28 ? "pen" : roll < 0.5 ? "fk" : "big";
      const cfg = {
        mode: isUserAttack ? "shoot" : "save",
        kind,
        atkSide,
        minute: sim.minLabel(),
        shooter: s.players[shooterPid],
        gk: s.players[gkPid],
        atkClub: atk.club,
        defClub: def.club,
      };

      activeArena = new FC.KeyMomentArena($("km-host"), cfg, (outcome) => {
        activeArena = null;
        FC.applyInteractiveResult(sim, cfg, outcome);
        ui.inKeyMoment = false;
        update();
        if (!ui.paused && !ui.finished && sim.phase !== "ht") startLoop();
      });
      return true;
    };

    const stopLoop = () => {
      if (ui.timer) { clearTimeout(ui.timer); ui.timer = null; }
    };

    const startLoop = () => {
      stopLoop();
      if (ui.paused || ui.finished || ui.inKeyMoment) return;
      ui.timer = setTimeout(() => {
        if (maybeTriggerKeyMoment()) return;
        const r = sim.step();
        if (ui.shoutCd > 0) ui.shoutCd--;
        update();
        if (r === "ht") {
          stopLoop();
          showHalfTime();
        } else if (r === "ft") {
          ui.finished = true;
          stopLoop();
          update();
          setTimeout(() => showFullTime(), 900);
        } else {
          startLoop();
        }
      }, SPEEDS[ui.speed].ms);
    };

    const showHalfTime = () => {
      const ov = $("m-overlay");
      ov.innerHTML = `<div class="modal-bg"><div class="modal narrow">
        <div class="modal-h"><h3>Nghỉ giữa hiệp · ${sim.score[0]} - ${sim.score[1]}</h3></div>
        <div class="modal-b">
          <p class="small muted">Chỉ đạo phòng thay đồ giúp vực dậy tinh thần đội bóng trong hiệp hai:</p>
          <div class="col" style="margin-top:12px">
            <button class="btn choice-btn" data-ht="praise">Khen ngợi lối chơi (+Tinh thần nếu đang dẫn hoặc hoà)</button>
            <button class="btn choice-btn" data-ht="motivate">Truyền lửa quyết tâm (+Sức mạnh tấn công hiệp 2)</button>
            <button class="btn choice-btn" data-ht="calm">Giữ cái đầu lạnh (+Sự chắc chắn phòng ngự)</button>
            <button class="btn choice-btn" data-ht="criticize">Chấn chỉnh mạnh tay (Rủi ro nhưng bùng nổ nếu đang thua)</button>
          </div>
        </div>
      </div></div>`;
      ov.querySelectorAll("[data-ht]").forEach((b) => {
        b.onclick = () => {
          sim.teamTalk(me, b.dataset.ht);
          ov.innerHTML = "";
          if (FC.audio) FC.audio.whistle(0.45);
          startLoop();
        };
      });
    };

    const closeMatch = () => {
      stopLoop();
      if (activeArena) activeArena.destroy();
      pitch.destroy();
      wrap.remove();
      document.body.style.overflow = "";
    };

    const showFullTime = () => {
      const ov = $("m-overlay");
      const userWin = sim.result && sim.result.winner === me;
      const draw = sim.result && sim.result.winner === -1;
      const verdict = userWin ? "CHIẾN THẮNG!" : draw ? "HOÀ KỊCH TÍNH" : "THẤT BẠI";
      const vCol = userWin ? "var(--accent)" : draw ? "var(--gold)" : "var(--red)";
      ov.innerHTML = `<div class="modal-bg"><div class="modal narrow">
        <div class="modal-h"><h3 style="color:${vCol}">${verdict}</h3></div>
        <div class="modal-b center">
          <div class="vs" style="margin:10px 0">
            <div class="t">${FC.crest(home, 50)}<span class="small b">${esc(home.short)}</span></div>
            <div class="m-score tabular" style="font-size:44px">${sim.score[0]} - ${sim.score[1]}</div>
            <div class="t">${FC.crest(away, 50)}<span class="small b">${esc(away.short)}</span></div>
          </div>
          ${sim.pens ? `<div class="small" style="color:var(--gold);margin-bottom:8px">Luân lưu 11m: ${sim.pens[0]} - ${sim.pens[1]}</div>` : ""}
          <div class="small muted">xG: ${sim.stats.xg[0].toFixed(2)} - ${sim.stats.xg[1].toFixed(2)} · Dứt điểm: ${sim.stats.shots[0]} - ${sim.stats.shots[1]}</div>
        </div>
        <div class="modal-f">
          ${isQuick ? `<button class="btn" id="ft-rematch">Đá lại trận này</button>` : ""}
          <button class="btn primary" id="ft-next">${isQuick ? "Về trang chủ" : "Xem tổng kết trận đấu ▶"}</button>
        </div>
      </div></div>`;
      const rem = ov.querySelector("#ft-rematch");
      if (rem) {
        rem.onclick = () => {
          closeMatch();
          App.startQuickMatch(f.home, f.away);
        };
      }
      ov.querySelector("#ft-next").onclick = () => {
        closeMatch();
        if (isQuick) {
          if (opts.onExit) opts.onExit();
        } else {
          App.postMatch(f, sim);
        }
      };
    };

    // Gắn các nút điều khiển
    wrap.querySelectorAll("[data-sp]").forEach((b) => {
      b.onclick = () => {
        ui.speed = +b.dataset.sp;
        if (s.settings) s.settings.speed = ui.speed;
        pitch.setSpeed(SPEEDS[ui.speed].mult);
        wrap.querySelectorAll("[data-sp]").forEach((x) => x.classList.toggle("on", +x.dataset.sp === ui.speed));
      };
    });

    $("m-pause").onclick = () => {
      if (ui.finished) return showFullTime();
      ui.paused = !ui.paused;
      update();
      if (!ui.paused) startLoop(); else stopLoop();
    };

    $("m-inter").onclick = () => {
      ui.interactive = !ui.interactive;
      if (s.settings) s.settings.interactive = ui.interactive;
      $("m-inter").textContent = `Tự đá tình huống: ${ui.interactive ? "Bật" : "Tắt"}`;
      $("m-inter").classList.toggle("active", ui.interactive);
    };

    $("m-snd").onclick = () => {
      ui.muted = !ui.muted;
      if (FC.audio) FC.audio.setMuted(ui.muted);
      $("m-snd").textContent = ui.muted ? "Âm thanh: Tắt" : "Âm thanh: Bật";
    };

    $("m-skip").onclick = () => {
      if (ui.inKeyMoment) return;
      stopLoop();
      sim.runToEnd();
      ui.finished = true;
      update();
      showFullTime();
    };

    // Chỉ đạo đường biên
    wrap.querySelectorAll("[data-shout]").forEach((btn) => {
      btn.onclick = () => {
        const sh = SHOUTS.find((x) => x.id === btn.dataset.shout);
        if (!sh) return;
        const my = sim.sides[me];
        if (sh.boost) {
          if (ui.shoutCd > 0) return App.toast(`Chờ ${ui.shoutCd} phút nữa để tiếp tục hô hào khích lệ.`, true);
          my.boost = Math.min(0.08, (my.boost || 0) + 0.035);
          sim.momentum[me] += 0.7;
          ui.shoutCd = 15;
          pitch.showBanner("KHÍCH LỆ!", `HLV truyền lửa từ đường biên · Thế trận dâng cao`, "#10b981", 1.5);
        } else {
          sh.apply(my);
          sim.strCache = [null, null];
          wrap.querySelectorAll("[data-shout]").forEach((x) => {
            if (x.dataset.shout !== "encourage") x.classList.toggle("active", x === btn);
          });
          pitch.showBanner("CHỈ ĐẠO CHIẾN THUẬT", `${sh.label} · ${sh.desc}`, "#f59e0b", 1.4);
        }
        if (FC.audio) FC.audio.uiClick(580);
      };
    });

    // Tab cột bên phải
    wrap.querySelectorAll("[data-stab]").forEach((btn) => {
      btn.onclick = () => {
        ui.sideTab = btn.dataset.stab;
        wrap.querySelectorAll("[data-stab]").forEach((x) => x.classList.toggle("on", x === btn));
        ["feed", "subs", "pitch"].forEach((k) => $("pane-" + k).classList.toggle("hidden", k !== ui.sideTab));
        if (ui.sideTab === "subs") renderSubs();
      };
    });

    // Khai cuộc!
    sim.start();
    if (FC.audio) FC.audio.whistle(0.42);
    update();
    startLoop();
  };

  // ===== Sau trận đấu (Career Mode) =====
  App.postMatch = function (f, sim) {
    G.finishUserMatch(f, sim);
    G.save(this.slot);
    const s = G.s;
    const home = s.clubs[f.home], away = s.clubs[f.away];
    const motm = sim.result.motm ? s.players[sim.result.motm] : null;
    const my = sim.sides[sim.userSide];
    const topPlayers = my.onPitch.slice().sort((a, b) => my.rating[b.pid] - my.rating[a.pid]).slice(0, 5);
    const body = `
      <div class="vs" style="margin-bottom:14px">
        <div class="t">${FC.crest(home, 58)}<span class="b">${esc(home.name)}</span></div>
        <div class="m-score tabular" style="font-size:44px">${sim.score[0]} - ${sim.score[1]}</div>
        <div class="t">${FC.crest(away, 58)}<span class="b">${esc(away.name)}</span></div>
      </div>
      ${sim.pens ? `<div class="center" style="color:var(--gold);margin-bottom:8px">Luân lưu: ${sim.pens[0]} - ${sim.pens[1]}</div>` : ""}
      <div class="center small muted" style="margin-bottom:16px">
        ${FC.comp.compName(f)} · ${CP.roundLabel(s, f)} · xG ${sim.stats.xg[0].toFixed(2)} - ${sim.stats.xg[1].toFixed(2)}
        ${motm ? ` · Hay nhất trận: <b style="color:var(--gold)">${esc(motm.name)}</b>` : ""}
      </div>
      <div class="card flat">
        <div class="small b" style="margin-bottom:8px">Chấm điểm nổi bật đội của bạn</div>
        ${topPlayers.map((sl) => {
          const p = s.players[sl.pid];
          return `<div class="list-item small">${h.pos(sl.pos)}<span class="grow">${esc(p.name)}</span><b class="tabular" style="color:var(--accent)">${my.rating[sl.pid].toFixed(1)}</b></div>`;
        }).join("")}
      </div>`;
    const m = this.modal("Tổng kết trận đấu", body, {
      noClose: true,
      footer: `<button class="btn primary" id="pm-done">Trở về Trung tâm HLV ▶</button>`,
    });
    m.querySelector("#pm-done").onclick = () => {
      this.closeModal(m);
      this.render();
      if (s.sacked) this.showSacked();
      else if (s.careerOver) this.showCareerOver();
      else if (s.seasonEnded) this.showSeasonEnd();
      else if (s.pendingEvents.length) this.checkEvents();
    };
  };

  // ===== Chi tiết trận đấu cũ trong lịch sử =====
  App.on("fixture", function (d) {
    const f = G.s.fixtures[d.id];
    if (!f || !f.result) return;
    const s = G.s, r = f.result;
    const home = s.clubs[f.home], away = s.clubs[f.away];
    const body = `<div class="vs" style="margin-bottom:12px">
      <div class="t">${FC.crest(home, 50)}<span>${esc(home.name)}</span></div>
      <div class="m-score tabular" style="font-size:36px">${r.hg} - ${r.ag}</div>
      <div class="t">${FC.crest(away, 50)}<span>${esc(away.name)}</span></div>
    </div>
    <div class="center small muted">${FC.comp.compName(f)} · ${U.fmtDate(f.date)}${r.pens ? ` · Pen ${r.pens[0]}-${r.pens[1]}` : ""}</div>
    ${r.goals ? `<div class="grid g2" style="margin-top:14px">
      <div class="card flat small">${(r.goals[0] || []).map((g) => `<div>${esc((s.players[g.pid] || {}).name || "?")} ${g.min}'${g.pen ? " (P)" : ""}</div>`).join("") || '<span class="muted">—</span>'}</div>
      <div class="card flat small right">${(r.goals[1] || []).map((g) => `<div>${esc((s.players[g.pid] || {}).name || "?")} ${g.min}'${g.pen ? " (P)" : ""}</div>`).join("") || '<span class="muted">—</span>'}</div>
    </div>` : ""}`;
    this.modal("Chi tiết trận đấu", body);
  });

  // ===== Tổng kết mùa giải / Sa thải / Kết thúc sự nghiệp =====
  App.showSeasonEnd = function () {
    const sum = G.s.lastSummary;
    if (!sum) { G.startNewSeason(); G.save(this.slot); return this.render(); }
    const u = G.user;
    const body = `
      <div class="trophy-hero">
        <img src="${App.assets.trophy}" alt="Cúp vô địch" class="trophy-img" referrerPolicy="no-referrer" />
        <div class="grow">
          <div class="tiny muted">TỔNG KẾT MÙA GIẢI ${sum.season}</div>
          <h3 style="font-size:24px;margin:4px 0">${esc(u.name)}</h3>
          <div class="small muted">Hạng chung cuộc: <b style="color:var(--text)">#${sum.pos}</b> · Mục tiêu: <b style="color:${sum.met ? "var(--accent)" : "var(--red)"}">${sum.met ? "Hoàn thành" : "Chưa đạt"}</b></div>
          <div class="small muted" style="margin-top:4px">Cúp QG: ${esc(sum.cupRun)} · Châu lục: ${esc(sum.contRun)}</div>
        </div>
      </div>
      ${sum.ballon ? `<div class="card flat small" style="margin-top:14px">Quả bóng vàng ${sum.season}: <b style="color:var(--gold)">${esc(sum.ballon.name)}</b></div>` : ""}`;
    const m = this.modal(`Kết thúc mùa giải ${sum.season}`, body, {
      noClose: true,
      footer: `<button class="btn primary" id="se-next">${G.seasonNo() >= G.MAX_SEASONS ? "Xem di sản sự nghiệp" : "Bước sang mùa giải mới ▶"}</button>`,
    });
    m.querySelector("#se-next").onclick = () => {
      this.closeModal(m);
      if (G.seasonNo() >= G.MAX_SEASONS) {
        G.s.careerOver = true;
        this.showCareerOver();
      } else {
        G.startNewSeason();
        G.save(this.slot);
        this.render();
        this.toast(`Bắt đầu mùa giải ${G.seasonLabel()}!`);
      }
    };
  };

  App.showSacked = function () {
    const offers = G.jobOffers ? G.jobOffers() : [];
    const body = `<p>Ban lãnh đạo đã quyết định chấm dứt hợp đồng do thành tích không đạt kỳ vọng.</p>
      <div class="col" style="margin-top:12px">${offers.map((c) => {
        return `<button class="club-pick" data-job="${c.id}">${FC.crest(c, 38)}<div class="grow"><div class="b">${esc(c.name)}</div><div class="tiny muted">${esc(FC.LEAGUES[c.league].name)} · Ngân sách ${U.money(c.transferBudget)}</div></div></button>`;
      }).join("") || `<div class="empty">Chưa có lời mời mới.</div>`}</div>`;
    const m = this.modal("Bạn đã bị sa thải", body, {
      noClose: true,
      footer: `<button class="btn" id="sack-quit">Về menu chính</button>`,
    });
    m.querySelectorAll("[data-job]").forEach((b) => {
      b.onclick = () => {
        G.takeJob(b.dataset.job);
        G.save(this.slot);
        this.closeModal(m);
        this.go("home");
        this.toast(`Bạn đã nhận lời dẫn dắt ${esc(G.user.name)}!`);
      };
    });
    m.querySelector("#sack-quit").onclick = () => {
      this.closeModal(m);
      G.s = null;
      this.render();
    };
  };

  App.showCareerOver = function () {
    const lg = G.legacy();
    const m = G.s.manager;
    const body = `<div class="trophy-hero">
      <img src="${App.assets.trophy}" alt="Tủ cúp sự nghiệp" class="trophy-img" referrerPolicy="no-referrer" />
      <div class="grow">
        <div class="tiny muted">HOÀN THÀNH ${G.MAX_SEASONS} MÙA GIẢI</div>
        <h3 style="font-size:26px;margin:4px 0">HLV ${esc(m.name)}</h3>
        <div class="small" style="color:var(--gold)">Danh hiệu di sản: ${esc(lg.rank)} (${lg.pts} điểm)</div>
        <div class="small muted" style="margin-top:6px">${m.games} trận · ${m.w} thắng · ${m.d} hoà · ${m.l} thua · ${m.trophies.length} danh hiệu</div>
      </div>
    </div>`;
    const dlg = this.modal("Huyền thoại giải nghệ", body, {
      noClose: true,
      footer: `<button class="btn primary" id="co-menu">Bắt đầu sự nghiệp mới</button>`,
    });
    dlg.querySelector("#co-menu").onclick = () => {
      this.closeModal(dlg);
      G.s = null;
      this.st.start = null;
      this.render();
    };
  };
})();
