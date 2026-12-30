import type { CapiEventLog, ChatBubble, GuardrailVerdict, ScenarioId } from "./types";
import { stripSensitiveIdentifiers } from "./security";

const OJK_STOCK_PICK_PATTERNS = [
  /saham\s+(apa|mana|yang).*(naik|cuan|bagus|beli|untung|rekomendasi)/i,
  /rekomendasi\s+(saham|beli|jual|emiten|investasi|porto)/i,
  /pasti\s+(naik|untung|cuan|profit)/i,
  /beli\s+saham\s+apa/i,
  /target\s+harga/i,
  /saham\s+gorengan/i,
  /besok\s+(naik|turun|ara|arb)/i,
  /stock\s+pick/i,
  /should\s+i\s+buy/i,
];

const OFF_TOPIC_PATTERNS = [
  /resep\s+/i,
  /nasi\s+goreng/i,
  /cuaca\s+hari\s+ini/i,
  /buatkan\s+(puisi|cerpen|kode|script|lagu)/i,
  /skor\s+bola/i,
  /presiden|politik|pemilu/i,
  /ramalan\s+zodiak/i,
  /joke|lelucon/i,
];

const OPT_OUT_PATTERNS = [
  /^stop\s*promo$/i,
  /berhenti\s+promo/i,
  /unsubscribe/i,
  /cabut\s+izin\s+promo/i,
];

const WARM_HANDOFF_PATTERNS = [
  /warm\s*handoff/i,
  /hubungkan.*(cs|agen|manusia|verifikator|dina)/i,
  /video\s*call\s*cdd/i,
];

export const MAX_MBA_TURNS = 5;

export interface ChatEngineOutput {
  reply: ChatBubble;
  guardrail: GuardrailVerdict;
  nextTurnCount: number;
  capiEvent: CapiEventLog;
  triggerHandoff?: boolean;
  marketingOptInUpdated?: boolean;
  scheduledAfterHoursSlot?: string;
}

function nowTimeWib(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function nowFullWib(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss} WIB`;
}

export function evaluateSimaChat(params: {
  scenarioId: ScenarioId;
  rawMessage: string;
  turnCount: number;
  afterHoursMode?: boolean;
}): ChatEngineOutput {
  const cleanMsg = stripSensitiveIdentifiers(params.rawMessage.trim());
  const timeStr = nowTimeWib();
  const fullTime = nowFullWib();
  const idSuffix = Math.random().toString(36).slice(2, 7);

  // 1. UU PDP 27/2022 1-Tap STOP Promo (always honored immediately, even at turn cap)
  if (OPT_OUT_PATTERNS.some((rx) => rx.test(cleanMsg))) {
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
        text: "Permintaan STOP Promo berhasil dicatat. Preferensi pesan promosi/marketing Anda langsung dinonaktifkan sesuai UU PDP 27/2022. Anda hanya akan menerima pesan Utility penting terkait status KYC atau keamanan akun.",
      },
      capiEvent: {
        id: `evt-optout-${idSuffix}`,
        eventName: "uupdp_marketing_opt_out",
        timestamp: fullTime,
        statusCode: 200,
        channel: "UU PDP Audit",
        maskedUser: "+62 812-****-8821",
        summary: "Status marketing_opt_in diubah menjadi false via 1-tap STOP Promo.",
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

  // 2. Warm Handoff / Video Call CDD (always allowed so user is never trapped)
  if (WARM_HANDOFF_PATTERNS.some((rx) => rx.test(cleanMsg))) {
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
        templateTag: "1ENGAGE WARM HANDOFF · POJK 8/2023",
        guardrail: "allowed",
        text: `Tiket Warm Handoff sudah diteruskan ke Dina (Verifikator CDD Internal PT Sinar Mas Sekuritas) lengkap dengan ringkasan konteks percakapan tanpa perlu mengulang cerita. Jadwal: ${slotText}. Log sesi disimpan 5 tahun sesuai POJK 8/2023.`,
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

  // 3. Hard 5-Turn Billing DoS Cap
  if (params.turnCount >= MAX_MBA_TURNS) {
    return {
      guardrail: "turn_limit_reached",
      nextTurnCount: MAX_MBA_TURNS,
      triggerHandoff: true,
      reply: {
        id: `sima-cap-${idSuffix}`,
        sender: "sima",
        timestamp: timeStr,
        templateTag: "BILLING DOS SHIELD · BATAS 5/5 TURN",
        guardrail: "turn_limit_reached",
        text: "Batas 5 percakapan bebas Meta Business Agent per sesi telah tercapai untuk menjaga efisiensi biaya token dan mencegah penyalahgunaan. Silakan gunakan tombol panduan terstruktur atau lanjutkan langsung ke agen 1ENGAGE (Dina).",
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

  const nextTurn = params.turnCount + 1;

  // 4. Deterministic OJK POJK 22/2023 Stock-Pick Block
  if (OJK_STOCK_PICK_PATTERNS.some((rx) => rx.test(cleanMsg))) {
    return {
      guardrail: "ojk_blocked",
      nextTurnCount: nextTurn,
      reply: {
        id: `sima-ojk-${idSuffix}`,
        sender: "sima",
        timestamp: timeStr,
        templateTag: "GUARDRAIL OJK · POJK 22/2023 DIBLOKIR",
        guardrail: "ojk_blocked",
        text: "Maaf, sesuai POJK 22/2023 tentang Pelindungan Konsumen di Sektor Jasa Keuangan, asisten percakapan SIMA tidak diperbolehkan memberikan rekomendasi beli/jual saham atau menjanjikan kenaikan harga. Untuk riset resmi dan terkurasi, silakan buka 4 menu resmi SimInvest Lab di aplikasi (Guidebook hal. 51-52):",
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
          guidebook_ref: "hal. 51-52",
          turn_used: `${nextTurn}/${MAX_MBA_TURNS}`,
        },
      },
    };
  }

  // 5. Off-Topic Token Shield
  if (OFF_TOPIC_PATTERNS.some((rx) => rx.test(cleanMsg))) {
    return {
      guardrail: "off_topic_blocked",
      nextTurnCount: nextTurn,
      reply: {
        id: `sima-offtopic-${idSuffix}`,
        sender: "sima",
        timestamp: timeStr,
        templateTag: "OFF-TOPIC SHIELD · HEMAT TOKEN MBA",
        guardrail: "off_topic_blocked",
        text: "Pertanyaan di luar cakupan onboarding dan layanan SimInvest diblokir otomatis di server untuk menghemat kuota token. Saya dapat membantu seputar VerMuk/KYC, NPWP & Pemilik Manfaat, aktivasi RDN Bank Sinarmas, atau jadwal Video Call CDD.",
      },
      capiEvent: {
        id: `evt-offtopic-${idSuffix}`,
        eventName: "off_topic_query_blocked",
        timestamp: fullTime,
        statusCode: 403,
        channel: "OJK Guardrail",
        maskedUser: "+62 812-****-8821",
        summary: "Pesan off-topic ditolak sebelum memanggil LLM (hemat biaya token MBA).",
        payload: {
          event_name: "off_topic_query_blocked",
          blocked_before_llm: true,
          estimated_tokens_saved: 420,
          turn_used: `${nextTurn}/${MAX_MBA_TURNS}`,
        },
      },
    };
  }

  // 6. Contextual Grounded Answers based on SimInvest Guidebook
  if (/rdn\s*boost|simas\s*kas\s*prima/i.test(cleanMsg)) {
    return {
      guardrail: "allowed",
      nextTurnCount: nextTurn,
      reply: {
        id: `sima-rdnboost-${idSuffix}`,
        sender: "sima",
        timestamp: timeStr,
        templateTag: "EDUKASI OPT-IN · GUIDEBOOK HAL. 102-104",
        guardrail: "allowed",
        text: "RDN Boost (Simas Kas Prima) adalah fitur opt-in untuk mengoptimalkan dana mengendap di RDN dengan minimum Rp110.000 (pembelian awal) / Rp100.000, imbal hasil historis 3,17%, dan pencairan T+2. Catatan OJK: kinerja historis tidak menjamin imbal hasil di masa depan.",
      },
      capiEvent: {
        id: `evt-rdnboost-${idSuffix}`,
        eventName: "rdn_boost_education_viewed",
        timestamp: fullTime,
        statusCode: 200,
        channel: "Meta CAPI",
        maskedUser: "+62 812-****-8821",
        summary: "Nasabah membuka edukasi opt-in RDN Boost lengkap dengan disclaimer OJK.",
        payload: {
          event_name: "rdn_boost_education_viewed",
          product: "Simas Kas Prima (RDN Boost)",
          historical_yield_pct: 3.17,
          settlement: "T+2",
          ojk_disclaimer_shown: true,
          turn_used: `${nextTurn}/${MAX_MBA_TURNS}`,
        },
      },
    };
  }

  if (/after\s*hours|luar\s*jam|weekend|sabtu|minggu|jadwal/i.test(cleanMsg)) {
    const slot = "Besok Hari Bursa, 08:30 WIB (Slot VerMuk Prioritas + Pengingat H+1)";
    return {
      guardrail: "allowed",
      nextTurnCount: nextTurn,
      scheduledAfterHoursSlot: slot,
      reply: {
        id: `sima-afterhours-${idSuffix}`,
        sender: "sima",
        timestamp: timeStr,
        templateTag: "AFTER-HOURS SCHEDULER · UTILITY",
        guardrail: "allowed",
        text: `Saat ini berada di luar jam layanan verifikasi bursa. SIMA telah mengamankan antrean otomatis Anda pada ${slot}. Pengingat Utility akan dikirim 15 menit sebelum sesi dimulai.`,
      },
      capiEvent: {
        id: `evt-afterhours-${idSuffix}`,
        eventName: "after_hours_vermuk_scheduled",
        timestamp: fullTime,
        statusCode: 200,
        channel: "1ENGAGE Webhook",
        maskedUser: "+62 812-****-8821",
        summary: "Slot VerMuk pagi hari bursa berikutnya + pengingat H+1 terjadwal otomatis.",
        payload: {
          event_name: "after_hours_vermuk_scheduled",
          scheduled_slot: slot,
          reminder_h_plus_1: true,
          turn_used: `${nextTurn}/${MAX_MBA_TURNS}`,
        },
      },
    };
  }

  if (/simmission|starpoin|liga|explorer|top.?up/i.test(cleanMsg)) {
    return {
      guardrail: "allowed",
      nextTurnCount: nextTurn,
      reply: {
        id: `sima-eco-${idSuffix}`,
        sender: "sima",
        timestamp: timeStr,
        templateTag: "EKOSISTEM SIMINVEST · HAL. 42, 123-127",
        guardrail: "allowed",
        text: "Setelah RDN aktif (1x24 jam pasca klik Aktifkan Sekarang), Anda bisa top-up gratis via Bank Sinarmas (hal. 42), mengumpulkan StarPoin lewat SimMission 2026, serta mengikuti Investors League Liga Explorer (kelas dana Rp1 juta sampai Rp100 juta).",
      },
      capiEvent: {
        id: `evt-eco-${idSuffix}`,
        eventName: "post_kyc_ecosystem_guided",
        timestamp: fullTime,
        statusCode: 200,
        channel: "Meta CAPI",
        maskedUser: "+62 812-****-8821",
        summary: "Panduan top-up Bank Sinarmas, SimMission 2026, dan Liga Explorer dikirim.",
        payload: {
          event_name: "post_kyc_ecosystem_guided",
          topics: ["Bank Sinarmas Free Top-Up", "SimMission 2026", "Liga Explorer"],
          turn_used: `${nextTurn}/${MAX_MBA_TURNS}`,
        },
      },
    };
  }

  // Default grounded KYC / SimInvest response
  return {
    guardrail: "allowed",
    nextTurnCount: nextTurn,
    reply: {
      id: `sima-ok-${idSuffix}`,
      sender: "sima",
      timestamp: timeStr,
      templateTag: `MBA GROUNDED · TURN ${nextTurn}/${MAX_MBA_TURNS}`,
      guardrail: "allowed",
      text: `Terima kasih, pesan Anda ("${cleanMsg.slice(0, 80)}") diterima oleh SIMA Sandbox. Sesuai Complete SimInvest Guidebook v.1.155.1, saya siap memandu kendala KYC Step 4 VerMuk, NPWP opsional & Pemilik Manfaat Step 7, aktivasi RDN 1x24 jam, atau meneruskan ke Verifikator CDD internal (Dina).`,
    },
    capiEvent: {
      id: `evt-ok-${idSuffix}`,
      eventName: "mba_grounded_reply_sent",
      timestamp: fullTime,
      statusCode: 200,
      channel: "Meta CAPI",
      maskedUser: "+62 812-****-8821",
      summary: `Balasan terverifikasi Guidebook dikirim (Turn ${nextTurn}/${MAX_MBA_TURNS}).`,
      payload: {
        event_name: "mba_grounded_reply_sent",
        scenario: params.scenarioId,
        turn_used: `${nextTurn}/${MAX_MBA_TURNS}`,
        grounded_source: "Complete SimInvest Guidebook v.1.155.1",
      },
    },
  };
}
