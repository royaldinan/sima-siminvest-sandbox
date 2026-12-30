import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/sima/security";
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
      "Mengutamakan stabilitas nilai pokok dengan fluktuasi minimal. Pilihan ini murni profil pribadi Anda (POJK 22/2023).",
  },
  moderat: {
    label: "Risiko Menengah, Return Menengah (Moderat)",
    neutralDesc:
      "Menyeimbangkan potensi pertumbuhan dengan toleransi fluktuasi wajar. Pilihan ini murni profil pribadi Anda (POJK 22/2023).",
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
  const d = new Date();
  const timeStr = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const fullTime = `${timeStr}:${String(d.getSeconds()).padStart(2, "0")} WIB`;
  const suffix = Math.random().toString(36).slice(2, 7);

  const checklist: string[] = [
    npwpChoice === "belum_punya_lewati"
      ? "NPWP: Dilewati (Opsional sesuai SimInvest Guidebook hal. 19)"
      : "NPWP: Siap diunggah pada Step 7",
    `Profil Risiko: ${riskInfo.label} (Penjelasan netral POJK 22/2023)`,
    requiresBo
      ? "Pemilik Manfaat (BO): Wajib menyiapkan e-KTP orang tua atau pasangan (Guidebook hal. 21, 23-27)"
      : "Pemilik Manfaat (BO): Atas nama diri sendiri (tidak perlu e-KTP pihak lain)",
  ];

  const reply: ChatBubble = {
    id: `flow-reply-${suffix}`,
    sender: "sima",
    timestamp: timeStr,
    templateTag: "WHATSAPP FLOW SELESAI · <60 DETIK",
    guardrail: "allowed",
    text: requiresBo
      ? `Ringkasan Step 7 Anda sudah siap. ${riskInfo.neutralDesc} Karena status pekerjaan Anda memerlukan data Pemilik Manfaat, siapkan foto e-KTP orang tua atau pasangan saat melanjutkan Step 7 di aplikasi SimInvest.`
      : `Ringkasan Step 7 Anda sudah siap. ${riskInfo.neutralDesc} Anda dapat langsung melanjutkan Step 7 di aplikasi SimInvest tanpa dokumen Pemilik Manfaat tambahan.`,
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
