// The Future of Money research conference: the nine papers shortlisted for the final (3 Dec).
// Shown on the landing page (ResearchFinalists) and in App › Research › Final.
// The owner's list of 2 Dec, in the order given. Title and school only (no author names or emails on the public site).
// School is from each registration; the last paper has no registration in the system, so its school is blank until known.
export type Finalist = { title: string; school: string };

export const finalists: Finalist[] = [
  { title: "Монгол дахь USDT нь доллар уу, крипто худалдан авах хэрэгсэл үү?", school: "МУИС" },
  { title: "Төсвийн хяналтад иргэн бүр оролцох боломж: Төсвийн хөрөнгө оруулалтын төлбөрийг баталгаажсан гүйцэтгэлтэй холбох загвар", school: "СЭЗИС" },
  { title: "Стэйблкойныг төлбөрийн хэрэгсэл болгохтой холбоотой мөнгө угаах эрсдэл ба эрх зүйн зохицуулалт", school: "МУИС, Хууль зүйн сургууль" },
  { title: "Stablecoin escrow ба Kleros: Монголд freelancer-ийн хөлсийг баталгаатай болгох загвар", school: "МУИС, МТЭС" },
  { title: "Нийгмийн халамжийн мөнгөн тэтгэмжийг «Зориулалттай мөнгө» (Purpose-Bound Money) хэлбэрт шилжүүлэх нь", school: "ДХИС" },
  { title: "xMNT: Төрийн худалдан авалтын ил тод байдал ба нууцлалыг хослуулсан төгрөгийн стейблкойн", school: "Эмпасофт, ШУТИС" },
  { title: "Гадаад худалдаа, импортын төлбөр тооцоонд стэйблкойн ашиглах нь: Монголын бизнес эрхлэгчдэд тулгарч буй валютын шилжүүлгийн хүндрэлийг шийдвэрлэх гарц", school: "СЭЗИС" },
  { title: "Монгол Улсын байгууллага хоорондын төлбөр тооцоонд төгрөгөөр баталгаажсан стэйблкойн үр ашигтай байх нөхцлийн судалгаа", school: "СЭЗИС" },
  { title: "Ажентик AI ба ирээдүйн төлбөрийн систем", school: "" },
];
