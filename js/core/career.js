/* Hệ thống sự nghiệp mở rộng của Pitch Boss 27:
 *  1) Mạng lưới tuyển trạch: tuyển trạch viên đi các khu vực, tiềm năng & chỉ số chi tiết bị ẩn cho tới khi được theo dõi.
 *  2) Phát triển cầu thủ: kế hoạch tập trung chỉ số, học vị trí mới, độ nhạy bóng, tiềm năng thay đổi theo phong độ.
 *  3) Đàm phán hợp đồng: người đại diện, phí môi giới, thưởng ký hợp đồng, điều khoản giải phóng, vai trò & lời hứa ra sân.
 *  4) Mục tiêu ban lãnh đạo nhiều nhóm: thành tích, tài chính, phát triển trẻ, thương hiệu, lối chơi.
 */
(function () {
  const FC = (window.FC = window.FC || {});
  const U = FC.util;

  // ================= Khởi tạo / tương thích bản lưu cũ =================
  function ensure(s) {
    if (!s.scouting) {
      s.scouting = { scouts: [], known: {}, reports: [], market: [] };
      for (let i = 0; i < 2; i++) s.scouting.scouts.push(genScout(s, U.randInt(6, 11)));
    }
    if (s.userMatches == null) s.userMatches = 0;
    if (!s.nego) s.nego = {};
    if (!s.board.obj) setObjectives(FC.Game, true);
    return s;
  }

  // ================= 1) TUYỂN TRẠCH =================
  const SCOUT_POS = { any: "Mọi vị trí", GK: "Thủ môn", DEF: "Hậu vệ", MID: "Tiền vệ", ATT: "Tấn công" };
  const SCOUT_AGE = { any: "Mọi lứa tuổi", u21: "U21 (tài năng trẻ)", u24: "U24", exp: "Từ 27 tuổi (kinh nghiệm)" };
  const POS_GROUP = { GK: "GK", CB: "DEF", LB: "DEF", RB: "DEF", CDM: "MID", CM: "MID", CAM: "MID", LM: "MID", RM: "MID", LW: "ATT", RW: "ATT", ST: "ATT" };

  function genScout(s, rating) {
    const nat = U.pick(Object.keys(FC.NAMES));
    return { id: U.uid("sc"), name: FC.Game.genName(nat), nat: nat === "ARA" ? "QAT" : nat, rating, wage: Math.round(2 + rating * 0.7), job: null, found: 0 };
  }
  function maxScouts(G) { return 2 + Math.floor(G.staffRating("scout") / 6); }

  function scoutMarket(G) {
    const s = G.s;
    if (!s.scouting.market.length || s.scouting.marketDate !== s.date.slice(0, 7)) {
      s.scouting.market = [0, 1, 2, 3].map(() => genScout(s, U.randInt(5, 18)));
      s.scouting.marketDate = s.date.slice(0, 7);
    }
    return s.scouting.market;
  }
  function hireScout(G, id) {
    const sc = G.s.scouting;
    if (sc.scouts.length >= maxScouts(G)) return { ok: false, msg: `Đã đủ ${maxScouts(G)} tuyển trạch viên (nâng cấp trưởng bộ phận tuyển trạch để có thêm suất).` };
    const x = sc.market.find((m) => m.id === id);
    if (!x) return { ok: false, msg: "Không tìm thấy." };
    const fee = x.rating * 0.05;
    if (G.user.money < fee) return { ok: false, msg: "Không đủ tiền." };
    G.user.money -= fee;
    sc.market = sc.market.filter((m) => m.id !== id);
    sc.scouts.push(x);
    return { ok: true, msg: `Đã thuê ${x.name} (năng lực ${x.rating}/20).` };
  }
  function fireScout(G, id) {
    const sc = G.s.scouting;
    sc.scouts = sc.scouts.filter((x) => x.id !== id);
    return { ok: true, msg: "Đã chấm dứt hợp đồng tuyển trạch viên." };
  }
  function assignScout(G, id, job) {
    const x = G.s.scouting.scouts.find((m) => m.id === id);
    if (!x) return { ok: false, msg: "Không tìm thấy." };
    x.job = job ? { region: job.region, pos: job.pos || "any", age: job.age || "any", weeks: job.weeks || 8, left: job.weeks || 8, prog: 0 } : null;
    return { ok: true, msg: job ? `${x.name} lên đường tới ${regionName(job.region)}.` : `${x.name} đã được gọi về.` };
  }
  function regionName(r) {
    if (FC.CONTINENT_NAMES[r]) return FC.CONTINENT_NAMES[r].replace(/^\S+\s/, "");
    if (FC.LEAGUES[r]) return FC.LEAGUES[r].name;
    return FC.natName(r);
  }
  function regionOf(s, p) {
    const c = p.clubId ? s.clubs[p.clubId] : null;
    return c ? c.country : p.nat;
  }
  function inRegion(s, p, region) {
    const ct = regionOf(s, p);
    if (FC.CONTINENT_NAMES[region]) return FC.continentOf(ct) === region;
    if (FC.LEAGUES[region]) return p.clubId && s.clubs[p.clubId].league === region;
    return ct === region;
  }
  function matchesJob(p, job) {
    if (job.pos !== "any" && POS_GROUP[p.pos] !== job.pos) return false;
    if (job.age === "u21" && p.age > 21) return false;
    if (job.age === "u24" && p.age > 24) return false;
    if (job.age === "exp" && p.age < 27) return false;
    return true;
  }

  // Mức hiểu biết (0-100) về một cầu thủ
  function knowledge(s, p) {
    if (!p) return 0;
    if (p.clubId === s.userClub || (p.loan && p.loan.from === s.userClub) || p.academy) return 100;
    const k = (s.scouting && s.scouting.known[p.id]) || 0;
    const base = p.clubId && s.clubs[p.clubId] && s.clubs[p.clubId].league === s.clubs[s.userClub].league ? 35 : p.ovr >= 84 ? 45 : 12;
    return Math.max(k, base);
  }
  function learn(s, pid, v, cap = 100) {
    const k = s.scouting.known;
    k[pid] = Math.min(cap, Math.max(k[pid] || 0, 0) + v);
  }
  // Tiềm năng hiển thị theo mức hiểu biết (khoảng giá trị, có thể lệch)
  function potRange(s, p) {
    const k = knowledge(s, p);
    if (k >= 90) return { lo: p.pot, hi: p.pot, exact: true };
    const spread = Math.max(1, Math.round((100 - k) / 9));
    const err = Math.round(((U.hashStr(p.id + "pe") % 1000) / 1000 - 0.5) * spread * ((100 - k) / 100) * 1.6);
    const c = p.pot + err;
    return { lo: Math.max(p.ovr, c - spread), hi: Math.min(99, c + spread), exact: false };
  }
  function potLabel(s, p) {
    const r = potRange(s, p);
    return r.exact ? String(p.pot) : `${r.lo}–${r.hi}`;
  }
  function attrsKnown(s, p) { return knowledge(s, p) >= 50; }

  function weeklyScouting(G) {
    const s = G.s, sc = s.scouting;
    // Lương tuyển trạch viên
    const w = sc.scouts.reduce((a, x) => a + x.wage, 0) / 1000;
    G.user.money -= w;
    s.finance.season.expense.staff += w;
    // Danh sách theo dõi được cập nhật thêm thông tin
    for (const pid of s.shortlist) learn(s, pid, 4 + G.staffRating("scout") * 0.4);
    const all = Object.values(s.players);
    for (const x of sc.scouts) {
      const job = x.job;
      if (!job) continue;
      job.prog += 0.45 + x.rating / 28;
      job.left--;
      while (job.prog >= 1) {
        job.prog -= 1;
        // Lấy mẫu ngẫu nhiên trong khu vực rồi chọn người hứa hẹn nhất theo "mắt nhìn" của tuyển trạch viên
        const pool = [];
        for (let t = 0; t < 2500 && pool.length < 80; t++) {
          const p = all[(Math.random() * all.length) | 0];
          if (!p || p.clubId === s.userClub || p.academy || p.age > 35) continue;
          if (!inRegion(s, p, job.region) || !matchesJob(p, job)) continue;
          if (sc.reports.some((r) => r.pid === p.id)) continue;
          pool.push(p);
        }
        if (!pool.length) continue;
        const noise = (20 - x.rating) * 0.6;
        pool.sort((a, b) => (b.pot + b.ovr * 0.3 + U.rand(-noise, noise)) - (a.pot + a.ovr * 0.3 + U.rand(-noise, noise)));
        const n = x.rating >= 14 ? 2 : 1;
        for (const p of pool.slice(0, n)) {
          learn(s, p.id, 45 + x.rating * 2.5);
          const r = potRange(s, p);
          const grade = r.hi >= 88 ? "A+" : r.hi >= 83 ? "A" : r.hi >= 78 ? "B" : r.hi >= 72 ? "C" : "D";
          sc.reports.unshift({ pid: p.id, by: x.id, scout: x.name, date: s.date, region: job.region, grade, note: reportNote(p, grade) });
          x.found++;
        }
        if (sc.reports.length > 80) sc.reports.length = 80;
      }
      if (job.left <= 0) {
        G.mail("Bộ phận tuyển trạch", `${x.name} hoàn thành chuyến công tác`, `${x.name} đã trở về từ ${regionName(job.region)}. Xem các báo cáo trong mục <b>Tuyển trạch</b>.`, "staff");
        x.job = null;
      }
    }
  }
  function reportNote(p, grade) {
    const young = p.age <= 21;
    if (grade === "A+") return young ? "Tài năng hiếm có, có thể trở thành ngôi sao thế giới." : "Đẳng cấp hàng đầu, sẽ nâng tầm đội bóng ngay lập tức.";
    if (grade === "A") return young ? "Rất triển vọng, đáng đầu tư sớm trước khi giá tăng." : "Cầu thủ chất lượng cao, phù hợp với tham vọng của CLB.";
    if (grade === "B") return young ? "Có tố chất, cần thời gian và phút thi đấu." : "Lựa chọn tốt để bổ sung chiều sâu đội hình.";
    if (grade === "C") return "Cầu thủ ổn định, giá hợp lý.";
    return "Chưa đủ chất lượng cho đội một hiện tại.";
  }

  // ================= 2) PHÁT TRIỂN CẦU THỦ =================
  const FOCUS = {
    bal: { name: "Cân bằng", up: [], down: [] },
    att: { name: "Dứt điểm & rê bóng", up: [1, 3], down: [4] },
    def: { name: "Phòng ngự & thể chất", up: [4, 5], down: [1] },
    phy: { name: "Tốc độ & thể lực", up: [0, 5], down: [2] },
    tech: { name: "Chuyền & kỹ thuật", up: [2, 3], down: [5] },
  };
  const GK_FOCUS = { bal: [], ref: [0, 3], dist: [2, 5], pos: [1, 5] };

  function retrainTargets(p) {
    if (p.pos === "GK") return [];
    const PL = FC.players;
    return PL.POS.filter((x) => x !== "GK" && x !== p.pos && PL.familiarity(p.pos, x) >= 0.66);
  }
  function setDevPlan(G, pid, plan) {
    const p = G.s.players[pid];
    if (!p) return { ok: false, msg: "?" };
    const old = p.dev || {};
    p.dev = { focus: plan.focus || old.focus || "bal", pos: plan.pos !== undefined ? plan.pos : old.pos || null, posProg: plan.pos !== undefined && plan.pos !== old.pos ? 0 : old.posProg || 0 };
    return { ok: true, msg: `Đã cập nhật kế hoạch phát triển của ${p.name}.` };
  }
  function sharp(p) { return p.sharp == null ? 65 : p.sharp; }

  function weeklyDevelopment(G) {
    const s = G.s;
    const intensity = s.training ? s.training.intensity : 1;
    const asst = G.staffRating("assistant");
    for (const p of Object.values(s.players)) {
      if (!p.clubId) continue;
      // Độ nhạy bóng giảm dần nếu không thi đấu, tăng nhẹ nhờ tập luyện cường độ cao
      let sh = sharp(p) - 5;
      if (p.clubId === s.userClub) sh += intensity + 1;
      p.sharp = U.clamp(sh, 20, 100);
      if (p.clubId !== s.userClub || !p.dev) continue;
      const d = p.dev;
      const ageF = p.age <= 21 ? 1.3 : p.age <= 25 ? 1 : p.age <= 29 ? 0.7 : 0.4;
      // Trọng tâm chỉ số: tăng chỉ số được chú trọng, đổi lại chỉ số khác giảm nhẹ
      const f = p.pos === "GK" ? { up: GK_FOCUS[d.focus] || [], down: [] } : FOCUS[d.focus] || FOCUS.bal;
      if (f.up.length && Math.random() < 0.16 * ageF * (0.8 + asst / 40)) {
        const i = U.pick(f.up);
        if (p.attrs[i] < Math.min(99, p.ovr + 16)) p.attrs[i]++;
        if (f.down.length && Math.random() < 0.35) { const j = U.pick(f.down); p.attrs[j] = Math.max(15, p.attrs[j] - 1); }
      }
      // Học vị trí mới
      if (d.pos && d.pos !== p.pos) {
        d.posProg = Math.min(1, (d.posProg || 0) + 0.05 * ageF * (0.75 + asst / 40));
        if (d.posProg >= 1) {
          const old = p.pos;
          p.alt = Array.from(new Set([...(p.alt || []), old])).filter((x) => x !== d.pos).slice(-2);
          p.pos = d.pos;
          d.pos = null; d.posProg = 0;
          G.mail("Trợ lý HLV", `${p.name} đã thành thạo vị trí mới`, `${p.name} giờ là <b>${FC.players.POS_VI[p.pos]}</b> và vẫn có thể chơi tốt ở vị trí cũ (${FC.players.POS_VI[old]}).`, "staff");
        }
      }
    }
  }
  // Mức quen vị trí có tính tới vị trí phụ và tiến độ học vị trí mới
  function familiarityFor(p, slotPos) {
    const PL = FC.players;
    let f = PL.familiarity(p.pos, slotPos);
    if (p.alt && p.alt.includes(slotPos)) f = Math.max(f, 0.96);
    if (p.dev && p.dev.pos === slotPos && p.dev.posProg) f = Math.max(f, f + (0.95 - f) * p.dev.posProg);
    return f;
  }

  // Tiềm năng động: đánh giá mỗi tháng dựa trên phong độ
  function monthlyPotential(G) {
    const s = G.s;
    for (const p of Object.values(s.players)) {
      if (p.stats.apps < (p._pa || 0)) { p._pa = 0; p._pr = 0; }
      if (!p.clubId || p.age > 25) { p._pa = p.stats.apps; p._pr = p.stats.ratingSum; continue; }
      const apps = p.stats.apps - (p._pa || 0);
      const rs = p.stats.ratingSum - (p._pr || 0);
      p._pa = p.stats.apps; p._pr = p.stats.ratingSum;
      let d = 0;
      if (apps >= 3) {
        const avg = rs / apps;
        if (avg >= 7.25 && Math.random() < 0.55) d = avg >= 7.8 ? 2 : 1;
        else if (avg <= 6.2 && Math.random() < 0.45) d = -1;
      } else if (p.age <= 22 && !p.res && apps === 0 && Math.random() < 0.08) d = -1;
      if (!d) continue;
      const before = p.pot;
      p.pot = U.clamp(p.pot + d, p.ovr, 95);
      if (p.pot !== before && p.clubId === s.userClub) {
        G.mail("Trợ lý HLV", d > 0 ? `📈 Tiềm năng của ${p.name} tăng` : `📉 Tiềm năng của ${p.name} giảm`,
          d > 0 ? `Phong độ ấn tượng giúp ${p.name} được đánh giá cao hơn: tiềm năng <b>${before} → ${p.pot}</b>.` : `${p.name} thi đấu dưới kỳ vọng (hoặc thiếu phút thi đấu). Tiềm năng điều chỉnh <b>${before} → ${p.pot}</b>.`, "staff");
      }
    }
  }

  // ================= 3) ĐÀM PHÁN HỢP ĐỒNG =================
  const ROLES = {
    star: { name: "Ngôi sao", lv: 4, share: 0.78, desc: "Đá chính gần như mọi trận" },
    key: { name: "Trụ cột", lv: 3, share: 0.58, desc: "Đá chính phần lớn các trận" },
    rot: { name: "Xoay tua", lv: 2, share: 0.33, desc: "Được ra sân thường xuyên" },
    prospect: { name: "Triển vọng", lv: 1.5, share: 0.15, desc: "Cầu thủ trẻ, được trao cơ hội dần" },
    squad: { name: "Dự bị", lv: 1, share: 0.08, desc: "Chủ yếu ngồi dự bị" },
  };
  function expectedRole(s, p, clubId) {
    const club = s.clubs[clubId];
    const others = club.players.map((id) => s.players[id]).filter((x) => x && x.id !== p.id && !x.res);
    const better = others.filter((x) => x.ovr > p.ovr).length;
    if (better <= 2) return "star";
    if (better <= 10) return "key";
    if (p.age <= 20) return "prospect";
    if (better <= 16) return "rot";
    return "squad";
  }
  function negoKey(pid, renewal) { return (renewal ? "r:" : "b:") + pid; }

  // Bối cảnh đàm phán: yêu cầu của cầu thủ & người đại diện
  function negoContext(G, pid, renewal) {
    const s = G.s, TR = FC.transfers;
    const p = s.players[pid];
    const clubId = s.userClub;
    const wage = TR.wageDemand(s, p, clubId);
    const role = expectedRole(s, p, clubId);
    const agentPct = p.ovr >= 85 ? 0.1 : p.ovr >= 78 ? 0.08 : 0.06;
    const agent = Math.round(Math.max(0.05, p.value * agentPct * (renewal ? 0.5 : 1)) * 10) / 10;
    const bonus = Math.round(Math.max(0.02, (wage * (renewal ? 8 : 14)) / 1000) * 10) / 10;
    const wantsClause = !renewal ? p.pers === "amb" || (p.age <= 23 && p.pot >= 82) : p.pers === "amb" && p.ovr >= 78;
    const key = negoKey(pid, renewal);
    const st = s.nego[key] || (s.nego[key] = { patience: p.pers === "hot" || p.pers === "moody" ? 2 : p.pers === "calm" || p.pers === "pro" ? 4 : 3, until: null });
    return { p, wage, role, agent, bonus, wantsClause, st, renewal, maxYears: p.age >= 32 ? 2 : 5, value: p.value };
  }
  function blocked(G, pid, renewal) {
    const st = G.s.nego[negoKey(pid, renewal)];
    return st && st.until && st.until > G.s.date ? st.until : null;
  }

  // Chấm điểm đề nghị: >=0 chấp nhận, -14..0 mặc cả, < -14 từ chối
  function scoreOffer(G, ctx, t) {
    const s = G.s, p = ctx.p;
    const lines = [];
    const persW = { amb: { role: 1.5, wage: 1 }, party: { role: 0.8, wage: 1.35 }, pro: { role: 1.25, wage: 0.9 }, loyal: { role: 1, wage: 0.85 } }[p.pers] || { role: 1, wage: 1 };
    let sc = 0;
    const wr = t.wage / ctx.wage;
    const ws = U.clamp((wr - 1) * 100, -45, 15) * persW.wage;
    sc += ws;
    lines.push(["Lương", ws, wr >= 1 ? "Hài lòng" : wr >= 0.9 ? "Hơi thấp" : "Quá thấp"]);
    const bs = U.clamp(((t.bonus || 0) / Math.max(0.01, ctx.bonus) - 1) * 12, -12, 6);
    sc += bs;
    lines.push(["Thưởng ký hợp đồng", bs, bs >= 0 ? "Đạt yêu cầu" : "Thấp hơn mong muốn"]);
    const ar = (t.agent || 0) / Math.max(0.01, ctx.agent);
    const as = ar >= 1 ? 2 : ar >= 0.8 ? -5 : -14;
    sc += as;
    lines.push(["Phí người đại diện", as, ar >= 1 ? "Người đại diện hài lòng" : ar >= 0.8 ? "Người đại diện chưa vui" : "Người đại diện phản đối"]);
    const diff = ROLES[t.role].lv - ROLES[ctx.role].lv;
    let rs = diff >= 0 ? Math.min(8, diff * 5) : diff * 11 * persW.role;
    if (t.role === "prospect" && p.age <= 21 && ctx.role !== "star") rs = Math.max(rs, -2);
    sc += rs;
    lines.push(["Vai trò", rs, diff >= 0 ? `Muốn làm ${ROLES[ctx.role].name.toLowerCase()} – đạt` : `Muốn làm ${ROLES[ctx.role].name.toLowerCase()}`]);
    let cs = 0;
    if (ctx.wantsClause) cs = t.clause > 0 && t.clause <= ctx.value * 4 ? 6 : -8;
    else if (t.clause > 0 && t.clause < ctx.value * 1.5) cs = 3;
    if (cs) { sc += cs; lines.push(["Điều khoản giải phóng", cs, ctx.wantsClause ? (cs > 0 ? "Có lối thoát hợp lý" : "Muốn có điều khoản giải phóng") : "Thích điều khoản thấp"]); }
    const ys = p.age >= 30 ? (t.years >= 2 ? 3 : -4) : p.age <= 23 && t.years >= 4 ? 1 : 0;
    if (ys) { sc += ys; lines.push(["Thời hạn", ys, ys > 0 ? "Muốn sự ổn định" : "Muốn hợp đồng dài hơn"]); }
    if (!ctx.renewal) {
      const will = FC.transfers.willingToJoin(s, p, s.userClub);
      if (!will.ok) { sc -= 25; lines.push(["Danh tiếng CLB", -25, will.why]); }
    } else {
      const ms = p.morale >= 70 ? 4 : p.morale < 35 ? -10 : 0;
      if (ms) { sc += ms; lines.push(["Tinh thần", ms, ms > 0 ? "Đang hạnh phúc ở CLB" : "Không vui ở CLB"]); }
      if (p.pers === "loyal") { sc += 6; lines.push(["Trung thành", 6, "Muốn gắn bó"]); }
    }
    return { score: Math.round(sc), lines };
  }

  function counterTerms(ctx, t) {
    return {
      wage: Math.max(t.wage, Math.round(ctx.wage * (t.role === ctx.role ? 1 : 1.05))),
      bonus: Math.max(t.bonus || 0, ctx.bonus),
      agent: Math.max(t.agent || 0, ctx.agent),
      role: ROLES[t.role].lv < ROLES[ctx.role].lv && !(t.role === "prospect" && ctx.p.age <= 21) ? ctx.role : t.role,
      years: ctx.p.age >= 30 ? Math.max(2, Math.min(t.years, ctx.maxYears)) : t.years,
      clause: ctx.wantsClause && !(t.clause > 0) ? Math.round(ctx.value * 3) : t.clause,
    };
  }

  // Gửi đề nghị. Trả về {status: accept|counter|reject|walk, msg, eval, counter}
  function propose(G, pid, t, renewal) {
    const s = G.s, u = G.user;
    const until = blocked(G, pid, renewal);
    if (until) return { status: "walk", msg: `Người đại diện từ chối đàm phán tiếp cho tới ${U.fmtDate(until)}.` };
    const ctx = negoContext(G, pid, renewal);
    const p = ctx.p;
    if (t.years > ctx.maxYears) t.years = ctx.maxYears;
    const costNow = (t.bonus || 0) + (t.agent || 0);
    if (costNow > u.transferBudget + (renewal ? u.money * 0.2 : 0) + 0.001) return { status: "error", msg: `Ngân sách không đủ cho thưởng ký hợp đồng + phí người đại diện (${U.money(costNow)}).` };
    const bill = G.wageBill(u.id) - (renewal ? p.wage : 0) + t.wage;
    if (bill > u.wageBudget * 1.0001) return { status: "error", msg: `Vượt quỹ lương (${U.wage(bill)} / ${U.wage(u.wageBudget)}).` };
    const ev = scoreOffer(G, ctx, t);
    if (ev.score >= 0) return { status: "accept", msg: `${p.name} và người đại diện đồng ý các điều khoản!`, eval: ev, ctx };
    ctx.st.patience -= ev.score < -30 ? 2 : 1;
    if (ev.score < -14 || ctx.st.patience <= 0) {
      if (ctx.st.patience <= 0) {
        ctx.st.until = U.addDays(s.date, 30);
        ctx.st.patience = 3;
        return { status: "walk", msg: `Người đại diện của ${p.name} rời bàn đàm phán. Không thể đàm phán lại trong 30 ngày.`, eval: ev, ctx };
      }
      return { status: "reject", msg: `${p.name} từ chối. Đề nghị còn quá xa kỳ vọng. (Còn ${ctx.st.patience} lượt)`, eval: ev, ctx, counter: counterTerms(ctx, t) };
    }
    return { status: "counter", msg: `Người đại diện đưa ra đề nghị ngược lại. (Còn ${ctx.st.patience} lượt)`, eval: ev, ctx, counter: counterTerms(ctx, t) };
  }

  // Áp dụng hợp đồng đã chốt (sau khi đã chuyển cầu thủ về CLB nếu là chiêu mộ)
  function applyTerms(G, pid, t) {
    const s = G.s, u = G.user;
    const p = s.players[pid];
    const cost = (t.bonus || 0) + (t.agent || 0);
    if (cost > 0) {
      const fromBudget = Math.min(cost, Math.max(0, u.transferBudget));
      u.transferBudget -= fromBudget;
      u.money -= cost;
      s.finance.season.expense.transfers += cost;
    }
    p.wage = t.wage;
    p.contract = t.years;
    if (t.clause > 0) p.clause = Math.round(t.clause * 10) / 10;
    else if (u.country !== "ESP") p.clause = 0;
    p.role = t.role;
    p.rMins = 0;
    p.rM0 = s.userMatches || 0;
    p.roleWarn = 0;
    delete s.nego[negoKey(pid, true)];
    delete s.nego[negoKey(pid, false)];
  }

  // Kiểm tra lời hứa vai trò mỗi tháng
  function monthlyPromises(G) {
    const s = G.s;
    for (const pid of G.user.players) {
      const p = s.players[pid];
      if (!p || !p.role || p.role === "squad") continue;
      const games = (s.userMatches || 0) - (p.rM0 || 0);
      if (games < 6) continue;
      if (p.injury > 14) continue;
      const share = (p.rMins || 0) / (games * 90);
      const need = ROLES[p.role].share;
      if (share >= need * 0.65) { if (p.roleWarn && share >= need) { p.roleWarn = 0; p.morale = U.clamp(p.morale + 5, 0, 100); } continue; }
      p.roleWarn = (p.roleWarn || 0) + 1;
      if (p.roleWarn === 1) {
        p.morale = U.clamp(p.morale - 8, 5, 100);
        G.mail(p.name, "Về lời hứa thời gian thi đấu", `Tôi được hứa vai trò <b>${ROLES[p.role].name}</b> khi ký hợp đồng nhưng mới chỉ được thi đấu ${Math.round(share * 100)}% thời gian. Mong HLV giữ lời.`, "drama");
      } else if (p.roleWarn >= 2) {
        p.morale = U.clamp(p.morale - 12, 5, 100);
        p.wantsOut = true;
        G.mail(p.name, "Yêu cầu chuyển nhượng", `Lời hứa không được thực hiện. Tôi muốn được ra đi ở kỳ chuyển nhượng tới.`, "drama");
        FC.events && FC.events.news && FC.events.news(G, "drama", `😠 ${p.name} đòi rời ${G.user.name} vì không được ra sân như đã hứa.`, { pid: p.id });
        p.rM0 = s.userMatches; p.rMins = 0; p.roleWarn = 0;
      }
    }
  }

  // ================= 4) MỤC TIÊU BAN LÃNH ĐẠO =================
  const IMP = { 5: "Sống còn", 4: "Rất quan trọng", 3: "Quan trọng", 2: "Bình thường", 1: "Ít quan trọng" };
  const CAT = {
    results: { name: "Thành tích", icon: "🏆" },
    finance: { name: "Tài chính", icon: "💰" },
    youth: { name: "Phát triển trẻ", icon: "🌱" },
    brand: { name: "Thương hiệu & CĐV", icon: "📣" },
    style: { name: "Lối chơi", icon: "🎨" },
  };
  function setObjectives(G, initial) {
    const s = G.s, u = G.user;
    if (!s || !u) return;
    const mg = s.managers.user;
    const phil = (mg && mg.phil) || "pragmatic";
    const yMins = u.facilities.youth >= 4 ? 3000 : u.facilities.youth >= 3 ? 2000 : 1200;
    const style = phil === "control" ? { k: "poss", v: 55, text: "Kiểm soát bóng trung bình từ 55% (giải VĐQG)" }
      : phil === "park" || phil === "counter" ? { k: "ga", v: 1.1, text: "Thủng lưới trung bình không quá 1,1 bàn/trận" }
      : { k: "gf", v: 1.6, text: "Ghi trung bình từ 1,6 bàn/trận" };
    const fansT = u.rep >= 85 ? 70 : 60;
    const floor = Math.round((u.money - Math.max(10, Math.abs(u.money) * 0.25)) * 10) / 10;
    s.board.obj = {
      startMoney: u.money,
      cats: {
        results: { imp: u.rep >= 85 ? 5 : 4, text: s.board.targetText },
        finance: { imp: u.money < 20 || u.rep < 70 ? 4 : 2, text: `Giữ số dư cuối mùa từ ${U.money(floor)} trở lên`, floor },
        youth: { imp: u.facilities.youth >= 4 ? 4 : 2, text: `Cầu thủ U21 thi đấu tổng cộng ${yMins} phút`, mins: yMins },
        brand: { imp: u.rep >= 80 ? 3 : 2, text: `Giữ tâm trạng CĐV từ ${fansT}/100`, fans: fansT },
        style: { imp: 2, text: style.text, style },
      },
    };
  }
  function evaluate(G) {
    const s = G.s, u = G.user;
    if (!s.board.obj) setObjectives(G, false);
    const o = s.board.obj.cats;
    const CP = FC.comp;
    const t = CP.leagueTable(s, u.league);
    const me = t.find((r) => r.id === u.id) || { p: 0, gf: 0, ga: 0 };
    const pos = t.indexOf(me) + 1;
    const res = {};
    res.results = me.p ? (pos <= s.board.target ? 100 : Math.max(0, 100 - (pos - s.board.target) * 14)) : 60;
    const fl = o.finance.floor;
    res.finance = u.money >= fl ? 100 : Math.max(0, 100 - ((fl - u.money) / Math.max(5, Math.abs(fl) * 0.4)) * 60);
    if (G.wageBill(u.id) > u.wageBudget) res.finance = Math.min(res.finance, 50);
    const ym = u.players.map((id) => s.players[id]).filter((p) => p && p.age <= 21).reduce((a, p) => a + p.stats.mins, 0);
    const prog = seasonProgress(s);
    res.youth = Math.min(100, (ym / Math.max(1, o.youth.mins * Math.max(0.15, prog))) * 100);
    res.youthMins = ym;
    res.brand = s.fans >= o.brand.fans ? 100 : Math.max(0, 100 - (o.brand.fans - s.fans) * 4);
    const st = o.style.style;
    let val = 0;
    if (st.k === "poss") {
      const fx = Object.values(s.fixtures).filter((f) => f.result && f.result.stats && f.comp === "league" && (f.home === u.id || f.away === u.id));
      val = fx.length ? fx.reduce((a, f) => a + f.result.stats.poss[f.home === u.id ? 0 : 1], 0) / fx.length : st.v;
      res.style = val >= st.v ? 100 : Math.max(0, 100 - (st.v - val) * 8);
    } else if (st.k === "ga") {
      val = me.p ? me.ga / me.p : st.v;
      res.style = val <= st.v ? 100 : Math.max(0, 100 - (val - st.v) * 120);
    } else {
      val = me.p ? me.gf / me.p : st.v;
      res.style = val >= st.v ? 100 : Math.max(0, 100 - (st.v - val) * 120);
    }
    res.styleVal = val;
    let wsum = 0, tot = 0;
    for (const k of Object.keys(CAT)) { wsum += o[k].imp; tot += res[k] * o[k].imp; }
    res.overall = Math.round(tot / wsum);
    res.pos = pos;
    return res;
  }
  function seasonProgress(s) {
    return U.clamp(s.calIdx / Math.max(1, s.calendar.length), 0, 1);
  }
  function grade(v) { return v >= 90 ? "A" : v >= 75 ? "B" : v >= 55 ? "C" : v >= 35 ? "D" : "F"; }

  function monthlyBoard(G) {
    const s = G.s;
    if (seasonProgress(s) < 0.12) return;
    const e = evaluate(G);
    // Kết quả thi đấu đã được tính riêng trong monthlyReview; ở đây xét các nhóm còn lại
    let d = 0;
    for (const k of ["finance", "youth", "brand", "style"]) {
      const imp = s.board.obj.cats[k].imp;
      if (k === "youth" && seasonProgress(s) < 0.5) continue;
      d += ((e[k] - 60) / 100) * imp * 0.5;
      if (imp >= 4 && e[k] < 30) d -= 1.5;
    }
    G.changeConfidence(U.clamp(d, -4, 3));
    s.board.lastEval = e;
  }
  function seasonEndBoard(G) {
    const s = G.s;
    const e = evaluate(G);
    e.youth = Math.min(100, (e.youthMins / s.board.obj.cats.youth.mins) * 100);
    let wsum = 0, tot = 0;
    for (const k of Object.keys(CAT)) { wsum += s.board.obj.cats[k].imp; tot += e[k] * s.board.obj.cats[k].imp; }
    e.overall = Math.round(tot / wsum);
    s.board.seasonEval = e;
    const d = e.overall >= 80 ? 6 : e.overall >= 65 ? 2 : e.overall >= 45 ? 0 : e.overall >= 30 ? -6 : -12;
    G.changeConfidence(d);
    const rows = Object.entries(CAT).map(([k, c]) => `${c.icon} ${c.name} (${IMP[s.board.obj.cats[k].imp]}): <b>${grade(e[k])}</b>`).join("<br>");
    G.mail("Ban lãnh đạo", `Đánh giá mùa giải: hạng ${grade(e.overall)}`, `Tổng điểm ban lãnh đạo: <b>${e.overall}/100</b>.<br>${rows}<br><br>${e.overall >= 75 ? "Ngân sách chuyển nhượng mùa tới sẽ được tăng." : e.overall < 40 ? "Ngân sách chuyển nhượng mùa tới sẽ bị cắt giảm." : "Ngân sách mùa tới giữ ở mức bình thường."}`, "board");
  }
  function applyBudgetModifier(G) {
    const s = G.s, u = G.user;
    const e = s.board.seasonEval;
    if (!e) return;
    const m = e.overall >= 75 ? 1.2 : e.overall < 40 ? 0.8 : 1;
    if (m !== 1) u.transferBudget = Math.round(u.transferBudget * m * 10) / 10;
    s.board.seasonEval = null;
  }

  // ================= Hook vào vòng lặp game =================
  function afterUserMatch(G, res) {
    const s = G.s;
    s.userMatches = (s.userMatches || 0) + 1;
    for (const [pid, r] of Object.entries(res.ratings)) {
      const p = s.players[pid];
      if (!p) continue;
      if (p.clubId === s.userClub && p.role) p.rMins = (p.rMins || 0) + r.mins;
      else if (p.clubId !== s.userClub) learn(s, pid, 6, 70);
    }
  }
  function afterAnyMatch(s, res) {
    for (const [pid, r] of Object.entries(res.ratings)) {
      const p = s.players[pid];
      if (p) p.sharp = U.clamp(sharp(p) + (r.mins / 90) * 13, 20, 100);
    }
  }
  function weekly(G) {
    ensure(G.s);
    weeklyScouting(G);
    weeklyDevelopment(G);
  }
  function monthly(G) {
    ensure(G.s);
    monthlyPotential(G);
    monthlyPromises(G);
    monthlyBoard(G);
  }

  FC.career = {
    ensure, SCOUT_POS, SCOUT_AGE, FOCUS, GK_FOCUS, ROLES, CAT, IMP,
    maxScouts, scoutMarket, hireScout, fireScout, assignScout, regionName, knowledge, potRange, potLabel, attrsKnown, learn,
    retrainTargets, setDevPlan, sharp, familiarityFor,
    negoContext, propose, applyTerms, blocked, expectedRole,
    setObjectives, evaluate, grade, seasonEndBoard, applyBudgetModifier,
    afterUserMatch, afterAnyMatch, weekly, monthly,
  };
})();
