export type Track = "Ecosystem" | "Builders" | "Policy & Finance" | "Culture & Community" | "Hackathon" | "Social";
export type Kind = "Keynote" | "Talk" | "Panel" | "Workshop" | "Fireside" | "Social" | "Hack";

export type Session = {
  id: string;
  day: string;
  start: string;
  end: string;
  title: string;
  track: Track;
  kind: Kind;
  room: string;
  lang: "EN" | "MN" | "EN/MN";
  speakers: string[];
  description: string;
  about: string; // a short description of the event, written from the sheet
  invite?: boolean; // invite only (k2, k3): tagged on the site and in the app, pays no stars
};

// Workshops and the Hackathon Dev Day (owner, 30 Nov)
const itPark = "IT Park, 2 давхар, 211 тоот";

export const tracks: Track[] = ["Ecosystem", "Builders", "Policy & Finance", "Culture & Community", "Hackathon", "Social"];

export const rooms = {
  toono: "Toono Stage",
  steppe: "Steppe Room",
  hearth: "Hearth Lounge",
  courtyard: "The Courtyard",
  hackhall: "Hack Hall",
  city: "Around the city",
};

// Agenda from the team sheet (owner's update, 28 Nov 2026: "Master Sheet - Хөтөлбөр (2)", then the poster sent 29 Nov 19:34, which replaced "UBBW-2026-Agenda-Final.jpg"; AMA 3–8 rooms and Binance Tour #1 are the owner's own changes). Times are Ulaanbaatar time (UTC+8).
// room = the sheet's "Хаана". description = its "Сэдэв" (topic), speakers = its "Илтгэгч", about = a short description
// written from the sheet (event sheet in the app, /program on the site). An empty start means no time yet (TBA).
// Ids stay with the same event as before (AMA n, Workshop n, …) because check-ins and places are keyed on them.
// Must match supabase/migrations/0071_agenda_nov24.sql + 0095_agenda_nov27.sql + 0098_agenda_nov28.sql.
const add = (id: string, day: string, start: string, end: string, title: string, track: Track, kind: Kind, room = "", description = "", speakers: string[] = [], about = ""): Session =>
  ({ id, day, start, end, title, track, kind, room, lang: "EN/MN", speakers, description, about });

const inside = "UB Blockchain Week-ийн өдөр бүрийн тойм нэвтрүүлэг, TenGer TV-ээр онлайнаар.";
const ama = "Асуултаа шууд асуух боломжтой.";

export const sessions: Session[] = [
  // Mon 30 Nov
  add("a2", "2026-11-30", "11:00", "12:00", "TenGer Panel 1: 2026 онд яагаад блокчэйн гэж?", "Ecosystem", "Panel", "TenGer TV", "2026 онд яагаад блокчэйн гэж?",
    ["Хөтлөгч: Б.Ганцацрал"], "UBBW 2026-г нээх панел. Блокчэйн яагаад яг одоо чухал болсныг TenGer TV-ийн студиэс ярилцана. Онлайнаар үзнэ."),
  add("a3", "2026-11-30", "14:30", "15:30", "AMA 1: Erchim Labs", "Ecosystem", "Talk", "TenGer TV", "AI-д блокчэйн хэрэгтэй юу?",
    ["А.Чингүн, Erchim Labs-ийн хамтран үүсгэн байгуулагч"], `AI-д блокчэйн хэрэгтэй юу гэдгийг Erchim Labs-ийн А.Чингүн ярина. ${ama}`),
  add("b2", "2026-11-30", "15:30", "16:30", "AMA 2: Certify", "Ecosystem", "Talk", "TenGer TV", "Certify: Итгэл даах цахим диплом",
    ["М.Энхболд, Certify төслийн технологи хариуцсан захирал"], `Certify төсөл дипломыг блокчэйн дээр хэрхэн итгэл даахуйц болгодгийг М.Энхболд танилцуулна. ${ama}`),
  add("a4", "2026-11-30", "20:10", "21:00", "Inside UB Blockchain Week #1", "Ecosystem", "Talk", "TenGer TV", "UB Blockchain Week эргэн ирлээ", [],
    `${inside} Эхний дугаар: UB Blockchain Week эргэн ирлээ.`),

  // Tue 1 Dec
  add("b1", "2026-12-01", "12:00", "13:00", "Workshop #1", "Builders", "Workshop", itPark,
    "AI эринд блокчэйнээр өгөгдлөө хэрхэн хамгаалах вэ?",
    ["Г.Хүрэлтулга, Бүтээгдэхүүн хөгжүүлэлтийн менежер, TenGer TV"],
    "IT Park-ийн 2 давхарт, 211 тоотод дадлагын сургалт. Г.Хүрэлтулга AI эринд өгөгдлөө блокчэйнээр хэрхэн хамгаалахыг заана."),
  add("g5", "2026-12-01", "13:00", "14:00", "Workshop #2", "Builders", "Workshop", itPark,
    "Блокчэйн хэтэвч, цахим худалдаа, AI агент",
    ["А.Дөлгөөн, Блокчэйн хөгжүүлэгч"],
    "IT Park-ийн 2 давхарт, 211 тоотод дадлагын сургалт. А.Дөлгөөн блокчэйн хэтэвч, цахим худалдаа, AI агентын тухай заана."),
  { ...add("a1", "2026-12-01", "14:00", "16:00", "Roundtable #1: Stablecoin: Future of Money", "Policy & Finance", "Panel", "",
    "Stablecoin: Future of Money", ["Монголбанк, СЗХ, экспертүүд · Powered by MONT"],
    "Монголбанк, СЗХ болон экспертүүд стэйблкойн ба мөнгөний ирээдүйн талаар хэлэлцэнэ."), invite: true }, // owner, 1 Dec: no place shown, invite only
  add("c4", "2026-12-01", "15:30", "16:30", "AMA 3: Nomad DAO", "Ecosystem", "Talk", "TenGer TV", "AI агентуудаар крипто төслүүдийг агнах нь",
    ["Г.Золбоо, Nomad DAO-ийн үүсгэн байгуулагч"], `AI агентуудаар крипто төслүүдийг хэрхэн агнах тухай Nomad DAO-ийн үүсгэн байгуулагч Г.Золбоо ярина. ${ama}`),
  add("e3", "2026-12-01", "15:30", "16:30", "AMA 4: E-Geree", "Ecosystem", "Talk", "TenGer TV", "E-Geree: Блокчэйн дээр гэрээгээ байгуул",
    ["Жавхлан"], `E-Geree-ээр гэрээгээ блокчэйн дээр хэрхэн байгуулахыг Жавхлан танилцуулна. ${ama}`),
  add("b3", "2026-12-01", "20:10", "21:00", "Inside UB Blockchain Week #2", "Ecosystem", "Talk", "TenGer TV", "Кибер дайнд криптовалютаа хамгаалахуй", [],
    `${inside} Энэ удаа: кибер дайны үед криптовалютаа хэрхэн хамгаалах вэ.`),
  // UBX cocktail reception (owner, 30 Nov: invite from UBX + MASD, invite only). "18:30 Onwards": no end time.
  { ...add("k3", "2026-12-01", "18:30", "", "Cocktail Reception by UBX & SGX", "Social", "Social", "Kryptos restaurant",
    "In honour of the Singapore Exchange (SGX) delegation", ["Ulaanbaatar Securities Exchange (UBX)", "MASD"],
    "Улаанбаатар хөрөнгийн бирж Сингапурын хөрөнгийн биржтэй (SGX) гадаад валютын зах зээлийг хөгжүүлэх санамж бичиг байгуулсныг тэмдэглэж, SGX-ийн төлөөлөгчдийн хүндэтгэлд коктейль хүлээн авалт хийнэ. Central Tower-ийн 17 давхар, Kryptos ресторан."), invite: true },

  // Wed 2 Dec
  add("c3", "2026-12-02", "11:00", "12:00", "TenGer Panel 2: Бодит хөрөнгийг дижиталжуулах нь (RWA)", "Ecosystem", "Panel", "TenGer TV", "Бодит хөрөнгийг дижиталжуулах нь (RWA)",
    ["Ж.Дашням, Global MPC", "Б.Тамир, Obortech-ийн үүсгэн байгуулагч", "Step Nexus"],
    "Бодит хөрөнгийг (RWA) блокчэйн дээр дижиталжуулах тухай Global MPC, Obortech, Step Nexus-ийн төлөөлөл ярилцана. Онлайнаар үзнэ."),
  { ...add("g1", "2026-12-02", "12:00", "14:00", "Roundtable #2: Виртуал хөрөнгийн үйлчилгээ үзүүлэгчдийн 2026 оны тайлан", "Policy & Finance", "Panel", "СЗХ-ны санхүүгийн хүртээмжийн танхим",
    "Виртуал хөрөнгийн үйлчилгээ үзүүлэгчдийн 2026 оны тайлан, мөнгө угаах, терроризмыг санхүүжүүлэхтэй тэмцэх асуудлууд",
    ["Б.Дэлгэрмаа, ВХҮҮ хэлтсийн мэргэжилтэн", "Г.Ивээл, Мөнгө угаахтай тэмцэх албаны хянан шалгагч", "Биржийн төлөөлөл, СЗХ-ны мэргэжилтнүүд"],
    "Виртуал хөрөнгийн салбарын 2026 оны нэгдсэн тайлан, мөнгө угаах болон терроризмыг санхүүжүүлэхтэй тэмцэх чиглэлээр анхаарах асуудлыг танилцуулна. Дараа нь биржүүд, СЗХ-ны мэргэжилтнүүдтэй панел хэлэлцүүлэг."), invite: true }, // owner, 2 Dec: invite only, so no star reward
  add("c6", "2026-12-02", "15:30", "16:30", "AMA 5: Green Score", "Ecosystem", "Talk", "TenGer TV", "Блокчэйн ба ногоон эдийн засгийн боломж", [],
    `Блокчэйн ногоон эдийн засагт ямар боломж нээж байгааг Green Score ярина. ${ama}`),
  add("c7", "2026-12-02", "15:30", "16:30", "AMA 6: Cryptoverse", "Ecosystem", "Talk", "TenGer TV", "Криптогийн эргэн тойронд юу болоод байна?",
    ["Tomskill"], `Крипто салбарт яг одоо юу болж байгааг Tomskill тоймлон ярина. ${ama}`),
  // MRA Awards 2026 (owner, 2 Dec, from mongolianrestaurants.mn/awards): 19:00 (owner's time; the site gives none), no end time. Invite only, no stars.
  { ...add("m1", "2026-12-02", "19:00", "", "MRA Awards 2026", "Social", "Social", "Шангри-Ла Улаанбаатар, Ballroom", "Шагнал гардуулах ёслол",
    ["Монголын Ресторан, Зоогийн Газрын Холбоо"],
    "Монголын Ресторан, Зоогийн Газрын Холбооны MRA Awards 2026 шагнал гардуулах ёслол Шангри-Ла Улаанбаатарын Ballroom танхимд. Хоол үйлдвэрлэл, үйлчилгээ болон зочлох үйлчилгээний мэргэжлийн сургалтын салбарын шилдгүүдийг 14 номинациар тодруулна."), invite: true },
  add("g2", "2026-12-02", "19:20", "20:30", "Binance Academy University Tour #1", "Culture & Community", "Talk", "МУИС Цахим номын сан, 303 тоот", "Partnered with Binance Academy",
    ["Binance Academy"], "Binance Academy-тай хамтарсан их сургуулийн аялал МУИС-ийн Цахим номын сангийн 303 тоотод. Оюутнуудад блокчэйн, криптог танилцуулна. Холбоо барих: 85586989."),
  add("c5", "2026-12-02", "20:10", "21:00", "Inside UB Blockchain Week #3", "Ecosystem", "Talk", "TenGer TV", "RWA ирээдүй мөн үү?", [],
    `${inside} Энэ удаа: RWA ирээдүй мөн үү?`),
  add("k1", "2026-12-02", "22:40", "", "Дефакто ярилцлага: Монголбанкны Ерөнхийлөгч", "Policy & Finance", "Talk", "", "", [],
    "Монголбанкны Ерөнхийлөгчтэй хийх Дефакто ярилцлага. Онлайнаар үзнэ."),

  // Thu 3 Dec
  add("d2", "2026-12-03", "11:00", "15:00", "Эрдэм шинжилгээний хурлын финал: The Future of Money", "Ecosystem", "Talk", "СЭЗИС", "The Future of Money", ["Powered by MOST Fintech"],
    "The Future of Money эрдэм шинжилгээний хурлын финал СЭЗИС-д. Шалгарсан багууд илтгэлээ хамгаална. Бүртгэлтэй оролцогчдод."),
  add("c1", "2026-12-03", "12:00", "20:00", "Хакатон Dev Day: Real World Mining · Powered by Global MPC", "Hackathon", "Hack", itPark, "Real World Mining",
    ["Powered by Global MPC"], "Real World Mining хакатоны багууд IT Park-ийн 2 давхарт, 211 тоотод өдөржин бүтээнэ. Бүртгэлтэй багуудад."),
  add("g3", "2026-12-03", "15:00", "16:30", "Binance Academy University Tour #2", "Culture & Community", "Talk", "СЭЗИС", "Partnered with Binance Academy",
    ["Binance Academy"], "Binance Academy-тай хамтарсан их сургуулийн аялал СЭЗИС-д. Оюутнуудад блокчэйн, криптог танилцуулна."),
  add("e5", "2026-12-03", "15:30", "16:00", "AMA 7: Khatun studio А. Сайнбилэг", "Ecosystem", "Talk", "TenGer TV",
    "Олон улсын санхүүгийн байгууллагуудын дараагийн сонголт Монгол байх уу?", ["А.Сайнбилиг, Бүтээгдэхүүн хөгжүүлэлтийн зөвлөх, Хатун студийн үүсгэн байгуулагч"],
    `Олон улсын санхүүгийн байгууллагуудын дараагийн сонголт Монгол байх эсэх талаар А.Сайнбилиг ярина. ${ama}`),
  add("e6", "2026-12-03", "16:00", "16:30", "AMA 8: Global MPC", "Ecosystem", "Talk", "TenGer TV", "RWA in Mining", ["Ж.Дашням, Global MPC"],
    `Уул уурхай дахь бодит хөрөнгийг (RWA) блокчэйнд гаргах тухай Global MPC-ийн Ж.Дашням ярина. ${ama}`),
  { ...add("d5", "2026-12-03", "19:00", "21:00", "Нетворкинг: Stipendium Hungaricum Alumni Networking", "Social", "Social", "Kryptos restaurant", "Stipendium Hungaricum Alumni Networking", [],
    "Stipendium Hungaricum тэтгэлэгт хөтөлбөрийн төгсөгчдийн networking үдэш Kryptos ресторанд."), invite: true }, // poster: Урилгаар · Kryptos
  add("d4", "2026-12-03", "20:10", "21:00", "Inside UB Blockchain Week #4", "Ecosystem", "Talk", "TenGer TV", "Ирээдүйн төлбөрийн хэрэгсэл ямар байх вэ?", [],
    `${inside} Энэ удаа: ирээдүйн төлбөрийн хэрэгсэл ямар байх вэ?`),

  // Fri 4 Dec
  add("e2", "2026-12-04", "11:00", "12:00", "TenGer Panel 3: Токенжуулалт: Хөрөнгийн шинэ хэлбэр", "Ecosystem", "Panel", "TenGer TV", "Токенжуулалт: Хөрөнгийн шинэ хэлбэр", [],
    "Токенжуулалт хөрөнгийн шинэ хэлбэр болж буй тухай TenGer-ийн сүүлийн панел. Онлайнаар үзнэ."),
  add("g4", "2026-12-04", "12:00", "13:30", "Workshop #3: AI, крипто, арилжаа", "Builders", "Workshop", itPark, "AI, крипто, арилжаа",
    ["Д.Тулга, idax биржийн технологи хариуцсан захирал"], "AI, крипто, арилжааны тухай idax биржийн Д.Тулгатай IT Park-ийн 2 давхарт, 211 тоотод хийх дадлагын сургалт."),
  add("e1", "2026-12-04", "13:00", "17:00", "Хакатоны финал: Real World Mining", "Hackathon", "Hack", "TenGer TV", "Real World Mining: Финалд шалгарсан найман багийн илтгэл",
    ["Шүүгч: Ж.Дашням, Global MPC", "Шүүгч: Г.Хүрэлтулга, Бүтээгдэхүүн хөгжүүлэлтийн менежер, TenGer TV", "Шүүгч: Ганхуяг"],
    "Финалд шалгарсан 8 баг төслөө илтгэж, шүүгчид үнэлнэ. Шагналыг Бямба гаригт гардуулна."),
  add("f1", "2026-12-04", "15:00", "15:30", "AMA 9: Ard", "Ecosystem", "Talk", "Kryptos restaurant", "Хөрөнгийн токенжуулалт, түүний хэрэглээ",
    ["Ц.Энхтүвшин, Гүйцэтгэх захирал, Монгол ДиФай"], `Хөрөнгийн токенжуулалт, түүний хэрэглээний тухай Монгол ДиФай-н Ц.Энхтүвшин ярина. ${ama}`),
  add("f3", "2026-12-04", "15:30", "16:00", "AMA 11: Paycoin", "Ecosystem", "Talk", "Kryptos restaurant", "", [],
    `Paycoin-той хийх AMA Kryptos ресторанд. ${ama}`),
  add("f2", "2026-12-04", "16:00", "16:30", "AMA 10: idax", "Ecosystem", "Talk", "Kryptos restaurant", "Блокчэйн дээрх бодит хөрөнгө",
    ["Ж.Амарзаяа, Гүйцэтгэх захирал, Айдакс бирж"], `Блокчэйн дээрх бодит хөрөнгийн тухай Айдакс биржийн Ж.Амарзаяа ярина. ${ama}`),
  { ...add("k2", "2026-12-04", "19:00", "", "Нетворкинг үдэш: ARDX & Danal", "Social", "Social", "Kryptos restaurant", "", [],
    "ARDX, Danal-ын нетворкинг үдэш Kryptos ресторанд."), invite: true },
  add("e4", "2026-12-04", "20:10", "21:00", "Inside UB Blockchain Week #5", "Ecosystem", "Talk", "TenGer TV", "UBBW 2026: Юу болов? Ирэх жил хүртэл баяртай.", [],
    `${inside} Сүүлийн дугаар: UBBW 2026 юу болов? Ирэх жил хүртэл баяртай.`),

  // Sat 5 Dec: ХӨРӨНГӨ ОРУУЛАГЧ ҮНДЭСТЭН at Blue Sky Tower (final poster + team sheet). No end time given for h1 and h3.
  add("h1", "2026-12-05", "11:00", "", "TenGer Demo Show: Хөрөнгө оруулагч үндэстэн", "Ecosystem", "Talk", "Blue Sky Tower", "Хөрөнгө оруулагч үндэстэн", [],
    "«Хөрөнгө оруулагч үндэстэн» арга хэмжээний TenGer Demo Show, Blue Sky Tower-т."),
  add("h2", "2026-12-05", "14:00", "14:30", "Шагнал гардуулах ёслол: UB Blockchain Week 2026", "Social", "Social", "Blue Sky Tower", "UB Blockchain Week 2026", [],
    "Хакатон болон эрдэм шинжилгээний хурлын шагналыг Blue Sky Tower-т гардуулна."),
  add("h3", "2026-12-05", "15:00", "", "Launchpad Meetup Ulaanbaatar Volume 2", "Culture & Community", "Social", "Blue Sky Tower", "Ulaanbaatar · Volume 2", [],
    "Launchpad Meetup Ulaanbaatar-ын хоёр дахь уулзалт, Blue Sky Tower-т."),
];

export function sessionTime(s: Pick<Session, "day" | "start" | "end">) {
  const start = new Date(`${s.day}T${s.start}:00+08:00`).getTime();
  // no end time given: counts as 3 hours (for "now" and "next" only, never shown)
  return { start, end: s.start && !s.end ? start + 3 * 3600e3 : new Date(`${s.day}T${s.end}:00+08:00`).getTime() };
}

export const sessionById = Object.fromEntries(sessions.map((s) => [s.id, s]));
