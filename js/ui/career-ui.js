/* Giao diện cho hệ thống sự nghiệp mở rộng: Tuyển trạch, Ban lãnh đạo, Đàm phán hợp đồng, Kế hoạch phát triển */
(function () {
  const FC = window.FC;
  const U = FC.util;
  const PL = FC.players;
  const G = FC.Game;
  const TR = FC.transfers;
  const CAR = FC.career;
  const App = FC.App;
  const esc = U.esc;
  const h = App.h;

  // ===== Tiềm năng & chỉ số theo mức hiểu biết =====
  h.pot = function (p) { return G.s ? CAR.potLabel(G.s, p) : String(p.pot); };
  h.sharp = function (p) {
    const v = Math.round(CAR.sharp(p));
    const col = v >= 75 ? "var(--accent)" : v >= 50 ? "var(--gold)" : "var(--red)";
    return `<span title="Độ nhạy bóng" style="color:${col};font-weight:700">${v}</span>`;
  };
  const origCard = App.playerCard;
  App.playerCard = function (p) {
    const html = origCard.call(this, p);
    if (!G.s || CAR.attrsKnown(G.s, p)) return html;
    return html.replace(/<div class="at">[\s\S]*?<\/div>\s*<\/div>\s*$/, (m) => m.replace(/<b>\d+<\/b>/g, "<b>??</b>"));
  };

  // Bổ sung thông tin vào hồ sơ cầu thủ
  const origModal = App.playerModal;
  App.playerModal = function (pid) {
    origModal.call(this, pid);
    const s = G.s, p = s.players[pid];
    if (!p) return;
    const m = document.getElementById("modals").lastElementChild;
    const kv = m && m.querySelector(".kv");
    if (!kv) return;
    const mine = p.clubId === s.userClub;
    const k = CAR.knowledge(s, p);
    let extra = `<span class="k">Độ nhạy bóng</span><span class="v">${h.sharp(p)}/100</span>`;
    if (p.alt && p.alt.length) extra += `<span class="k">Vị trí phụ</span><span class="v">${p.alt.map((x) => PL.POS_VI[x]).join(", ")}</span>`;
    if (!mine) extra += `<span class="k">Mức hiểu biết</span><span class="v">${Math.round(k)}%${k < 50 ? ' <span class="tiny muted">(cử tuyển trạch viên hoặc theo dõi để rõ hơn)</span>' : ""}</span>`;
    if (mine && p.role) extra += `<span class="k">Vai trò đã hứa</span><span class="v">${CAR.ROLES[p.role].name}${p.wantsOut ? ' <span class="tag red">Đòi ra đi</span>' : p.roleWarn ? ' <span class="tag">Không hài lòng</span>' : ""}</span>`;
    if (mine && p.dev) {
      const f = p.pos === "GK" ? { bal: "Cân bằng", ref: "Phản xạ", dist: "Phát bóng", pos: "Chọn vị trí" }[p.dev.focus] : CAR.FOCUS[p.dev.focus].name;
      extra += `<span class="k">Kế hoạch phát triển</span><span class="v">${f}${p.dev.pos ? ` · học ${PL.POS_VI[p.dev.pos]} ${Math.round((p.dev.posProg || 0) * 100)}%` : ""}</span>`;
    }
    kv.insertAdjacentHTML("beforeend", extra);
    const foot = m.querySelector(".modal-f");
    if (mine && !p.loan && foot) foot.insertAdjacentHTML("afterbegin", `<button class="btn" data-act="devPlan" data-id="${pid}">📈 Kế hoạch phát triển</button>`);
  };

  // ===== KẾ HOẠCH PHÁT TRIỂN =====
  App.on("devPlan", function (d) {
    const s = G.s, p = s.players[d.id];
    const dev = p.dev || { focus: "bal", pos: null, posProg: 0 };
    const focusOpts = p.pos === "GK" ? Object.entries({ bal: "Cân bằng", ref: "Phản xạ & bay người", dist: "Phát bóng & chọn vị trí", pos: "Bắt bóng & chọn vị trí" }) : Object.entries(CAR.FOCUS).map(([k, f]) => [k, f.name]);
    const targets = CAR.retrainTargets(p);
    const m = this.modal(`Kế hoạch phát triển: ${esc(p.name)}`, `
      <p class="small muted">Trọng tâm giúp một nhóm chỉ số tăng dần mỗi tuần (đổi lại chỉ số đối lập có thể giảm nhẹ). Cầu thủ càng trẻ tiến bộ càng nhanh; trợ lý HLV giỏi giúp tăng tốc.</p>
      <label class="col small">Trọng tâm chỉ số<select id="dp-f">${focusOpts.map(([k, n]) => `<option value="${k}" ${dev.focus === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      ${targets.length ? `<label class="col small" style="margin-top:10px">Học vị trí mới (hiện tại: ${PL.POS_VI[p.pos]})<select id="dp-p"><option value="">— Giữ vị trí —</option>${targets.map((x) => `<option value="${x}" ${dev.pos === x ? "selected" : ""}>${PL.POS_VI[x]} (${x})</option>`).join("")}</select></label>
        ${dev.pos ? `<div class="small" style="margin-top:6px">Tiến độ học ${PL.POS_VI[dev.pos]}: ${h.bar((dev.posProg || 0) * 100)}</div>` : ""}
        <p class="tiny muted">Khi hoàn thành, vị trí cũ trở thành vị trí phụ và cầu thủ vẫn chơi tốt ở đó. Đổi vị trí khác sẽ bắt đầu lại từ đầu.</p>` : `<p class="tiny muted">Thủ môn không thể học vị trí khác.</p>`}`,
      { size: "narrow", footer: `<button class="btn" data-close>Huỷ</button><button class="btn primary" id="dp-go">Lưu kế hoạch</button>` });
    m.querySelector("#dp-go").onclick = () => {
      const sel = m.querySelector("#dp-p");
      const r = CAR.setDevPlan(G, p.id, { focus: m.querySelector("#dp-f").value, pos: sel ? sel.value || null : null });
      this.toast(esc(r.msg));
      this.closeAllModals();
      this.render();
    };
  });

  // Thêm bảng phát triển cá nhân vào màn hình Tập luyện
  const origTraining = App.screens.training;
  App.screens.training = function () {
    const s = G.s, u = G.user;
    const squad = G.squad(u.id).concat(G.reserves(u.id)).sort((a, b) => PL.POS_ORDER[a.pos] - PL.POS_ORDER[b.pos]);
    return origTraining.call(this) + `<div class="card" style="margin-top:14px"><h3>🧭 Phát triển cá nhân & độ nhạy bóng</h3>
      <p class="tiny muted">Độ nhạy bóng tăng khi được ra sân, giảm dần khi ngồi ngoài (ảnh hưởng tới sức mạnh trong trận). Bấm "Kế hoạch" để đặt trọng tâm chỉ số hoặc cho cầu thủ học vị trí mới.</p>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Cầu thủ</th><th>VT</th><th class="num">Nhạy bóng</th><th>Trọng tâm</th><th>Học vị trí</th><th></th></tr></thead><tbody>
      ${squad.map((p) => {
        const f = p.dev ? (p.pos === "GK" ? { bal: "Cân bằng", ref: "Phản xạ", dist: "Phát bóng", pos: "Chọn vị trí" }[p.dev.focus] : CAR.FOCUS[p.dev.focus].name) : '<span class="muted">—</span>';
        const rt = p.dev && p.dev.pos ? `${h.pos(p.dev.pos)} <span style="display:inline-block;width:70px;vertical-align:middle">${h.bar((p.dev.posProg || 0) * 100)}</span>` : p.alt && p.alt.length ? `<span class="tiny muted">Phụ: ${p.alt.join(", ")}</span>` : '<span class="muted">—</span>';
        return `<tr><td class="click" data-act="player" data-id="${p.id}"><b>${esc(p.name)}</b></td><td>${h.pos(p.pos)}</td><td class="num">${h.sharp(p)}</td><td class="small">${f}</td><td class="small">${rt}</td><td class="right"><button class="btn sm" data-act="devPlan" data-id="${p.id}">Kế hoạch</button></td></tr>`;
      }).join("")}</tbody></table></div></div>`;
  };

  // ===== TUYỂN TRẠCH =====
  App.screens.scouting = function () {
    const s = G.s;
    CAR.ensure(s);
    const sc = s.scouting;
    const max = CAR.maxScouts(G);
    const market = CAR.scoutMarket(G);
    const stars = (r) => "★".repeat(Math.max(1, Math.round(r / 4))) + '<span class="muted">' + "★".repeat(5 - Math.max(1, Math.round(r / 4))) + "</span>";
    const scoutRow = (x) => `<div class="list-item" style="align-items:flex-start">
        <div class="grow"><b>${esc(x.name)}</b> ${FC.flag(x.nat)} <span class="small" style="color:var(--gold)">${stars(x.rating)}</span> <span class="tiny muted">${x.rating}/20 · ${U.wage(x.wage)} · đã tìm ${x.found} cầu thủ</span>
        <div class="small" style="margin-top:4px">${x.job ? `🧳 Đang ở <b>${esc(CAR.regionName(x.job.region))}</b> · ${CAR.SCOUT_POS[x.job.pos]} · ${CAR.SCOUT_AGE[x.job.age]} · còn ${x.job.left} tuần` : '<span class="muted">Đang rảnh</span>'}</div></div>
        <div class="row">${x.job ? `<button class="btn sm" data-act="scoutRecall" data-id="${x.id}">Gọi về</button>` : `<button class="btn sm primary" data-act="scoutAssign" data-id="${x.id}">Giao nhiệm vụ</button>`}<button class="btn sm danger" data-act="scoutFire" data-id="${x.id}">Sa thải</button></div></div>`;
    const reports = sc.reports.filter((r) => s.players[r.pid]);
    const gradeCol = { "A+": "var(--gold)", A: "var(--accent)", B: "var(--accent2)", C: "var(--muted)", D: "var(--red)" };
    return `<h2 class="title">Mạng lưới tuyển trạch</h2>
      <p class="small muted">Tiềm năng và chỉ số chi tiết của cầu thủ ngoài CLB chỉ được ước lượng. Cử tuyển trạch viên tới một khu vực để phát hiện tài năng; tuyển trạch viên càng giỏi càng tìm được người hay và đánh giá càng chính xác. Cầu thủ trong danh sách theo dõi cũng được cập nhật thông tin mỗi tuần.</p>
      <div class="grid g2">
        <div class="card"><h3>🧑‍💼 Tuyển trạch viên (${sc.scouts.length}/${max})</h3><div class="col">${sc.scouts.map(scoutRow).join("") || '<div class="empty">Chưa có tuyển trạch viên.</div>'}</div></div>
        <div class="card"><h3>📋 Thị trường tuyển trạch viên</h3><p class="tiny muted">Danh sách làm mới mỗi tháng. Phí ký: ${U.money(0.05)} mỗi điểm năng lực.</p><div class="col">${market.map((x) => `<div class="list-item"><div class="grow"><b>${esc(x.name)}</b> ${FC.flag(x.nat)} <span class="small" style="color:var(--gold)">${stars(x.rating)}</span><div class="tiny muted">${x.rating}/20 · ${U.wage(x.wage)}</div></div><button class="btn sm" data-act="scoutHire" data-id="${x.id}" ${sc.scouts.length >= max ? "disabled" : ""}>Thuê</button></div>`).join("")}</div></div>
      </div>
      <div class="card" style="margin-top:14px"><h3>📑 Báo cáo tuyển trạch (${reports.length})</h3>
        ${reports.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Hạng</th><th>Cầu thủ</th><th>VT</th><th class="num">Tuổi</th><th class="num">OVR</th><th class="num">Tiềm năng</th><th>CLB</th><th>Nhận xét</th><th>Ngày</th></tr></thead><tbody>
        ${reports.map((r) => { const p = s.players[r.pid]; return `<tr class="click" data-act="player" data-id="${p.id}"><td><b style="color:${gradeCol[r.grade]}">${r.grade}</b></td><td>${h.flag(p.nat)} <b>${esc(p.name)}</b></td><td>${h.pos(p.pos)}</td><td class="num">${p.age}</td><td class="num">${h.ovr(p.ovr)}</td><td class="num">${h.pot(p)}</td><td>${h.club(p.clubId, 18, true)}</td><td class="small muted">${esc(r.note)}<br><span class="tiny">— ${esc(r.scout)}</span></td><td class="tiny muted">${U.fmtDate(r.date)}</td></tr>`; }).join("")}
        </tbody></table></div>` : '<div class="empty">Chưa có báo cáo. Hãy giao nhiệm vụ cho tuyển trạch viên.</div>'}</div>`;
  };
  App.on("scoutHire", function (d) { const r = CAR.hireScout(G, d.id); this.toast(esc(r.msg), !r.ok); this.render(); });
  App.on("scoutFire", function (d) { this.confirm("Sa thải tuyển trạch viên", "Chấm dứt hợp đồng với tuyển trạch viên này?", "Sa thải", () => { CAR.fireScout(G, d.id); this.render(); }, true); });
  App.on("scoutRecall", function (d) { const r = CAR.assignScout(G, d.id, null); this.toast(esc(r.msg)); this.render(); });
  App.on("scoutAssign", function (d) {
    const conts = Object.entries(FC.CONTINENT_NAMES).map(([k, n]) => `<option value="${k}">${n} (toàn châu lục)</option>`).join("");
    const countries = FC.COUNTRY_ORDER.map((c) => `<option value="${c}">${FC.flag(c)} ${esc(FC.natName(c))}</option>`).join("");
    const m = this.modal("Giao nhiệm vụ tuyển trạch", `<div class="col small">
      <label class="col">Khu vực<select id="sa-r"><optgroup label="Châu lục">${conts}</optgroup><optgroup label="Quốc gia">${countries}</optgroup></select></label>
      <label class="col">Vị trí<select id="sa-p">${Object.entries(CAR.SCOUT_POS).map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label>
      <label class="col">Độ tuổi<select id="sa-a">${Object.entries(CAR.SCOUT_AGE).map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label>
      <label class="col">Thời gian<select id="sa-w"><option value="4">4 tuần</option><option value="8" selected>8 tuần</option><option value="12">12 tuần</option></select></label>
      <p class="tiny muted">Khu vực hẹp (một quốc gia) cho báo cáo sát hơn; cả châu lục cho nhiều lựa chọn hơn nhưng khó tìm "viên ngọc".</p></div>`,
      { size: "narrow", footer: `<button class="btn" data-close>Huỷ</button><button class="btn primary" id="sa-go">Lên đường</button>` });
    m.querySelector("#sa-go").onclick = () => {
      const r = CAR.assignScout(G, d.id, { region: m.querySelector("#sa-r").value, pos: m.querySelector("#sa-p").value, age: m.querySelector("#sa-a").value, weeks: +m.querySelector("#sa-w").value });
      this.toast(esc(r.msg), !r.ok);
      this.closeAllModals();
      this.render();
    };
  });

  // ===== BAN LÃNH ĐẠO =====
  App.screens.board = function () {
    const s = G.s;
    CAR.ensure(s);
    const e = CAR.evaluate(G);
    const o = s.board.obj;
    const conf = Math.round(s.board.confidence);
    const card = (k) => {
      const c = CAR.CAT[k], ob = o.cats[k], v = Math.round(e[k]);
      let detail = "";
      if (k === "results") detail = `Hiện tại: hạng ${e.pos || "—"}`;
      if (k === "finance") detail = `Số dư hiện tại: ${U.money(G.user.money)} · Quỹ lương: ${U.wage(G.wageBill(G.user.id))} / ${U.wage(G.user.wageBudget)}`;
      if (k === "youth") detail = `Đã thi đấu: ${e.youthMins} / ${ob.mins} phút`;
      if (k === "brand") detail = `Tâm trạng CĐV hiện tại: ${Math.round(s.fans)}/100`;
      if (k === "style") detail = `Hiện tại: ${ob.style.k === "poss" ? Math.round(e.styleVal) + "%" : e.styleVal.toFixed(2) + " bàn/trận"}`;
      const impCol = ob.imp >= 5 ? "var(--red)" : ob.imp >= 4 ? "var(--orange)" : ob.imp >= 3 ? "var(--gold)" : "var(--muted)";
      return `<div class="card"><div class="row between"><h3 style="margin:0">${c.icon} ${c.name}</h3><span class="tag" style="color:${impCol}">${CAR.IMP[ob.imp]}</span></div>
        <div style="margin:8px 0" class="small">${esc(ob.text)}</div>
        <div class="row" style="gap:10px"><div class="grow">${h.bar(v)}</div><b style="font-size:20px;width:28px;text-align:center">${CAR.grade(v)}</b></div>
        <div class="tiny muted" style="margin-top:6px">${detail}</div></div>`;
    };
    return `<h2 class="title">Ban lãnh đạo</h2>
      <div class="grid g3">
        <div class="card center"><div class="tiny muted">ĐỘ TÍN NHIỆM</div><div class="stat-big" style="color:${conf >= 60 ? "var(--accent)" : conf >= 30 ? "var(--gold)" : "var(--red)"}">${conf}%</div>${h.bar(conf)}</div>
        <div class="card center"><div class="tiny muted">ĐÁNH GIÁ TỔNG THỂ</div><div class="stat-big">${CAR.grade(e.overall)}</div><div class="small muted">${e.overall}/100</div></div>
        <div class="card"><div class="tiny muted">ẢNH HƯỞNG</div><div class="small">Tổng ≥ 75 cuối mùa: <b style="color:var(--accent)">+20% ngân sách</b> chuyển nhượng mùa sau. Dưới 40: <b style="color:var(--red)">-20%</b>. Nhóm "Sống còn"/"Rất quan trọng" bị điểm F sẽ làm giảm tín nhiệm mỗi tháng.</div></div>
      </div>
      <div class="grid g2" style="margin-top:14px">${Object.keys(CAR.CAT).map(card).join("")}</div>`;
  };

  // ===== ĐÀM PHÁN HỢP ĐỒNG =====
  // opts: { renewal, fee, onAccept(terms) }
  App.contractNego = function (pid, opts = {}) {
    const s = G.s, p = s.players[pid];
    const renewal = !!opts.renewal;
    const until = CAR.blocked(G, pid, renewal);
    if (until) return this.toast(`Người đại diện của ${esc(p.name)} từ chối gặp tới ${U.fmtDate(until)}.`, true);
    const ctx = CAR.negoContext(G, pid, renewal);
    let t = { wage: ctx.wage, years: Math.min(ctx.maxYears, renewal ? 3 : 4), role: ctx.role, bonus: ctx.bonus, agent: ctx.agent, clause: ctx.wantsClause ? Math.round(ctx.value * 3) : 0 };
    let last = null;
    const m = this.modal(`${renewal ? "Gia hạn" : "Đàm phán hợp đồng"}: ${esc(p.name)}`, `<div id="cn"></div>`, { size: "" });
    const box = m.querySelector("#cn");
    const u = G.user;
    const draw = (msg, kind) => {
      const roles = Object.entries(CAR.ROLES).filter(([k]) => k !== "prospect" || p.age <= 21);
      const evalHtml = last && last.eval ? `<div class="card" style="box-shadow:none;margin-top:10px"><div class="tiny muted" style="margin-bottom:6px">PHẢN HỒI CỦA NGƯỜI ĐẠI DIỆN</div>${last.eval.lines.map(([n, v, note]) => `<div class="row between small"><span>${n}</span><span class="muted">${esc(note)}</span><b style="width:36px;text-align:right;color:${v >= 0 ? "var(--accent)" : "var(--red)"}">${v > 0 ? "+" : ""}${Math.round(v)}</b></div>`).join("")}</div>` : "";
      const room = u.wageBudget - G.wageBill(u.id) + (renewal ? p.wage : 0);
      box.innerHTML = `<div class="row" style="margin-bottom:10px">${FC.crest(p.clubId ? s.clubs[p.clubId] : u, 32)}<div><b>${esc(p.name)}</b> · ${p.pos} · ${p.ovr} · ${p.age} tuổi<div class="tiny muted">Tính cách: ${PL.PERSONALITIES[p.pers] || "—"} · Người đại diện còn kiên nhẫn: ${"●".repeat(Math.max(0, ctx.st.patience))}${"○".repeat(Math.max(0, 4 - ctx.st.patience))}</div></div></div>
        ${opts.fee != null && !renewal ? `<div class="small muted">Phí chuyển nhượng đã thống nhất: <b style="color:var(--text)">${U.money(opts.fee)}</b></div>` : ""}
        <div class="kv small" style="margin:8px 0"><span class="k">Yêu cầu lương</span><span class="v" style="color:var(--gold)">${U.wage(ctx.wage)}</span><span class="k">Vai trò mong muốn</span><span class="v">${CAR.ROLES[ctx.role].name}</span><span class="k">Thưởng ký HĐ mong muốn</span><span class="v">${U.money(ctx.bonus)}</span><span class="k">Phí người đại diện</span><span class="v">${U.money(ctx.agent)}</span><span class="k">Quỹ lương còn trống</span><span class="v">${U.wage(Math.max(0, room))}</span><span class="k">Ngân sách chuyển nhượng</span><span class="v">${U.money(u.transferBudget)}</span></div>
        <div class="grid g2" style="gap:10px">
          <label class="col small">Lương (nghìn €/tuần)<input type="number" id="cn-w" min="1" value="${t.wage}"></label>
          <label class="col small">Thời hạn (năm)<select id="cn-y">${[1, 2, 3, 4, 5].filter((y) => y <= ctx.maxYears).map((y) => `<option ${y === t.years ? "selected" : ""}>${y}</option>`).join("")}</select></label>
          <label class="col small">Vai trò hứa hẹn<select id="cn-r">${roles.map(([k, r]) => `<option value="${k}" ${t.role === k ? "selected" : ""}>${r.name} – ${r.desc}</option>`).join("")}</select></label>
          <label class="col small">Thưởng ký hợp đồng (triệu €)<input type="number" id="cn-b" min="0" step="0.1" value="${t.bonus}"></label>
          <label class="col small">Phí người đại diện (triệu €)<input type="number" id="cn-a" min="0" step="0.1" value="${t.agent}"></label>
          <label class="col small">Điều khoản giải phóng (triệu €, 0 = không)<input type="number" id="cn-c" min="0" step="1" value="${t.clause}"></label>
        </div>
        <p class="tiny muted">Hứa vai trò cao giúp thuyết phục cầu thủ, nhưng nếu không cho ra sân đủ, cầu thủ sẽ mất tinh thần và có thể đòi ra đi. Thưởng & phí người đại diện trừ vào ngân sách chuyển nhượng.</p>
        ${msg ? `<div class="small" style="margin-top:8px;color:${kind === "ok" ? "var(--accent)" : kind === "bad" ? "var(--red)" : "var(--gold)"}">${msg}</div>` : ""}
        ${evalHtml}
        <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-close>Đóng</button>${last && last.counter ? `<button class="btn" id="cn-ctr">Nhận đề nghị ngược lại</button>` : ""}<button class="btn primary" id="cn-go">Gửi đề nghị</button></div>`;
      const read = () => ({ wage: +box.querySelector("#cn-w").value, years: +box.querySelector("#cn-y").value, role: box.querySelector("#cn-r").value, bonus: +box.querySelector("#cn-b").value, agent: +box.querySelector("#cn-a").value, clause: +box.querySelector("#cn-c").value });
      box.querySelector("#cn-go").onclick = () => submit(read());
      const ctr = box.querySelector("#cn-ctr");
      if (ctr) ctr.onclick = () => { t = Object.assign({}, last.counter); last = null; draw("Đã điền đề nghị của người đại diện. Bấm \"Gửi đề nghị\" để chốt.", "warn"); };
    };
    const submit = (terms) => {
      t = terms;
      if (!renewal && opts.fee != null && opts.fee + terms.bonus + terms.agent > u.transferBudget + 0.001) return draw(`Không đủ ngân sách cho phí chuyển nhượng + thưởng + phí người đại diện (${U.money(opts.fee + terms.bonus + terms.agent)}).`, "bad");
      const r = CAR.propose(G, pid, Object.assign({}, terms), renewal);
      last = r;
      if (r.status === "accept") {
        if (opts.onAccept) opts.onAccept(terms, m);
        return;
      }
      if (r.status === "walk") { box.innerHTML = `<div class="small" style="color:var(--red)">${esc(r.msg)}</div><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn primary" data-close>Đóng</button></div>`; return; }
      draw(esc(r.msg), r.status === "error" || r.status === "reject" ? "bad" : "warn");
    };
    draw();
    return m;
  };

  // Gia hạn hợp đồng dùng hệ thống đàm phán mới
  App.on("renew", function (d) {
    const p = G.s.players[d.id];
    this.closeAllModals();
    this.contractNego(p.id, {
      renewal: true,
      onAccept: (t, m) => {
        CAR.applyTerms(G, p.id, t);
        p.morale = U.clamp(p.morale + 8, 0, 100);
        p.wantsOut = false;
        m.querySelector("#cn").innerHTML = `<div class="small" style="color:var(--accent)">✅ ${esc(p.name)} gia hạn ${t.years} năm, lương ${U.wage(t.wage)}, vai trò ${CAR.ROLES[t.role].name}.</div><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn primary" data-close>Đóng</button></div>`;
        G.save(App.slot);
        App.render();
      },
    });
  });

  // Hỏi mua: thương lượng phí với CLB, sau đó đàm phán hợp đồng với cầu thủ
  App.on("bid", function (d) {
    const s = G.s, p = s.players[d.id], u = G.user;
    if (!p.clubId) return startContract(p, 0);
    const est = TR.askingPrice(s, p);
    const acc = Math.max(0.03, 0.3 - G.staffRating("scout") * 0.014);
    const lo = Math.round(est * (1 - acc) * 10) / 10, hi = Math.round(est * (1 + acc) * 10) / 10;
    this.closeAllModals();
    const m = this.modal(`Hỏi mua: ${esc(p.name)}`, `<div id="ng"></div>`, { size: "narrow" });
    const box = m.querySelector("#ng");
    let counter = null;
    const draw = (msg, ok) => {
      box.innerHTML = `<div class="row" style="margin-bottom:12px">${FC.crest(s.clubs[p.clubId], 36)}<div><b>${esc(p.name)}</b> · ${p.pos} · ${p.ovr} · TN ${h.pot(p)}<div class="tiny muted">${esc(s.clubs[p.clubId].name)} · HĐ còn ${p.contract} năm</div></div></div>
        <div class="kv small"><span class="k">Giá trị thị trường</span><span class="v">${U.money(p.value)}</span><span class="k">Tuyển trạch viên ước tính</span><span class="v">${U.money(lo)} – ${U.money(hi)}</span><span class="k">Ngân sách của bạn</span><span class="v">${U.money(u.transferBudget)}</span>${p.clause ? `<span class="k">Điều khoản giải phóng</span><span class="v" style="color:var(--gold)">${U.money(p.clause)}</span>` : ""}</div>
        <label class="col small" style="margin-top:12px">Mức phí đề nghị (triệu €)<input type="number" id="ng-fee" step="0.5" min="0" value="${counter || Math.round(p.value * 10) / 10}"></label>
        ${msg ? `<div class="small" style="margin:10px 0;color:${ok ? "var(--accent)" : ok === false ? "var(--red)" : "var(--gold)"}">${msg}</div>` : ""}
        <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-close>Huỷ</button>${counter ? `<button class="btn gold" id="ng-acc">Chấp nhận ${U.money(counter)}</button>` : ""}<button class="btn primary" id="ng-go">Gửi đề nghị</button></div>`;
      box.querySelector("#ng-go").onclick = () => submit(+box.querySelector("#ng-fee").value);
      if (counter) box.querySelector("#ng-acc").onclick = () => submit(counter);
    };
    const submit = (fee) => {
      const r = TR.bid(s, p.id, fee);
      if (r.status === "accept") { this.closeModal(m); this.toast(esc(r.msg)); return startContract(p, r.price); }
      counter = r.status === "counter" ? r.price : null;
      draw(esc(r.msg), r.status === "counter" ? undefined : false);
    };
    draw();
  });
  function startContract(p, fee) {
    App.closeAllModals();
    App.contractNego(p.id, {
      fee,
      onAccept: (t, m) => {
        const done = G.signPlayer(p.id, fee, t.wage, t.years, t);
        m.querySelector("#cn").innerHTML = `<div class="small" style="color:${done.ok ? "var(--accent)" : "var(--red)"}">${done.ok ? "✅ " : ""}${esc(done.msg)}</div><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn primary" data-close>Đóng</button></div>`;
        if (done.ok) { G.save(App.slot); App.render(); }
      },
    });
  }
})();
