"use client";

import { useCallback, useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { Activity, MessageSquare } from "lucide-react";
import { ROI_SCENARIOS, SCENARIOS } from "@/lib/sima/data";
import { formatFullTimeWib, formatTimeWib } from "@/lib/sima/time";
import type {
  AgentTicketState,
  CapiEventLog,
  ChatBubble,
  InspectorTabId,
  RoiScenarioKey,
  RoiScenarioMetrics,
  ScenarioId,
  ToastItem,
} from "@/lib/sima/types";
import { ToastStack } from "./AnimatedPrimitives";
import { EditorialLoader } from "./EditorialLoader";
import { InspectorPanel } from "./InspectorPanel";
import { TopHeader } from "./TopHeader";
import { WhatsAppFlowSheet } from "./WhatsAppFlowSheet";
import { WhatsAppSimulator } from "./WhatsAppSimulator";

function buildInitialChats(): Record<ScenarioId, ChatBubble[]> {
  return {
    vermuk_rescue: [...SCENARIOS.vermuk_rescue.initialMessages],
    wa_flow_bo: [...SCENARIOS.wa_flow_bo.initialMessages],
    post_kyc_rdn: [...SCENARIOS.post_kyc_rdn.initialMessages],
    guardrail_dos: [...SCENARIOS.guardrail_dos.initialMessages],
  };
}

function buildInitialTickets(): Record<ScenarioId, AgentTicketState> {
  return {
    vermuk_rescue: { ...SCENARIOS.vermuk_rescue.initialTicket },
    wa_flow_bo: { ...SCENARIOS.wa_flow_bo.initialTicket },
    post_kyc_rdn: { ...SCENARIOS.post_kyc_rdn.initialTicket },
    guardrail_dos: { ...SCENARIOS.guardrail_dos.initialTicket },
  };
}

function nowTimeShort(): string {
  return formatTimeWib();
}

export function SimaWorkspace() {
  const [sessionId] = useState(
    () => `sima_${Math.random().toString(36).slice(2, 10)}`
  );
  const [activeScenario, setActiveScenario] = useState<ScenarioId>("vermuk_rescue");
  const [inspectorTab, setInspectorTab] = useState<InspectorTabId>("agent");
  const [mobilePane, setMobilePane] = useState<"whatsapp" | "inspector">("whatsapp");

  const [chatsByScenario, setChatsByScenario] = useState<
    Record<ScenarioId, ChatBubble[]>
  >(() => buildInitialChats());
  const [ticketsByScenario, setTicketsByScenario] = useState<
    Record<ScenarioId, AgentTicketState>
  >(() => buildInitialTickets());
  const [turnCountByScenario, setTurnCountByScenario] = useState<
    Record<ScenarioId, number>
  >({
    vermuk_rescue: 0,
    wa_flow_bo: 0,
    post_kyc_rdn: 0,
    guardrail_dos: 0,
  });

  const [capiLogs, setCapiLogs] = useState<CapiEventLog[]>([
    SCENARIOS.vermuk_rescue.initialCapi,
  ]);
  const [afterHoursMode, setAfterHoursMode] = useState(false);

  useEffect(() => {
    const liveWib = formatFullTimeWib();
    setCapiLogs((prev) =>
      prev.map((item) =>
        item.id === SCENARIOS.vermuk_rescue.initialCapi.id
          ? { ...item, timestamp: liveWib }
          : item
      )
    );
  }, []);
  const [flowSheetOpen, setFlowSheetOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isIssuingDeepLink, setIsIssuingDeepLink] = useState(false);

  const [roiPreset, setRoiPreset] = useState<RoiScenarioKey>("base");
  const [roiData, setRoiData] = useState<RoiScenarioMetrics>(ROI_SCENARIOS.base);
  const [roiLoading, setRoiLoading] = useState(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback(
    (tone: ToastItem["tone"], title: string, detail: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [{ id, tone, title, detail }, ...prev].slice(0, 3));
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleSelectScenario = (id: ScenarioId) => {
    setActiveScenario(id);
    setCapiLogs((prev) => {
      const initialEvt = SCENARIOS[id].initialCapi;
      if (prev.some((e) => e.id === initialEvt.id)) return prev;
      return [{ ...initialEvt, timestamp: formatFullTimeWib() }, ...prev];
    });
  };

  const handleResetSession = () => {
    setChatsByScenario(buildInitialChats());
    setTicketsByScenario(buildInitialTickets());
    setTurnCountByScenario({
      vermuk_rescue: 0,
      wa_flow_bo: 0,
      post_kyc_rdn: 0,
      guardrail_dos: 0,
    });
    setAfterHoursMode(false);
    setCapiLogs([
      { ...SCENARIOS[activeScenario].initialCapi, timestamp: formatFullTimeWib() },
    ]);
    pushToast(
      "obsidian",
      "Sesi Simulasi Direset",
      "Seluruh riwayat percakapan, counter 5-turn, dan tiket 1ENGAGE kembali ke kondisi awal."
    );
  };

  const handleSendMessage = async (
    text: string,
    overrideTurnCount?: number
  ) => {
    const userBubble: ChatBubble = {
      id: `user-${Date.now()}`,
      sender: "user",
      text,
      timestamp: nowTimeShort(),
    };
    const currentTurn =
      typeof overrideTurnCount === "number"
        ? overrideTurnCount
        : turnCountByScenario[activeScenario];

    setChatsByScenario((prev) => ({
      ...prev,
      [activeScenario]: [...prev[activeScenario], userBubble],
    }));
    setIsSending(true);

    try {
      const res = await fetch("/api/sima/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioId: activeScenario,
          message: text,
          turnCount: currentTurn,
          afterHoursMode,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        pushToast("crimson", "Validasi Server", data.error || "Gagal memproses pesan.");
        return;
      }

      setChatsByScenario((prev) => ({
        ...prev,
        [activeScenario]: [...prev[activeScenario], data.reply],
      }));
      setTurnCountByScenario((prev) => ({
        ...prev,
        [activeScenario]: data.nextTurnCount,
      }));
      setCapiLogs((prev) => [data.capiEvent, ...prev]);

      if (data.triggerHandoff || data.scheduledAfterHoursSlot || data.marketingOptInUpdated === false) {
        setTicketsByScenario((prev) => ({
          ...prev,
          [activeScenario]: {
            ...prev[activeScenario],
            status: data.triggerHandoff
              ? "WARM_HANDOFF"
              : prev[activeScenario].status,
            scheduledSlot:
              data.scheduledAfterHoursSlot ?? prev[activeScenario].scheduledSlot,
            marketingOptIn:
              data.marketingOptInUpdated === false
                ? false
                : prev[activeScenario].marketingOptIn,
          },
        }));
      }

      if (data.guardrail === "ojk_blocked") {
        pushToast(
          "crimson",
          "Guardrail POJK 22/2023 Aktif",
          "Rekomendasi saham diblokir di server dan dialihkan ke 4 menu SimInvest Lab."
        );
      } else if (data.guardrail === "off_topic_blocked") {
        pushToast(
          "amber",
          "Off-Topic Shield Aktif",
          "Pesan di luar konteks SimInvest diblokir sebelum LLM (hemat token)."
        );
      } else if (data.guardrail === "turn_limit_reached") {
        pushToast(
          "crimson",
          "Batas 5/5 Turn MBA Tercapai",
          "Billing DoS Shield mengunci input bebas dan menyiapkan Warm Handoff 1ENGAGE."
        );
      } else if (data.guardrail === "opt_out_confirmed") {
        pushToast(
          "amber",
          "UU PDP 27/2022 Opt-Out",
          "Status marketing_opt_in langsung dinonaktifkan dan tercatat di log audit."
        );
      } else if (data.triggerHandoff) {
        pushToast(
          "emerald",
          "Warm Handoff ke 1ENGAGE",
          "Tiket diteruskan ke Dina (Verifikator CDD Internal, SLA <= 15 menit)."
        );
      }
    } catch {
      pushToast("crimson", "Koneksi Gagal", "Endpoint /api/sima/chat tidak dapat dijangkau.");
    } finally {
      setIsSending(false);
    }
  };

  const handleIssueDeepLink = async () => {
    setIsIssuingDeepLink(true);
    try {
      const res = await fetch("/api/sima/deeplink", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioId: activeScenario,
          sessionId,
          rmCode: ticketsByScenario[activeScenario].rmCode,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        pushToast("crimson", "Gagal Membuat Token", data.error || "Terjadi kesalahan.");
        return;
      }

      const linkBubble: ChatBubble = {
        id: `dl-${Date.now()}`,
        sender: "sima",
        timestamp: nowTimeShort(),
        templateTag: "ANTI-IDOR SIGNED DEEP-LINK",
        text: "Tautan aman sekali pakai telah ditandatangani oleh server menggunakan HMAC-SHA256 (masa berlaku 15 menit). Ketuk untuk langsung melanjutkan ke tahap KYC Anda di aplikasi SimInvest.",
        deepLinkUrl: data.signed.url,
        deepLinkExpiresAt: data.signed.expiresAtIso,
        deepLinkNonce: data.signed.nonce,
      };

      setChatsByScenario((prev) => ({
        ...prev,
        [activeScenario]: [...prev[activeScenario], linkBubble],
      }));
      setCapiLogs((prev) => [data.capiEvent, ...prev]);
      pushToast(
        "emerald",
        "Signed Deep-Link Diterbitkan",
        `Token HMAC-SHA256 one-time (nonce ${data.signed.nonce.slice(0, 8)}) tercatat di Webhook Log.`
      );
    } catch {
      pushToast("crimson", "Koneksi Gagal", "Endpoint /api/sima/deeplink tidak dapat dijangkau.");
    } finally {
      setIsIssuingDeepLink(false);
    }
  };

  const handleFlowCompleted = (result: {
    reply: ChatBubble;
    capiEvent: CapiEventLog;
    requiresBo: boolean;
  }) => {
    setChatsByScenario((prev) => ({
      ...prev,
      wa_flow_bo: [...prev.wa_flow_bo, result.reply],
    }));
    setCapiLogs((prev) => [result.capiEvent, ...prev]);
    setTicketsByScenario((prev) => ({
      ...prev,
      wa_flow_bo: {
        ...prev.wa_flow_bo,
        status: "SELESAI_TERVERIFIKASI",
      },
    }));
    pushToast(
      "emerald",
      "WhatsApp Flow Selesai (<60 detik)",
      result.requiresBo
        ? "Panduan e-KTP Pemilik Manfaat & NPWP opsional dikirim ke Nadia."
        : "Ringkasan Step 7 netral POJK 22/2023 dikirim ke nasabah."
    );
  };

  const handleSelectRoiPreset = async (preset: RoiScenarioKey) => {
    setRoiPreset(preset);
    setRoiLoading(true);
    try {
      const res = await fetch("/api/sima/roi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preset }),
      });
      const data = await res.json();
      if (res.ok && data.ok && data.scenario) {
        setRoiData(data.scenario);
      } else {
        setRoiData(ROI_SCENARIOS[preset]);
      }
    } catch {
      setRoiData(ROI_SCENARIOS[preset]);
    } finally {
      setRoiLoading(false);
    }
  };

  const handleUpdateTicketStatus = (status: AgentTicketState["status"]) => {
    setTicketsByScenario((prev) => ({
      ...prev,
      [activeScenario]: {
        ...prev[activeScenario],
        status,
      },
    }));
    pushToast(
      "emerald",
      status === "SELESAI_TERVERIFIKASI"
        ? "Verifikasi CDD Selesai"
        : "Video Call CDD Terjadwal",
      `Status tiket ${ticketsByScenario[activeScenario].ticketId} diperbarui di 1ENGAGE Workspace.`
    );
  };

  const activeScenarioDef = SCENARIOS[activeScenario];
  const activeMessages = chatsByScenario[activeScenario];
  const activeTicket = ticketsByScenario[activeScenario];
  const activeTurnCount = turnCountByScenario[activeScenario];

  return (
    <MotionConfig reducedMotion="user">
      <EditorialLoader />

      <div className="flex min-h-screen flex-col bg-[#F5F6F8] text-[#0F172A]">
        <TopHeader
          activeScenario={activeScenario}
          onSelectScenario={handleSelectScenario}
          onResetSession={handleResetSession}
        />

        {/* Mobile 360px Segmented Switcher (hidden on lg+) */}
        <div className="border-b border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2.5 lg:hidden">
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#E2E8F0] bg-[#F5F6F8] p-1">
            <button
              type="button"
              onClick={() => setMobilePane("whatsapp")}
              className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-colors ${
                mobilePane === "whatsapp"
                  ? "border border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] shadow-sm"
                  : "text-[#475569]"
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#047857]" />
              WhatsApp SIMA
            </button>
            <button
              type="button"
              onClick={() => setMobilePane("inspector")}
              className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-colors ${
                mobilePane === "inspector"
                  ? "border border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] shadow-sm"
                  : "text-[#475569]"
              }`}
            >
              <Activity className="h-3.5 w-3.5 text-[#047857]" />
              Inspector &amp; ROI
            </button>
          </div>
        </div>

        {/* Main Split-View Command Workspace */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-4 sm:px-6 sm:py-6">
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            {/* Left Column (~44% -> 5 cols on 12-col grid) */}
            <div
              className={`lg:col-span-5 ${
                mobilePane === "whatsapp" ? "block" : "hidden lg:block"
              }`}
            >
              <WhatsAppSimulator
                scenario={activeScenarioDef}
                messages={activeMessages}
                turnCount={activeTurnCount}
                isSending={isSending}
                isIssuingDeepLink={isIssuingDeepLink}
                afterHoursMode={afterHoursMode}
                marketingOptIn={activeTicket.marketingOptIn}
                onToggleAfterHours={() => {
                  const next = !afterHoursMode;
                  setAfterHoursMode(next);
                  pushToast(
                    "amber",
                    next ? "Mode Luar Jam Bursa Aktif" : "Mode Jam Bursa Normal",
                    next
                      ? "Permintaan VerMuk akan dijadwalkan ke pagi hari bursa berikutnya + pengingat H+1."
                      : "Permintaan VerMuk kembali ke antrean SLA <= 15 menit."
                  );
                }}
                onSendMessage={handleSendMessage}
                onOpenFlowSheet={() => setFlowSheetOpen(true)}
                onIssueDeepLink={handleIssueDeepLink}
                onRequestWarmHandoff={() =>
                  handleSendMessage("Ajukan Warm Handoff Video Call CDD ke Verifikator Dina")
                }
                onTestTurnLimit={() =>
                  handleSendMessage(
                    "Jelaskan syarat pembukaan akun SimInvest",
                    5
                  )
                }
              />
            </div>

            {/* Right Column (~56% -> 7 cols on 12-col grid) */}
            <div
              className={`lg:col-span-7 ${
                mobilePane === "inspector" ? "block" : "hidden lg:block"
              }`}
            >
              <InspectorPanel
                activeTab={inspectorTab}
                onSelectTab={setInspectorTab}
                ticket={activeTicket}
                onUpdateTicketStatus={handleUpdateTicketStatus}
                capiLogs={capiLogs}
                roiPreset={roiPreset}
                roiData={roiData}
                roiLoading={roiLoading}
                onSelectRoiPreset={handleSelectRoiPreset}
              />
            </div>
          </div>
        </main>

        {/* Honest Institutional Footer */}
        <footer className="mt-8 border-t border-[#E2E8F0] bg-[#FFFFFF] py-5">
          <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-3 px-4 text-xs text-[#475569] sm:px-6 md:flex-row md:items-center">
            <div>
              <p className="font-bold text-[#0F172A]">
                SIMA (SimInvest Intelligent Market-entry Assistant) · Tim Sparkbyte (SMH26-TRGC2D, President University)
              </p>
              <p className="mt-0.5 text-[11px] text-[#64748B]">
                Rahsya Benova Akbar, Ferdinand Manurung, Abyan Nur Zaky, Arsenius Madio Juliano Witi, Rayhan Kezman Ramadhan
              </p>
            </div>
            <p className="max-w-md text-[11px] leading-relaxed text-[#64748B] md:text-right">
              Interactive Simulation Sandbox untuk Martech Hackathon 2026 (1ENGAGE x Meta). Belum terhubung ke API produksi live WhatsApp Business maupun PT Sinar Mas Sekuritas. Tidak memberikan rekomendasi investasi (POJK 22/2023).
            </p>
          </div>
        </footer>
      </div>

      <WhatsAppFlowSheet
        open={flowSheetOpen}
        onClose={() => setFlowSheetOpen(false)}
        onCompleted={handleFlowCompleted}
        onError={(msg) => pushToast("crimson", "Error WhatsApp Flow", msg)}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </MotionConfig>
  );
}
