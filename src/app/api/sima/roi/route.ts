import { NextResponse } from "next/server";
import { z } from "zod";
import { ROI_BASELINE, ROI_SCENARIOS } from "@/lib/sima/data";
import { checkRateLimit, getClientIp } from "@/lib/sima/security";

const roiRequestSchema = z.object({
  preset: z.enum(["conservative", "base", "optimistic"]).default("base"),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rate = checkRateLimit(`roi:${ip}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan kalkulasi." },
      { status: 429 }
    );
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = { preset: "base" };
  }

  const parsed = roiRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Skenario ROI tidak valid." },
      { status: 400 }
    );
  }

  const scenario = ROI_SCENARIOS[parsed.data.preset];

  return NextResponse.json({
    ok: true,
    simulationMode: true,
    deterministicModel: "Python-Verified Proposal Cohort (10.000 installs/bln)",
    baseline: ROI_BASELINE,
    scenario,
  });
}
