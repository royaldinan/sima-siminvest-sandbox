import { NextResponse } from "next/server";
import { z } from "zod";
import {
  checkRateLimit,
  getClientIp,
  signOneTimeDeepLink,
} from "@/lib/sima/security";
import type { CapiEventLog } from "@/lib/sima/types";

const deepLinkRequestSchema = z.object({
  scenarioId: z.enum([
    "vermuk_rescue",
    "wa_flow_bo",
    "post_kyc_rdn",
    "guardrail_dos",
  ]),
  sessionId: z.string().trim().min(4).max(64),
  rmCode: z.string().trim().max(24).optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rate = checkRateLimit(`deeplink:${ip}`, 20, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan token. Coba lagi sebentar." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = deepLinkRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Parameter deep-link tidak valid." },
      { status: 400 }
    );
  }

  const signed = signOneTimeDeepLink({
    scenarioId: parsed.data.scenarioId,
    sessionId: parsed.data.sessionId,
    rmCode: parsed.data.rmCode,
  });

  const d = new Date();
  const fullTime = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")} WIB`;

  const capiEvent: CapiEventLog = {
    id: `evt-dl-${signed.nonce.slice(0, 6)}`,
    eventName: "deeplink_signed_issued",
    timestamp: fullTime,
    statusCode: 200,
    channel: "1ENGAGE Webhook",
    maskedUser: "+62 812-****-8821",
    summary: `Signed deep-link HMAC-SHA256 one-time diterbitkan (TTL ${signed.ttlMinutes} mnt).`,
    payload: {
      event_name: "deeplink_signed_issued",
      algorithm: signed.algorithm,
      nonce: signed.nonce,
      ttl_minutes: signed.ttlMinutes,
      anti_idor_scope: signed.antiIdorScope,
      target_host: "siminvestapp.onelink.me/AWTz/kuyinvest",
      simulation_only: true,
    },
  };

  return NextResponse.json({
    ok: true,
    simulationMode: true,
    signed,
    capiEvent,
  });
}
