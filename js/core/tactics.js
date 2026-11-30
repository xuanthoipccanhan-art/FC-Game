/* Hệ thống chiến thuật của Pitch Boss 27:
 *  - Chiến thuật đội: độ rộng, chiều cao hàng thủ, cách triển khai bóng, hướng tấn công, mẫu chiến thuật.
 *  - Vai trò cho từng vị trí (mỗi vị trí 3-4 vai trò) + chỉ đạo cá nhân cho từng cầu thủ.
 * Các hệ số được engine trận đấu (match.js) và sân 2D (stickmatch.js) sử dụng.
 *
 * Chỉ số cầu thủ (ngoài sân): 0 Tốc độ, 1 Sút, 2 Chuyền, 3 Rê, 4 Phòng ngự, 5 Thể lực
 * Thủ môn: 0 Bay người, 1 Bắt bóng, 2 Phát bóng, 3 Phản xạ, 4 Tốc độ, 5 Chọn vị trí
 */
(function () {
  const FC = (window.FC = window.FC || {});
  const U = FC.util;

  const GROUP_OF = { GK: "GK", CB: "CB", LB: "FB", RB: "FB", CDM: "DM", CM: "CM", CAM: "AM", LM: "W", RM: "W", LW: "W", RW: "W", ST: "ST" };

  // m: hệ số. att/mid/def = đóng góp vào tuyến; shot/ast = khả năng được chọn dứt điểm/kiến tạo;
  // poss = ảnh hưởng kiểm soát bóng; crt = tạo cơ hội; drib = đi bóng; cross = tạt; duel = đối đầu cánh;
  // cutin = bó vào sút; head = không chiến; press = pressing; foul; drain = tiêu hao thể lực; sweep = bọc lót phản công
  // v: dịch chuyển trên sân 2D. pa = tiến/lùi khi có bóng, da = khi phòng ngự, l = bó vào trung lộ (+) / dạt biên (-)
  const ROLES = {
    GK: {
      gk_std: { name: "Thủ môn chắn bóng", short: "Chắn bóng", keys: [0, 1, 3], desc: "Ở lại trong khung thành, tập trung cản phá.", m: { save: 1.06 }, v: {} },
      gk_sweep: { name: "Thủ môn quét", short: "Thủ môn quét", keys: [2, 4, 5], desc: "Dâng cao bọc lót sau lưng hàng thủ, tham gia phát triển bóng.", m: { poss: 0.008, sweep: 1 }, v: { pa: 0.05, da: 0.03 } },
    },
    CB: {
      cb_stop: { name: "Trung vệ đánh chặn", short: "Đánh chặn", keys: [4, 5], desc: "Chủ động bước lên tranh chấp, cắt bóng trước tiền đạo.", m: { def: 1.05, press: 1.3, foul: 1.3, intercept: 1.5 }, v: { da: 0.03 } },
      cb_cover: { name: "Trung vệ bọc lót", short: "Bọc lót", keys: [0, 4], desc: "Đứng thấp hơn đồng đội, chống những đường chọc khe.", m: { def: 1.04, sweep: 0.6 }, v: { pa: -0.02, da: -0.03 } },
      cb_build: { name: "Trung vệ phát triển bóng", short: "Triển khai", keys: [2, 4], desc: "Phát triển bóng từ dưới lên bằng những đường chuyền xuyên tuyến.", m: { mid: 1.35, def: 0.98, poss: 0.012, ast: 1.4 }, v: { pa: 0.03 } },
    },
    FB: {
      fb_def: { name: "Hậu vệ biên phòng ngự", short: "Phòng ngự", keys: [4, 5], desc: "Ưu tiên giữ vị trí, ít dâng cao.", m: { def: 1.07, att: 0.6 }, v: { pa: -0.05 } },
      fb_wing: { name: "Hậu vệ lên công về thủ", short: "Lên công về thủ", keys: [0, 5, 2], desc: "Chồng biên liên tục, tạt bóng rồi lui về phòng ngự.", m: { att: 1.5, def: 0.96, cross: 1.5, ast: 1.4, drain: 1.25 }, v: { pa: 0.16, l: -0.05 } },
      fb_inv: { name: "Hậu vệ bó vào giữa", short: "Bó vào giữa", keys: [2, 4], desc: "Khi có bóng dạt vào trung lộ như một tiền vệ, tăng quân số ở giữa.", m: { mid: 1.5, att: 0.9, poss: 0.01 }, v: { pa: 0.05, l: 0.25 } },
    },
    DM: {
      dm_anchor: { name: "Mỏ neo", short: "Mỏ neo", keys: [4, 5], desc: "Đứng trước hàng thủ, che chắn khoảng trống.", m: { def: 1.12, att: 0.5, sweep: 0.4 }, v: { pa: -0.04 } },
      dm_win: { name: "Tiền vệ đánh chặn", short: "Đánh chặn", keys: [4, 0, 5], desc: "Lăn xả đoạt bóng, cắt các đường chuyền của đối thủ.", m: { def: 1.06, press: 1.5, foul: 1.4, intercept: 2, drain: 1.15 }, v: {} },
      dm_dlp: { name: "Nhạc trưởng lùi sâu", short: "Lùi sâu kiến tạo", keys: [2, 3], desc: "Lùi sâu nhận bóng, điều tiết nhịp độ và phát động tấn công.", m: { mid: 1.15, ast: 1.8, poss: 0.015, crt: 0.03, def: 0.94 }, v: { pa: -0.03 } },
    },
    CM: {
      cm_b2b: { name: "Tiền vệ con thoi", short: "Lên công về thủ", keys: [5, 0, 4], desc: "Hoạt động khắp mặt sân, vừa tham gia tấn công vừa lùi về phòng ngự.", m: { att: 1.25, def: 1.1, drain: 1.3 }, v: { pa: 0.05 } },
      cm_link: { name: "Tiền vệ kết nối", short: "Kết nối", keys: [2, 3], desc: "Làm cầu nối giữa các tuyến bằng những pha phối hợp ngắn.", m: { mid: 1.15, ast: 1.5, poss: 0.01, crt: 0.02 }, v: {} },
      cm_run: { name: "Tiền vệ xâm nhập vòng cấm", short: "Xâm nhập", keys: [1, 0], desc: "Băng lên từ tuyến hai, xâm nhập vòng cấm để dứt điểm.", m: { att: 1.5, shot: 1.9, def: 0.85 }, v: { pa: 0.1 } },
    },
    AM: {
      am_play: { name: "Số 10 kiến tạo", short: "Kiến tạo", keys: [2, 3], desc: "Tìm khoảng trống giữa các tuyến và tung ra đường chọc khe.", m: { ast: 1.8, mid: 1.1, crt: 0.035 }, v: {} },
      am_shadow: { name: "Tiền đạo ẩn", short: "Tiền đạo ẩn", keys: [1, 0], desc: "Bất ngờ băng lên sát tiền đạo để dứt điểm.", m: { shot: 1.8, att: 1.2 }, v: { pa: 0.08 } },
      am_free: { name: "Tự do sáng tạo", short: "Tự do", keys: [3, 2], desc: "Di chuyển tự do, rê dắt và tạo đột biến; ít tham gia phòng ngự.", m: { drib: 1.7, ast: 1.3, crt: 0.03, def: 0.7 }, v: { pa: 0.03 } },
    },
    W: {
      w_cross: { name: "Tiền vệ cánh tạt bóng", short: "Tạt bóng", keys: [0, 2], desc: "Bám biên, kéo giãn hàng thủ và tạt bóng vào vòng cấm.", m: { cross: 1.9, ast: 1.4 }, v: { l: -0.12 } },
      w_drib: { name: "Cầu thủ chạy cánh đột phá", short: "Đột phá cánh", keys: [3, 0], desc: "Đối đầu trực tiếp hậu vệ biên, rê dắt để xuyên phá ở hành lang cánh.", m: { drib: 2, duel: 1, att: 1.15, ast: 1.2 }, v: { l: -0.1, pa: 0.03 } },
      w_inv: { name: "Tiền đạo cánh bó vào trong", short: "Bó vào dứt điểm", keys: [1, 3], desc: "Từ cánh bó vào trung lộ bằng chân thuận để dứt điểm.", m: { shot: 1.75, cutin: 1, att: 1.2, cross: 0.6 }, v: { l: 0.25, pa: 0.04 } },
      w_def: { name: "Cầu thủ chạy cánh phòng ngự", short: "Hỗ trợ thủ", keys: [5, 4], desc: "Lùi sâu hỗ trợ hậu vệ biên, chăm chỉ pressing.", m: { def: 1.35, att: 0.85, press: 1.2, drain: 1.2 }, v: { da: -0.07 } },
    },
    ST: {
      st_poach: { name: "Sát thủ vòng cấm", short: "Sát thủ", keys: [1, 0], desc: "Luôn có mặt trong vòng cấm, chờ cơ hội để kết liễu.", m: { shot: 1.5, fin: 1.06, mid: 0.6 }, v: { pa: 0.03 } },
      st_target: { name: "Tiền đạo mục tiêu", short: "Mục tiêu", keys: [5, 1], desc: "Tì đè, làm tường và đánh đầu từ những quả tạt.", m: { head: 1.6, ast: 1.2 }, v: {} },
      st_link: { name: "Tiền đạo lùi sâu kết nối", short: "Kết nối", keys: [2, 3], desc: "Lùi xuống tuyến giữa nhận bóng, kết nối và mở khoảng trống cho đồng đội.", m: { mid: 1.6, ast: 1.6, shot: 0.75, poss: 0.008, crt: 0.02 }, v: { pa: -0.08 } },
      st_press: { name: "Tiền đạo pressing", short: "Pressing", keys: [5, 0], desc: "Áp sát hậu vệ đối phương từ tuyến đầu.", m: { press: 1.6, def: 1.3, drain: 1.25 }, v: {} },
    },
  };

  // Chỉ đạo cá nhân: mỗi mục có 3 mức -1 / 0 / +1
  const INSTR = {
    atk: { name: "Tham gia tấn công", opts: ["Ở lại phòng ngự", "Cân bằng", "Dâng cao tấn công"], m: [{ att: 0.7, def: 1.06, shot: 0.7 }, {}, { att: 1.2, def: 0.92, drain: 1.1 }], v: [{ pa: -0.07 }, {}, { pa: 0.07 }], noGK: true },
    pos: { name: "Vị trí hoạt động", opts: ["Bám biên", "Tự do", "Bó vào trung lộ"], m: [{ cross: 1.25, cutin: 0 }, {}, { shot: 1.15, cross: 0.8, cutin: 0.5 }], v: [{ l: -0.12 }, {}, { l: 0.18 }], noGK: true },
    def: { name: "Phòng ngự", opts: ["Giữ vị trí", "Bình thường", "Áp sát quyết liệt"], m: [{ press: 0.7, foul: 0.8 }, {}, { press: 1.4, foul: 1.45, def: 1.03, drain: 1.1, intercept: 1.3 }], v: [{ da: -0.03 }, {}, { da: 0.04 }], noGK: true },
    shoot: { name: "Dứt điểm", opts: ["Ưu tiên chuyền", "Bình thường", "Sút khi có cơ hội"], m: [{ shot: 0.6, ast: 1.25 }, {}, { shot: 1.35, ast: 0.9 }], v: [{}, {}, {}], noGK: true },
    drib: { name: "Rê dắt", opts: ["Chuyền nhanh", "Bình thường", "Rê dắt nhiều"], m: [{ drib: 0.5, poss: 0.003 }, {}, { drib: 1.6, poss: -0.003 }], v: [{}, {}, {}], noGK: true },
  };

  // Chiến thuật đội
  const TEAM = {
    width: { name: "Độ rộng đội hình", opts: ["Hẹp", "Cân bằng", "Rộng"], desc: ["Dồn quân vào trung lộ, chắc chắn ở giữa nhưng ít khai thác cánh.", "", "Kéo giãn đội hình, khai thác tối đa hai hành lang cánh."] },
    line: { name: "Hàng phòng ngự", opts: ["Lùi thấp", "Tầm trung", "Dâng cao"], desc: ["Phòng ngự khu vực sát vòng cấm, khó bị chọc khe nhưng nhường thế trận.", "", "Đẩy cao đội hình, ép sân nhưng dễ bị phản công sau lưng."] },
    build: { name: "Triển khai bóng", opts: ["Ban bật ngắn", "Cân bằng", "Bóng dài", "Phản công nhanh"], desc: ["Giữ bóng, phối hợp ngắn từ dưới lên.", "", "Đưa bóng nhanh lên tuyến trên bằng các đường chuyền dài.", "Nhường bóng, đoạt được là tấn công thật nhanh vào khoảng trống."] },
    focus: { name: "Hướng tấn công", opts: ["Hai cánh", "Cánh trái", "Trung lộ", "Cánh phải"], desc: ["", "", "", ""] },
  };

  const PRESETS = {
    possession: { name: "Kiểm soát & ban bật", team: { width: 2, line: 2, build: 0, focus: 2, pressing: 2, tempo: 1, mentality: 0 }, roles: { CB: "cb_build", FB: "fb_inv", DM: "dm_dlp", CM: "cm_link", AM: "am_play", W: "w_inv", ST: "st_link", GK: "gk_sweep" } },
    gegen: { name: "Pressing tầm cao", team: { width: 1, line: 2, build: 1, focus: 0, pressing: 2, tempo: 2, mentality: 1 }, roles: { CB: "cb_stop", FB: "fb_wing", DM: "dm_win", CM: "cm_b2b", AM: "am_shadow", W: "w_inv", ST: "st_press", GK: "gk_sweep" } },
    counter: { name: "Phòng ngự phản công", team: { width: 1, line: 0, build: 3, focus: 0, pressing: 0, tempo: 2, mentality: -1 }, roles: { CB: "cb_cover", FB: "fb_def", DM: "dm_anchor", CM: "cm_b2b", AM: "am_shadow", W: "w_drib", ST: "st_poach", GK: "gk_std" } },
    wings: { name: "Tấn công biên & tạt bóng", team: { width: 2, line: 1, build: 1, focus: 0, pressing: 1, tempo: 1, mentality: 1 }, roles: { CB: "cb_cover", FB: "fb_wing", DM: "dm_anchor", CM: "cm_run", AM: "am_play", W: "w_cross", ST: "st_target", GK: "gk_std" } },
    park: { name: "Phòng ngự số đông", team: { width: 0, line: 0, build: 2, focus: 2, pressing: 0, tempo: 0, mentality: -2 }, roles: { CB: "cb_cover", FB: "fb_def", DM: "dm_anchor", CM: "cm_b2b", AM: "am_shadow", W: "w_def", ST: "st_target", GK: "gk_std" } },
  };

  // Chiến thuật đội mặc định cho CLB do máy điều khiển, theo triết lý HLV
  const PHIL_TEAM = {
    control: { width: 2, line: 2, build: 0, focus: 2 }, gegen: { width: 1, line: 2, build: 1, focus: 0 }, counter: { width: 1, line: 0, build: 3, focus: 0 },
    park: { width: 0, line: 0, build: 2, focus: 2 }, direct: { width: 1, line: 1, build: 2, focus: 2 }, wing: { width: 2, line: 1, build: 1, focus: 0 }, pragmatic: { width: 1, line: 1, build: 1, focus: 0 },
  };

  function groupOf(pos) { return GROUP_OF[pos] || "CM"; }
  function rolesFor(pos) { return ROLES[groupOf(pos)]; }
  function roleDef(pos, key) { const g = rolesFor(pos); return (key && g[key]) || null; }

  // Mức phù hợp vai trò 0..1 theo chỉ số
  function suit(p, pos, key) {
    const r = roleDef(pos, key);
    if (!p || !r) return 0.5;
    // So với mức điển hình của vị trí sở trường: cầu thủ nổi trội ở các chỉ số then chốt của vai trò thì hợp hơn
    const PL = FC.players;
    const tpl = p.pos === "GK" ? PL.GK_T : (PL.ATTR_T && PL.ATTR_T[p.pos]) || [0, 0, 0, 0, 0, 0];
    const dev = r.keys.reduce((s, i) => s + ((p.attrs[i] || p.ovr) - (p.ovr + tpl[i])), 0) / r.keys.length;
    const all = [0, 1, 2, 3, 4, 5].reduce((s, i) => s + ((p.attrs[i] || p.ovr) - (p.ovr + tpl[i])), 0) / 6;
    return U.clamp(0.55 + (dev - all) / 5 + dev / 14, 0, 1);
  }
  function bestRole(p, pos) {
    const g = rolesFor(pos);
    let best = Object.keys(g)[0], bv = -1;
    for (const k of Object.keys(g)) { const v = suit(p, pos, k); if (v > bv + 0.02) { bv = v; best = k; } }
    return best;
  }
  function teamDefaults(t, phil) {
    const d = PHIL_TEAM[phil] || PHIL_TEAM.pragmatic;
    for (const k of Object.keys(TEAM)) if (t[k] == null) t[k] = d[k];
    return t;
  }

  // Gộp hệ số vai trò + chỉ đạo cá nhân cho một ô trên sân
  const BASE = { att: 1, mid: 1, def: 1, shot: 1, ast: 1, poss: 0, crt: 0, drib: 1, cross: 1, duel: 0, cutin: 0, head: 1, press: 1, foul: 1, drain: 1, sweep: 0, intercept: 1, fin: 1, save: 1 };
  const ADD = new Set(["poss", "crt", "duel", "cutin", "sweep"]);
  function mods(sl) {
    if (sl._m && sl._mRole === sl.role && sl._mPos === sl.pos && sl._mIns === sl.ins) return sl._m;
    const m = Object.assign({}, BASE);
    const r = roleDef(sl.pos, sl.role);
    const apply = (x) => { for (const [k, v] of Object.entries(x || {})) { if (ADD.has(k)) m[k] += v; else m[k] *= v; } };
    if (r) apply(r.m);
    if (sl.ins && sl.pos !== "GK") for (const [k, lv] of Object.entries(sl.ins)) { const I = INSTR[k]; if (I && lv) apply(I.m[lv + 1]); }
    sl._m = m; sl._mRole = sl.role; sl._mPos = sl.pos; sl._mIns = sl.ins;
    return m;
  }
  // Mức phù hợp có bộ nhớ đệm theo ô trên sân
  function slotSuit(sl, p) {
    if (sl._sPid === sl.pid && sl._sRole === sl.role && sl._sPos === sl.pos) return sl._s;
    sl._s = suit(p, sl.pos, sl.role); sl._sPid = sl.pid; sl._sRole = sl.role; sl._sPos = sl.pos;
    return sl._s;
  }
  function vizShift(sl) {
    const out = { pa: 0, da: 0, l: 0 };
    const r = roleDef(sl.pos, sl.role);
    const add = (v) => { if (!v) return; for (const k of Object.keys(out)) out[k] += v[k] || 0; };
    if (r) add(r.v);
    if (sl.ins && sl.pos !== "GK") for (const [k, lv] of Object.entries(sl.ins)) { const I = INSTR[k]; if (I && lv) add(I.v[lv + 1]); }
    return out;
  }

  // Gán vai trò/chỉ đạo cho đội hình ra sân (gọi trong engine trận đấu)
  function assign(onPitch, players, tactics, isUser) {
    onPitch.forEach((sl, i) => {
      const p = players[sl.pid];
      const want = isUser && tactics.roles ? tactics.roles[i] : null;
      sl.role = want && roleDef(sl.pos, want) ? want : bestRole(p, sl.pos);
      sl.ins = isUser && tactics.ins && tactics.ins[i] ? Object.assign({}, tactics.ins[i]) : null;
    });
  }

  // Áp dụng mẫu chiến thuật cho CLB người chơi
  function applyPreset(club, key) {
    const pr = PRESETS[key];
    if (!pr) return;
    const t = club.tactics;
    Object.assign(t, pr.team);
    const slots = FC.players.FORMATIONS[t.formation];
    t.roles = slots.map((s) => { const g = groupOf(s[0]); return pr.roles[g] && ROLES[g][pr.roles[g]] ? pr.roles[g] : null; });
    t.ins = slots.map(() => null);
  }
  function ensureTactics(club, phil) {
    const t = club.tactics;
    teamDefaults(t, phil);
    const n = FC.players.FORMATIONS[t.formation].length;
    if (!Array.isArray(t.roles) || t.roles.length !== n) t.roles = new Array(n).fill(null);
    if (!Array.isArray(t.ins) || t.ins.length !== n) t.ins = new Array(n).fill(null);
    return t;
  }

  FC.tactics = { slotSuit, GROUP_OF, ROLES, INSTR, TEAM, PRESETS, PHIL_TEAM, groupOf, rolesFor, roleDef, suit, bestRole, teamDefaults, mods, vizShift, assign, applyPreset, ensureTactics };
})();
