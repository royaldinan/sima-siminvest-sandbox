import { NextResponse } from "next/server";
import { z } from "zod";
import { evaluateSimaChat, MAX_MBA_TURNS } from "@/lib/sima/engine";
import { checkRateLimit, getClientIp } from "@/lib/sima/security";

const chatRequestSchema = z.object({
  scenarioId: z.enum([
    "vermuk_rescue",
    "wa_flow_bo",
    "post_kyc_rdn",
    "guardrail_dos",
  ]),
  message: z.string().trim().min(1, "Pesan tidak boleh kosong").max(320, "Pesan maksimal 320 karakter"),
  turnCount: z.number().int().min(0).max(MAX_MBA_TURNS + 5),
  afterHoursMode: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rate = checkRateLimit(`chat:${ip}`, 100, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: "Terlalu banyak permintaan dalam 1 menit. Coba lagi sebentar.",
        retryAfterSec: rate.retryAfterSec,
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validasi skema pesan gagal.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const result = evaluateSimaChat({
    scenarioId: parsed.data.scenarioId,
    rawMessage: parsed.data.message,
    turnCount: parsed.data.turnCount,
    afterHoursMode: parsed.data.afterHoursMode,
  });

  return NextResponse.json({
    ok: true,
    simulationMode: true,
    ...result,
    rateLimitRemaining: rate.remaining,
  });
}
