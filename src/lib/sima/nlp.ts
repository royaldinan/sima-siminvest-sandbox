// Mini-NLP Bahasa Indonesia untuk SIMA Sandbox:
// 1. Colloquial slang & abbreviation normalizer
// 2. Lightweight Indonesian affix stemmer (di-/me-/ng-/ke-/ber-/ter- & -in/-kan/-nya/-an)
// 3. Levenshtein fuzzy token matcher untuk typo ringan
// 4. Negative off-topic domain signal detector
// 5. Prototype token & bigram similarity scorer

const PROTECTED_ROOTS = new Set([
  "saham",
  "dokumen",
  "syarat",
  "aktivasi",
  "rekening",
  "verifikasi",
  "manfaat",
  "sinarmas",
  "siminvest",
  "nasabah",
  "kacamata",
  "pantulan",
  "simmission",
  "starpoin",
  "explorer",
  "investasi",
  "transaksi",
  "registrasi",
  "mahasiswa",
  "pelajar",
  "karyawan",
  "wiraswasta",
  "pekerjaan",
  "konservatif",
  "moderat",
  "agresif",
  "verifikator",
  "pencahayaan",
  "pendamping",
  "pendaftaran",
  "pembukaan",
  "keamanan",
  "kepatuhan",
  "promosi",
  "notifikasi",
  "aplikasi",
  "whatsapp",
  "deeplink",
  "liveness",
  "minimal",
  "maksimal",
  "opsional",
  "internal",
  "bursa",
  "modal",
  "biaya",
  "gratis",
  "aman",
  "resmi",
  "legal",
  "lama",
  "buram",
  "blur",
  "rusak",
  "pudar",
  "gagal",
  "error",
  "expired",
  "bantu",
  "tanya",
  "butuh",
  "perlu",
  "siap",
  "pakai",
  "bawa",
  "daftar",
  "buka",
  "buat",
  "mulai",
  "aktif",
  "lewat",
  "isi",
  "upload",
  "unggah",
  "terima",
  "kasih",
  "makasih",
  "deteksi",
  "wajah",
  "ktp",
  "npwp",
  "rdn",
  "ojk",
  "ksei",
  "cdd",
  "kyc",
  "otp",
  "pin",
  "nik",
  "dina",
  "simas",
  "prima",
  "boost",
  "sinyal",
  "rekomendasi",
  "target",
  "harga",
  "cuan",
  "untung",
  "profit",
  "terbang",
  "serok",
  "bocoran",
  "gorengan",
  "titip",
  "kelola",
  "stop",
  "berhenti",
  "unsub",
  "unsubscribe",
  "privasi",
  "bocor",
  "simpan",
  "simulasi",
  "sandbox",
  "demo",
  "robot",
  "manusia",
  "halo",
  "pagi",
  "siang",
  "sore",
  "malam",
  "permisi",
  "assalamualaikum",
  "menu",
  "help",
  "info",
  "terus",
  "habis",
  "setelah",
  "lanjut",
  "cara",
  "status",
  "tahap",
  "step",
  "jadwal",
  "weekend",
  "sabtu",
  "minggu",
  "uang",
  "dana",
  "saldo",
  "emiten",
  "topup",
  "transfer",
  "masak",
  "resep",
  "rendang",
  "kopi",
  "cuaca",
  "hujan",
  "tanggal",
  "presiden",
  "politik",
  "pemilu",
  "bola",
  "piala",
  "mobil",
  "avanza",
  "motor",
  "iphone",
  "sepatu",
  "baju",
  "puisi",
  "cerpen",
  "lagu",
  "python",
  "react",
  "javascript",
  "koding",
  "pacar",
  "jodoh",
  "zodiak",
  "film",
  "game",
  "jokes",
  "lelucon",
  "berapa",
  "bagaimana",
  "kenapa",
  "kapan",
  "sampai",
  "sekarang",
  "belum",
  "sudah",
  "tidak",
  "bisa",
  "boleh",
  "wajib",
  "hari",
  "minggu",
  "bulan",
  "tahun",
]);

const COLLOQUIAL_MAP: Record<string, string> = {
  dibutuhin: "butuh",
  dibutuhkan: "butuh",
  butuhin: "butuh",
  kebutuhan: "butuh",
  diperluin: "perlu",
  diperlukan: "perlu",
  disiapin: "siap",
  disiapkan: "siap",
  siapin: "siap",
  persiapin: "siap",
  persiapkan: "siap",
  persiapan: "siap",
  dipake: "pakai",
  kepake: "pakai",
  terpakai: "pakai",
  dipakai: "pakai",
  pake: "pakai",
  pke: "pakai",
  kedetek: "deteksi",
  kedeteksi: "deteksi",
  terdeteksi: "deteksi",
  detek: "deteksi",
  ngaktifin: "aktif",
  diaktifin: "aktif",
  aktifkan: "aktif",
  mengaktifkan: "aktif",
  ngurusin: "urus",
  ngurus: "urus",
  diurus: "urus",
  dilewatin: "lewat",
  dilewati: "lewat",
  lewati: "lewat",
  skip: "lewat",
  diisi: "isi",
  ngisi: "isi",
  mengisi: "isi",
  ditanyain: "tanya",
  nanya: "tanya",
  tnya: "tanya",
  bertanya: "tanya",
  bikin: "buat",
  bikinin: "buat",
  membuat: "buat",
  dibuat: "buat",
  daftarnya: "daftar",
  mendaftar: "daftar",
  pendaftaran: "daftar",
  uangnya: "uang",
  duit: "uang",
  duitnya: "uang",
  akunnya: "akun",
  caranya: "cara",
  syaratnya: "syarat",
  persyaratan: "syarat",
  dokumennya: "dokumen",
  fotonya: "foto",
  wajahnya: "wajah",
  mukanya: "wajah",
  muka: "wajah",
  ktpnya: "ktp",
  ektp: "ktp",
  "e-ktp": "ktp",
  kycnya: "kyc",
  kycs: "kyc",
  rdnnya: "rdn",
  npwpnya: "npwp",
  deeplinknya: "deeplink",
  vermk: "vermuk",
  vermuka: "vermuk",
  smivest: "siminvest",
  siminves: "siminvest",
  siminvet: "siminvest",
  kadaluarsa: "expired",
  kedaluwarsa: "expired",
  kadalursa: "expired",
  exp: "expired",
  gak: "tidak",
  ga: "tidak",
  gk: "tidak",
  ngga: "tidak",
  nggak: "tidak",
  ndak: "tidak",
  tdk: "tidak",
  tak: "tidak",
  udh: "sudah",
  udah: "sudah",
  sdh: "sudah",
  blm: "belum",
  belom: "belum",
  yg: "yang",
  jg: "juga",
  jga: "juga",
  dgn: "dengan",
  dg: "dengan",
  utk: "untuk",
  brp: "berapa",
  brapa: "berapa",
  gmn: "bagaimana",
  gmna: "bagaimana",
  gimana: "bagaimana",
  bgmn: "bagaimana",
  knp: "kenapa",
  knapa: "kenapa",
  kpn: "kapan",
  smpe: "sampai",
  sampe: "sampai",
  smp: "sampai",
  skrg: "sekarang",
  skg: "sekarang",
  bs: "bisa",
  bsa: "bisa",
  gw: "saya",
  gue: "saya",
  aku: "saya",
  aq: "saya",
  sy: "saya",
  dikit: "minimal",
  sedikit: "minimal",
  mulu: "terus",
  abis: "habis",
  aja: "saja",
  gapapa: "aman",
  gpp: "aman",
  gpapa: "aman",
  jadul: "lama",
  lawas: "lama",
  kuliah: "mahasiswa",
  nabung: "investasi",
  beneran: "resmi",
  kodingin: "koding",
  ngoding: "koding",
  coding: "koding",
  dibeli: "beli",
  terdaftar: "terdaftar",
  diawasi: "diawasi",
  disimpan: "simpan",
  disetujui: "setuju",
  jadinya: "jadi",
  bgt: "banget",
  nih: "ini",
  dong: "",
  sih: "",
  deh: "",
  kok: "",
  kan: "",
};

const DOMAIN_VOCAB = [
  "syarat",
  "dokumen",
  "vermuk",
  "siminvest",
  "sinarmas",
  "rekening",
  "expired",
  "mahasiswa",
  "kacamata",
  "pantulan",
  "verifikasi",
  "aktivasi",
  "manfaat",
  "pelajar",
  "karyawan",
  "wiraswasta",
  "nasabah",
  "transaksi",
  "investasi",
  "saham",
  "rekomendasi",
  "sinyal",
  "simmission",
  "starpoin",
  "explorer",
  "deeplink",
  "liveness",
  "terdaftar",
  "diawasi",
  "privasi",
  "simulasi",
  "sandbox",
  "bursa",
  "weekend",
  "deposit",
  "minimal",
  "opsional",
  "prosedur",
  "verifikator",
  "kadalursa",
  "kadaluarsa",
  "berkas",
  "bawa",
  "butuh",
  "perlu",
  "siap",
  "daftar",
  "aktivasi",
  "deteksi",
  "buram",
  "wajah",
  "modal",
  "biaya",
  "gratis",
  "jadwal",
  "antrean",
  "serok",
  "bocoran",
  "terbang",
  "gorengan",
  "unsubscribe",
];

// Explicit negative signals for out-of-domain queries so common words like
// "apa aja yang dibutuhin buat masak rendang?" are immediately blocked.
const OFF_TOPIC_SINGLE_TOKENS = new Set([
  "masak",
  "resep",
  "rendang",
  "mie",
  "goreng",
  "kopi",
  "aren",
  "soto",
  "bakso",
  "seblak",
  "cuaca",
  "hujan",
  "mendung",
  "banjir",
  "presiden",
  "politik",
  "pemilu",
  "menteri",
  "gubernur",
  "bola",
  "skor",
  "piala",
  "timnas",
  "mobil",
  "avanza",
  "motor",
  "beat",
  "iphone",
  "samsung",
  "xiaomi",
  "sepatu",
  "baju",
  "celana",
  "puisi",
  "cerpen",
  "novel",
  "lagu",
  "lirik",
  "python",
  "react",
  "javascript",
  "typescript",
  "html",
  "css",
  "koding",
  "sorting",
  "pacar",
  "jodoh",
  "mantan",
  "ngambek",
  "zodiak",
  "ramalan",
  "film",
  "bioskop",
  "anime",
  "game",
  "jokes",
  "lelucon",
  "pantun",
  "tebak",
]);

const OFF_TOPIC_PHRASES = [
  /\bhari\s+ini\s+hari\s+apa\b/i,
  /\bbesok\s+hari\s+apa\b/i,
  /\btanggal\s+berapa\b/i,
  /\bjam\s+berapa\b/i,
  /\bliga\s+(inggris|spanyol|italia|jerman|champions|indonesia|1)\b/i,
  /\bpiala\s+dunia\b/i,
  /\bjuara\s+(piala|liga)\b/i,
  /\bharga\s+(mobil|motor|hp|iphone|sepatu|baju|beras|emas)\b/i,
  /\b(masak|bikin|buat)\s+(mie|nasi|rendang|kopi|kue|telur|ayam)\b/i,
  /\bkopi\s+susu\b/i,
];

const HARD_DOMAIN_ANCHORS =
  /\b(siminvest|sinarmas|rdn|vermuk|liveness|npwp|pemilik\s+manfaat|kode\s*rm|rm\s*code|ojk|ksei|pojk|uupdp|uu\s*pdp|simmission|starpoin|liga\s*explorer|investors\s*league|simas\s*kas\s*prima|rdn\s*boost|video\s*call\s*cdd|verifikator|dina|deeplink|kyc|ktp)\b/i;

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 99;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

export function stemIndonesianWord(word: string): string {
  if (!word) return "";
  if (Object.prototype.hasOwnProperty.call(COLLOQUIAL_MAP, word)) {
    return COLLOQUIAL_MAP[word];
  }
  if (PROTECTED_ROOTS.has(word) || word.length < 5) {
    return word;
  }

  let stem = word;

  // Strip common Indonesian suffixes
  const suffixes = ["kannya", "innya", "lah", "kah", "nya", "kan", "in", "an"];
  for (const suf of suffixes) {
    if (stem.endsWith(suf) && stem.length - suf.length >= 3) {
      const candidate = stem.slice(0, -suf.length);
      if (Object.prototype.hasOwnProperty.call(COLLOQUIAL_MAP, candidate)) {
        return COLLOQUIAL_MAP[candidate];
      }
      stem = candidate;
      break;
    }
  }

  if (PROTECTED_ROOTS.has(stem)) return stem;

  // Strip common Indonesian prefixes (both standard & colloquial)
  const prefixes = ["meng", "meny", "mem", "men", "nge", "ber", "ter", "di", "ke", "me", "ng"];
  for (const pre of prefixes) {
    if (stem.startsWith(pre) && stem.length - pre.length >= 4) {
      const candidate = stem.slice(pre.length);
      if (Object.prototype.hasOwnProperty.call(COLLOQUIAL_MAP, candidate)) {
        return COLLOQUIAL_MAP[candidate];
      }
      if (PROTECTED_ROOTS.has(candidate)) {
        return candidate;
      }
      stem = candidate;
      break;
    }
  }

  if (Object.prototype.hasOwnProperty.call(COLLOQUIAL_MAP, stem)) {
    return COLLOQUIAL_MAP[stem];
  }
  return stem;
}

function fuzzyCorrectToken(token: string): string {
  if (token.length < 5) return token;
  if (PROTECTED_ROOTS.has(token) || OFF_TOPIC_SINGLE_TOKENS.has(token)) {
    return token;
  }
  const maxDist = token.length >= 8 ? 2 : 1;
  let bestWord = token;
  let bestDist = maxDist + 1;

  for (const vocab of DOMAIN_VOCAB) {
    const d = levenshtein(token, vocab);
    if (d < bestDist) {
      bestDist = d;
      bestWord = vocab;
      if (d === 1) break;
    }
  }

  if (bestWord !== token) {
    return Object.prototype.hasOwnProperty.call(COLLOQUIAL_MAP, bestWord)
      ? COLLOQUIAL_MAP[bestWord]
      : bestWord;
  }
  return token;
}

export interface NormalizedQuery {
  rawLower: string;
  normText: string;
  tokens: string[];
  tokenSet: Set<string>;
  bigrams: Set<string>;
  hasNegativeOffTopicSignal: boolean;
  hasHardDomainAnchor: boolean;
}

export function buildBigrams(tokens: string[]): Set<string> {
  const out = new Set<string>();
  for (let i = 0; i < tokens.length - 1; i++) {
    out.add(`${tokens[i]}_${tokens[i + 1]}`);
  }
  return out;
}

export function analyzeIndonesianQuery(input: string): NormalizedQuery {
  const rawLower = input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  const rawTokens = rawLower ? rawLower.split(" ") : [];
  const tokens: string[] = [];

  for (const rawTok of rawTokens) {
    const cleanTok = rawTok.replace(/^-+|-+$/g, "");
    if (!cleanTok) continue;
    const stemmed = stemIndonesianWord(cleanTok);
    if (!stemmed) continue;
    const corrected = fuzzyCorrectToken(stemmed);
    if (corrected) tokens.push(corrected);
  }

  const normText = tokens.join(" ");
  const tokenSet = new Set(tokens);
  const bigrams = buildBigrams(tokens);

  const hasHardDomainAnchor =
    HARD_DOMAIN_ANCHORS.test(rawLower) || HARD_DOMAIN_ANCHORS.test(normText);

  const hasSingleOffTopic =
    rawTokens.some((t) => OFF_TOPIC_SINGLE_TOKENS.has(t)) ||
    tokens.some((t) => OFF_TOPIC_SINGLE_TOKENS.has(t));
  const hasPhraseOffTopic =
    OFF_TOPIC_PHRASES.some((rx) => rx.test(rawLower)) ||
    OFF_TOPIC_PHRASES.some((rx) => rx.test(normText));

  const hasNegativeOffTopicSignal =
    !hasHardDomainAnchor && (hasSingleOffTopic || hasPhraseOffTopic);

  return {
    rawLower,
    normText,
    tokens,
    tokenSet,
    bigrams,
    hasNegativeOffTopicSignal,
    hasHardDomainAnchor,
  };
}

const STOPWORDS = new Set([
  "yang",
  "dan",
  "di",
  "ke",
  "dari",
  "untuk",
  "buat",
  "ini",
  "itu",
  "saja",
  "saya",
  "anda",
  "kami",
  "kalau",
  "kalo",
  "atau",
  "dengan",
  "pada",
  "ya",
  "min",
  "kak",
  "apakah",
  "juga",
  "masih",
  "lagi",
  "nya",
]);

function contentTokens(tokens: string[]): Set<string> {
  const out = new Set<string>();
  for (const t of tokens) {
    if (!STOPWORDS.has(t)) out.add(t);
  }
  return out;
}

export interface CompiledPrototype {
  contentSet: Set<string>;
  bigrams: Set<string>;
}

export function compilePrototypes(phrases: string[]): CompiledPrototype[] {
  return phrases.map((p) => {
    const q = analyzeIndonesianQuery(p);
    return {
      contentSet: contentTokens(q.tokens),
      bigrams: q.bigrams,
    };
  });
}

export function maxPrototypeSimilarity(
  query: NormalizedQuery,
  prototypes: CompiledPrototype[]
): number {
  const qContent = contentTokens(query.tokens);
  if (qContent.size === 0) return 0;

  let best = 0;
  for (const proto of prototypes) {
    if (proto.contentSet.size === 0) continue;
    let overlap = 0;
    for (const t of qContent) {
      if (proto.contentSet.has(t)) overlap++;
    }
    if (overlap === 0) continue;

    // Dice / F1 overlap + bigram boost
    const dice = (2 * overlap) / (qContent.size + proto.contentSet.size);
    let biOverlap = 0;
    for (const bg of query.bigrams) {
      if (proto.bigrams.has(bg)) biOverlap++;
    }
    const score = dice * 5.2 + Math.min(1.5, biOverlap * 0.75);
    if (score > best) best = score;
  }
  return best;
}
