/* Quốc tịch: mã FIFA -> [tên tiếng Việt, mã ISO2 cho cờ] */
(function () {
  const FC = (window.FC = window.FC || {});
  const N = {
    ENG: ["Anh", "gb-eng"], SCO: ["Scotland", "gb-sct"], WAL: ["Xứ Wales", "gb-wls"], NIR: ["Bắc Ireland", "GB"],
    IRL: ["Ireland", "IE"], ESP: ["Tây Ban Nha", "ES"], FRA: ["Pháp", "FR"], GER: ["Đức", "DE"], ITA: ["Ý", "IT"],
    POR: ["Bồ Đào Nha", "PT"], NED: ["Hà Lan", "NL"], BEL: ["Bỉ", "BE"], BRA: ["Brazil", "BR"], ARG: ["Argentina", "AR"],
    URU: ["Uruguay", "UY"], COL: ["Colombia", "CO"], ECU: ["Ecuador", "EC"], PAR: ["Paraguay", "PY"], MEX: ["Mexico", "MX"],
    USA: ["Mỹ", "US"], CAN: ["Canada", "CA"], JAM: ["Jamaica", "JM"], NOR: ["Na Uy", "NO"], SWE: ["Thụy Điển", "SE"],
    DEN: ["Đan Mạch", "DK"], ISL: ["Iceland", "IS"], SUI: ["Thụy Sĩ", "CH"], AUT: ["Áo", "AT"], CZE: ["Séc", "CZ"],
    SVK: ["Slovakia", "SK"], POL: ["Ba Lan", "PL"], HUN: ["Hungary", "HU"], CRO: ["Croatia", "HR"], SRB: ["Serbia", "RS"],
    SVN: ["Slovenia", "SI"], BIH: ["Bosnia", "BA"], ROU: ["Romania", "RO"], BUL: ["Bulgaria", "BG"], GRE: ["Hy Lạp", "GR"], ALB: ["Albania", "AL"],
    KOS: ["Kosovo", "XK"], TUR: ["Thổ Nhĩ Kỳ", "TR"], GEO: ["Georgia", "GE"], ARM: ["Armenia", "AM"], UKR: ["Ukraine", "UA"],
    RUS: ["Nga", "RU"], UZB: ["Uzbekistan", "UZ"], JPN: ["Nhật Bản", "JP"], KOR: ["Hàn Quốc", "KR"], VIE: ["Việt Nam", "VN"],
    CHI: ["Chile", "CL"], PER: ["Peru", "PE"], VEN: ["Venezuela", "VE"], PAN: ["Panama", "PA"], DOM: ["CH Dominica", "DO"],
    ZAM: ["Zambia", "ZM"], MNE: ["Montenegro", "ME"], TOG: ["Togo", "TG"], AUS: ["Úc", "AU"], MKD: ["Bắc Macedonia", "MK"],
    EQG: ["Guinea Xích Đạo", "GQ"], LTU: ["Litva", "LT"], ANG: ["Angola", "AO"], IDN: ["Indonesia", "ID"], SUR: ["Suriname", "SR"],
    FIN: ["Phần Lan", "FI"], CAF: ["Trung Phi", "CF"], GAB: ["Gabon", "GA"], GUF: ["Guyane (Pháp)", "GF"], LUX: ["Luxembourg", "LU"],
    KSA: ["Ả Rập Xê Út", "SA"],
    EGY: ["Ai Cập", "EG"], MAR: ["Ma-rốc", "MA"], ALG: ["Algeria", "DZ"], TUN: ["Tunisia", "TN"], SEN: ["Senegal", "SN"],
    CIV: ["Bờ Biển Ngà", "CI"], GHA: ["Ghana", "GH"], NGA: ["Nigeria", "NG"], CMR: ["Cameroon", "CM"], MLI: ["Mali", "ML"],
    BFA: ["Burkina Faso", "BF"], GUI: ["Guinea", "GN"], GNB: ["Guinea-Bissau", "GW"], GAM: ["Gambia", "GM"],
    COD: ["CHDC Congo", "CD"], RSA: ["Nam Phi", "ZA"], MOZ: ["Mozambique", "MZ"], ZIM: ["Zimbabwe", "ZW"], NZL: ["New Zealand", "NZ"],
    CHN: ["Trung Quốc", "CN"], THA: ["Thái Lan", "TH"], QAT: ["Qatar", "QA"], UAE: ["UAE", "AE"], IRN: ["Iran", "IR"], IRQ: ["Iraq", "IQ"],
    JOR: ["Jordan", "JO"], SYR: ["Syria", "SY"], OMA: ["Oman", "OM"], BHR: ["Bahrain", "BH"], KUW: ["Kuwait", "KW"], PHI: ["Philippines", "PH"],
    MAS: ["Malaysia", "MY"], SIN: ["Singapore", "SG"], LAO: ["Lào", "LA"], CAM: ["Campuchia", "KH"], MYA: ["Myanmar", "MM"], HKG: ["Hồng Kông", "HK"],
    LBY: ["Libya", "LY"], TAN: ["Tanzania", "TZ"], KEN: ["Kenya", "KE"], UGA: ["Uganda", "UG"], BEN: ["Benin", "BJ"], CPV: ["Cape Verde", "CV"],
    MTN: ["Mauritania", "MR"], SDN: ["Sudan", "SD"], NAM: ["Namibia", "NA"], BOT: ["Botswana", "BW"], MWI: ["Malawi", "MW"], LES: ["Lesotho", "LS"],
    COM: ["Comoros", "KM"], CGO: ["Congo", "CG"], NIG: ["Niger", "NE"], SLE: ["Sierra Leone", "SL"], LBR: ["Liberia", "LR"], ETH: ["Ethiopia", "ET"],
    HON: ["Honduras", "HN"], CRC: ["Costa Rica", "CR"], SLV: ["El Salvador", "SV"], GUA: ["Guatemala", "GT"], HAI: ["Haiti", "HT"], BOL: ["Bolivia", "BO"],
    CUW: ["Curaçao", "CW"], TRI: ["Trinidad & Tobago", "TT"], ISR: ["Israel", "IL"], CYP: ["Síp", "CY"], LVA: ["Latvia", "LV"], EST: ["Estonia", "EE"],
    BLR: ["Belarus", "BY"], AZE: ["Azerbaijan", "AZ"], KAZ: ["Kazakhstan", "KZ"], MDA: ["Moldova", "MD"], FRO: ["Quần đảo Faroe", "FO"], MLT: ["Malta", "MT"],
    CHA: ["Chad", "TD"], KGZ: ["Kyrgyzstan", "KG"], TJK: ["Tajikistan", "TJ"], IND: ["Ấn Độ", "IN"], PRK: ["Triều Tiên", "KP"], TPE: ["Đài Loan", "TW"], GUY: ["Guyana", "GY"],
  };

  function flag(code) {
    const n = N[code];
    if (!n) return "🏳️";
    const iso = n[1];
    if (iso.startsWith("gb-")) {
      const tag = iso.replace("-", "");
      return "\u{1F3F4}" + [...tag].map((c) => String.fromCodePoint(0xe0000 + c.charCodeAt(0))).join("") + "\u{E007F}";
    }
    return [...iso.toUpperCase()].map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65)).join("");
  }

  // Tên dùng để sinh cầu thủ trẻ học viện (tên ngẫu nhiên, không phải người thật)
  const NAMES = {
    ENG: {
      f: ["Jack", "Harry", "Oliver", "Charlie", "George", "Alfie", "Freddie", "Archie", "Leo", "Theo", "Oscar", "Max", "Finley", "Reggie", "Jayden", "Kai", "Tyler", "Ethan", "Callum", "Mason", "Louie", "Ronnie", "Jude", "Toby"],
      l: ["Smith", "Jones", "Taylor", "Brown", "Walker", "Wright", "Robinson", "Thompson", "Hughes", "Edwards", "Green", "Hall", "Wood", "Harris", "Clarke", "Bennett", "Cooper", "Ward", "Morris", "Turner", "Parker", "Shaw", "Mills", "Fletcher", "Barker", "Okafor", "Mensah", "Adeyemi"],
    },
    ESP: {
      f: ["Pablo", "Hugo", "Álvaro", "Mario", "Diego", "Javier", "Marcos", "Iker", "Unai", "Adrián", "Sergio", "Rubén", "Dani", "Aitor", "Nico"],
      l: ["García", "Martínez", "López", "Sánchez", "Pérez", "Gómez", "Fernández", "Ruiz", "Díaz", "Moreno", "Navarro", "Romero", "Torres", "Ramos", "Gil"],
    },
    FRA: {
      f: ["Lucas", "Hugo", "Enzo", "Mathis", "Nathan", "Théo", "Rayan", "Kylian", "Noah", "Yanis", "Sacha", "Bilal", "Mamadou", "Ibrahim"],
      l: ["Martin", "Bernard", "Dubois", "Durand", "Lefebvre", "Moreau", "Laurent", "Diallo", "Traoré", "Camara", "Koné", "Mendy", "Fofana", "Girard"],
    },
    GER: {
      f: ["Lukas", "Leon", "Finn", "Jonas", "Luca", "Felix", "Paul", "Niklas", "Tim", "Moritz", "Jannik", "Elias"],
      l: ["Müller", "Schmidt", "Schneider", "Fischer", "Weber", "Wagner", "Becker", "Hoffmann", "Koch", "Richter", "Klein", "Wolf"],
    },
    ITA: {
      f: ["Lorenzo", "Matteo", "Alessandro", "Francesco", "Andrea", "Riccardo", "Tommaso", "Gabriele", "Federico", "Davide"],
      l: ["Rossi", "Russo", "Ferrari", "Esposito", "Bianchi", "Romano", "Colombo", "Ricci", "Marino", "Greco", "Conti", "De Luca"],
    },
    POR: {
      f: ["João", "Rodrigo", "Tiago", "Diogo", "Gonçalo", "Rafael", "Martim", "Afonso", "Duarte", "Tomás"],
      l: ["Silva", "Santos", "Ferreira", "Pereira", "Oliveira", "Costa", "Rodrigues", "Martins", "Sousa", "Fernandes", "Gomes"],
    },
    BRA: {
      f: ["Gabriel", "Lucas", "Matheus", "Pedro", "Vitor", "Gustavo", "Kauã", "Endrick", "Vinícius", "Rafael", "Thiago", "Breno"],
      l: ["Silva", "Souza", "Oliveira", "Lima", "Pereira", "Costa", "Ribeiro", "Almeida", "Carvalho", "Rocha", "Barbosa", "Nunes"],
    },
    NED: {
      f: ["Daan", "Sem", "Milan", "Luuk", "Thijs", "Bram", "Jesse", "Ruben", "Noah", "Xavi"],
      l: ["de Jong", "Jansen", "de Vries", "van den Berg", "Bakker", "Visser", "Smit", "Meijer", "Mulder", "de Boer"],
    },
    ARG: {
      f: ["Santiago", "Mateo", "Thiago", "Valentín", "Franco", "Agustín", "Lautaro", "Joaquín", "Tomás", "Facundo", "Benjamín", "Nicolás", "Gonzalo"],
      l: ["González", "Rodríguez", "Fernández", "López", "Martínez", "Pérez", "Romero", "Sosa", "Acosta", "Medina", "Benítez", "Herrera", "Aguirre"],
    },
    USA: {
      f: ["Liam", "Noah", "Caleb", "Owen", "Mason", "Gavin", "Brandon", "Diego", "Logan", "Cole", "Jaden", "Tyler"],
      l: ["Johnson", "Williams", "Miller", "Davis", "Anderson", "Thomas", "Jackson", "White", "Moore", "Reyna", "Adams", "Hernandez"],
    },
    KSA: {
      f: ["Mohammed", "Abdullah", "Fahad", "Saud", "Faisal", "Nawaf", "Turki", "Khalid", "Sultan", "Abdulrahman", "Hamad", "Yasser"],
      l: ["Al-Shehri", "Al-Dosari", "Al-Ghamdi", "Al-Harbi", "Al-Qahtani", "Al-Otaibi", "Al-Zahrani", "Al-Malki", "Al-Mutairi", "Al-Anazi", "Al-Shahrani"],
    },
  };
  Object.assign(NAMES, {
    SCO: { f: ["Lewis", "Callum", "Ryan", "Jamie", "Scott", "Euan", "Fraser", "Ross", "Kieran", "Lyall", "Calum", "Rory"], l: ["MacDonald", "Campbell", "Stewart", "Robertson", "Fraser", "McLean", "Murray", "Reid", "Ferguson", "McGregor", "Paterson", "Henderson"] },
    BEL: { f: ["Arthur", "Louis", "Lucas", "Jules", "Noah", "Victor", "Mathis", "Wout", "Senne", "Yari", "Bilal", "Arne"], l: ["Peeters", "Janssens", "Maes", "Jacobs", "Mertens", "Willems", "Claes", "Goossens", "Wouters", "De Smet", "Dubois", "Lambert"] },
    TUR: { f: ["Emre", "Burak", "Mert", "Arda", "Kerem", "Yusuf", "Berkay", "Ozan", "Kaan", "Efe", "Barış", "Semih"], l: ["Yılmaz", "Kaya", "Demir", "Şahin", "Çelik", "Yıldız", "Öztürk", "Aydın", "Arslan", "Doğan", "Kılıç", "Aslan"] },
    GRE: { f: ["Giorgos", "Dimitris", "Kostas", "Nikos", "Giannis", "Christos", "Vasilis", "Thanasis", "Panagiotis", "Stelios"], l: ["Papadopoulos", "Pappas", "Georgiou", "Nikolaou", "Konstantinou", "Ioannou", "Vlachos", "Karagiannis", "Oikonomou", "Makris"] },
    DEN: { f: ["Mikkel", "Mads", "Rasmus", "Jonas", "Oliver", "Victor", "Magnus", "Frederik", "Anders", "Kasper"], l: ["Jensen", "Nielsen", "Hansen", "Pedersen", "Andersen", "Christensen", "Larsen", "Sørensen", "Rasmussen", "Poulsen"] },
    NOR: { f: ["Ola", "Sander", "Jonas", "Magnus", "Erik", "Kristian", "Fredrik", "Sindre", "Tobias", "Håkon"], l: ["Hansen", "Johansen", "Olsen", "Larsen", "Andersen", "Nilsen", "Berg", "Haugen", "Bakke", "Strand"] },
    SWE: { f: ["Erik", "Viktor", "Oscar", "Hugo", "Isak", "Filip", "Gustav", "Elias", "Albin", "Anton"], l: ["Andersson", "Johansson", "Karlsson", "Nilsson", "Eriksson", "Larsson", "Olsson", "Persson", "Svensson", "Gustafsson"] },
    CZE: { f: ["Jakub", "Tomáš", "Lukáš", "Ondřej", "Adam", "Matěj", "David", "Vojtěch", "Filip", "Pavel"], l: ["Novák", "Svoboda", "Novotný", "Dvořák", "Černý", "Procházka", "Kučera", "Veselý", "Horák", "Němec"] },
    POL: { f: ["Jakub", "Kacper", "Michał", "Bartosz", "Mateusz", "Filip", "Kamil", "Szymon", "Patryk", "Dawid"], l: ["Nowak", "Kowalski", "Wiśniewski", "Wójcik", "Kamiński", "Lewandowski", "Zieliński", "Szymański", "Woźniak", "Kozłowski"] },
    CRO: { f: ["Luka", "Ivan", "Marko", "Josip", "Ante", "Mateo", "Petar", "Dario", "Tomislav", "Nikola"], l: ["Horvat", "Kovačević", "Babić", "Marić", "Jurić", "Novak", "Knežević", "Vuković", "Perić", "Pavlović"] },
    MEX: { f: ["José", "Luis", "Juan", "Carlos", "Diego", "Jesús", "Alejandro", "Érick", "Santiago", "Uriel", "Ángel", "Brandon"], l: ["Hernández", "García", "Martínez", "López", "González", "Rodríguez", "Sánchez", "Ramírez", "Flores", "Gutiérrez", "Vázquez", "Romo"] },
    COL: { f: ["Juan", "Andrés", "Santiago", "Camilo", "Sebastián", "Jhon", "Yerson", "Kevin", "Brayan", "Daniel"], l: ["Rodríguez", "Gómez", "Martínez", "Restrepo", "Mosquera", "Valencia", "Cuesta", "Rentería", "Palacios", "Castaño"] },
    JPN: { f: ["Haruto", "Sota", "Yuto", "Ren", "Kaito", "Daiki", "Takumi", "Shota", "Riku", "Kenta", "Yuki", "Hiroki"], l: ["Sato", "Suzuki", "Takahashi", "Tanaka", "Watanabe", "Ito", "Yamamoto", "Nakamura", "Kobayashi", "Kato", "Yoshida", "Matsumoto"] },
    KOR: { f: ["Min-jun", "Seo-jun", "Ji-ho", "Do-yoon", "Jun-woo", "Hyun-woo", "Ji-hoon", "Sung-min", "Tae-hee", "Jae-sung"], l: ["Kim", "Lee", "Park", "Choi", "Jung", "Kang", "Cho", "Yoon", "Jang", "Lim"] },
    CHN: { f: ["Wei", "Hao", "Jun", "Lei", "Peng", "Yang", "Xin", "Bo", "Tao", "Chen", "Long", "Yu"], l: ["Wang", "Li", "Zhang", "Liu", "Chen", "Yang", "Zhao", "Huang", "Zhou", "Wu", "Xu", "Sun"] },
    VIE: { f: ["Văn Hậu", "Quang Hải", "Tiến Linh", "Hoàng Đức", "Văn Toàn", "Thành Chung", "Xuân Mạnh", "Tuấn Anh", "Minh Trọng", "Đình Bắc", "Văn Khang", "Thái Sơn", "Văn Vĩ", "Hữu Thắng"], l: ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Phan", "Vũ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô"] },
    THA: { f: ["Chanathip", "Supachok", "Theerathon", "Ekanit", "Suphanat", "Bordin", "Sarach", "Patiwat", "Weerathep", "Jakkit"], l: ["Songkrasin", "Sarachat", "Bunmathan", "Panya", "Mueanta", "Phala", "Yooyen", "Khammai", "Pomphan", "Wongsa"] },
    ARA: { f: ["Ahmed", "Mohamed", "Ali", "Omar", "Hassan", "Khalid", "Youssef", "Abdullah", "Saeed", "Hamad", "Rashid", "Salem"], l: ["Al-Haydos", "Al-Mansoori", "Hassan", "Al-Hammadi", "Al-Kaabi", "Saad", "Al-Marri", "Al-Rawi", "Mubarak", "Al-Shamsi", "Ibrahim", "Khalfan"] },
    EGY: { f: ["Mohamed", "Ahmed", "Mahmoud", "Omar", "Mostafa", "Karim", "Hossam", "Amr", "Ziad", "Emam"], l: ["Salah", "Hassan", "Fathy", "Ashour", "Abdelmonem", "Zizo", "Trezeguet", "Hamdy", "Ibrahim", "Gaber"] },
    MAR: { f: ["Youssef", "Achraf", "Hamza", "Ayoub", "Soufiane", "Anass", "Ilias", "Zakaria", "Bilal", "Yahya"], l: ["El Kaabi", "Bennani", "Alaoui", "El Idrissi", "Tazi", "Berrada", "Amrani", "Chakir", "Ouahbi", "Rahimi"] },
    RSA: { f: ["Thabo", "Sipho", "Teboho", "Themba", "Lebo", "Bongani", "Mduduzi", "Relebohile", "Siyabonga", "Khuliso"], l: ["Mokoena", "Dlamini", "Nkosi", "Zwane", "Mofokeng", "Ndlovu", "Shabalala", "Mudau", "Sithole", "Khumalo"] },
  });
  // Quốc tịch dùng khi sinh cầu thủ cho từng quốc gia giải đấu (mã giải -> bộ tên)
  FC.NAME_POOL = {
    ENG: "ENG", ESP: "ESP", ITA: "ITA", GER: "GER", FRA: "FRA", POR: "POR", NED: "NED", KSA: "KSA", USA: "USA", ARG: "ARG", BRA: "BRA",
    SCO: "SCO", BEL: "BEL", TUR: "TUR", GRE: "GRE", AUT: "GER", SUI: "GER", DEN: "DEN", NOR: "NOR", SWE: "SWE", CZE: "CZE", POL: "POL", CRO: "CRO",
    MEX: "MEX", COL: "COL", JPN: "JPN", KOR: "KOR", CHN: "CHN", AUS: "ENG", VIE: "VIE", THA: "THA", QAT: "ARA", UAE: "ARA", EGY: "EGY", MAR: "MAR", RSA: "RSA",
  };

  FC.NATIONS = N;
  FC.NAMES = NAMES;
  FC.flag = flag;
  FC.natName = (c) => (N[c] ? N[c][0] : c);
})();
