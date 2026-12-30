import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/sima/security";
import { formatFullTimeWib, formatTimeWib } from "@/lib/sima/time";
import type { CapiEventLog, ChatBubble } from "@/lib/sima/types";

const flowRequestSchema = z.object({
  npwpChoice: z.enum(["belum_punya_lewati", "sudah_punya_unggah"]),
  riskProfile: z.enum(["konservatif", "moderat", "agresif"]),
  occupation: z.enum([
    "pelajar_mahasiswa",
    "ibu_rumah_tangga",
    "karyawan_swasta",
    "wiraswasta",
  ]),
});

const RISK_EXPLANATION: Record<
  "konservatif" | "moderat" | "agresif",
  { label: string; neutralDesc: string }
> = {
  konservatif: {
    label: "Risiko Rendah, Return Rendah (Konservatif)",
    neutralDesc:
      "Mengutamakan stabilitas nilai pokok dengan fluktuasi minimal. Pilihan ini murni profil pribadi Anda.",
  },
  moderat: {
    label: "Risiko Menengah, Return Menengah (Moderat)",
    neutralDesc:
      "Menyeimbangkan potensi pertumbuhan dengan toleransi fluktuasi wajar. Pilihan ini murni profil pribadi Anda.",
  },
  agresif: {
    label: "Risiko Tinggi, Return Tinggi (Agresif)",
    neutralDesc:
      "Siap menghadapi fluktuasi harga saham jangka pendek untuk potensi pertumbuhan jangka panjang. SIMA tidak memberikan saran produk.",
  },
};

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rate = checkRateLimit(`flow:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Batas permintaan tercapai. Coba lagi sebentar." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = flowRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data WhatsApp Flow tidak valid.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { npwpChoice, riskProfile, occupation } = parsed.data;
  const requiresBo =
    occupation === "pelajar_mahasiswa" || occupation === "ibu_rumah_tangga";

  const riskInfo = RISK_EXPLANATION[riskProfile];
  const now = new Date();
  const timeStr = formatTimeWib(now);
  const fullTime = formatFullTimeWib(now);
  const suffix = Math.random().toString(36).slice(2, 7);

  const checklist: string[] = [
    npwpChoice === "belum_punya_lewati"
      ? "NPWP: Boleh dilewati karena bersifat opsional"
      : "NPWP: Siap diunggah pada Tahap 7",
    `Profil Risiko: ${riskInfo.label}`,
    requiresBo
      ? "Pemilik Manfaat (BO): Siapkan foto e-KTP orang tua atau pasangan"
      : "Pemilik Manfaat (BO): Atas nama diri sendiri (tanpa e-KTP pihak lain)",
  ];

  const reply: ChatBubble = {
    id: `flow-reply-${suffix}`,
    sender: "sima",
    timestamp: timeStr,
    templateTag: "WHATSAPP FLOW SELESAI",
    guardrail: "allowed",
    text: requiresBo
      ? `Ringkasan Tahap 7 Anda sudah siap. ${riskInfo.neutralDesc} Karena status Anda memerlukan data Pemilik Manfaat, cukup siapkan foto e-KTP orang tua atau pasangan saat lanjut di aplikasi SimInvest.`
      : `Ringkasan Tahap 7 Anda sudah siap. ${riskInfo.neutralDesc} Anda bisa langsung melanjutkan Tahap 7 di aplikasi SimInvest tanpa dokumen tambahan.`,
    checklist,
  };

  const capiEvent: CapiEventLog = {
    id: `evt-flow-${suffix}`,
    eventName: "wa_flow_bo_completed",
    timestamp: fullTime,
    statusCode: 200,
    channel: "Meta CAPI",
    maskedUser: "+62 813-****-4409",
    summary: `WhatsApp Flow 3-tap selesai (BO Required: ${requiresBo ? "Ya" : "Tidak"}).`,
    payload: {
      event_name: "wa_flow_bo_completed",
      npwp_optional_skipped: npwpChoice === "belum_punya_lewati",
      risk_profile_selected: riskProfile,
      occupation_segment: occupation,
      beneficial_owner_required: requiresBo,
      pojk_22_2023_neutral_verified: true,
      phone_masked: "+62 813-****-4409",
    },
  };

  return NextResponse.json({
    ok: true,
    simulationMode: true,
    requiresBo,
    reply,
    capiEvent,
  });
}
