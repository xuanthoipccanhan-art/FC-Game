/* Pitch Boss 27 — Giao diện Chế độ Quản lý (FC 27 Manager Career Hub) */
(function () {
  const FC = (window.FC = window.FC || {});
  const U = FC.util;
  const PL = FC.players;
  const G = FC.Game;
  const esc = U.esc;

  const IMG_HERO = "/src/assets/images/stadium_hero_night_1796013203535.jpg";
  const IMG_TUNNEL = "/src/assets/images/matchday_tunnel_view_1796013201729.jpg";
  const IMG_TROPHY = "/src/assets/images/trophy_cabinet_gold_1796013203645.jpg";

  // 5 khu vực điều hướng chính theo phong cách FC 27 Manager Career (khớp Top Bar 3 vùng)
  const HUBS = [
    { id: "home", label: "Trung tâm", views: [["home", "Tổng quan"]] },
    {
      id: "squad_hub",
      label: "Đội hình",
      views: [
        ["tactics", "Sơ đồ & Chiến thuật"],
        ["squad", "Danh sách cầu thủ"],
        ["training", "Tập luyện & Phát triển"],
        ["youth", "Học viện trẻ"],
      ],
    },
    {
      id: "transfers_hub",
      label: "Chuyển nhượng",
      views: [
        ["transfers", "Thị trường chuyển nhượng"],
        ["scouting", "Mạng lưới tuyển trạch"],
        ["news", "Tin tức & Tin đồn"],
      ],
    },
    {
      id: "comp_hub",
      label: "Giải đấu",
      views: [
        ["tables", "Bảng xếp hạng"],
        ["fixtures", "Lịch thi đấu"],
        ["stats", "Thống kê mùa giải"],
      ],
    },
    {
      id: "office_hub",
      label: "Văn phòng",
      views: [
        ["inbox", "Hộp thư"],
        ["board", "Ban lãnh đạo"],
        ["finance", "Tài chính & Ngân sách"],
        ["staff", "Ban huấn luyện"],
        ["club", "Tủ cúp & Hệ thống"],
      ],
    },
  ];

  // Ánh xạ mỗi màn hình chi tiết về Hub cha tương ứng
  const VIEW_TO_HUB = {};
  HUBS.forEach((hub) => hub.views.forEach(([vid]) => (VIEW_TO_HUB[vid] = hub.id)));

  // Các cặp đấu kinh điển cho chế độ Đá nhanh (Kick-Off)
  const MARQUEE_DERBIES = [
    { label: "El Clásico", home: "rma", away: "fcb" },
    { label: "Đại chiến NHA", home: "ars", away: "mci" },
    { label: "Derby nước Anh", home: "liv", away: "mun" },
    { label: "Der Klassiker", home: "fcbay", away: "bvb" },
    { label: "Derby della Madonnina", home: "int", away: "acm" },
    { label: "Derby Thủ đô V.League", home: "cahn", away: "hnfc" },
  ];

  const App = {
    view: "home",
    tabs: {},
    st: {},
    screens: {},
    actions: {},
    slot: 1,
    assets: { hero: IMG_HERO, tunnel: IMG_TUNNEL, trophy: IMG_TROPHY },

    on(name, fn) {
      this.actions[name] = fn;
    },

    // ===== Helpers hiển thị gọn gàng, kỷ luật không dùng pill rác =====
    h: {
      club(id, size = 22, short = false) {
        const c = G.s && G.s.clubs[id];
        if (!c) return `<span class="muted">Tự do</span>`;
        return `<span class="cname" data-act="clubInfo" data-id="${c.id}" style="cursor:pointer">${FC.crest(c, size)}<span class="n">${esc(short ? c.short : c.name)}</span></span>`;
      },
      clubStatic(c, size = 22, short = false) {
        return `<span class="cname">${FC.crest(c, size)}<span class="n">${esc(short ? c.short : c.name)}</span></span>`;
      },
      ovr(v) {
        const cls = v >= 88 ? "o90" : v >= 84 ? "o85" : v >= 78 ? "o80" : v >= 72 ? "o75" : v >= 65 ? "o70" : "o0";
        return `<span class="ovr ${cls}">${v}</span>`;
      },
      pos(p) {
        return `<span class="pos ${PL.GROUP[p] || "MID"}">${p}</span>`;
      },
      flag(n) {
        return `<span title="${esc(FC.natName(n))}">${FC.flag(n)}</span>`;
      },
      pname(p, extra = "") {
        return `<a href="javascript:void 0" data-act="player" data-id="${p.id}" class="b player-link">${esc(p.name)}</a>${extra}`;
      },
      form(arr) {
        if (!arr || !arr.length) return `<span class="muted tiny">—</span>`;
        return `<span class="form">${arr.map((x) => `<i class="${x}" title="${x === "W" ? "Thắng" : x === "D" ? "Hoà" : "Thua"}">${x === "W" ? "T" : x === "D" ? "H" : "B"}</i>`).join("")}</span>`;
      },
      bar(v, max = 100) {
        const pct = U.clamp((v / max) * 100, 0, 100);
        const cls = pct < 50 ? "bad" : pct < 75 ? "warn" : "";
        return `<div class="bar ${cls}"><i style="width:${pct}%"></i></div>`;
      },
      status(p) {
        const parts = [];
        if (p.injury > 0) parts.push(`<span class="meta-alert bad" title="${esc(p.injuryName)}">Chấn thương ${Math.ceil(p.injury / 7)}t</span>`);
        if (p.suspended > 0) parts.push(`<span class="meta-alert bad">Treo giò ${p.suspended}</span>`);
        if (p.listed) parts.push(`<span class="meta-alert warn">Rao bán</span>`);
        if (p.loan) parts.push(`<span class="meta-alert info">Cho mượn</span>`);
        if (p.res) parts.push(`<span class="meta-alert">U21</span>`);
        if (p.contract <= 1) parts.push(`<span class="meta-alert gold">HĐ ${p.contract}n</span>`);
        return parts.join(`<span class="meta-sep" aria-hidden="true">·</span>`);
      },
      morale(m) {
        if (m >= 85) return `<span class="meta-alert ok">Hưng phấn</span>`;
        if (m >= 65) return `<span class="meta-alert ok">Tốt</span>`;
        if (m >= 45) return `<span class="meta-alert">Ổn định</span>`;
        if (m >= 25) return `<span class="meta-alert warn">Kém</span>`;
        return `<span class="meta-alert bad">Bất mãn</span>`;
      },
      stars(rep) {
        const n = Math.round(U.clamp((rep - 60) / 7.5, 0.5, 5) * 2) / 2;
        return `<span class="stars" aria-label="${n} sao">${"★".repeat(Math.floor(n))}${n % 1 ? "½" : ""}<span class="stars-dim">${"★".repeat(5 - Math.ceil(n))}</span></span>`;
      },
      score(f, forClub) {
        if (!f.result) return `<span class="muted">vs</span>`;
        const r = f.result;
        let cls = "";
        if (forClub) {
          const side = f.home === forClub ? 0 : 1;
          cls = r.winner === side ? "W" : r.winner === 1 - side ? "L" : "D";
        }
        const pens = r.pens ? ` <span class="tiny muted">(pen ${r.pens[0]}-${r.pens[1]})</span>` : "";
        return `<span class="b tabular ${cls ? "res-" + cls : ""}">${r.hg} - ${r.ag}</span>${pens}`;
      },
      compTag(f) {
        const col = FC.comp.compColor(f);
        return `<span class="comp-label" title="${esc(FC.comp.compName(f))}" style="color:${col}">${FC.comp.compShort(f)}</span>`;
      },
      league(lid) {
        const L = FC.LEAGUES[lid];
        return L ? `<span class="league-inline">${FC.flag(L.country)} ${esc(L.name)}</span>` : "";
      },
      pot(p) {
        const sc = G.s && G.s.staff && G.s.staff.scout ? G.s.staff.scout.rating : 8;
        if (p.clubId === (G.s && G.s.userClub) || p.academy || sc >= 15) return String(p.pot);
        const step = sc >= 11 ? 2 : 4;
        return "~" + Math.round(p.pot / step) * step;
      },
    },

    // ===== Modal & Toast =====
    modal(title, body, opts = {}) {
      const root = document.getElementById("modals");
      const wrap = document.createElement("div");
      wrap.className = "modal-bg";
      wrap.innerHTML = `<div class="modal ${opts.size || ""}" role="dialog" aria-modal="true">
        <div class="modal-h"><h3>${title}</h3>${opts.noClose ? "" : `<button class="btn sm ghost x" data-close aria-label="Đóng">✕</button>`}</div>
        <div class="modal-b">${body}</div>
        ${opts.footer ? `<div class="modal-f">${opts.footer}</div>` : ""}
      </div>`;
      wrap.addEventListener("click", (e) => {
        if ((e.target === wrap && !opts.noClose) || e.target.closest("[data-close]")) this.closeModal(wrap);
      });
      root.appendChild(wrap);
      wrap._onClose = opts.onClose;
      return wrap;
    },
    closeModal(el) {
      const root = document.getElementById("modals");
      const m = el || root.lastElementChild;
      if (m) {
        m.remove();
        if (m._onClose) m._onClose();
      }
    },
    closeAllModals() {
      document.getElementById("modals").innerHTML = "";
    },
    toast(msg, err) {
      const t = document.createElement("div");
      t.className = "toast" + (err ? " err" : "");
      t.innerHTML = msg;
      document.getElementById("toasts").appendChild(t);
      setTimeout(() => t.remove(), 3800);
    },
    confirm(title, msg, okLabel, fn, danger) {
      const m = this.modal(title, `<p>${msg}</p>`, {
        size: "narrow",
        footer: `<button class="btn" data-close>Huỷ</button><button class="btn ${danger ? "danger" : "primary"}" id="cfm-ok">${okLabel}</button>`,
      });
      m.querySelector("#cfm-ok").onclick = () => {
        this.closeModal(m);
        fn();
      };
    },

    go(view, tab) {
      this.view = view;
      if (tab) this.tabs[view] = tab;
      this.render();
      window.scrollTo(0, 0);
    },

    // ===== Render Shell Chính (Top Bar 3 Vùng chuẩn FC 27) =====
    render() {
      const app = document.getElementById("app");
      if (!G.s) {
        app.innerHTML = this.startScreen();
        return;
      }
      const u = G.user;
      const unread = G.unread();
      const activeHubId = VIEW_TO_HUB[this.view] || "home";
      const activeHub = HUBS.find((x) => x.id === activeHubId) || HUBS[0];
      const next = G.nextUserFixture();
      const ev = G.currentEvent();

      let nextLabel = "Tiếp tục";
      if (G.s.careerOver) nextLabel = "Tổng kết sự nghiệp";
      else if (G.s.seasonEnded) nextLabel = "Tổng kết mùa giải";
      else if (G.s.pendingEvents.length) nextLabel = `Sự kiện (${G.s.pendingEvents.length})`;
      else if (next) nextLabel = `Trận tới · ${G.s.clubs[next.home === u.id ? next.away : next.home].short}`;
      else if (ev) nextLabel = "Tiếp tục mùa";

      const screenHtml = (this.screens[this.view] || this.screens.home).call(this);

      // Thanh điều hướng 3 vùng gọn gàng: [Wordmark] — [5 liên kết 1 dòng] — [1 nút CTA chính]
      const navLinks = HUBS.map((hub) => {
        const isActive = hub.id === activeHubId;
        const firstView = hub.views[0][0];
        const countStr = hub.id === "office_hub" && unread ? ` (${unread})` : "";
        return `<button class="topnav-link ${isActive ? "on" : ""}" data-act="nav" data-id="${firstView}">${hub.label}${countStr}</button>`;
      }).join("");

      // Thanh phụ dưới Header: thông tin CLB hiện tại + sub-tabs trong Hub (nếu Hub có nhiều màn hình)
      const subTabs = activeHub.views.length > 1
        ? `<div class="subbar-tabs">${activeHub.views.map(([vid, lbl]) => {
            const extra = vid === "inbox" && unread ? ` (${unread})` : "";
            return `<button class="subtab ${this.view === vid ? "on" : ""}" data-act="nav" data-id="${vid}">${lbl}${extra}</button>`;
          }).join("")}</div>`
        : "";

      const winOpen = FC.transfers.isWindowOpen(G.s.date);
      app.innerHTML = `<div class="fc-shell">
        <header class="fc-topbar">
          <a href="javascript:void 0" class="fc-brand" data-act="nav" data-id="home">PITCH BOSS 27</a>
          <nav class="fc-topnav" aria-label="Điều hướng chính">${navLinks}</nav>
          <div class="fc-topcta">
            <button class="btn primary" data-act="advance" id="btn-advance">${esc(nextLabel)} ▶</button>
          </div>
        </header>

        <div class="fc-context-strip">
          <div class="fc-context-inner">
            <div class="fc-club-strip">
              ${FC.crest(u, 28)}
              <span class="b">${esc(u.name)}</span>
              <span class="meta-sep" aria-hidden="true">·</span>
              <span class="muted">${U.fmtDate(G.s.date)}</span>
              <span class="meta-sep" aria-hidden="true">·</span>
              <span class="muted">Mùa ${G.seasonLabel()}</span>
              ${winOpen ? `<span class="meta-sep" aria-hidden="true">·</span><span class="meta-alert ok">Kỳ chuyển nhượng đang mở</span>` : ""}
            </div>
            <div class="fc-club-kpi tabular">
              <span>Ngân sách <b class="kpi-val">${U.money(u.transferBudget)}</b></span>
              <span class="meta-sep" aria-hidden="true">·</span>
              <span>Quỹ lương <b class="kpi-val">${U.wage(G.wageBill(u.id))}</b> / ${U.wage(u.wageBudget)}</span>
              <span class="meta-sep" aria-hidden="true">·</span>
              <span>Tín nhiệm <b class="kpi-val">${Math.round(G.s.board.confidence)}</b>/100</span>
            </div>
          </div>
          ${subTabs ? `<div class="fc-subbar-wrap">${subTabs}</div>` : ""}
        </div>

        <main class="fc-content">${screenHtml}</main>

        <nav class="fc-mobile-nav" aria-label="Điều hướng di động">
          ${HUBS.map((hub) => {
            const isActive = hub.id === activeHubId;
            return `<button class="mob-link ${isActive ? "on" : ""}" data-act="nav" data-id="${hub.views[0][0]}">${hub.label}</button>`;
          }).join("")}
        </nav>
      </div>`;

      if (this.afterRender) {
        const f = this.afterRender;
        this.afterRender = null;
        f();
      }
    },

    // ===== Màn hình Bắt đầu chuẩn FC 27 (Hero sân đêm + Sự nghiệp HLV + Đá nhanh 1 trận) =====
    startScreen() {
      const st = this.st.start || (this.st.start = {
        step: "menu",
        club: "ars",
        name: "",
        league: "ENG1",
        phil: "gegen",
        nat: "VIE",
        search: "",
        qmHome: "rma",
        qmAway: "fcb",
        qmSearchH: "",
        qmSearchA: "",
      });
      const slots = [1, 2, 3].map((i) => ({ i, meta: G.saveMeta(i) }));

      if (st.step === "menu") {
        const savedList = slots.filter((s) => s.meta);
        return `<div class="fc-start">
          <section class="fc-hero">
            <img class="fc-hero-bg" src="${IMG_HERO}" alt="Sân vận động ban đêm dưới ánh đèn pha" referrerPolicy="no-referrer" />
            <div class="fc-hero-scrim"></div>
            <div class="fc-hero-inner">
              <div class="fc-hero-kicker">MÙA GIẢI ${G.START_YEAR}/${String((G.START_YEAR + 1) % 100)} · ${FC.WORLD.clubs.length} CLB · ${Object.keys(FC.LEAGUES).length} GIẢI ĐẤU</div>
              <h1 class="fc-hero-title">Pitch Boss 27</h1>
              <p class="fc-hero-sub">Chế độ Quản lý HLV chuẩn FC 27: xây dựng đế chế bóng đá, định hình triết lý chiến thuật, săn ngôi sao chuyển nhượng và trực tiếp định đoạt khoảnh khắc trên sân cỏ 2D.</p>
              <div class="fc-hero-actions">
                <button class="btn primary lg" data-act="startNew">Bắt đầu Sự nghiệp HLV ▶</button>
                <button class="btn gold lg" data-act="openQuickMatch">Đá nhanh 1 trận (Kick-Off)</button>
              </div>
            </div>
          </section>

          <div class="fc-start-body">
            <div class="fc-start-grid">
              <div class="card">
                <div class="section-head">
                  <h3>Tiếp tục Sự nghiệp</h3>
                  <span class="tiny muted">${savedList.length}/3 khe lưu trên trình duyệt</span>
                </div>
                ${savedList.length
                  ? savedList.map((s) => `<div class="list-item">
                      <div class="grow">
                        <div class="b">${esc(s.meta.name)}</div>
                        <div class="tiny muted">HLV ${esc(s.meta.manager)} · Mùa ${s.meta.season} · ${U.fmtDate(s.meta.date, false)}</div>
                      </div>
                      <button class="btn sm primary" data-act="loadSlot" data-id="${s.i}">Tiếp tục</button>
                      <button class="btn sm danger" data-act="delSlot" data-id="${s.i}">Xoá</button>
                    </div>`).join("")
                  : `<div class="empty">Chưa có sự nghiệp nào được lưu. Chọn <b>Bắt đầu Sự nghiệp HLV</b> để khởi tạo mùa giải 2026/27.</div>`}
              </div>

              <div class="card">
                <div class="section-head">
                  <h3>Trận cầu tâm điểm · Vào sân ngay</h3>
                  <span class="tiny muted">Có tự sút 1v1 &amp; cản phá penalty</span>
                </div>
                <div class="derby-grid">
                  ${MARQUEE_DERBIES.map((d) => {
                    const hc = FC.WORLD.clubs.find((c) => c.id === d.home);
                    const ac = FC.WORLD.clubs.find((c) => c.id === d.away);
                    if (!hc || !ac) return "";
                    return `<button class="derby-card" data-act="instantDerby" data-home="${hc.id}" data-away="${ac.id}">
                      <div class="derby-label">${esc(d.label)}</div>
                      <div class="derby-vs">
                        ${FC.crest(hc, 28)}<span class="b">${esc(hc.short)}</span>
                        <span class="muted tiny">vs</span>
                        <span class="b">${esc(ac.short)}</span>${FC.crest(ac, 28)}
                      </div>
                    </button>`;
                  }).join("")}
                </div>
              </div>
            </div>
          </div>
        </div>`;
      }

      // ===== Chế độ Đá nhanh 1 trận (Kick-Off Picker) =====
      if (st.step === "quick") {
        const all = FC.WORLD.clubs;
        const hClub = all.find((c) => c.id === st.qmHome) || all[0];
        const aClub = all.find((c) => c.id === st.qmAway) || all[1];
        const filterList = (q) => {
          const s = (q || "").trim().toLowerCase();
          const list = s
            ? all.filter((c) => c.name.toLowerCase().includes(s) || c.short.toLowerCase().includes(s) || FC.LEAGUES[c.league].name.toLowerCase().includes(s))
            : all.slice().sort((a, b) => b.rep - a.rep);
          return list.slice(0, 36);
        };
        const hList = filterList(st.qmSearchH);
        const aList = filterList(st.qmSearchA);

        return `<div class="fc-picker-page">
          <div class="fc-picker-head">
            <button class="btn ghost" data-act="startBack">← Quay lại</button>
            <div>
              <h2 class="display-title">Đá nhanh 1 trận · Kick-Off</h2>
              <div class="small muted">Chọn bất kỳ 2 trong ${all.length} CLB thật và vào sân trực tiếp ngay lập tức</div>
            </div>
            <button class="btn primary lg" data-act="launchQuickMatch" ${hClub.id === aClub.id ? "disabled" : ""}>Vào sân thi đấu ▶</button>
          </div>

          <div class="qm-preview card">
            <div class="qm-team">
              ${FC.crest(hClub, 56)}
              <div>
                <div class="tiny muted">ĐỘI CỦA BẠN (SÂN NHÀ)</div>
                <div class="qm-name">${esc(hClub.name)}</div>
                <div class="tiny muted">${esc(FC.LEAGUES[hClub.league].name)} · Uy tín ${hClub.rep}</div>
              </div>
            </div>
            <div class="qm-vs">VS</div>
            <div class="qm-team right-align">
              <div>
                <div class="tiny muted">ĐỐI THỦ (SÂN KHÁCH)</div>
                <div class="qm-name">${esc(aClub.name)}</div>
                <div class="tiny muted">${esc(FC.LEAGUES[aClub.league].name)} · Uy tín ${aClub.rep}</div>
              </div>
              ${FC.crest(aClub, 56)}
            </div>
          </div>

          <div class="grid g2" style="margin-top:16px">
            <div class="card">
              <div class="section-head"><h3>Chọn đội của bạn</h3></div>
              <input type="text" placeholder="Tìm CLB (vd: Arsenal, Real, CAHN...)" value="${esc(st.qmSearchH || "")}" data-input="qmFilterH" style="width:100%;margin-bottom:12px" />
              <div class="club-grid compact">
                ${hList.map((c) => `<button class="club-pick ${st.qmHome === c.id ? "on" : ""}" data-act="qmPickH" data-id="${c.id}">
                  ${FC.crest(c, 32)}<div class="grow"><div class="b small">${esc(c.name)}</div><div class="tiny muted">${esc(FC.LEAGUES[c.league].short)} · ${c.rep}</div></div>
                </button>`).join("")}
              </div>
            </div>
            <div class="card">
              <div class="section-head"><h3>Chọn đối thủ</h3></div>
              <input type="text" placeholder="Tìm đối thủ (vd: Barcelona, Bayern, Hà Nội...)" value="${esc(st.qmSearchA || "")}" data-input="qmFilterA" style="width:100%;margin-bottom:12px" />
              <div class="club-grid compact">
                ${aList.map((c) => `<button class="club-pick ${st.qmAway === c.id ? "on" : ""}" data-act="qmPickA" data-id="${c.id}">
                  ${FC.crest(c, 32)}<div class="grow"><div class="b small">${esc(c.name)}</div><div class="tiny muted">${esc(FC.LEAGUES[c.league].short)} · ${c.rep}</div></div>
                </button>`).join("")}
              </div>
            </div>
          </div>
        </div>`;
      }

      // ===== Chọn CLB cho Sự nghiệp HLV (có tìm kiếm nhanh toàn thế giới) =====
      const query = (st.search || "").trim().toLowerCase();
      const clubs = query
        ? FC.WORLD.clubs.filter((c) => c.name.toLowerCase().includes(query) || c.city.toLowerCase().includes(query) || FC.LEAGUES[c.league].name.toLowerCase().includes(query)).sort((a, b) => b.rep - a.rep).slice(0, 60)
        : FC.WORLD.byLeague[st.league].slice().sort((a, b) => b.rep - a.rep);
      const sel = st.club ? FC.WORLD.clubs.find((c) => c.id === st.club) : null;
      const curCont = FC.continentOf(FC.LEAGUES[st.league].country);
      const contTabs = Object.entries(FC.CONTINENT_NAMES).map(([k, n]) =>
        `<button class="tab ${curCont === k ? "on" : ""}" data-act="pickCont" data-id="${k}">${n.replace(/^[^\s]+\s/, "")}</button>`
      ).join("");
      const leagueTabs = FC.COUNTRY_ORDER.filter((ct) => FC.continentOf(ct) === curCont)
        .map((ct) => Object.entries(FC.LEAGUES).filter(([, L]) => L.country === ct)
          .map(([lid, L]) => `<button class="tab ${st.league === lid ? "on" : ""}" data-act="pickLeague" data-id="${lid}">${FC.flag(ct)} ${esc(L.name)}</button>`).join(""))
        .join("");

      return `<div class="fc-picker-page">
        <div class="fc-picker-head">
          <button class="btn ghost" data-act="startBack">← Quay lại</button>
          <div>
            <h2 class="display-title">Khởi tạo Sự nghiệp HLV · FC 27</h2>
            <div class="small muted">Thiết lập hồ sơ HLV, chọn Triết lý Chiến thuật (Tactical Vision) và CLB dẫn dắt</div>
          </div>
          <button class="btn primary lg" data-act="startGo" ${sel ? "" : "disabled"}>Ký hợp đồng với ${sel ? esc(sel.short) : "..."} ▶</button>
        </div>

        <div class="card" style="margin-bottom:16px">
          <div class="grid g4" style="align-items:end">
            <label class="col small"><span class="muted">Tên HLV</span><input type="text" id="mgr-name" maxlength="30" placeholder="VD: HLV Hoàng Nam" value="${esc(st.name)}" /></label>
            <label class="col small"><span class="muted">Quốc tịch</span><select id="mgr-nat">${Object.entries(FC.NATIONS).sort((a, b) => a[1][0].localeCompare(b[1][0])).map(([k, v]) => `<option value="${k}" ${st.nat === k ? "selected" : ""}>${FC.flag(k)} ${esc(v[0])}</option>`).join("")}</select></label>
            <label class="col small"><span class="muted">Triết lý chiến thuật (Tactical Vision)</span><select id="mgr-phil">${Object.entries(FC.PHILOSOPHIES).map(([k, ph]) => `<option value="${k}" ${st.phil === k ? "selected" : ""}>${esc(ph.name)}</option>`).join("")}</select></label>
            <label class="col small"><span class="muted">Khe lưu sự nghiệp</span><select id="save-slot">${[1, 2, 3].map((i) => `<option value="${i}" ${i === this.slot ? "selected" : ""}>Khe lưu ${i}${G.saveMeta(i) ? " (ghi đè)" : ""}</option>`).join("")}</select></label>
          </div>
          <div class="small muted" style="margin-top:10px">${esc(FC.PHILOSOPHIES[st.phil].desc)}</div>
        </div>

        <div class="card">
          <div class="row wrap between" style="margin-bottom:12px">
            <div class="tabs" style="margin:0">${contTabs}</div>
            <input type="text" id="club-search" placeholder="Tìm nhanh trong ${FC.WORLD.clubs.length} CLB..." value="${esc(st.search || "")}" data-input="searchStartClub" style="min-width:240px" />
          </div>
          ${!query ? `<div class="tabs">${leagueTabs}</div>` : `<div class="small muted" style="margin-bottom:10px">Kết quả tìm kiếm cho "${esc(st.search)}" (${clubs.length} CLB)</div>`}
          <div class="club-grid">
            ${clubs.map((c) => `<button class="club-pick ${st.club === c.id ? "on" : ""}" data-act="pickClub" data-id="${c.id}">
              ${FC.crest(c, 42)}
              <div class="grow">
                <div class="b">${esc(c.name)}</div>
                <div class="tiny muted">${this.h.stars(c.rep)} · Ngân sách ${U.money(c.money)}</div>
                <div class="tiny muted">${esc(c.stadium)} · Sơ đồ ${c.formation}</div>
              </div>
            </button>`).join("") || `<div class="empty">Không tìm thấy CLB nào phù hợp.</div>`}
          </div>
        </div>
      </div>`;
    },

    // ===== Thẻ cầu thủ phong cách FC 27 =====
    playerCard(p) {
      const cls = p.ovr >= 86 ? "c90" : p.ovr >= 75 ? "" : p.ovr >= 65 ? "c75" : "c0";
      const names = p.pos === "GK" ? PL.GK_ATTR_NAMES : PL.ATTR_NAMES;
      const club = p.clubId && G.s ? G.s.clubs[p.clubId] : null;
      return `<div class="pcard ${cls}">
        <div class="top">
          <div><div class="ov">${p.ovr}</div><div class="ps">${p.pos}</div><div class="fl">${FC.flag(p.nat)}</div></div>
          <div style="margin-left:auto">${club ? FC.crest(club, 34) : ""}</div>
        </div>
        <div class="nm">${esc(p.name.split(" ").slice(-1)[0].toUpperCase())}</div>
        <div class="at">${p.attrs.map((a, i) => `<div><b>${a}</b>${names[i]}</div>`).join("")}</div>
      </div>`;
    },

    playerModal(pid) {
      const p = G.s.players[pid];
      if (!p) return;
      const s = G.s;
      const mine = p.clubId === s.userClub;
      const ownedByMe = mine && !p.loan;
      const loanedFromMe = p.loan && p.loan.from === s.userClub;
      const academy = p.academy;
      const club = p.clubId ? s.clubs[p.clubId] : null;
      const st = p.stats;
      const avg = PL.avgRating(p);
      const ask = club && !mine && !p.loan ? FC.transfers.askingPrice(s, p) : null;
      const shortlisted = s.shortlist.includes(pid);
      const body = `<div class="row wrap" style="align-items:flex-start;gap:20px">
        ${this.playerCard(p)}
        <div class="grow col" style="min-width:240px">
          <div>
            <div style="font-size:22px;font-weight:700">${esc(p.name)} ${p.num ? `<span class="muted tabular">#${p.num}</span>` : ""}</div>
            <div class="muted small">${PL.POS_VI[p.pos]} · ${p.age} tuổi · ${FC.flag(p.nat)} ${esc(FC.natName(p.nat))}</div>
            <div class="small" style="margin-top:6px">${club ? this.h.club(club.id, 18) : academy ? `<span class="meta-alert ok">Học viện trẻ</span>` : `<span class="muted">Cầu thủ tự do</span>`} ${this.h.status(p)}</div>
          </div>
          <div class="kv small">
            <span class="k">OVR / Tiềm năng</span><span class="v tabular">${p.ovr} / ${this.h.pot(p)}</span>
            <span class="k">Tính cách</span><span class="v">${PL.PERSONALITIES[p.pers] || "—"}</span>
            <span class="k">Giá trị thị trường</span><span class="v tabular">${U.money(p.value)}</span>
            ${ask != null ? `<span class="k">CLB yêu cầu</span><span class="v tabular" style="color:var(--gold)">${U.money(ask)}</span>` : ""}
            ${p.clause ? `<span class="k">Phí giải phóng HĐ</span><span class="v tabular">${U.money(p.clause)}</span>` : ""}
            <span class="k">Lương tuần</span><span class="v tabular">${academy ? "—" : U.wage(p.wage)}</span>
            <span class="k">Hợp đồng</span><span class="v">${academy ? "Chưa ký" : club ? `${p.contract} năm (đến 06/${s.season + p.contract})` : "—"}</span>
            ${p.loan ? `<span class="k">Cho mượn</span><span class="v">từ ${esc(s.clubs[p.loan.from].name)} · ${p.loan.wagePct}% lương${p.loan.buyFee ? ` · mua đứt ${U.money(p.loan.buyFee)}` : ""}</span>` : ""}
            <span class="k">Thể lực</span><span class="v tabular">${Math.round(p.fitness)}%</span>
            <span class="k">Tinh thần</span><span class="v">${this.h.morale(p.morale)}</span>
            <span class="k">Phong độ</span><span class="v tabular">${p.form.toFixed(1)}</span>
            ${p.injury > 0 ? `<span class="k">Chấn thương</span><span class="v" style="color:var(--red)">${esc(p.injuryName)} (~${Math.ceil(p.injury / 7)} tuần)</span>` : ""}
          </div>
        </div>
      </div>
      <div class="card flat" style="margin-top:16px">
        <div class="small muted" style="margin-bottom:10px">Thống kê mùa ${G.seasonLabel()}</div>
        <div class="grid g4 center tabular">
          <div><div class="stat-big">${st.apps}</div><div class="tiny muted">Trận (${st.sub} dự bị)</div></div>
          <div><div class="stat-big">${st.goals}</div><div class="tiny muted">Bàn thắng</div></div>
          <div><div class="stat-big">${st.assists}</div><div class="tiny muted">Kiến tạo</div></div>
          <div><div class="stat-big">${avg ? avg.toFixed(2) : "—"}</div><div class="tiny muted">Điểm TB</div></div>
        </div>
        <div class="tiny muted center" style="margin-top:10px">Giữ sạch lưới: ${st.cs} · Thẻ vàng: ${st.yc} · Thẻ đỏ: ${st.rc} · Cầu thủ xuất sắc nhất trận: ${st.motm}</div>
      </div>`;
      let footer = "";
      if (ownedByMe) {
        footer = `<button class="btn" data-act="toggleRes" data-id="${pid}">${p.res ? "Đôn lên đội một" : "Xuống đội trẻ U21"}</button>
          <button class="btn" data-act="loanOut" data-id="${pid}">Cho mượn</button>
          <button class="btn" data-act="toggleList" data-id="${pid}">${p.listed ? "Huỷ rao bán" : "Đưa lên TTCN"}</button>
          <button class="btn" data-act="renew" data-id="${pid}">Đàm phán gia hạn</button>
          <button class="btn danger" data-act="releasePlayer" data-id="${pid}">Giải phóng</button>`;
      } else if (mine && p.loan) {
        footer = p.loan.buyFee
          ? `<button class="btn ${s.buyLoan && s.buyLoan[pid] ? "active" : ""}" data-act="toggleBuyLoan" data-id="${pid}">${s.buyLoan && s.buyLoan[pid] ? "Sẽ mua đứt cuối mùa" : `Kích hoạt mua đứt (${U.money(p.loan.buyFee)})`}</button>`
          : `<span class="small muted">Đang mượn từ ${esc(s.clubs[p.loan.from].name)}.</span>`;
      } else if (loanedFromMe) {
        footer = `<span class="small muted">Đang cho ${esc(club.name)} mượn tới hết mùa.</span>`;
      } else if (academy) {
        footer = `<button class="btn primary" data-act="promoteYouth" data-id="${pid}">Ký hợp đồng đội một</button><button class="btn danger" data-act="releaseYouth" data-id="${pid}">Giải phóng</button>`;
      } else {
        footer = `<button class="btn" data-act="shortlist" data-id="${pid}">${shortlisted ? "Bỏ theo dõi" : "Thêm vào danh sách theo dõi"}</button>
          ${club && !p.loan ? `<button class="btn" data-act="loanIn" data-id="${pid}">Đề nghị mượn</button>` : ""}
          <button class="btn primary" data-act="bid" data-id="${pid}">${club ? "Đàm phán mua" : "Ký cầu thủ tự do"}</button>`;
      }
      this.modal(esc(p.name), body, { footer });
    },

    clubModal(cid) {
      const c = G.s.clubs[cid];
      if (!c) return;
      const squad = G.squad(cid).sort((a, b) => PL.POS_ORDER[a.pos] - PL.POS_ORDER[b.pos] || b.ovr - a.ovr);
      const avg = FC.transfers.avgTop(G.s, c, 11).toFixed(1);
      const m = G.s.managers[c.mgr];
      const body = `<div class="row" style="gap:16px;margin-bottom:14px">${FC.crest(c, 68)}<div>
        <div style="font-size:20px;font-weight:700">${esc(c.name)}</div>
        <div class="muted small">${esc(c.city)} · Thành lập ${c.founded} · ${esc(c.stadium)} (${c.cap.toLocaleString("vi-VN")} chỗ)</div>
        <div class="small" style="margin-top:4px">${this.h.league(c.league)} · ${this.h.stars(c.rep)} · OVR TB ${avg}</div>
        ${m ? `<div class="small muted" style="margin-top:4px">HLV: <b style="color:var(--text)">${esc(m.name)}</b> · Triết lý: ${esc(FC.PHILOSOPHIES[m.phil].name)}</div>` : ""}</div></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>VT</th><th>Cầu thủ</th><th class="num">Tuổi</th><th class="num">OVR</th><th class="num">Giá trị</th><th>Trạng thái</th></tr></thead><tbody>
        ${squad.map((p) => `<tr class="click" data-act="player" data-id="${p.id}"><td class="muted tabular">${p.num || ""}</td><td>${this.h.pos(p.pos)}</td><td>${this.h.flag(p.nat)} ${esc(p.name)}</td><td class="num tabular">${p.age}</td><td class="num">${this.h.ovr(p.ovr)}</td><td class="num tabular">${U.money(p.value)}</td><td>${this.h.status(p)}</td></tr>`).join("")}
        </tbody></table></div>`;
      this.modal(esc(c.name), body, { size: "wide" });
    },
  };

  // Điều hướng & lắng nghe sự kiện toàn cục
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const fn = App.actions[el.dataset.act];
    if (fn) {
      e.preventDefault();
      fn.call(App, el.dataset, el, e);
    }
  });
  document.addEventListener("change", (e) => {
    const el = e.target.closest("[data-change]");
    if (!el) return;
    const fn = App.actions[el.dataset.change];
    if (fn) fn.call(App, el.dataset, el, e);
  });
  document.addEventListener("input", (e) => {
    const el = e.target.closest("[data-input]");
    if (!el) return;
    const fn = App.actions[el.dataset.input];
    if (fn) fn.call(App, el.dataset, el, e);
  });

  App.on("nav", function (d) { this.go(d.id); });
  App.on("player", function (d) { this.playerModal(d.id); });
  App.on("clubInfo", function (d) { this.clubModal(d.id); });
  App.on("tab", function (d) { this.tabs[this.view] = d.id; this.render(); });

  App.on("startNew", function () { this.st.start.step = "pick"; this.render(); });
  App.on("openQuickMatch", function () { this.st.start.step = "quick"; this.render(); });
  App.on("startBack", function () { this.st.start.step = "menu"; this.render(); });

  function keepStartInputs() {
    const st = App.st.start;
    if (!st) return;
    const nm = document.getElementById("mgr-name"); if (nm) st.name = nm.value;
    const ph = document.getElementById("mgr-phil"); if (ph) st.phil = ph.value;
    const na = document.getElementById("mgr-nat"); if (na) st.nat = na.value;
    const sl = document.getElementById("save-slot"); if (sl) App.slot = +sl.value;
  }

  App.on("pickLeague", function (d) { keepStartInputs(); this.st.start.league = d.id; this.st.start.search = ""; this.render(); });
  App.on("pickCont", function (d) {
    keepStartInputs();
    const lid = Object.keys(FC.LEAGUES).find((l) => FC.continentOf(FC.LEAGUES[l].country) === d.id && FC.LEAGUES[l].tier === 1);
    if (lid) this.st.start.league = lid;
    this.st.start.search = "";
    this.render();
  });
  App.on("pickClub", function (d) { keepStartInputs(); this.st.start.club = d.id; this.render(); });
  App.on("searchStartClub", function (d, el) {
    keepStartInputs();
    const pos = el.selectionStart;
    this.st.start.search = el.value;
    this.render();
    const inp = document.getElementById("club-search");
    if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "mgr-phil") { keepStartInputs(); App.render(); }
  });

  // Đá nhanh 1 trận (Kick-Off)
  App.on("qmPickH", function (d) { this.st.start.qmHome = d.id; this.render(); });
  App.on("qmPickA", function (d) { this.st.start.qmAway = d.id; this.render(); });
  App.on("qmFilterH", function (d, el) {
    const pos = el.selectionStart;
    this.st.start.qmSearchH = el.value;
    this.render();
    const inp = document.querySelector("[data-input=qmFilterH]");
    if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
  });
  App.on("qmFilterA", function (d, el) {
    const pos = el.selectionStart;
    this.st.start.qmSearchA = el.value;
    this.render();
    const inp = document.querySelector("[data-input=qmFilterA]");
    if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
  });
  App.on("instantDerby", function (d) {
    this.startQuickMatch(d.home, d.away);
  });
  App.on("launchQuickMatch", function () {
    const st = this.st.start;
    if (!st || st.qmHome === st.qmAway) return;
    this.startQuickMatch(st.qmHome, st.qmAway);
  });

  // Khởi tạo 1 trận Đá nhanh tức thì mà không làm hỏng khe lưu Sự nghiệp
  App.startQuickMatch = function (homeId, awayId) {
    const prevState = G.s;
    const hRaw = FC.WORLD.clubs.find((c) => c.id === homeId) || FC.WORLD.clubs[0];
    const aRaw = FC.WORLD.clubs.find((c) => c.id === awayId) || FC.WORLD.clubs[1];
    // Tạo world nhẹ chỉ gồm 2 CLB để vào sân trong tích tắc
    const qState = {
      v: 2,
      quickMode: true,
      season: G.START_YEAR,
      date: `${G.START_YEAR}-08-18`,
      userClub: hRaw.id,
      clubs: {},
      players: {},
      managers: {},
      settings: { speed: 1, autoSub: false, interactive: true },
    };
    const buildClub = (c) => {
      const club = {
        id: c.id, name: c.name, short: c.short, city: c.city, founded: c.founded, stadium: c.stadium, cap: c.cap,
        colors: c.colors, crest: c.crest, rep: c.rep, league: c.league, country: c.country,
        money: c.money, transferBudget: c.money, players: [],
        tactics: { formation: c.formation, mentality: 0, pressing: 1, tempo: 1, lineup: null, bench: null },
        facilities: { training: 4, youth: c.academy || 3 },
        mgr: null,
      };
      qState.clubs[c.id] = club;
      const ps = c.players.map((raw) => PL.makePlayer(raw, c.id, 1, c.rep));
      PL.shirtNumbers(ps);
      for (const p of ps) { qState.players[p.id] = p; club.players.push(p.id); }
      if (c.manager) {
        const mid = U.uid("qm");
        qState.managers[mid] = { id: mid, ...c.manager, club: c.id, fam: 1 };
        club.mgr = mid;
      }
      G.s = qState;
      G.fillSquad(club, 22);
      G.autoPick(club);
    };
    buildClub(hRaw);
    buildClub(aRaw);

    const fx = { id: "quick_1", comp: "friendly", home: hRaw.id, away: aRaw.id, date: qState.date, round: 1, neutral: false };
    const sim = new FC.MatchSim(qState, fx, { userSide: 0, knockout: true, autoSubUser: false });
    this.liveMatch(fx, sim, {
      quickMatch: true,
      onExit: () => {
        G.s = prevState;
        this.render();
      },
    });
  };

  App.on("startGo", function () {
    keepStartInputs();
    const st = this.st.start;
    const name = (st.name || "").trim() || "HLV";
    const btn = document.querySelector("[data-act=startGo]");
    if (btn) { btn.disabled = true; btn.textContent = "Đang khởi tạo mùa giải 2026/27..."; }
    setTimeout(() => {
      G.newGame(name, st.club, st.phil, st.nat);
      G.s.settings.interactive = true;
      G.s.settings.autoSub = false;
      G.save(this.slot);
      this.view = "home";
      this.render();
      this.toast(`Chào mừng HLV ${esc(name)} chính thức nhậm chức tại ${esc(G.user.name)}!`);
      this.checkEvents();
    }, 30);
  });

  App.on("loadSlot", async function (d) {
    if (await G.load(+d.id)) {
      this.slot = +d.id;
      if (G.s.settings.interactive == null) G.s.settings.interactive = true;
      this.view = "home";
      this.render();
      this.toast("Đã tải sự nghiệp.");
      if (G.s.sacked) this.showSacked();
      else this.checkEvents();
    } else this.toast("Không tải được bản lưu.", true);
  });

  App.on("delSlot", function (d) {
    this.confirm("Xoá bản lưu", `Xoá vĩnh viễn khe lưu ${d.id}?`, "Xoá", async () => {
      await G.deleteSave(+d.id);
      this.render();
    }, true);
  });

  // Phân bổ ngân sách chuyển nhượng <-> quỹ lương kiểu FC 27
  App.on("rebalanceBudget", function (d, el) {
    const u = G.user;
    if (!u) return;
    const deltaM = Number(d.delta || 0); // triệu € chuyển sang quỹ lương (hoặc ngược lại)
    if (deltaM > 0 && u.transferBudget < deltaM) return this.toast("Không đủ ngân sách chuyển nhượng.", true);
    if (deltaM < 0 && u.wageBudget + (deltaM * 1000) / 52 < G.wageBill(u.id)) return this.toast("Quỹ lương không thể thấp hơn mức lương đang trả.", true);
    u.transferBudget = Math.max(0, u.transferBudget - deltaM);
    u.wageBudget = Math.max(G.wageBill(u.id), u.wageBudget + (deltaM * 1000) / 52);
    this.toast("Đã cập nhật phân bổ ngân sách chuyển nhượng / quỹ lương.");
    this.render();
  });

  FC.App = App;
})();
