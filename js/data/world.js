/*
 * Cấu hình thế giới bóng đá: các giải, hệ thống lên/xuống hạng, suất dự cúp châu lục.
 *
 * Mỗi CLB được khai báo dạng mảng gọn:
 *  [id, tên, tên ngắn, thành phố, năm thành lập, sân, sức chứa, "màu1 màu2 màu3", kiểu huy hiệu (s|r|t),
 *   uy tín (0-100), ngân sách chuyển nhượng (triệu €), sơ đồ, cấp học viện (1-5),
 *   "HLV|quốc tịch|tuổi(2025)|triết lý|năng lực(1-100)",
 *   "Cầu thủ,VT,tuổi(2025),OVR,QT[,tiềm năng];..." ]
 * Cầu thủ được liệt kê là cầu thủ thật; trò chơi sẽ tự bổ sung cầu thủ để đủ đội hình.
 */
(function () {
  const FC = (window.FC = window.FC || {});

  FC.LEAGUES = {
    ENG1: { floor: 72, country: "ENG", name: "Ngoại hạng Anh", short: "NHA", tier: 1, down: "ENG2", relegate: 3, color: "#7b2ff7", tv: 2.2, prize: 60, cup: "Cúp FA" },
    ENG2: { floor: 64, country: "ENG", name: "Hạng Nhất Anh (Championship)", short: "CHA", tier: 2, up: "ENG1", promote: 2, playoff: "semis", color: "#2f6fed", tv: 0.35, prize: 8 },
    ESP1: { floor: 70, country: "ESP", name: "La Liga", short: "LIGA", tier: 1, down: "ESP2", relegate: 3, color: "#ee3a43", tv: 1.3, prize: 35, cup: "Cúp Nhà vua" },
    ESP2: { floor: 61, country: "ESP", name: "Segunda División", short: "SEG", tier: 2, up: "ESP1", promote: 2, playoff: "semis", color: "#c43b6b", tv: 0.15, prize: 4 },
    ITA1: { floor: 70, country: "ITA", name: "Serie A", short: "SA", tier: 1, down: "ITA2", relegate: 3, color: "#0a5bd3", tv: 1.1, prize: 32, cup: "Coppa Italia" },
    ITA2: { floor: 60, country: "ITA", name: "Serie B", short: "SB", tier: 2, up: "ITA1", promote: 2, playoff: "semis", color: "#2c8b4a", tv: 0.12, prize: 3 },
    GER1: { floor: 69, country: "GER", name: "Bundesliga", short: "BL", tier: 1, down: "GER2", relegate: 2, barrage: true, color: "#d20515", tv: 1.2, prize: 33, cup: "DFB-Pokal" },
    GER2: { floor: 61, country: "GER", name: "2. Bundesliga", short: "BL2", tier: 2, up: "GER1", promote: 2, color: "#8a1c1c", tv: 0.2, prize: 4 },
    FRA1: { floor: 67, country: "FRA", name: "Ligue 1", short: "L1", tier: 1, down: "FRA2", relegate: 2, barrage: true, color: "#0b2a5b", tv: 0.6, prize: 22, cup: "Coupe de France" },
    FRA2: { floor: 59, country: "FRA", name: "Ligue 2", short: "L2", tier: 2, up: "FRA1", promote: 2, color: "#5b6b8b", tv: 0.08, prize: 2 },
    NED1: { floor: 63, country: "NED", name: "Eredivisie", short: "ERE", tier: 1, color: "#e8641b", tv: 0.25, prize: 10, cup: "KNVB Beker" },
    POR1: { floor: 62, country: "POR", name: "Liga Portugal", short: "LPO", tier: 1, color: "#0c6b3a", tv: 0.25, prize: 10, cup: "Taça de Portugal" },
    KSA1: { floor: 64, country: "KSA", name: "Saudi Pro League", short: "SPL", tier: 1, color: "#0f7a3e", tv: 0.5, prize: 15, cup: "King's Cup" },
    USA1: { floor: 63, country: "USA", name: "Major League Soccer", short: "MLS", tier: 1, color: "#1d3c78", tv: 0.3, prize: 8, cup: "US Open Cup", closed: "MLS không có xuống hạng (giống thực tế)." },
    ARG1: { floor: 63, country: "ARG", name: "Liga Profesional Argentina", short: "LPF", tier: 1, color: "#5aa9e6", tv: 0.15, prize: 6, cup: "Copa Argentina" },
    BRA1: { floor: 65, country: "BRA", name: "Brasileirão Série A", short: "BRA", tier: 1, color: "#f2c200", tv: 0.3, prize: 10, cup: "Copa do Brasil" },
    // ===== Châu Âu mở rộng =====
    TUR1: { floor: 62, country: "TUR", name: "Süper Lig", short: "SÜP", tier: 1, color: "#e30a17", tv: 0.3, prize: 10, cup: "Cúp Thổ Nhĩ Kỳ", closed: "Giải đóng trong game." },
    BEL1: { floor: 61, country: "BEL", name: "Jupiler Pro League", short: "JPL", tier: 1, color: "#c8102e", tv: 0.15, prize: 6, cup: "Cúp Bỉ", closed: "Giải đóng trong game." },
    SCO1: { floor: 57, country: "SCO", name: "Scottish Premiership", short: "SPFL", tier: 1, color: "#4b2e83", tv: 0.12, prize: 4, cup: "Cúp Scotland", closed: "Giải đóng trong game." },
    GRE1: { floor: 59, country: "GRE", name: "Super League Hy Lạp", short: "SLG", tier: 1, color: "#0d5eaf", tv: 0.08, prize: 3, cup: "Cúp Hy Lạp", closed: "Giải đóng trong game." },
    AUT1: { floor: 59, country: "AUT", name: "Bundesliga Áo", short: "ÖBL", tier: 1, color: "#ed2939", tv: 0.08, prize: 3, cup: "ÖFB-Cup", closed: "Giải đóng trong game." },
    SUI1: { floor: 59, country: "SUI", name: "Super League Thụy Sĩ", short: "SSL", tier: 1, color: "#d52b1e", tv: 0.08, prize: 3, cup: "Cúp Thụy Sĩ", closed: "Giải đóng trong game." },
    DEN1: { floor: 58, country: "DEN", name: "Superliga Đan Mạch", short: "SLD", tier: 1, color: "#c60c30", tv: 0.08, prize: 3, cup: "Cúp Đan Mạch", closed: "Giải đóng trong game." },
    CZE1: { floor: 57, country: "CZE", name: "Chance Liga (Séc)", short: "CZL", tier: 1, color: "#11457e", tv: 0.06, prize: 2, cup: "Cúp Séc", closed: "Giải đóng trong game." },
    POL1: { floor: 57, country: "POL", name: "Ekstraklasa", short: "EKS", tier: 1, color: "#dc143c", tv: 0.08, prize: 3, cup: "Cúp Ba Lan", closed: "Giải đóng trong game." },
    CRO1: { floor: 56, country: "CRO", name: "SuperSport HNL", short: "HNL", tier: 1, color: "#171796", tv: 0.05, prize: 2, cup: "Cúp Croatia", closed: "Giải đóng trong game." },
    NOR1: { floor: 56, country: "NOR", name: "Eliteserien", short: "ELI", tier: 1, color: "#ba0c2f", tv: 0.06, prize: 2, cup: "Cúp Na Uy", closed: "Giải đóng trong game (mùa 2026 theo năm dương lịch)." },
    SWE1: { floor: 56, country: "SWE", name: "Allsvenskan", short: "ALL", tier: 1, color: "#006aa7", tv: 0.06, prize: 2, cup: "Svenska Cupen", closed: "Giải đóng trong game (mùa 2026 theo năm dương lịch)." },
    // ===== Châu Mỹ mở rộng =====
    MEX1: { floor: 62, country: "MEX", name: "Liga MX", short: "LMX", tier: 1, color: "#1a7a3d", tv: 0.3, prize: 8, cup: "Copa MX", closed: "Liga MX không có xuống hạng (giống thực tế)." },
    COL1: { floor: 57, country: "COL", name: "Liga BetPlay (Colombia)", short: "COL", tier: 1, color: "#fcd116", tv: 0.05, prize: 2, cup: "Copa Colombia", closed: "Giải đóng trong game." },
    // ===== Châu Á =====
    JPN1: { floor: 60, country: "JPN", name: "J1 League", short: "J1", tier: 1, color: "#bc002d", tv: 0.15, prize: 5, cup: "Cúp Hoàng đế", closed: "Giải đóng trong game." },
    KOR1: { floor: 58, country: "KOR", name: "K League 1", short: "K1", tier: 1, color: "#003478", tv: 0.08, prize: 3, cup: "Korea Cup", closed: "Giải đóng trong game." },
    CHN1: { floor: 57, country: "CHN", name: "Chinese Super League", short: "CSL", tier: 1, color: "#de2910", tv: 0.1, prize: 4, cup: "Cúp FA Trung Quốc", closed: "Giải đóng trong game." },
    QAT1: { floor: 58, country: "QAT", name: "Qatar Stars League", short: "QSL", tier: 1, color: "#8a1538", tv: 0.15, prize: 5, cup: "Emir Cup", closed: "Giải đóng trong game." },
    UAE1: { floor: 58, country: "UAE", name: "UAE Pro League", short: "UPL", tier: 1, color: "#00732f", tv: 0.15, prize: 5, cup: "President's Cup", closed: "Giải đóng trong game." },
    AUS1: { floor: 55, country: "AUS", name: "A-League Men", short: "ALM", tier: 1, color: "#ff6a13", tv: 0.05, prize: 2, cup: "Australia Cup", closed: "A-League không có xuống hạng (giống thực tế)." },
    THA1: { floor: 53, country: "THA", name: "Thai League 1", short: "T1", tier: 1, color: "#2d2a4a", tv: 0.04, prize: 1.5, cup: "Thai FA Cup", closed: "Giải đóng trong game." },
    VIE1: { floor: 51, country: "VIE", name: "LPBank V.League 1", short: "VL1", tier: 1, color: "#da251d", tv: 0.03, prize: 1, cup: "Cúp Quốc gia", closed: "Giải đóng trong game." },
    // ===== Châu Phi =====
    EGY1: { floor: 55, country: "EGY", name: "Egyptian Premier League", short: "EPL", tier: 1, color: "#c8102e", tv: 0.05, prize: 2, cup: "Cúp Ai Cập", closed: "Giải đóng trong game." },
    MAR1: { floor: 55, country: "MAR", name: "Botola Pro", short: "BOT", tier: 1, color: "#c1272d", tv: 0.04, prize: 2, cup: "Coupe du Trône", closed: "Giải đóng trong game." },
    RSA1: { floor: 53, country: "RSA", name: "Betway Premiership", short: "PSL", tier: 1, color: "#007749", tv: 0.04, prize: 2, cup: "Nedbank Cup", closed: "Giải đóng trong game." },
  };

  // Thứ tự hiển thị nhóm giải theo quốc gia
  FC.COUNTRY_ORDER = ["ENG", "ESP", "ITA", "GER", "FRA", "POR", "NED", "TUR", "BEL", "SCO", "GRE", "AUT", "SUI", "DEN", "CZE", "POL", "CRO", "NOR", "SWE",
    "BRA", "ARG", "COL", "MEX", "USA", "KSA", "QAT", "UAE", "JPN", "KOR", "CHN", "AUS", "THA", "VIE", "EGY", "MAR", "RSA"];

  FC.CONTINENT_NAMES = { EU: "🌍 Châu Âu", AM: "🌎 Châu Mỹ", AS: "🌏 Châu Á", AF: "🌍 Châu Phi" };
  const CONT_OF = { USA: "AM", MEX: "AM", BRA: "AM", ARG: "AM", COL: "AM", KSA: "AS", QAT: "AS", UAE: "AS", JPN: "AS", KOR: "AS", CHN: "AS", AUS: "AS", THA: "AS", VIE: "AS", EGY: "AF", MAR: "AF", RSA: "AF" };
  FC.continentOf = (country) => CONT_OF[country] || "EU";

  // Cúp châu lục: số suất theo giải (lấy theo thứ hạng mùa trước, mùa đầu theo uy tín)
  // after: giải lấy suất tiếp sau các đội đã dự cúp kia (C2 lấy đội xếp sau nhóm dự C1)
  FC.CONTINENTAL = {
    ucl: { name: "Cúp C1 châu Âu", short: "C1", color: "#1e88e5", groups: 8, day: 2, prize: 25, tv: 3.5, tvWin: 2.1, conf: 25,
      slots: { ENG1: 5, ESP1: 5, ITA1: 4, GER1: 4, FRA1: 3, POR1: 2, NED1: 2, TUR1: 2, BEL1: 1, SCO1: 1, AUT1: 1, GRE1: 1, CZE1: 1 } },
    uel: { name: "Cúp C2 châu Âu", short: "C2", color: "#ff7a00", groups: 8, day: 4, prize: 8, tv: 1.2, tvWin: 0.6, conf: 15, after: "ucl",
      slots: { ENG1: 3, ESP1: 3, ITA1: 3, GER1: 3, FRA1: 2, POR1: 2, NED1: 2, TUR1: 2, BEL1: 2, SCO1: 1, AUT1: 1, GRE1: 2, SUI1: 2, DEN1: 1, CZE1: 1, POL1: 1, NOR1: 1 } },
    lib: { name: "Copa Libertadores", short: "LIB", color: "#c9a227", groups: 4, day: 3, prize: 8, tv: 0.8, tvWin: 0.5, conf: 25,
      slots: { BRA1: 7, ARG1: 6, COL1: 3 } },
    ccc: { name: "CONCACAF Champions Cup", short: "CCC", color: "#0aa58f", groups: 4, day: 3, prize: 5, tv: 0.5, tvWin: 0.3, conf: 20,
      slots: { MEX1: 8, USA1: 8 } },
    acl: { name: "AFC Champions League Elite", short: "ACL", color: "#d62e5c", groups: 4, day: 2, prize: 10, tv: 0.6, tvWin: 0.4, conf: 22,
      slots: { KSA1: 3, JPN1: 3, KOR1: 2, CHN1: 1, QAT1: 2, UAE1: 2, AUS1: 1, THA1: 1, VIE1: 1 } },
    caf: { name: "CAF Champions League", short: "CAF", color: "#2e7d32", groups: 4, day: 2, prize: 4, tv: 0.3, tvWin: 0.2, conf: 20,
      slots: { EGY1: 6, MAR1: 5, RSA1: 5 } },
  };
  // Cúp châu lục chính của một giải: { cid, n, name } hoặc null
  FC.contOf = function (lid) {
    for (const [cid, C] of Object.entries(FC.CONTINENTAL)) if (!C.after && C.slots[lid]) return { cid, n: C.slots[lid], name: C.name };
    return null;
  };
  FC.contSecond = function (lid) {
    for (const [cid, C] of Object.entries(FC.CONTINENTAL)) if (C.after && C.slots[lid]) return { cid, n: C.slots[lid], name: C.name, from: (FC.CONTINENTAL[C.after].slots[lid] || 0) };
    return null;
  };

  // Triết lý bóng đá
  FC.PHILOSOPHIES = {
    control: { name: "Kiểm soát bóng (Juego de Posición)", short: "Kiểm soát", mid: 0.02, att: 0.006, def: 0, poss: 0.05, press: 2, tempo: 0, men: 1, desc: "Kiểm soát bóng, chuyền ngắn, chiếm ưu thế khu trung tuyến. Cần cầu thủ chuyền bóng tốt." },
    gegen: { name: "Gegenpressing", short: "Gegenpress", mid: 0.015, att: 0.015, def: -0.004, poss: 0.025, press: 2, tempo: 2, men: 1, fatigue: 0.15, desc: "Đoạt bóng ngay sau khi mất, pressing tầm cao, chuyển trạng thái cực nhanh. Cầu thủ mệt nhanh hơn." },
    counter: { name: "Phản công tốc độ", short: "Phản công", mid: -0.006, att: 0.018, def: 0.012, poss: -0.05, press: 0, tempo: 2, men: -1, bigChance: 0.04, desc: "Lùi sâu chờ thời, khai thác khoảng trống sau lưng hàng thủ bằng tốc độ." },
    park: { name: "Phòng ngự số đông (Catenaccio)", short: "Phòng ngự", mid: -0.006, att: -0.018, def: 0.035, poss: -0.045, press: 0, tempo: 0, men: -2, desc: "Kỷ luật, chặt chẽ, ưu tiên giữ sạch lưới. Khó bị đánh bại nhưng ít bàn thắng." },
    direct: { name: "Bóng dài trực diện", short: "Trực diện", mid: -0.012, att: 0.012, def: 0.01, poss: -0.03, press: 1, tempo: 2, men: 0, desc: "Đưa bóng nhanh lên phía trên, tranh chấp bóng hai, tận dụng tiền đạo cao to." },
    wing: { name: "Tấn công biên", short: "Đánh biên", mid: 0, att: 0.015, def: -0.003, poss: 0.01, press: 1, tempo: 1, men: 1, desc: "Khai thác hai hành lang cánh, tạt bóng và xâm nhập từ biên." },
    pragmatic: { name: "Thực dụng", short: "Thực dụng", mid: 0.008, att: 0.008, def: 0.008, poss: 0, press: 1, tempo: 1, men: 0, desc: "Linh hoạt theo đối thủ, cân bằng giữa công và thủ, ưu tiên kết quả." },
  };

  FC.WORLD = { clubs: [], byLeague: {} };

  function parsePlayers(str) {
    if (!str) return [];
    return str.split(";").map((s) => s.trim()).filter(Boolean).map((s) => {
      const a = s.split(",").map((x) => x.trim());
      return [a[0], a[1], +a[2], +a[3], a[4], a[5] ? +a[5] : undefined];
    });
  }

  FC.addClubs = function (leagueId, rows) {
    const L = FC.LEAGUES[leagueId];
    for (const r of rows) {
      const [id, name, short, city, founded, stadium, cap, colors, crest, rep, money, formation, academy, mgr, players] = r;
      const m = (mgr || "").split("|");
      const club = {
        id, name, short, city, founded, stadium, cap, colors: colors.split(" ").map((c) => "#" + c),
        crest: { s: "shield", r: "round", t: "stripes" }[crest] || "shield", rep, money, formation, academy: academy || 2,
        league: leagueId, country: L.country,
        manager: m[0] ? { name: m[0], nat: m[1], age: +m[2], phil: m[3] || "pragmatic", rating: +m[4] || 70 } : null,
        players: parsePlayers(players),
      };
      FC.WORLD.clubs.push(club);
      (FC.WORLD.byLeague[leagueId] = FC.WORLD.byLeague[leagueId] || []).push(club);
    }
  };

  // Bổ sung cầu thủ thật cho CLB đã khai báo (bỏ qua nếu tên đã có ở CLB khác)
  FC.addPlayers = function (clubId, str) {
    const c = FC.WORLD.clubs.find((x) => x.id === clubId);
    if (!c) return;
    if (!FC._names) { FC._names = new Set(); for (const k of FC.WORLD.clubs) for (const p of k.players) FC._names.add(p[0]); }
    for (const p of parsePlayers(str)) {
      if (FC._names.has(p[0])) continue;
      FC._names.add(p[0]);
      c.players.push(p);
    }
  };

  // Cầu thủ tự do đầu game (hết hợp đồng hè 2026)
  FC.FREE_AGENTS = [];
  FC.addFreeAgents = function (str) { FC.FREE_AGENTS.push(...parsePlayers(str)); };
})();
