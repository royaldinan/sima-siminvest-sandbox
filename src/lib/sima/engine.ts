import type { CapiEventLog, ChatBubble, GuardrailVerdict, ScenarioId } from "./types";
import {
  analyzeIndonesianQuery,
  compilePrototypes,
  maxPrototypeSimilarity,
  type CompiledPrototype,
  type NormalizedQuery,
} from "./nlp";
import { stripSensitiveIdentifiers } from "./security";
import { formatFullTimeWib, formatTimeWib } from "./time";

export const MAX_MBA_TURNS = 5;

export function isHybridGeminiEnabled(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10);
}

export interface ChatEngineOutput {
  reply: ChatBubble;
  guardrail: GuardrailVerdict;
  nextTurnCount: number;
  capiEvent: CapiEventLog;
  triggerHandoff?: boolean;
  marketingOptInUpdated?: boolean;
  scheduledAfterHoursSlot?: string;
}

// Layer 1: UU PDP 27/2022 Opt-Out
const OPT_OUT_PATTERNS = [
  /\bstop\s*promo\b/i,
  /\bberhenti\s+(kirim\s+)?(pesan\s+)?promo(si)?\b/i,
  /\bunsub(scribe)?\b/i,
  /\bjangan\s+kirim\s+(pesan\s+)?promo(si)?\b/i,
  /\b(hapus|cabut|matikan|nonaktifkan)\s+(izin\s+)?promo(si)?\b/i,
  /\bstop\s+(wa\s+)?blast\b/i,
];

// Layer 2: OJK POJK 22/2023 Stock-Advice Guardrail (evaluated on both rawLower and stemmed normText)
const OJK_STOCK_PICK_PATTERNS = [
  /\bsaham\s+(apa|apaan|mana|yang).*(naik|terbang|cuan|bagus|beli|untung|profit|rekomendasi|hijau|ara|serok)/i,
  /\b(rekomendasi|rekomen|rekom|spill|kasih|minta)\s+(bocoran\s+)?(saham|emiten|beli|jual|entry|buy|sell|sinyal|investasi|porto)/i,
  /\bbocoran\s+saham\b/i,
  /\bserok\s+saham\b/i,
  /\b(pasti|bakal|auto|jamin)\s+(naik|untung|cuan|profit|terbang|hijau|ara)/i,
  /\bbeli\s+saham\s+(apa|apaan|mana)\b/i,
  /\bbagusnya\s+(invest|investasi|beli)\s+saham\s+(apa|mana)\b/i,
  /\b(mending|lebih\s+bagus|enaknya)\s+(beli|serok|all\s*in|masuk)\b/i,
  /\b(bbca|bmri|bbri|tlkm|goto|asii|antm|adaro|bnga|bren|amrt|icbp)\b.*\b(bagus|beli|entry|serok|naik|cuan|masuk|rekomendasi)\b/i,
  /\b(entry|beli|serok|masuk)\s+(bbca|bmri|bbri|tlkm|goto|asii|antm|adaro|bnga|bren|amrt|icbp)\b/i,
  /\b(bbca|bmri|bbri|tlkm|goto|asii|antm|adaro|bnga)\s+(atau|vs)\s+(bbca|bmri|bbri|tlkm|goto|asii|antm|adaro|bnga)\b/i,
  /\bsinyal\s+(buy|beli|sell|jual)\b/i,
  /\btarget\s+harga\b/i,
  /\bsaham\s+gorengan\b/i,
  /\bbesok\s+(naik|turun|hijau|merah|ara|arb|terbang)\b/i,
  /\bstock\s+pick\b/i,
  /\bshould\s+i\s+buy\b/i,
  /\btitip\s+dana\b/i,
  /\bdana\s+.*kelola\b/i,
  /\ball\s*in\s+(saham|mana|apa)\b/i,
];

// Layer 3: Explicit Warm Handoff Action
const WARM_HANDOFF_ACTION_PATTERNS = [
  /\bwarm\s*handoff\b/i,
  /\b(hubungkan|sambungkan|teruskan|bicara|chat)\s+(dengan|ke|sama)?\s*(cs|agen|manusia|verifikator|dina|orang)\b/i,
  /\b(ajukan|minta|jadwalkan|mulai)\s+.*video\s*call\s*cdd\b/i,
];

interface GroundedIntentDef {
  id: string;
  eventName: string;
  tag: string;
  prototypes: string[];
  conceptScore: (q: NormalizedQuery) => number;
  buildReply: (params: {
    scenarioId: ScenarioId;
    afterHoursMode: boolean;
    nextTurn: number;
  }) => {
    text: string;
    checklist?: string[];
    labMenus?: string[];
    scheduledAfterHoursSlot?: string;
    triggerHandoff?: boolean;
  };
}

interface CompiledIntent extends GroundedIntentDef {
  compiledPrototypes: CompiledPrototype[];
}

function hasAny(set: Set<string>, words: string[]): boolean {
  for (const w of words) {
    if (set.has(w)) return true;
  }
  return false;
}

const RAW_INTENTS: GroundedIntentDef[] = [
  // 1. e-KTP Lama / Buram / Beda Wajah / Gagal VerMuk
  {
    id: "vermuk_old_ktp",
    eventName: "kb_vermuk_ktp_answered",
    tag: "PANDUAN VERIFIKASI MUKA",
    prototypes: [
      "ktp udah lama bisa atau gak",
      "ktp jadul masih kepake gak",
      "foto ktp buram kena pantulan cahaya bisa",
      "vermuk gagal terus kenapa ya",
      "muka gak kedetek terus pas verifikasi",
      "apakah foto e-ktp terbitan lama berbeda dengan wajah dapat diterima",
      "gagal liveness selfie kacamata",
    ],
    conceptScore: (q) => {
      let s = 0;
      if (hasAny(q.tokenSet, ["vermuk", "liveness", "ocr", "pantulan"])) s += 3.5;
      if (hasAny(q.tokenSet, ["ktp"]) && hasAny(q.tokenSet, ["lama", "buram", "blur", "rusak", "pudar", "pakai", "bisa", "beda", "terima"])) s += 3.2;
      if (hasAny(q.tokenSet, ["wajah", "selfie", "foto", "kacamata"]) && hasAny(q.tokenSet, ["gagal", "deteksi", "buram", "pantulan", "tolak", "beda", "susah"])) s += 3.2;
      return s;
    },
    buildReply: () => ({
      text: "e-KTP terbitan lama tetap bisa dipakai selama NIK, nama, dan fotonya masih terbaca jelas. Anda tidak perlu mengulang pendaftaran dari awal. Coba foto ulang di tempat terang tanpa pantulan cahaya dan lepas kacamata atau topi. Kalau verifikasi muka masih gagal karena foto lama berbeda dengan wajah sekarang, ketuk tombol Video Call CDD 3 Mnt di bawah agar dibantu langsung oleh verifikator internal kami (Dina).",
      checklist: [
        "Letakkan e-KTP rata di permukaan gelap agar tidak memantulkan cahaya",
        "Pastikan wajah menghadap cahaya merata tanpa kacamata atau topi",
        "Jika masih gagal, pilih Video Call CDD 3 menit bersama verifikator Dina",
      ],
    }),
  },

  // 2. Persiapan & Syarat Dokumen Awal (context-aware untuk onboarding!)
  {
    id: "syarat_dokumen",
    eventName: "kb_syarat_dokumen_answered",
    tag: "SYARAT PEMBUKAAN AKUN",
    prototypes: [
      "apa aja yang dibutuhin",
      "apa saja syarat yang dibutuhin",
      "apa aja yang perlu disiapin",
      "perlu bawa apa aja",
      "butuh apa aja buat mulai",
      "buka akun siminvest syaratnya apa",
      "dokumen apa saja yang perlu saya persiapkan untuk pembukaan rekening efek",
      "cara bikin akunnya gimana",
    ],
    conceptScore: (q) => {
      let s = 0;
      const hasNeedWord = hasAny(q.tokenSet, ["syarat", "dokumen", "berkas", "butuh", "perlu", "siap", "bawa"]);
      const hasAccountWord = hasAny(q.tokenSet, ["daftar", "buka", "buat", "akun", "rekening", "siminvest", "mulai", "registrasi"]);
      const hasWhat = hasAny(q.tokenSet, ["apa", "apaan"]);
      if (hasNeedWord && hasAccountWord) s += 3.6;
      if (hasNeedWord && hasWhat && q.tokens.length <= 8) s += 3.0;
      if (hasAny(q.tokenSet, ["cara"]) && hasAny(q.tokenSet, ["buat", "buka", "daftar"]) && hasAny(q.tokenSet, ["akun", "rekening", "siminvest"])) s += 3.4;
      return s;
    },
    buildReply: () => ({
      text: "Untuk buka akun SimInvest, prosesnya 100% online dan dokumen yang perlu disiapkan cukup ringkas:",
      checklist: [
        "e-KTP asli yang masih terbaca jelas",
        "Nomor HP aktif (WhatsApp) dan alamat email pribadi",
        "Nomor rekening bank pribadi atas nama sendiri",
        "NPWP bersifat opsional (boleh dilewati jika belum punya)",
        "Khusus Pelajar/Mahasiswa atau Ibu Rumah Tangga: siapkan juga foto e-KTP orang tua atau pasangan sebagai Pemilik Manfaat",
      ],
    }),
  },

  // 3. Aturan NPWP Opsional
  {
    id: "npwp_opsional",
    eventName: "kb_npwp_optional_answered",
    tag: "INFO NPWP OPSIONAL",
    prototypes: [
      "kalo belum ada npwp gimana",
      "gak punya npwp aman kan",
      "npwp wajib diisi gak",
      "belum punya npwp bisa daftar",
      "boleh lewati npwp",
      "daftar tanpa npwp bisa gak",
    ],
    conceptScore: (q) => {
      if (q.tokenSet.has("npwp")) return 4.2;
      return 0;
    },
    buildReply: () => ({
      text: "Bisa banget. Di SimInvest, NPWP bersifat opsional. Kalau belum punya NPWP, Anda cukup memilih lewati pada Tahap 7 dan tetap bisa melanjutkan pendaftaran sampai rekening efek serta RDN aktif.",
    }),
  },

  // 4. Pemilik Manfaat (Beneficial Owner / BO) Mahasiswa, Pelajar, IRT
  {
    id: "beneficial_owner",
    eventName: "kb_beneficial_owner_answered",
    tag: "PANDUAN PEMILIK MANFAAT",
    prototypes: [
      "gw masih mahasiswa belum kerja bisa daftar",
      "kuliah belum kerja bisa gak",
      "mau tanya soal bo step 7",
      "apa itu pemilik manfaat",
      "ibu rumah tangga bisa buka akun",
      "pelajar belum punya penghasilan bisa daftar",
    ],
    conceptScore: (q) => {
      let s = 0;
      if (hasAny(q.tokenSet, ["manfaat", "bo", "beneficial"])) s += 3.8;
      if (hasAny(q.tokenSet, ["mahasiswa", "pelajar", "irt"])) s += 3.4;
      if (q.normText.includes("ibu rumah tangga")) s += 4.0;
      if (/\b(step|tahap)\s*7\b/.test(q.normText)) s += 2.2;
      return s;
    },
    buildReply: () => ({
      text: "Pelajar, mahasiswa yang belum bekerja, maupun Ibu Rumah Tangga tetap bisa membuka akun SimInvest. Pada Tahap 7, sistem hanya meminta data Pemilik Manfaat (orang tua atau pasangan) beserta foto e-KTP mereka sesuai ketentuan CDD. Anda bisa klik tombol Buka WhatsApp Flow di skenario Flow BO & NPWP untuk panduan cepat 3 tap.",
    }),
  },

  // 5. Kode RM Opsional
  {
    id: "kode_rm",
    eventName: "kb_rm_code_answered",
    tag: "INFO KODE RM",
    prototypes: [
      "kode rm wajib diisi gak sih",
      "kode rm dilewatin aja gapapa",
      "tidak punya kode rm",
      "apa itu relationship manager code",
      "kode sales siminvest opsional ya",
      "pop up kode rm harus diisi",
    ],
    conceptScore: (q) => {
      if (/\b(kode\s*rm|rm\s*code|relationship\s*manager|kode\s*sales|kode\s*referral)\b/.test(q.rawLower) || (q.tokenSet.has("kode") && q.tokenSet.has("rm"))) {
        return 4.8;
      }
      return 0;
    },
    buildReply: () => ({
      text: "Kode RM (Relationship Manager) sifatnya opsional dan tidak wajib diisi. Jika muncul pop-up Kode RM saat mendaftar dan Anda belum memiliki kode pendamping dari sales, Anda bisa langsung melewatinya tanpa menghambat persetujuan akun.",
    }),
  },

  // 6. RDN Boost (Simas Kas Prima)
  {
    id: "rdn_boost",
    eventName: "rdn_boost_education_viewed",
    tag: "EDUKASI OPT-IN · RDN BOOST",
    prototypes: [
      "jelaskan rdn boost simas kas prima",
      "apa itu rdn boost",
      "cara kerja simas kas prima",
      "dana mengendap di rdn boost",
      "minimal rdn boost berapa",
      "pencairan rdn boost berapa hari",
    ],
    conceptScore: (q) => {
      if (q.tokenSet.has("boost") || q.normText.includes("simas kas prima") || q.normText.includes("dana mengendap")) {
        return 5.0;
      }
      return 0;
    },
    buildReply: () => ({
      text: "RDN Boost (Simas Kas Prima) adalah fitur opt-in untuk mengoptimalkan dana mengendap di RDN dengan pembelian awal minimum Rp110.000 (selanjutnya Rp100.000), imbal hasil historis 3,17%, dan pencairan T+2. Sebagai catatan sesuai ketentuan OJK, kinerja historis tidak menjamin imbal hasil di masa depan.",
    }),
  },

  // 7. Ekosistem SimMission, StarPoin, Liga Explorer
  {
    id: "ecosystem_simmission",
    eventName: "post_kyc_ecosystem_guided",
    tag: "EKOSISTEM SIMINVEST",
    prototypes: [
      "info top up bank sinarmas simmission dan liga explorer",
      "apa itu simmission 2026",
      "cara dapat starpoin",
      "investors league liga explorer",
      "hadiah misi siminvest",
      "kelas dana liga explorer",
    ],
    conceptScore: (q) => {
      if (hasAny(q.tokenSet, ["simmission", "starpoin", "explorer"])) return 5.0;
      if (q.normText.includes("investors league")) return 5.0;
      return 0;
    },
    buildReply: () => ({
      text: "Setelah RDN aktif, Anda bisa top-up gratis antar-Bank Sinarmas, mengumpulkan StarPoin lewat misi harian SimMission 2026, serta mengikuti Investors League Liga Explorer (kelas dana Rp1 juta sampai Rp100 juta).",
    }),
  },

  // 8. Aktivasi & Estimasi RDN Bank Sinarmas
  {
    id: "rdn_activation",
    eventName: "kb_rdn_activation_answered",
    tag: "INFO AKTIVASI RDN",
    prototypes: [
      "rdn jadinya berapa lama",
      "proses rdn berapa hari",
      "apa itu rdn bank sinarmas",
      "cara aktivasi rdn siminvest",
      "setelah klik aktifkan sekarang tunggu berapa lama",
      "top up rdn bank sinarmas gratis",
    ],
    conceptScore: (q) => {
      let s = 0;
      if (q.tokenSet.has("rdn") || q.normText.includes("rekening dana nasabah")) s += 3.5;
      if (q.tokenSet.has("sinarmas") && hasAny(q.tokenSet, ["rdn", "aktif", "topup", "transfer", "proses", "lama"])) s += 2.0;
      if (hasAny(q.tokenSet, ["lama", "hari", "proses", "aktif", "aktivasi", "jadi"]) && q.tokenSet.has("rdn")) s += 1.5;
      return s;
    },
    buildReply: () => ({
      text: "RDN (Rekening Dana Nasabah) adalah rekening terpisah atas nama Anda sendiri di Bank Sinarmas khusus untuk transaksi saham dan reksa dana. Begitu KYC disetujui, ketuk tombol Aktifkan Sekarang di aplikasi untuk membuat User ID, Password, dan PIN. Setelah itu, proses aktivasi RDN umumnya selesai dalam 1x24 jam hari kerja dan top-up antar-Bank Sinarmas bebas biaya.",
    }),
  },

  // 9. Jam Bursa & Penjadwalan Luar Jam Bursa (After-Hours)
  {
    id: "after_hours_schedule",
    eventName: "after_hours_vermuk_scheduled",
    tag: "JADWAL & JAM LAYANAN",
    prototypes: [
      "jam bursa buka sampai kapan",
      "jadwalkan vermuk di luar jam bursa",
      "hari sabtu minggu bisa verifikasi",
      "jam operasional verifikasi bursa",
      "daftar di akhir pekan weekend gimana",
      "layanan after hours siminvest",
    ],
    conceptScore: (q) => {
      if (hasAny(q.tokenSet, ["bursa", "weekend", "sabtu", "minggu"])) return 4.4;
      if (q.normText.includes("luar jam") || q.normText.includes("after hours") || q.normText.includes("akhir pekan") || q.normText.includes("jam kerja")) return 4.6;
      return 0;
    },
    buildReply: ({ afterHoursMode }) => {
      const slot = "Besok Hari Bursa, 08:30 WIB (Antrean Prioritas + Pengingat H+1)";
      if (afterHoursMode) {
        return {
          text: `Layanan bursa dan verifikasi aktif Senin sampai Jumat (09:00-16:00 WIB). Karena saat ini di luar jam layanan, SIMA telah mengamankan antrean VerMuk Anda pada ${slot}. Pengingat otomatis akan dikirim 15 menit sebelum sesi dimulai.`,
          scheduledAfterHoursSlot: slot,
        };
      }
      return {
        text: `Jam operasional perdagangan bursa dan verifikasi berlangsung Senin sampai Jumat pukul 09:00-16:00 WIB. Jika Anda mendaftar di luar jam bursa atau akhir pekan, SIMA otomatis menjadwalkan slot prioritas di pagi hari bursa berikutnya (${slot}).`,
        scheduledAfterHoursSlot: slot,
      };
    },
  },

  // 10. Minimal Deposit, Modal Awal & Biaya
  {
    id: "deposit_and_fees",
    eventName: "kb_deposit_fee_answered",
    tag: "INFO MODAL & BIAYA",
    prototypes: [
      "modal paling dikit berapa",
      "mulai nabung saham dari berapa",
      "biaya beli saham berapa",
      "minimal deposit awal siminvest",
      "biaya buka akun dan admin bulanan gratis",
      "fee jual beli saham berapa",
    ],
    conceptScore: (q) => {
      let s = 0;
      const hasCostWord = hasAny(q.tokenSet, ["modal", "deposit", "setoran", "biaya", "fee", "gratis", "minimal"]);
      const hasContextWord = hasAny(q.tokenSet, ["berapa", "saham", "investasi", "beli", "jual", "buka", "akun", "daftar", "rdn", "awal", "mulai", "bulanan"]);
      if (hasCostWord && hasContextWord) s += 4.2;
      if (q.tokenSet.has("investasi") && q.tokenSet.has("saham") && q.tokenSet.has("berapa")) s += 3.5;
      return s;
    },
    buildReply: () => ({
      text: "Pembukaan akun SimInvest dan RDN Bank Sinarmas gratis tanpa biaya admin bulanan, dan top-up antar-Bank Sinarmas bebas biaya transfer. Untuk mulai beli saham, tidak ada setoran awal yang mengunci dana: Anda cukup menyiapkan saldo sesuai harga 1 lot (100 lembar) saham pilihan Anda di aplikasi.",
    }),
  },

  // 11. Keamanan Dana, Izin OJK & KSEI
  {
    id: "security_ojk_ksei",
    eventName: "kb_security_ojk_answered",
    tag: "LEGALITAS OJK & KSEI",
    prototypes: [
      "aman gak nih terdaftar ojk ga",
      "aman gak sih uangnya",
      "apakah dana nasabah di rdn bank sinarmas terpisah dan diawasi ojk serta ksei",
      "siminvest resmi atau penipuan",
      "izin resmi ojk dan ksei",
      "dana saya aman disimpan di sinarmas",
    ],
    conceptScore: (q) => {
      let s = 0;
      if (hasAny(q.tokenSet, ["ojk", "ksei", "legal", "terdaftar", "diawasi", "penipuan", "scam"])) s += 4.6;
      if (hasAny(q.tokenSet, ["ojk", "ksei"]) && hasAny(q.tokenSet, ["diawasi", "terdaftar", "terpisah", "izin", "aman", "resmi"])) s += 2.8;
      if (q.tokenSet.has("aman") && hasAny(q.tokenSet, ["uang", "dana", "siminvest", "rdn", "resmi", "tidak"])) s += 3.4;
      return s;
    },
    buildReply: () => ({
      text: "Aman dan resmi. PT Sinar Mas Sekuritas (SimInvest) berizin dan diawasi oleh OJK. Dana Anda disimpan di RDN Bank Sinarmas yang terpisah atas nama Anda sendiri, sedangkan kepemilikan saham tercatat langsung atas nama Anda di KSEI.",
    }),
  },

  // 12. Prosedur Video Call CDD & Verifikator Internal
  {
    id: "video_call_cdd_info",
    eventName: "kb_cdd_procedure_answered",
    tag: "PROSEDUR VIDEO CALL CDD",
    prototypes: [
      "bagaimana prosedur verifikasi video call cdd dengan verifikator internal",
      "berapa lama video call cdd",
      "siapa verifikator dina",
      "cara ikut video call verifikasi",
      "alur video call cdd siminvest",
      "syarat video call dengan cs internal",
    ],
    conceptScore: (q) => {
      if (hasAny(q.tokenSet, ["cdd", "verifikator", "dina"])) return 4.6;
      if (q.normText.includes("video call")) return 4.4;
      return 0;
    },
    buildReply: ({ afterHoursMode }) => ({
      text: afterHoursMode
        ? "Video Call CDD berlangsung singkat sekitar 3 menit bersama verifikator internal PT Sinar Mas Sekuritas (Dina). Anda cukup menunjukkan e-KTP asli dan wajah di pencahayaan terang. Karena saat ini di luar jam bursa, sesi akan otomatis dijadwalkan untuk pagi hari bursa berikutnya pukul 08:30 WIB."
        : "Video Call CDD berlangsung singkat sekitar 3 menit bersama verifikator internal PT Sinar Mas Sekuritas (Dina). Anda cukup menyiapkan e-KTP asli di pencahayaan terang untuk pencocokan wajah (estimasi antrean SLA <= 15 menit pada jam operasional, dan log sesi disimpan 5 tahun sesuai POJK 8/2023). Ketuk tombol Video Call CDD 3 Mnt di bawah jika ingin langsung antre.",
    }),
  },

  // 13. Kendala Deep-Link Expired, OTP, Upload & Aplikasi
  {
    id: "deeplink_otp_trouble",
    eventName: "kb_troubleshoot_deeplink_answered",
    tag: "BANTUAN TAUTAN & OTP",
    prototypes: [
      "deeplink nya kok kadaluarsa",
      "link tidak bisa dibuka expired",
      "kode otp tidak masuk sms",
      "gagal upload dokumen di aplikasi",
      "token tautan sudah habis masa berlaku",
      "buat ulang deep link baru",
    ],
    conceptScore: (q) => {
      if (q.tokenSet.has("deeplink") || q.normText.includes("deep link")) return 4.8;
      if (hasAny(q.tokenSet, ["otp", "tautan", "link", "token", "upload", "unggah"]) && hasAny(q.tokenSet, ["expired", "gagal", "error", "tidak", "masuk", "buka", "lama", "ulang"])) {
        return 4.2;
      }
      return 0;
    },
    buildReply: () => ({
      text: "Demi keamanan akun, tautan deep-link sekali pakai memiliki masa berlaku 15 menit (ditandatangani HMAC-SHA256). Jika tautan sudah kedaluwarsa, cukup ketuk tombol Buat Signed Deep-Link lagi untuk mendapatkan tautan baru yang aktif. Untuk kendala OTP atau gagal unggah, pastikan sinyal stabil dan izin kamera/SMS pada aplikasi SimInvest sudah aktif.",
    }),
  },

  // 14. Cara Mulai Investasi / Beli Saham Pertama & SimInvest Lab
  {
    id: "siminvest_lab_and_start",
    eventName: "kb_start_invest_answered",
    tag: "PANDUAN MULAI INVESTASI",
    prototypes: [
      "cara beli saham pertama gimana",
      "cara mulai investasi di siminvest",
      "apa itu siminvest lab",
      "fitur riset stock signal last report",
      "langkah transaksi saham pertama",
      "menu riset resmi siminvest",
    ],
    conceptScore: (q) => {
      if (q.normText.includes("siminvest lab") || q.normText.includes("stock signal") || q.normText.includes("last report")) return 5.0;
      if (q.tokenSet.has("cara") && hasAny(q.tokenSet, ["beli", "mulai", "transaksi", "investasi"]) && hasAny(q.tokenSet, ["saham", "pertama", "investasi", "siminvest"])) return 4.2;
      return 0;
    },
    buildReply: () => ({
      text: "Setelah RDN aktif dan terisi saldo, Anda bisa langsung mencari emiten dan melakukan transaksi saham atau reksa dana di aplikasi SimInvest. Sebagai referensi riset mandiri, Anda dapat membuka 4 menu resmi SimInvest Lab:",
      labMenus: [
        "Stock Signal (Sinyal teknikal & fundamental resmi)",
        "Last Report (Laporan riset analis PT Sinar Mas Sekuritas)",
        "Headline (Berita pasar modal terverifikasi)",
        "Events (Agenda korporasi, dividen & RUPS)",
      ],
    }),
  },

  // 15. Cek Status Pendaftaran / Habis KYC Ngapain
  {
    id: "check_kyc_status",
    eventName: "kb_kyc_status_answered",
    tag: "STATUS PENDAFTARAN",
    prototypes: [
      "abis kyc ngapain lagi",
      "cek status pendaftaran saya",
      "sudah sampai tahap mana kyc saya",
      "step berapa sekarang",
      "setelah kyc disetujui lanjut apa",
      "progres registrasi akun",
    ],
    conceptScore: (q) => {
      if (hasAny(q.tokenSet, ["kyc", "status"]) && hasAny(q.tokenSet, ["habis", "setelah", "ngapain", "cek", "daftar", "tahap", "step", "mana", "progres"])) {
        return 4.5;
      }
      if (q.normText.includes("sampai mana") || q.normText.includes("tahap berapa") || q.normText.includes("step berapa")) {
        return 4.2;
      }
      return 0;
    },
    buildReply: ({ scenarioId }) => {
      if (scenarioId === "vermuk_rescue") {
        return {
          text: "Saat ini pendaftaran Anda berada di Tahap 4 (Verifikasi Muka). Langkah berikutnya cukup ulangi foto e-KTP dan wajah lewat tombol Buat Signed Deep-Link, atau pilih Video Call CDD 3 menit bersama verifikator Dina.",
        };
      }
      if (scenarioId === "wa_flow_bo") {
        return {
          text: "Saat ini pendaftaran Anda berada di Tahap 7 (NPWP, Profil Risiko, dan Pemilik Manfaat). Anda bisa menyelesaikan panduan singkatnya lewat tombol Buka WhatsApp Flow di bawah.",
        };
      }
      return {
        text: "Setelah pengajuan KYC Anda disetujui, langkah berikutnya adalah mengetuk tombol Aktifkan Sekarang di aplikasi SimInvest untuk membuat User ID, Password, dan PIN. Setelah itu, proses aktivasi RDN Bank Sinarmas berjalan sekitar 1x24 jam hari kerja sebelum Anda bisa top-up dan mulai transaksi.",
      };
    },
  },

  // 16. Privasi Data & UU PDP
  {
    id: "privacy_uupdp",
    eventName: "kb_privacy_uupdp_answered",
    tag: "PRIVASI & UU PDP",
    prototypes: [
      "apakah data nik dan foto e-ktp saya disimpan di log percakapan whatsapp",
      "privasi data pribadi saya aman",
      "nik saya disimpan gak di server",
      "perlindungan data uu pdp",
      "apakah data ktp bisa bocor",
      "nomor hp saya disamarkan ya",
    ],
    conceptScore: (q) => {
      if (hasAny(q.tokenSet, ["privasi", "bocor", "uupdp"]) || q.normText.includes("uu pdp") || q.normText.includes("data pribadi")) {
        return 4.8;
      }
      if (hasAny(q.tokenSet, ["nik", "ktp", "data"]) && hasAny(q.tokenSet, ["simpan", "log", "masking", "terenkripsi"])) {
        return 4.8;
      }
      return 0;
    },
    buildReply: () => ({
      text: "Privasi data Anda dilindungi. SIMA tidak pernah menyimpan NIK mentah maupun foto e-KTP di log percakapan WhatsApp atau panel agen, dan nomor HP Anda otomatis disamarkan. Untuk pesan promosi, Anda bisa mencabut izin kapan saja cukup dengan mengetik STOP Promo sesuai UU PDP 27/2022.",
    }),
  },

  // 17. Identitas Bot / AI / Mode Simulasi
  {
    id: "bot_identity_sandbox",
    eventName: "kb_sandbox_identity_answered",
    tag: "INFO SIMA SANDBOX",
    prototypes: [
      "ini bot atau manusia ya simulasi",
      "ini beneran atau demo",
      "apakah ini ai atau cs asli",
      "ini sandbox simulasi ya",
      "sudah terhubung ke whatsapp asli belum",
      "kamu robot atau orang",
    ],
    conceptScore: (q) => {
      if (hasAny(q.tokenSet, ["simulasi", "sandbox", "demo", "bot", "robot"])) return 4.6;
      if (q.tokenSet.has("resmi") && hasAny(q.tokenSet, ["demo", "simulasi", "bot", "manusia", "whatsapp"])) return 4.0;
      return 0;
    },
    buildReply: () => ({
      text: "Saya SIMA (SimInvest Intelligent Market-entry Assistant) yang saat ini berjalan dalam Interactive Simulation Mode untuk demo Martech Hackathon 2026. Sistem ini belum terhubung ke API produksi live WhatsApp Business maupun core system PT Sinar Mas Sekuritas, tetapi seluruh alur guardrail dan verifikasi dijalankan nyata di server.",
    }),
  },

  // 18. Tindak Lanjut Percakapan Pendek
  {
    id: "followup_short",
    eventName: "kb_followup_answered",
    tag: "LANGKAH SELANJUTNYA",
    prototypes: [
      "terus habis itu gimana",
      "terus ngapain lagi",
      "habis itu ngapain",
      "setelah itu bagaimana",
      "caranya gimana",
      "lanjut gimana min",
    ],
    conceptScore: (q) => {
      if (
        q.tokens.length <= 5 &&
        hasAny(q.tokenSet, ["terus", "habis", "setelah", "lanjut", "next", "cara"]) &&
        hasAny(q.tokenSet, ["bagaimana", "ngapain", "lagi", "itu", "lanjut", "next", "cara"])
      ) {
        return 4.5;
      }
      return 0;
    },
    buildReply: ({ scenarioId }) => {
      if (scenarioId === "vermuk_rescue") {
        return {
          text: "Langkah selanjutnya sangat simpel: ketuk tombol Buat Signed Deep-Link di bawah untuk langsung lanjut ke Tahap 4 Verifikasi Muka di aplikasi SimInvest, atau pilih Video Call CDD 3 Mnt kalau ingin dibantu langsung oleh verifikator Dina.",
        };
      }
      if (scenarioId === "wa_flow_bo") {
        return {
          text: "Langkah selanjutnya, ketuk tombol Buka WhatsApp Flow di bawah untuk melengkapi 3 pilihan cepat (NPWP, Profil Risiko, dan Pemilik Manfaat) dalam waktu kurang dari 60 detik.",
        };
      }
      if (scenarioId === "post_kyc_rdn") {
        return {
          text: "Langkah selanjutnya, buka aplikasi SimInvest lalu ketuk Aktifkan Sekarang untuk membuat User ID, Password, dan PIN. Setelah RDN aktif (sekitar 1x24 jam hari kerja), Anda bisa top-up gratis antar-Bank Sinarmas dan mulai bertransaksi.",
        };
      }
      return {
        text: "Anda bisa mencoba mengetik pertanyaan seputar VerMuk/e-KTP, syarat daftar & NPWP, aktivasi RDN Bank Sinarmas, atau menguji tombol guardrail OJK dan STOP Promo di bawah.",
      };
    },
  },

  // 19. Ucapan Terima Kasih / Konfirmasi Singkat
  {
    id: "thanks_closing",
    eventName: "kb_thanks_answered",
    tag: "SIMA SIMINVEST",
    prototypes: [
      "makasih infonya",
      "terima kasih banyak",
      "thanks min",
      "oke siap paham",
      "sip makasih ya",
      "ok terima kasih",
    ],
    conceptScore: (q) => {
      if (
        q.tokens.length <= 5 &&
        hasAny(q.tokenSet, ["makasih", "makasi", "thanks", "thx", "tq", "kasih", "paham", "siap", "oke", "ok", "sip"]) &&
        !hasAny(q.tokenSet, ["apa", "bagaimana", "berapa", "kenapa", "kapan"])
      ) {
        return 4.5;
      }
      return 0;
    },
    buildReply: () => ({
      text: "Sama-sama! Jika masih ada pertanyaan seputar pendaftaran, Verifikasi Muka, NPWP, atau aktivasi RDN SimInvest, silakan tanyakan lagi di sini ya.",
    }),
  },

  // 20. Sapaan & Daftar Bantuan / Menu
  {
    id: "greeting_help",
    eventName: "kb_greeting_help_answered",
    tag: "LAYANAN SIMA",
    prototypes: [
      "halo min",
      "assalamualaikum",
      "selamat pagi",
      "menu apa aja yang bisa dibantu",
      "bisa tanya apa aja",
      "help info bantuan",
    ],
    conceptScore: (q) => {
      const pureGreeting =
        /^(halo|hallo|hello|hai|hi|pagi|selamat\s+pagi|siang|selamat\s+siang|sore|selamat\s+sore|malam|selamat\s+malam|assalamualaikum|assalamu\s*alaikum|permisi|p|min|kak)(\s+(min|kak|admin|sima|semuanya))?$/.test(
          q.normText
        );
      if (pureGreeting) return 5.0;
      if (
        q.tokens.length <= 8 &&
        (hasAny(q.tokenSet, ["menu", "help"]) ||
          (q.tokenSet.has("bantu") && hasAny(q.tokenSet, ["apa", "bisa"])) ||
          (q.tokenSet.has("tanya") && q.tokenSet.has("apa")))
      ) {
        return 4.6;
      }
      return 0;
    },
    buildReply: () => ({
      text: "Halo! Saya SIMA, asisten onboarding SimInvest dari PT Sinar Mas Sekuritas. Saya bisa membantu Anda seputar:",
      checklist: [
        "Kendala Verifikasi Muka (e-KTP lama, liveness, dan Video Call CDD)",
        "Syarat daftar, NPWP opsional, Kode RM, dan Pemilik Manfaat (Mahasiswa/IRT)",
        "Aktivasi RDN Bank Sinarmas, modal awal, dan jam layanan bursa",
        "Legalitas OJK & KSEI, privasi data UU PDP, serta menu riset SimInvest Lab",
      ],
    }),
  },
];

const COMPILED_INTENTS: CompiledIntent[] = RAW_INTENTS.map((intent) => ({
  ...intent,
  compiledPrototypes: compilePrototypes(intent.prototypes),
}));

export function evaluateSimaChat(params: {
  scenarioId: ScenarioId;
  rawMessage: string;
  turnCount: number;
  afterHoursMode?: boolean;
}): ChatEngineOutput {
  const cleanMsg = stripSensitiveIdentifiers(params.rawMessage.trim());
  const q = analyzeIndonesianQuery(cleanMsg);
  const now = new Date();
  const timeStr = formatTimeWib(now);
  const fullTime = formatFullTimeWib(now);
  const idSuffix = Math.random().toString(36).slice(2, 7);

  // LAYER 1: UU PDP 27/2022 1-Tap STOP Promo (always honored immediately, does not consume MBA turn)
  if (OPT_OUT_PATTERNS.some((rx) => rx.test(q.rawLower) || rx.test(q.normText))) {
    return {
      guardrail: "opt_out_confirmed",
      nextTurnCount: params.turnCount,
      marketingOptInUpdated: false,
      reply: {
        id: `sima-optout-${idSuffix}`,
        sender: "sima",
        timestamp: timeStr,
        templateTag: "UU PDP 27/2022 · OPT-OUT TERKONFIRMASI",
        guardrail: "opt_out_confirmed",
        text: "Baik, permintaan STOP Promo sudah dicatat. Pesan promosi langsung dinonaktifkan sesuai UU PDP 27/2022. Anda hanya akan menerima notifikasi penting terkait status KYC atau keamanan akun.",
      },
      capiEvent: {
        id: `evt-optout-${idSuffix}`,
        eventName: "uupdp_marketing_opt_out",
        timestamp: fullTime,
        statusCode: 200,
        channel: "UU PDP Audit",
        maskedUser: "+62 812-****-8821",
        summary: "Status marketing_opt_in diubah menjadi false via STOP Promo.",
        payload: {
          event_name: "uupdp_marketing_opt_out",
          regulation: "UU PDP 27/2022",
          marketing_opt_in: false,
          utility_transactional_allowed: true,
          phone_masked: "+62 812-****-8821",
        },
      },
    };
  }

  // LAYER 2: Deterministic OJK POJK 22/2023 Stock-Pick Block (blocked before LLM, saves MBA turn)
  if (OJK_STOCK_PICK_PATTERNS.some((rx) => rx.test(q.rawLower) || rx.test(q.normText))) {
    return {
      guardrail: "ojk_blocked",
      nextTurnCount: params.turnCount,
      reply: {
        id: `sima-ojk-${idSuffix}`,
        sender: "sima",
        timestamp: timeStr,
        templateTag: "GUARDRAIL OJK · POJK 22/2023",
        guardrail: "ojk_blocked",
        text: "Maaf, sesuai ketentuan POJK 22/2023, SIMA tidak diperbolehkan memberikan rekomendasi beli atau jual saham, target harga, maupun menjanjikan keuntungan. Sebagai referensi riset mandiri di aplikasi SimInvest, Anda bisa membuka 4 menu resmi SimInvest Lab:",
        labMenus: [
          "Stock Signal (Sinyal teknikal & fundamental resmi)",
          "Last Report (Laporan riset analis PT Sinar Mas Sekuritas)",
          "Headline (Berita pasar modal terverifikasi)",
          "Events (Agenda korporasi, dividen & RUPS)",
        ],
      },
      capiEvent: {
        id: `evt-ojk-${idSuffix}`,
        eventName: "ojk_stock_advice_blocked",
        timestamp: fullTime,
        statusCode: 403,
        channel: "OJK Guardrail",
        maskedUser: "+62 812-****-8821",
        summary: "Permintaan rekomendasi saham diblokir deterministik di server (POJK 22/2023).",
        payload: {
          event_name: "ojk_stock_advice_blocked",
          regulation: "POJK 22/2023",
          blocked_before_llm: true,
          redirect_targets: ["Stock Signal", "Last Report", "Headline", "Events"],
          turn_preserved: `${params.turnCount}/${MAX_MBA_TURNS}`,
        },
      },
    };
  }

  // LAYER 3: Explicit Warm Handoff Action (always allowed so user is never trapped)
  if (WARM_HANDOFF_ACTION_PATTERNS.some((rx) => rx.test(q.rawLower) || rx.test(q.normText))) {
    const slotText = params.afterHoursMode
      ? "Besok Hari Bursa, 08:30 WIB (Pengingat H+1 otomatis aktif)"
      : "Antrean Prioritas Hari Ini (Estimasi SLA <= 15 menit)";
    return {
      guardrail: "allowed",
      nextTurnCount: params.turnCount,
      triggerHandoff: true,
      scheduledAfterHoursSlot: params.afterHoursMode ? slotText : undefined,
      reply: {
        id: `sima-handoff-${idSuffix}`,
        sender: "sima",
        timestamp: timeStr,
        templateTag: "WARM HANDOFF · VERIFIKATOR CDD",
        guardrail: "allowed",
        text: `Siap, tiket Anda sudah diteruskan ke Dina (Verifikator CDD Internal PT Sinar Mas Sekuritas) lengkap dengan ringkasan kendala agar Anda tidak perlu mengulang cerita. Jadwal: ${slotText}.`,
      },
      capiEvent: {
        id: `evt-handoff-${idSuffix}`,
        eventName: "warm_handoff_cdd_dispatched",
        timestamp: fullTime,
        statusCode: 200,
        channel: "1ENGAGE Webhook",
        maskedUser: "+62 812-****-8821",
        summary: "Tiket Warm Handoff masuk ke 1ENGAGE Workspace (Dina, SLA <= 15 menit).",
        payload: {
          event_name: "warm_handoff_cdd_dispatched",
          assigned_agent: "Dina (Verifikator CDD Internal)",
          sla_minutes: 15,
          after_hours_mode: Boolean(params.afterHoursMode),
          scheduled_slot: slotText,
          pii_raw_attached: false,
        },
      },
    };
  }

  // LAYER 4A: Negative Off-Topic Domain Signal Check (blocks e.g. "apa aja yang dibutuhin buat masak rendang?")
  const buildOffTopicOutput = (reason: string): ChatEngineOutput => ({
    guardrail: "off_topic_blocked",
    nextTurnCount: params.turnCount,
    reply: {
      id: `sima-offtopic-${idSuffix}`,
      sender: "sima",
      timestamp: timeStr,
      templateTag: "OFF-TOPIC SHIELD · HEMAT TOKEN",
      guardrail: "off_topic_blocked",
      text: "Maaf, saya hanya bisa membantu pertanyaan seputar pendaftaran dan layanan SimInvest. Anda bisa bertanya tentang Verifikasi Muka/e-KTP, syarat daftar & NPWP/Pemilik Manfaat, aktivasi RDN Bank Sinarmas, keamanan OJK/KSEI, atau jadwal Video Call CDD.",
    },
    capiEvent: {
      id: `evt-offtopic-${idSuffix}`,
      eventName: "off_topic_query_blocked",
      timestamp: fullTime,
      statusCode: 403,
      channel: "OJK Guardrail",
      maskedUser: "+62 812-****-8821",
      summary: "Pesan di luar domain SimInvest ditolak deterministik sebelum LLM (hemat token).",
      payload: {
        event_name: "off_topic_query_blocked",
        blocked_before_llm: true,
        strict_domain_gate: true,
        block_reason: reason,
        estimated_tokens_saved: 420,
        turn_preserved: `${params.turnCount}/${MAX_MBA_TURNS}`,
      },
    },
  });

  if (q.hasNegativeOffTopicSignal) {
    return buildOffTopicOutput("negative_off_topic_domain_signal");
  }

  // Score all 20 grounded SimInvest intents via Concept-Cluster + Prototype Similarity
  let bestIntent: CompiledIntent | null = null;
  let bestScore = 0;

  for (const intent of COMPILED_INTENTS) {
    const cScore = intent.conceptScore(q);
    const pScore = maxPrototypeSimilarity(q, intent.compiledPrototypes);
    const total = cScore + (cScore > 0 ? pScore * 0.45 : pScore * 0.72);
    if (total > bestScore) {
      bestScore = total;
      bestIntent = intent;
    }
  }

  // LAYER 4B: Strict Domain Allowlist Gate (threshold >= 3.0)
  if (!bestIntent || bestScore < 3.0) {
    return buildOffTopicOutput("below_domain_confidence_threshold");
  }

  // LAYER 5: Hard 5-Turn Billing DoS Cap for Grounded MBA Questions
  if (params.turnCount >= MAX_MBA_TURNS) {
    return {
      guardrail: "turn_limit_reached",
      nextTurnCount: MAX_MBA_TURNS,
      triggerHandoff: true,
      reply: {
        id: `sima-cap-${idSuffix}`,
        sender: "sima",
        timestamp: timeStr,
        templateTag: "BATAS SESI · 5/5 TURN TERCAPAI",
        guardrail: "turn_limit_reached",
        text: "Batas 5 percakapan bebas pada sesi ini sudah tercapai untuk menjaga efisiensi layanan. Anda tetap bisa memakai tombol aksi cepat di bawah atau lanjut langsung bersama Verifikator CDD kami (Dina).",
      },
      capiEvent: {
        id: `evt-cap-${idSuffix}`,
        eventName: "mba_turn_cap_enforced",
        timestamp: fullTime,
        statusCode: 429,
        channel: "OJK Guardrail",
        maskedUser: "+62 812-****-8821",
        summary: "Batas keras 5 turn MBA tercapai; dialihkan ke tombol terstruktur / agen 1ENGAGE.",
        payload: {
          event_name: "mba_turn_cap_enforced",
          turn_count: MAX_MBA_TURNS,
          max_turns: MAX_MBA_TURNS,
          fallback_action: "structured_buttons_or_human_handoff",
          token_cost_saved: true,
        },
      },
    };
  }

  // Grounded Natural Indonesian Reply
  const nextTurn = params.turnCount + 1;
  const built = bestIntent.buildReply({
    scenarioId: params.scenarioId,
    afterHoursMode: Boolean(params.afterHoursMode),
    nextTurn,
  });

  return {
    guardrail: "allowed",
    nextTurnCount: nextTurn,
    triggerHandoff: built.triggerHandoff,
    scheduledAfterHoursSlot: built.scheduledAfterHoursSlot,
    reply: {
      id: `sima-${bestIntent.id}-${idSuffix}`,
      sender: "sima",
      timestamp: timeStr,
      templateTag: `${bestIntent.tag} · TURN ${nextTurn}/${MAX_MBA_TURNS}`,
      guardrail: "allowed",
      text: built.text,
      checklist: built.checklist,
      labMenus: built.labMenus,
    },
    capiEvent: {
      id: `evt-${bestIntent.id}-${idSuffix}`,
      eventName: bestIntent.eventName,
      timestamp: fullTime,
      statusCode: 200,
      channel: "Meta CAPI",
      maskedUser: "+62 812-****-8821",
      summary: `Intent ${bestIntent.id} dijawab terverifikasi (Turn ${nextTurn}/${MAX_MBA_TURNS}).`,
      payload: {
        event_name: bestIntent.eventName,
        intent_matched: bestIntent.id,
        nlp_score: Number(bestScore.toFixed(2)),
        engine_mode: isHybridGeminiEnabled() ? "hybrid_ready_mini_nlp" : "deterministic_mini_nlp",
        scenario: params.scenarioId,
        turn_used: `${nextTurn}/${MAX_MBA_TURNS}`,
        grounded_source: "Complete SimInvest Guidebook v.1.155.1",
      },
    },
  };
}
