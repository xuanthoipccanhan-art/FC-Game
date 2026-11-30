/* Bổ sung cầu thủ thật cho các CLB còn thiếu dữ liệu.
 * Dựa trên đội hình tới giữa năm 2026 (tuổi tính tại năm 2025). Nếu cầu thủ đã có ở CLB khác thì bỏ qua.
 * Game tự sinh thêm cầu thủ để đủ đội hình. */
(function () {
  const A = FC.addPlayers;

  // ===== Ligue 1 =====
  A("sb29", "Grégoire Coudert,GK,26,74,FRA;Brendan Chardonnet,CB,30,74,FRA;Bradley Locko,LB,23,74,FRA;Kenny Lala,RB,34,72,FRA;Hugo Magnetti,CM,27,74,FRA;Kamory Doumbia,CAM,22,74,MLI,80;Romain Del Castillo,RW,29,76,FRA;Mathias Pereira Lage,LW,28,74,FRA;Ludovic Ajorque,ST,31,74,FRA");
  A("aja", "Donovan Léon,GK,32,73,GUF;Gabriel Osho,CB,26,72,NGA;Elisha Owusu,CDM,27,73,GHA;Gauthier Hein,CAM,29,73,FRA;Hamed Junior Traorè,CAM,25,74,CIV;Lassine Sinayoko,ST,25,74,MLI");
  A("sco", "Hervé Koffi,GK,28,72,BFA;Jordan Lefort,CB,31,71,FRA;Haris Belkebla,CDM,31,71,ALG;Himad Abdelli,CAM,25,75,ALG;Sidiki Chérif,ST,18,72,FRA,83");
  A("hac", "Arthur Desmas,GK,31,72,FRA;Étienne Youté Kinkoué,CB,23,72,FRA;Loïc Nego,RB,34,70,HUN;Abdoulaye Touré,CM,31,72,GUI;Yassine Kechta,CAM,23,72,MAR;Rassoul Ndiaye,CM,23,72,SEN");
  A("fcl", "Yvon Mvogo,GK,31,74,SUI;Montassar Talbi,CB,27,73,TUN;Laurent Abergel,CDM,32,73,FRA;Arthur Avom,CM,21,71,CMR,78;Pablo Pagis,LW,22,72,FRA,78;Bamba Dieng,ST,25,72,SEN");
  A("pfc", "Obed Nkambadio,GK,22,71,FRA;Otávio,CB,31,73,BRA;Maxime Lopez,CM,27,75,FRA;Pierre Lees-Melou,CM,32,74,FRA;Ilan Kebbal,CAM,27,77,ALG;Moses Simon,LW,30,75,NGA;Jean-Philippe Krasso,ST,28,73,CIV;Willem Geubbels,ST,23,72,FRA");

  // ===== La Liga (đội lên hạng) =====
  A("rac", "Jokin Ezkieta,GK,29,71,ESP;Íñigo Vicente,CAM,27,75,ESP;Andrés Martín,LW,26,74,ESP;Juan Carlos Arana,ST,25,73,ESP;Peio Canales,CM,20,71,ESP,80");
  A("dep", "Germán Parreño,GK,32,71,ESP;Mario Soriano,CAM,23,74,ESP;Yeremay Hernández,LW,22,77,ESP,84;David Mella,RW,20,73,ESP,82;Zakaria Eddahchouri,ST,25,72,NED");
  A("mal", "Alfonso Herrero,GK,31,70,ESP;Einar Galilea,CB,31,70,ESP;Juanpe,CB,33,69,ESP;Dani Lorenzo,CM,22,71,ESP;Antoñito Cordero,LW,18,72,ESP,84;Chupe,ST,24,72,ESP");

  // ===== Serie A (đội lên hạng) =====
  A("ven", "Filip Stanković,GK,23,74,SRB,79;Antonio Candela,RB,25,71,ITA;Issa Doumbia,CM,21,72,ITA,79;Gianluca Busio,CM,23,73,USA;John Yeboah,LW,25,73,ECU;Christian Gytkjær,ST,35,69,DEN");
  A("fro", "Michele Cerofolini,GK,26,70,ITA;Anthony Oyono,LB,24,70,GAB;Gabriele Calvani,CM,22,70,ITA;Farès Ghedjemis,RW,23,71,FRA");
  A("mon", "Semuel Pizzignacco,GK,23,71,ITA;Andrea Carboni,CB,24,72,ITA;Matteo Pessina,CM,28,74,ITA;Patrick Ciurria,RW,30,72,ITA;Dany Mota,ST,27,73,POR");

  // ===== Bundesliga (đội lên hạng) =====
  A("elv", "Nicolas Kristof,GK,26,71,GER;Lukas Pinckert,RB,25,70,GER;Robin Fellhauer,CM,27,70,GER;Muhammed Damar,CAM,21,71,GER;Younes Ebnoutalib,ST,22,72,GER");
  A("s04", "Loris Karius,GK,32,72,GER;Nikola Katić,CB,28,73,CRO;Timo Becker,CB,28,71,GER;Kenan Karaman,ST,31,73,TUR;Ron Schallenberg,CDM,26,72,GER;Christopher Antwi-Adjei,LW,31,70,GHA;Mehmet Aydın,RB,23,71,GER");
  A("scp07", "Dennis Seimen,GK,19,70,GER;Laurin Curda,RB,22,69,GER;Felix Götze,CB,27,70,GER;Filip Bilbija,ST,25,71,GER;Sven Michel,ST,35,68,GER");

  // ===== Championship =====
  A("shu", "Michael Cooper,GK,25,73,ENG;Harrison Burrows,LB,23,73,ENG;Vinícius Souza,CDM,26,74,BRA;Gustavo Hamer,CAM,28,76,NED;Callum O'Hare,CAM,27,73,ENG;Tyrese Campbell,ST,25,72,ENG");
  A("nor", "Vladan Kovačević,GK,27,73,BIH;Kellen Fisher,RB,21,71,ENG;Kenny McLean,CM,33,72,SCO;Borja Sainz,LW,24,75,ESP;Josh Sargent,ST,25,75,USA;Ante Crnac,ST,21,72,CRO");
  A("wat", "Egil Selvik,GK,28,71,NOR;Mattie Pollock,CB,24,71,ENG;Imrân Louza,CM,26,73,MAR;Edo Kayembe,CM,27,72,COD;Rocco Vata,LW,20,71,IRL,78;Vakoun Bayo,ST,28,71,CIV");
  A("wba", "Josh Griffiths,GK,23,71,ENG;Kyle Bartley,CB,34,70,ENG;Alex Mowatt,CM,30,71,ENG;Jed Wallace,RW,31,71,ENG;Josh Maja,ST,26,72,NGA");
  A("sto", "Viktor Johansson,GK,26,72,SWE;Ben Wilmot,CB,25,71,ENG;Bae Jun-ho,CAM,22,72,KOR,79;Million Manhoef,RW,23,72,NED;Lewis Baker,CM,30,70,ENG");
  A("mil", "Lukas Jensen,GK,26,71,DEN;Japhet Tanganga,CB,26,72,ENG;Jake Cooper,CB,30,71,ENG;Billy Mitchell,CM,24,71,ENG;Femi Azeez,RW,24,71,ENG");
  A("bri", "Max O'Leary,GK,29,71,IRL;Rob Dickie,CB,29,71,ENG;Jason Knight,CM,24,72,IRL;Scott Twine,CAM,26,71,ENG;Anis Mehmeti,LW,24,73,ALB;Sinclair Armstrong,ST,22,70,IRL");
  A("bla", "Aynsley Pears,GK,27,70,ENG;Dominic Hyam,CB,29,71,SCO;Sondre Tronstad,CM,30,71,NOR;Todd Cantwell,CAM,27,72,ENG;Yuki Ohashi,ST,29,70,JPN");
  A("der", "Jacob Widell Zetterström,GK,26,71,SWE;Curtis Nelson,CB,32,70,ENG;David Ozoh,CM,20,70,ENG,77;Jerry Yates,ST,28,70,ENG");
  A("pne", "Daniel Iversen,GK,28,72,DEN;Jordan Storey,CB,28,71,ENG;Ali McCann,CM,25,70,NIR;Milutin Osmajić,ST,26,71,MNE");
  A("qpr", "Paul Nardi,GK,31,71,FRA;Jimmy Dunne,CB,28,71,IRL;Jack Colback,CM,35,68,ENG;Ilias Chair,CAM,28,73,MAR;Koki Saito,LW,24,71,JPN");
  A("ptm", "Nicolas Schmid,GK,28,70,AUT;Regan Poole,CB,27,70,WAL;Marlon Pack,CM,34,69,ENG;Josh Murphy,LW,30,70,ENG;Colby Bishop,ST,28,71,ENG");
  A("chr", "Thomas Kaminski,GK,32,71,BEL;Lloyd Jones,CB,29,70,ENG;Conor Coventry,CM,25,70,IRL;Miles Leaburn,ST,21,70,ENG,77");
  A("oxf", "Jamie Cumming,GK,25,70,ENG;Elliott Moore,CB,28,70,ENG;Cameron Brannagan,CM,29,71,ENG;Mark Harris,ST,26,70,WAL");
  A("cdf", "Ethan Horvath,GK,30,70,USA;Callum Robinson,ST,30,70,IRL;Rubin Colwill,CAM,23,70,WAL;Yousef Salech,ST,23,70,SWE");

  // ===== Segunda División =====
  A("ovi", "Aarón Escandell,GK,29,72,ESP;David Costas,CB,30,71,ESP;Santi Cazorla,CAM,40,70,ESP;Ilyas Chaira,LW,23,72,MAR;Salomón Rondón Jr.,ST,22,68,VEN");
  A("alm", "Luis Maximiano,GK,26,73,POR;Edgar González,CB,28,71,ESP;Lucas Robertone,CM,28,73,ARG;Sergio Arribas,CAM,23,75,ESP;Luis Suárez,ST,27,74,COL");
  A("lpa", "Dinko Horkaš,GK,26,70,CRO;Álex Suárez,CB,32,70,ESP;Kirian Rodríguez,CM,29,73,ESP;Alberto Moleiro,CAM,22,75,ESP,82;Sandro Ramírez,ST,30,72,ESP");
  A("spo", "Rubén Yáñez,GK,32,69,ESP;Nacho Martín,CM,26,71,ESP;Jonathan Dubasin,LW,24,71,ESP;Juan Otero,ST,30,70,COL");
  A("zar", "Gaëtan Poussin,GK,26,70,FRA;Francho Serrano,CM,24,70,ESP;Toni Moya,CM,27,70,ESP;Iván Azón,ST,23,72,ESP");
  A("gra", "Luca Zidane,GK,27,71,ALG;Ricard Sánchez,RB,25,70,ESP;Sergio Ruiz,CM,30,71,ESP;Lucas Boyé,ST,29,72,ARG");
  A("vll", "Karl Hein,GK,23,72,EST;Javi Sánchez,CB,28,71,ESP;Mario Martín,CM,21,71,ESP,78;Iván Sánchez,RW,32,71,ESP;Mamadou Sylla,ST,31,70,SEN");
  A("leg", "Juan Soriano,GK,27,71,ESP;Sergio González,CB,33,70,ESP;Seydouba Cissé,CM,24,72,GUI;Óscar Rodríguez,CAM,27,72,ESP;Diego García,ST,24,70,ESP");
  A("cad", "David Gil,GK,31,70,ESP;Fali,CB,32,70,ESP;Rubén Alcaraz,CM,34,70,ESP;Brian Ocampo,LW,26,71,URU;Chris Ramos,ST,28,72,ESP");
  A("eib", "Jonmi Magunagoitia,GK,28,70,ESP;Sergio Cubero,RB,26,69,ESP;Peru Nolaskoain,CM,26,69,ESP;Jon Bautista,ST,30,70,ESP");

  // ===== Serie B =====
  A("pis", "Adrian Šemper,GK,27,70,CRO;Antonio Caracciolo,CB,35,69,ITA;Marius Marin,CM,26,71,ROU;Matteo Tramoni,CAM,25,72,FRA;Stefano Moreo,ST,31,71,ITA");
  A("hve", "Lorenzo Montipò,GK,29,73,ITA;Diego Coppola,CB,21,73,ITA,80;Ondrej Duda,CAM,30,73,SVK;Suat Serdar,CM,28,72,GER;Daniel Mosquera,ST,25,71,COL");
  A("cre", "Emil Audero,GK,28,73,ITA;Federico Baschirotto,CB,28,72,ITA;Michele Collocolo,CM,26,70,ITA;Franco Vázquez,CAM,36,71,ARG;Federico Bonazzoli,ST,28,72,ITA;Jamie Vardy,ST,38,73,ENG");
  A("pal", "Jesse Joronen,GK,32,72,FIN;Mattia Bani,CB,31,70,ITA;Jacopo Segre,CM,28,71,ITA;Filippo Ranocchia,CM,24,71,ITA;Joel Pohjanpalo,ST,30,73,FIN");
  A("sam", "Simone Ghidotti,GK,25,69,ITA;Tommaso Casalino,CM,21,68,ITA;Gennaro Borrelli,ST,25,70,ITA;Massimo Coda,ST,36,69,ITA");
  A("emp", "Devis Vásquez,GK,27,71,COL;Liberato Cacace,LB,24,72,NZL;Jacopo Fazzini,CM,22,72,ITA,78;Lorenzo Colombo,ST,23,71,ITA");
  A("spe", "Petko Hristov,CB,26,69,BUL;Salvatore Esposito,CM,25,71,ITA;Francesco Pio Esposito,ST,20,72,ITA,82");
  A("bar2", "Boris Radunović,GK,29,68,SRB;Raffaele Maiello,CM,34,68,ITA;Giuseppe Sibilli,LW,29,69,ITA");

  // ===== 2. Bundesliga =====
  A("wob", "Kamil Grabara,GK,26,76,POL;Denis Vavro,CB,29,73,SVK;Konstantinos Koulierakis,CB,21,74,GRE,80;Joakim Mæhle,LB,28,74,DEN;Maximilian Arnold,CM,31,74,GER;Mattias Svanberg,CM,26,73,SWE;Patrick Wimmer,RW,24,74,AUT;Mohamed Amoura,ST,25,77,ALG;Jonas Wind,ST,26,74,DEN");
  A("fch", "Kevin Müller,GK,34,71,GER;Patrick Mainka,CB,30,71,GER;Jan Schöppner,CM,26,70,GER;Marvin Pieringer,ST,26,71,GER;Budu Zivzivadze,ST,31,70,GEO");
  A("stp", "Nikola Vasilj,GK,30,74,BIH;Eric Smith,CB,28,73,SWE;Hauke Wahl,CB,31,72,GER;Jackson Irvine,CM,32,72,AUS;Manolis Saliakas,RB,28,71,GRE;Morgan Guilavogui,ST,27,70,FRA");
  A("bsc", "Tjark Ernst,GK,22,72,GER;Toni Leistner,CB,35,69,GER;Diego Demme,CM,33,70,GER;Michael Cuisance,CAM,26,71,FRA;Fabian Reese,LW,27,73,GER");
  A("h96", "Nahuel Noll,GK,22,70,GER;Phil Neumann,CB,28,70,GER;Enzo Leopold,CM,25,70,GER;Benjamin Källman,ST,27,70,FIN");
  A("fck", "Julian Krahl,GK,25,69,GER;Jan Elvedi,CB,28,69,SUI;Marlon Ritter,CAM,30,71,GER;Ragnar Ache,ST,27,71,GER");
  A("ksc", "Hans Christian Bernat,GK,25,69,DEN;Marcel Franke,CB,32,69,GER;Marvin Wanitzek,CAM,32,71,GER;Fabian Schleusener,ST,33,69,GER");
  A("d98", "Marcel Schuhen,GK,32,69,GER;Matthias Bader,RB,28,69,GER;Fraser Hornby,ST,25,70,SCO;Isac Lidberg,ST,26,70,SWE");
  A("fcn", "Jan Reichert,GK,24,68,GER;Robin Knoche,CB,33,69,GER;Julian Justvan,CAM,27,70,GER;Mohamed Ali Zoma,ST,21,69,GER");
  A("f95", "Florian Kastenmeier,GK,28,70,GER;Tim Oberdorf,CB,29,69,GER;Isak Johannesson,CM,22,70,ISL;Dawid Kownacki,ST,28,69,POL");
  A("boc", "Timo Horn,GK,32,70,GER;Erhan Mašović,CB,27,70,SRB;Felix Passlack,RB,27,69,GER;Philipp Hofmann,ST,32,70,GER");
  A("ksv", "Timon Weiner,GK,26,68,GER;Lewis Holtby,CAM,34,69,GER;Steven Skrzybski,ST,32,69,GER");

  // ===== Ligue 2 =====
  A("fcn2", "Anthony Lopes,GK,34,74,POR;Nicolas Pallois,CB,38,70,FRA;Francis Coquelin,CDM,34,70,FRA;Matthis Abline,ST,22,74,FRA,80;Mostafa Mohamed,ST,27,73,EGY");
  A("asse", "Gautier Larsonneur,GK,28,72,FRA;Dylan Batubinsika,CB,29,70,COD;Florian Tardieu,CM,33,70,FRA;Lucas Stassin,ST,20,73,BEL,82;Zuriko Davitashvili,LW,24,73,GEO");
  A("mhsc", "Benjamin Lecomte,GK,34,72,FRA;Téji Savanier,CAM,33,73,FRA;Arnaud Nordin,LW,27,71,FRA");
  A("sdr", "Yehvann Diouf,GK,26,73,SEN;Joseph Okumu,CB,28,72,KEN;Teddy Teuma,CAM,31,72,MLT;Keito Nakamura,LW,25,73,JPN");
  A("fcm2", "Jonathan Fischer,GK,27,70,DEN;Koffi Kouao,RB,27,69,CIV;Gauthier Hein,CAM,29,70,FRA;Habib Diallo,ST,30,71,SEN");

  // ===== Liga Portugal =====
  A("vsc", "Jesús Castillo,CDM,24,71,PER;Tomás Händel,CM,25,73,POR;Nélson Oliveira,ST,34,70,POR");
  A("fam", "Lazar Carević,GK,26,72,MNE;Justin de Haas,CB,25,71,NED;Mathias de Amorim,CM,22,71,DEN;Gustavo Sá,CAM,21,73,POR,80;Gil Dias,LW,29,71,POR");
  A("gil", "Andrew,GK,24,71,BRA;Jonathan Buatu,CB,32,69,ANG;Pablo Felipe,ST,24,69,BRA");
  A("est2", "Joel Robles,GK,35,71,ESP;Pedro Amaral,LB,28,69,POR;Jandro Orellana,CM,24,70,ESP;Alejandro Marqués,ST,25,70,VEN");
  A("rio", "Cezary Miszta,GK,23,70,POL;Clayton,ST,26,70,BRA;Jalen Blesa,LW,25,69,USA");
  A("aro", "Nico Mantl,GK,25,70,GER;Alfonso Trezza,LW,26,69,URU;Jason,CAM,31,70,ESP");
  A("cpi", "Patrick Sequeira,GK,26,69,CRC;Gaizka Larrazabal,RW,27,69,ESP;Cassiano,ST,35,67,BRA");
  A("scl", "Gabriel Batista,GK,27,71,BRA;Vinícius Lopes,ST,24,70,BRA");
  A("mor", "Caio Secco,GK,27,69,BRA;Alanzinho,LW,28,69,BRA");
  A("alv", "André Gomes,GK,23,68,POR;Marezi,LW,25,68,BRA");
  A("mar3", "Gonçalo Tabuaço,GK,25,67,POR;Fábio China,LB,33,66,POR");

  // ===== Eredivisie =====
  A("az", "Seiya Maikuma,RB,28,73,JPN;Alexandre Penetra,CB,24,73,POR;Jordy Clasie,CM,34,72,NED;Kees Smit,CM,19,74,NED,85;Ernest Poku,LW,21,73,NED,80;Mexx Meerdink,ST,22,71,NED");
  A("twe", "Lars Unnerstall,GK,35,72,GER;Mees Hilgers,CB,24,74,IDN;Bas Kuipers,LB,31,70,NED;Sem Steijn,CAM,24,75,NED;Daan Rots,RW,24,73,NED;Ricky van Wolfswinkel,ST,36,68,NED");
  A("utr", "Vasilis Barkas,GK,31,73,GRE;Mike van der Hoorn,CB,32,71,NED;Souffian El Karouani,LB,25,74,MAR;Can Bozdoğan,CM,24,72,TUR;Miguel Rodríguez,LW,22,72,ESP;Yoann Cathline,LW,23,72,FRA;David Min,ST,26,71,NED");
  A("gae", "Jari De Busser,GK,26,70,BEL;Mats Deijl,RB,28,70,NED;Evert Linthorst,CM,23,70,NED;Victor Edvardsen,ST,29,71,SWE");
  A("nec", "Robin Roefs,GK,22,73,NED,79;Philippe Sandler,CB,28,70,NED;Kodai Sano,CM,21,72,JPN,79;Sontje Hansen,LW,23,71,NED;Koki Ogawa,ST,28,71,JPN");
  A("hee", "Andries Noppert,GK,31,71,NED;Joris van Overeem,CM,31,70,NED;Ion Nicolaescu,ST,27,71,MDA");
  A("spa", "Nick Olij,GK,30,70,NED;Bart Vriends,CB,34,68,NED;Joshua Kitolano,CM,23,70,NOR;Tobias Lauritsen,ST,28,71,NOR");
  A("gro", "Etienne Vaessen,GK,30,70,NED;Thijmen Blokzijl,CB,20,69,NED;Thom van Bergen,LW,22,71,NED");
  A("for", "Mattijs Branderhorst,GK,32,69,NED;Ivo Pinto,RB,35,68,POR;Kaj Sierhuis,ST,27,70,NED");
  A("pec", "Jasper Schendelaar,GK,24,69,NED;Thomas Lam,CB,31,69,FIN;Dylan Vente,ST,26,70,NED");
  A("exc", "Stijn van Gassel,GK,28,68,NED;Couhaib Driouech,LW,23,68,MAR;Troy Parrott,ST,23,70,IRL");
  A("tel", "Ronald Koeman Jr.,GK,32,66,NED;Patrick Brouwer,CM,23,67,NED");

  // ===== Saudi Pro League =====
  A("qad", "Koen Casteels,GK,33,80,BEL;Nacho,CB,35,75,ESP;Jehad Thakri,CB,24,70,KSA;Musab Al-Juwayr,CM,22,73,KSA;Julián Quiñones,ST,28,78,MEX;Ibrahim Al-Ibrahim,RW,23,70,KSA");
  A("ett", "Marek Rodák,GK,28,73,SVK;Jack Hendry,CB,30,74,SCO;Abdulelah Al-Malki,CDM,31,70,KSA;Georginio Wijnaldum,CM,34,74,NED;Moussa Dembélé,ST,29,74,FRA;Karl Toko Ekambi,ST,33,72,CMR");
  A("sha", "Hussain Al-Sibyani,GK,26,68,KSA;Fábio Martins,LW,32,72,POR;Yannick Carrasco,LW,31,76,BEL;Abderrazak Hamdallah,ST,34,72,MAR");
  A("taa", "Mailson,GK,30,70,BRA;Waleed Al-Ahmad,CB,26,69,KSA;Flávio,CDM,27,71,BRA;Musa Barrow,LW,26,73,GAM;Roger Martínez,ST,30,71,COL");
  A("fat", "Jacob Rinne,GK,32,70,SWE;Sofiane Bendebka,CM,33,70,ALG;Matías Vargas,LW,28,71,ARG;Mourad Batna,RW,34,70,MAR");
  A("khl", "Anthony Moris,GK,34,70,LUX;Fábio Martins,RW,32,72,POR;Joshua King,ST,33,69,NOR");
  A("riy", "Milan Borjan,GK,37,68,CAN;Tozé,CAM,32,70,POR;Mamadou Sylla,ST,31,69,SEN");
  A("fay", "Orlando Mosquera,GK,30,70,PAN;Fashion Sakala,LW,28,72,ZAM;Jason,RW,31,68,ESP");
  A("kho", "Abdulrahman Al-Shammari,GK,26,66,KSA;Ramiro Enrique,ST,24,69,ARG");
  A("haz", "Bruno Varela,GK,30,69,POR;Fabio Abreu,ST,32,68,ANG");
  A("neo", "Luiz Felipe,CB,28,70,ITA;Saïd Benrahma,LW,30,72,ALG;Alexandre Lacazette,ST,34,74,FRA");

  // ===== MLS =====
  A("mia", "Rodrigo De Paul,CM,31,80,ARG;Luis Suárez,ST,38,75,URU;Tadeo Allende,RW,26,73,ARG;Telasco Segovia,CAM,22,72,VEN");
  A("lag", "Riqui Puig,CM,26,76,ESP;Gabriel Pec,RW,24,74,BRA;Marco Reus,CAM,36,74,GER;Joseph Paintsil,LW,27,73,GHA;Maya Yoshida,CB,37,70,JPN");
  A("lafc", "Hugo Lloris,GK,38,76,FRA;Son Heung-min,LW,33,80,KOR;Denis Bouanga,LW,30,78,GAB;Igor Jesus,ST,24,72,BRA");
  A("sea", "Stefan Frei,GK,39,70,SUI;Jackson Ragen,CB,27,72,USA;Cristian Roldan,CM,30,73,USA;Albert Rusnák,CAM,31,73,SVK;Jordan Morris,ST,30,72,USA;Pedro de la Vega,RW,24,73,ARG");
  A("clb", "Patrick Schulte,GK,24,72,USA;Steven Moreira,RB,31,71,CPV;Darlington Nagbe,CM,35,71,USA;Diego Rossi,LW,27,74,URU;Wessam Abou Ali,ST,26,74,EGY");
  A("cin", "Roman Celentano,GK,25,72,USA;Miles Robinson,CB,28,73,USA;Obinna Nwobodo,CDM,29,73,NGA;Evander,CAM,27,77,BRA;Kévin Denkey,ST,24,74,TOG");
  A("phi", "Andre Blake,GK,35,72,JAM;Jakob Glesnes,CB,31,72,NOR;Kai Wagner,LB,28,73,GER;Dániel Gazdag,CAM,29,73,HUN;Tai Baribo,ST,27,72,ISR");
  A("nyc", "Matt Freese,GK,27,72,USA;Thiago Martins,CB,30,72,BRA;Maxi Moralez,CAM,38,70,ARG;Alonso Martínez,ST,27,73,CRC;Hannes Wolf,LW,26,72,AUT");
  A("nyrb", "Carlos Coronel,GK,28,71,PAR;Emil Forsberg,CAM,34,73,SWE;Daniel Edelman,CDM,22,71,USA;Eric Maxim Choupo-Moting,ST,36,72,CMR");
  A("atl", "Brad Guzan,GK,41,68,USA;Miguel Almirón,RW,31,74,PAR;Aleksei Miranchuk,CAM,30,73,RUS;Emmanuel Latte Lath,ST,26,73,CIV");
  A("orl", "Pedro Gallese,GK,35,71,PER;Martín Ojeda,CAM,27,74,ARG;Marco Pašalić,RW,25,72,CRO;Luis Muriel,ST,34,70,COL");
  A("nsh", "Joe Willis,GK,36,69,USA;Walker Zimmerman,CB,32,72,USA;Hany Mukhtar,CAM,30,76,GER;Sam Surridge,ST,27,73,ENG");
  A("aus", "Brad Stuver,GK,34,70,USA;Brendan Hines-Ike,CB,30,69,USA;Ilie Sánchez,CDM,34,69,ESP;Myrto Uzuni,ST,30,72,ALB");
  A("tor2", "Sean Johnson,GK,36,69,USA;Federico Bernardeschi,RW,31,74,ITA;Jonathan Osorio,CM,33,70,CAN");
  A("van", "Yohei Takaoka,GK,29,71,JPN;Ranko Veselinović,CB,26,71,SRB;Sebastian Berhalter,CM,24,70,USA;Thomas Müller,CAM,35,77,GER;Brian White,ST,29,71,USA");
  A("por2", "James Pantemis,GK,28,69,CAN;Diego Chará,CDM,39,68,COL;David Ayala,CM,22,71,ARG;Antony,RW,25,71,BRA;Felipe Mora,ST,32,69,CHI");
  A("rsl", "Rafael Cabral,GK,35,69,BRA;Justen Glad,CB,28,70,USA;Diego Luna,CAM,22,72,USA;Cristian Arango,ST,30,71,COL");
  A("min", "Dayne St. Clair,GK,28,72,CAN;Michael Boxall,CB,36,68,NZL;Joaquín Pereyra,CAM,26,71,ARG;Kelvin Yeboah,ST,25,71,ITA");
  A("cha2", "Kristijan Kahlina,GK,32,71,CRO;Ashley Westwood,CM,35,69,ENG;Pep Biel,CAM,29,72,ESP;Wilfried Zaha,LW,32,72,CIV");
  A("sd", "CJ dos Santos,GK,25,70,USA;Jeppe Tverskov,CDM,32,70,DEN;Anders Dreyer,RW,27,75,DEN;Hirving Lozano,RW,30,74,MEX");
  A("stl", "Roman Bürki,GK,34,71,SUI;Eduard Löwen,CM,28,71,GER;João Klauss,ST,28,70,BRA");
  A("chf", "Chris Brady,GK,21,70,USA;Philip Zinckernagel,RW,30,72,DEN;Jonathan Bamba,LW,29,72,CIV;Hugo Cuypers,ST,28,72,BEL");
  A("ner", "Matt Turner,GK,31,73,USA;Carles Gil,CAM,32,73,ESP;Leonardo Campana,ST,25,70,ECU");
  A("dal", "Maarten Paes,GK,27,72,IDN;Petar Musa,ST,27,73,CRO;Sebastian Lletget,CM,32,69,USA");
  A("col2", "Zack Steffen,GK,30,70,USA;Djordje Mihailović,CAM,26,72,USA;Rafael Navarro,ST,25,71,BRA");
  A("hou", "Jonathan Bond,GK,32,69,ENG;Jack McGlynn,CM,22,70,USA;Ezequiel Ponce,ST,28,71,ARG");
  A("sje2", "Daniel,GK,31,70,BRA;Cristian Espinoza,RW,30,72,ARG;Josef Martínez,ST,32,70,VEN");
  A("skc", "John Pulskamp,GK,24,69,USA;Erik Thommy,CAM,30,71,GER;Dejan Joveljić,ST,26,71,SRB");
  A("dcu", "Kim Joon-hong,GK,22,68,KOR;Christian Benteke,ST,34,71,BEL;Gabriel Pirani,CAM,23,69,BRA");
  A("mtl", "Thomas Gillier,GK,21,68,CHI;Victor Loturi,CM,24,68,CAN;Prince Owusu,ST,28,70,GHA");

  // ===== Argentina =====
  A("rac2", "Gabriel Arias,GK,38,71,CHI;Marco Di Césare,CB,23,71,ARG;Santiago Sosa,CDM,26,72,ARG;Juan Fernando Quintero,CAM,32,73,COL;Adrián Martínez,ST,33,72,ARG;Maximiliano Salas,ST,27,71,ARG");
  A("ind", "Rodrigo Rey,GK,34,71,ARG;Kevin Lomónaco,CB,23,70,ARG;Iván Marcone,CDM,35,69,ARG;Santiago Montiel,LW,24,71,ARG;Gabriel Ávalos,ST,34,69,PAR");
  A("sla", "Orlando Gill,GK,25,69,PAR;Andrés Vombergar,ST,30,69,ARG");
  A("edlp", "Fernando Muslera,GK,39,71,URU;Santiago Ascacíbar,CDM,28,72,ARG;José Sosa,CAM,40,68,ARG;Guido Carrillo,ST,34,70,ARG");
  A("vel", "Tomás Marchiori,GK,29,70,ARG;Valentín Gómez,CB,22,72,ARG;Claudio Aquino,CAM,34,71,ARG;Braian Romero,ST,34,69,ARG");
  A("tal", "Guido Herrera,GK,33,71,ARG;Rubén Botta,CAM,35,69,ARG;Federico Girotti,ST,26,70,ARG");
  A("rcen", "Jorge Broun,GK,38,69,ARG;Ángel Di María,RW,37,76,ARG;Jaminton Campaz,LW,25,71,COL");
  A("nob", "Éver Banega,CM,37,70,ARG");
  A("lan", "Nahuel Losada,GK,32,69,ARG;Carlos Izquierdoz,CB,36,68,ARG;Marcelino Moreno,CAM,31,70,ARG;Walter Bou,ST,32,70,ARG");
  A("arj", "Diego Rodríguez,GK,35,68,ARG;Alan Lescano,CAM,24,70,ARG");
  A("hur", "Hernán Galíndez,GK,38,69,ECU;Rodrigo Echeverría,CM,30,69,ARG");
  A("bel", "Juan Espínola,GK,31,68,PAR;Lucas Zelarayán,CAM,33,71,ARM");

  // ===== Brasileirão =====
  A("spfc", "Rafael,GK,35,74,BRA;Arboleda,CB,34,72,ECU;Alan Franco,CB,29,72,ECU;Lucas Moura,CAM,33,75,BRA;Oscar,CAM,34,72,BRA;Luciano,ST,32,73,BRA;Calleri,ST,32,73,ARG");
  A("cor2", "Hugo Souza,GK,26,75,BRA;Gustavo Henrique,CB,32,71,BRA;Matheus Bidu,LB,26,71,BRA;José Martínez,CDM,31,72,VEN;Rodrigo Garro,CAM,27,76,ARG;Memphis Depay,ST,31,77,NED;Yuri Alberto,ST,24,75,BRA");
  A("san", "Gabriel Brazão,GK,25,72,BRA;Zé Ivaldo,CB,28,70,BRA;Neymar,LW,33,78,BRA;Guilherme,RW,30,71,BRA;Tiquinho Soares,ST,34,70,BRA");
  A("flu", "Juan Pablo Freytes,CB,25,72,ARG;Martinelli,CDM,24,72,BRA;Ganso,CAM,35,70,BRA;Jhon Arias,RW,28,76,COL;Germán Cano,ST,37,70,ARG;Everaldo,ST,34,69,BRA");
  A("bot", "John,GK,29,73,BRA;Alexander Barboza,CB,30,72,ARG;Marlon Freitas,CDM,30,73,BRA;Savarino,CAM,29,74,VEN;Artur,RW,27,73,BRA;Arthur Cabral,ST,27,72,BRA");
  A("vas", "Léo Jardim,GK,30,74,BRA;Lucas Freitas,CB,23,70,BRA;Philippe Coutinho,CAM,33,74,BRA;Nuno Moreira,LW,26,71,POR;Pablo Vegetti,ST,29,73,ARG");
  A("gre", "Tiago Volpi,GK,34,71,BRA;Walter Kannemann,CB,34,70,ARG;Cristian Pavón,RW,29,70,ARG;Martin Braithwaite,ST,34,72,DEN;Francis Amuzu,LW,26,70,BEL");
  A("int2", "Sergio Rochet,GK,32,73,URU;Vitão,CB,25,72,BRA;Alan Patrick,CAM,34,74,BRA;Wesley,LW,21,72,BRA;Enner Valencia,ST,36,71,ECU;Rafael Borré,ST,30,73,COL");
  A("cam", "Everson,GK,35,71,BRA;Junior Alonso,CB,32,72,PAR;Gustavo Scarpa,CAM,31,73,BRA;Bernard,LW,33,71,BRA;Hulk,ST,39,73,BRA;Rony,LW,30,71,BRA");
  A("cru", "Cássio,GK,38,70,BRA;Fabrício Bruno,CB,29,73,BRA;Lucas Romero,CDM,31,72,ARG;Matheus Pereira,CAM,29,77,BRA;Kaio Jorge,ST,23,74,BRA;Gabigol,ST,29,72,BRA");
  A("bah", "Marcos Felipe,GK,29,71,BRA;Gabriel Xavier,CB,24,70,BRA;Everton Ribeiro,CAM,36,72,BRA;Jean Lucas,CM,27,72,BRA;Willian José,ST,33,71,BRA");
  A("rbb", "Cleiton,GK,28,72,BRA;Pedro Henrique,CB,30,70,BRA;Jhon Jhon,CAM,24,72,BRA;Eduardo Sasha,ST,33,70,BRA");
  A("vit", "Lucas Arcanjo,GK,26,70,BRA;Matheuzinho,CAM,25,70,BRA;Renato Kayzer,ST,29,70,BRA");
  A("cap", "Mycael,GK,21,70,BRA;Thiago Heleno,CB,37,68,BRA");
})();
