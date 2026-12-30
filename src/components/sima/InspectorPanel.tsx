"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  BarChart3,
  Check,
  Clock,
  Copy,
  Headset,
  Lock,
  ShieldCheck,
  Video,
} from "lucide-react";
import { FUNNEL_BASELINE, ROI_BASELINE, ROI_SCENARIOS } from "@/lib/sima/data";
import type {
  AgentTicketState,
  CapiEventLog,
  InspectorTabId,
  RoiScenarioKey,
  RoiScenarioMetrics,
} from "@/lib/sima/types";
import { EmeraldCheckDraw, NumberOdometer } from "./AnimatedPrimitives";

interface InspectorPanelProps {
  activeTab: InspectorTabId;
  onSelectTab: (tab: InspectorTabId) => void;
  ticket: AgentTicketState;
  onUpdateTicketStatus: (status: AgentTicketState["status"]) => void;
  capiLogs: CapiEventLog[];
  roiPreset: RoiScenarioKey;
  roiData: RoiScenarioMetrics;
  roiLoading: boolean;
  onSelectRoiPreset: (preset: RoiScenarioKey) => void;
}

const INSPECTOR_TABS: {
  id: InspectorTabId;
  label: string;
  mobileLabel: string;
  icon: typeof Headset;
}[] = [
  { id: "agent", label: "1ENGAGE Agent", mobileLabel: "1ENGAGE", icon: Headset },
  { id: "capi", label: "CAPI & Webhook", mobileLabel: "CAPI Log", icon: Activity },
  { id: "roi", label: "ROI & CAC", mobileLabel: "ROI & CAC", icon: BarChart3 },
];

const ROI_PRESET_ORDER: RoiScenarioKey[] = ["conservative", "base", "optimistic"];

export function InspectorPanel({
  activeTab,
  onSelectTab,
  ticket,
  onUpdateTicketStatus,
  capiLogs,
  roiPreset,
  roiData,
  roiLoading,
  onSelectRoiPreset,
}: InspectorPanelProps) {
  const reduced = useReducedMotion();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyJson = async (log: CapiEventLog) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(log.payload, null, 2));
      setCopiedId(log.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <section
      aria-label="Telemetry dan Business Inspector SIMA"
      className="flex flex-col gap-3"
    >
      {/* Inspector Tab Switcher with Spring Pill Glide */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-2 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div
          role="tablist"
          aria-label="Panel Inspektor SIMA"
          className="grid w-full grid-cols-3 gap-1 rounded-xl border border-[#E2E8F0] bg-[#F5F6F8] p-1"
        >
          {INSPECTOR_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => onSelectTab(tab.id)}
                className={`relative flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#047857] ${
                  isActive
                    ? "text-[#0F172A]"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sima-inspector-tab"
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 460, damping: 36 }
                    }
                    className="absolute inset-0 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-[0_1px_3px_rgba(15,23,42,0.07)]"
                  />
                )}
                <Icon className="relative z-10 hidden h-3.5 w-3.5 shrink-0 text-[#047857] sm:inline" />
                <span className="relative z-10 sm:hidden">{tab.mobileLabel}</span>
                <span className="relative z-10 hidden truncate sm:inline">{tab.label}</span>
                {tab.id === "capi" && (
                  <span className="relative z-10 rounded-full bg-[#0F172A] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#FFFFFF] tabular-nums">
                    {capiLogs.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content Panel */}
      <div className="min-h-[520px] rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_6px_18px_-4px_rgba(15,23,42,0.06)] sm:p-6">
        <AnimatePresence mode="wait">
          {activeTab === "agent" && (
            <motion.div
              key="tab-agent"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="space-y-4"
            >
              {/* Agent Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#047857]">
                    1ENGAGE AGENT WORKSPACE · WARM HANDOFF
                  </p>
                  <h3 className="mt-1 text-base font-extrabold tracking-tight text-[#0F172A]">
                    {ticket.agentName} · {ticket.agentRole}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#475569]">
                    Tiket <span className="font-mono font-semibold text-[#0F172A]">{ticket.ticketId}</span> · {ticket.slaTarget}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {ticket.status === "SELESAI_TERVERIFIKASI" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#047857]/30 bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#047857] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                      <EmeraldCheckDraw size={16} />
                      CDD Terverifikasi
                    </span>
                  ) : ticket.status === "CDD_TERJADWAL" ||
                    ticket.status === "WARM_HANDOFF" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                      <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                      <Clock className="h-3.5 w-3.5 text-[#B45309]" />
                      {ticket.status === "WARM_HANDOFF"
                        ? "Warm Handoff Aktif"
                        : "Video Call CDD Terjadwal"}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                      <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                      Menunggu Aksi Nasabah
                    </span>
                  )}
                </div>
              </div>

              {/* Crisp White Elevated Customer PII & KYC Context Cards (Zero Muddy Gray) */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                    Nasabah &amp; PII Termasking
                  </p>
                  <p className="mt-1.5 text-sm font-extrabold tracking-tight text-[#0F172A]">
                    {ticket.customerName}
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-semibold text-[#047857] tabular-nums">
                    {ticket.maskedPhone}
                  </p>
                  <p className="mt-2.5 flex items-center gap-1.5 border-t border-[#E2E8F0] pt-2 text-[11px] font-medium text-[#475569]">
                    <Lock className="h-3.5 w-3.5 shrink-0 text-[#047857]" />
                    0 NIK mentah &amp; 0 foto e-KTP di log panel
                  </p>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                    Konteks KYC &amp; Kepatuhan
                  </p>
                  <p className="mt-1.5 text-xs font-extrabold tracking-tight text-[#0F172A]">
                    {ticket.kycStep}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#475569]">
                    Kode: {ticket.issueCode}
                    {ticket.rmCode ? ` · RM: ${ticket.rmCode}` : ""}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[#E2E8F0] pt-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-[#FFFFFF] px-2.5 py-0.5 text-[10px] font-bold text-[#0F172A]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" />
                      {ticket.pojkRetention}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border bg-[#FFFFFF] px-2.5 py-0.5 text-[10px] font-bold ${
                        ticket.marketingOptIn
                          ? "border-[#CBD5E1] text-[#0F172A]"
                          : "border-[#C8102E]/40 text-[#C8102E]"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          ticket.marketingOptIn ? "bg-[#0F172A]" : "bg-[#C8102E]"
                        }`}
                      />
                      {ticket.marketingOptIn
                        ? "Opt-In Promo: Aktif"
                        : "Opt-In Promo: Dicabut (UU PDP)"}
                    </span>
                  </div>
                </div>
              </div>

              {ticket.scheduledSlot && (
                <div className="rounded-xl border border-[#E2E8F0] border-l-[3px] border-l-[#D97706] bg-[#FFFFFF] p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#B45309]">
                    Slot Penjadwalan Aktif
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#0F172A]">
                    {ticket.scheduledSlot}
                  </p>
                </div>
              )}

              {/* AI Context Handoff Summary */}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                <p className="text-xs font-extrabold tracking-tight text-[#0F172A]">
                  Ringkasan Konteks Otomatis SIMA (Tanpa Nasabah Mengulang Cerita)
                </p>
                <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#475569]">
                  {ticket.aiSummary.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#047857]" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Verifier Action Controls */}
              <div className="flex flex-wrap gap-2.5 pt-1">
                <motion.button
                  type="button"
                  whileTap={reduced ? undefined : { scale: 0.97 }}
                  onClick={() => onUpdateTicketStatus("CDD_TERJADWAL")}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-4 text-xs font-bold text-[#0F172A] transition-colors hover:border-[#94A3B8] hover:bg-[#F5F6F8]"
                >
                  <Video className="h-4 w-4 text-[#047857]" />
                  Konfirmasi Video Call CDD (3 Mnt)
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={reduced ? undefined : { scale: 0.97 }}
                  onClick={() => onUpdateTicketStatus("SELESAI_TERVERIFIKASI")}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#047857] px-4 text-xs font-bold text-[#FFFFFF] shadow-[0_2px_6px_rgba(4,120,87,0.22)] transition-colors hover:bg-[#065F46]"
                >
                  <Check className="h-4 w-4" />
                  Tandai Verifikasi Selesai
                </motion.button>
              </div>
            </motion.div>
          )}

          {activeTab === "capi" && (
            <motion.div
              key="tab-capi"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3.5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#047857]">
                    META CAPI &amp; 1ENGAGE WEBHOOK STREAM
                  </p>
                  <p className="mt-0.5 text-xs text-[#475569]">
                    Log real-time hasil eksekusi endpoint server /api/sima/* (PII termasking).
                  </p>
                </div>
                <span className="rounded-full border border-[#CBD5E1] bg-[#FFFFFF] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0F172A] tabular-nums">
                  {capiLogs.length} Event
                </span>
              </div>

              <div className="sima-scroll max-h-[430px] space-y-3 overflow-y-auto pr-1">
                {capiLogs.map((log) => {
                  const statusDot =
                    log.statusCode === 200
                      ? "bg-[#047857]"
                      : log.statusCode === 403
                        ? "bg-[#C8102E]"
                        : "bg-[#F59E0B]";

                  const statusText =
                    log.statusCode === 200
                      ? "text-[#047857]"
                      : log.statusCode === 403
                        ? "text-[#C8102E]"
                        : "text-[#B45309]";

                  return (
                    <div
                      key={log.id}
                      className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] font-bold ${statusText}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${statusDot}`} />
                            HTTP {log.statusCode}
                          </span>
                          <span className="font-mono text-xs font-bold text-[#0F172A]">
                            {log.eventName}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-[#64748B] tabular-nums">
                            {log.timestamp}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyJson(log)}
                            className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-2 text-[10px] font-semibold text-[#475569] hover:border-[#94A3B8] hover:text-[#0F172A]"
                          >
                            {copiedId === log.id ? (
                              <>
                                <Check className="h-3 w-3 text-[#047857]" />
                                Tersalin
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Salin
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs text-[#475569]">{log.summary}</p>
                      <pre className="mt-2.5 overflow-x-auto rounded-xl border border-[#1E293B] bg-[#0F172A] p-3 font-mono text-[11px] leading-relaxed text-[#E2E8F0]">
                        {JSON.stringify(log.payload, null, 2)}
                      </pre>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {activeTab === "roi" && (
            <motion.div
              key="tab-roi"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3.5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#047857]">
                    UNIT ECONOMICS DETERMINISTIK · KOHORT 10.000 INSTALL/BLN
                  </p>
                  <p className="mt-0.5 text-xs text-[#475569]">
                    Biaya iklan Rp50 jt/bln (Rp5.000/install), Capex Rp65 jt, Ops 1ENGAGE Rp6,50 jt/bln.
                  </p>
                </div>
                {roiLoading && (
                  <span className="font-mono text-[11px] font-semibold text-[#047857]">
                    Menghitung server...
                  </span>
                )}
              </div>

              {/* 3 Preset Pills with Spring LayoutId */}
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F5F6F8] p-1">
                {ROI_PRESET_ORDER.map((presetKey) => {
                  const sc = ROI_SCENARIOS[presetKey];
                  const active = roiPreset === presetKey;
                  return (
                    <button
                      key={presetKey}
                      type="button"
                      onClick={() => onSelectRoiPreset(presetKey)}
                      className={`relative flex min-h-[44px] flex-col items-center justify-center rounded-xl px-2 py-1 text-center transition-colors focus-visible:outline-2 focus-visible:outline-[#047857] ${
                        active ? "text-[#FFFFFF]" : "text-[#475569] hover:text-[#0F172A]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="sima-roi-pill"
                          transition={
                            reduced
                              ? { duration: 0 }
                              : { type: "spring", stiffness: 460, damping: 36 }
                          }
                          className="absolute inset-0 rounded-xl bg-[#0F172A]"
                        />
                      )}
                      <span className="relative z-10 text-xs font-bold">{sc.label}</span>
                      <span
                        className={`relative z-10 font-mono text-[10px] ${
                          active ? "text-[#34D399]" : "text-[#64748B]"
                        }`}
                      >
                        {sc.upliftLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 4 Hero KPI Cards: Flagship Obsidian Primary + 3 Crisp White Cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#0F172A] bg-[#0F172A] p-4 text-[#FFFFFF] shadow-[0_6px_16px_-4px_rgba(15,23,42,0.22)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#CBD5E1]">
                      ROI Tahun Pertama
                    </span>
                    <EmeraldCheckDraw size={18} dark />
                  </div>
                  <p className="mt-1.5 font-mono text-2xl font-extrabold text-[#FFFFFF] sm:text-3xl">
                    <NumberOdometer value={roiData.roiPct} decimals={1} suffix="%" />
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-[#34D399]">
                    Net Benefit Rp
                    <NumberOdometer value={roiData.netBenefitYear1Jt} decimals={2} /> jt
                  </p>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                    Payback Period
                  </span>
                  <p className="mt-1.5 font-mono text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
                    <NumberOdometer value={roiData.paybackMonths} decimals={2} suffix=" bln" />
                  </p>
                  <p className="mt-1 text-[11px] text-[#475569]">
                    Total Biaya Thn-1 Rp
                    <NumberOdometer value={roiData.totalCostYear1Jt} decimals={2} /> jt
                  </p>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                    CAC Media / Transaksi
                  </span>
                  <p className="mt-1.5 font-mono text-xl font-extrabold text-[#0F172A] sm:text-2xl">
                    <NumberOdometer value={roiData.cacMediaRp} decimals={0} prefix="Rp" />
                  </p>
                  <p className="mt-1 text-[11px] font-semibold text-[#047857]">
                    Turun {Math.abs(roiData.cacMediaDeltaPct).toFixed(1).replace(".", ",")}% dari Rp166.667
                  </p>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                    CAC Loaded / Transaksi
                  </span>
                  <p className="mt-1.5 font-mono text-xl font-extrabold text-[#0F172A] sm:text-2xl">
                    <NumberOdometer value={roiData.cacLoadedRp} decimals={0} prefix="Rp" />
                  </p>
                  <p className="mt-1 text-[11px] font-semibold text-[#047857]">
                    Turun {Math.abs(roiData.cacLoadedDeltaPct).toFixed(1).replace(".", ",")}% · +
                    <NumberOdometer value={roiData.incrementalTransactingPerYear} /> nasabah/thn
                  </p>
                </div>
              </div>

              {/* Funnel & Value Breakdown Table */}
              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0F172A] text-[#FFFFFF]">
                    <tr>
                      <th className="px-3.5 py-2.5 font-bold">Metrik Kunci</th>
                      <th className="px-3.5 py-2.5 font-bold">Baseline</th>
                      <th className="px-3.5 py-2.5 font-bold">SIMA ({roiData.label})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] bg-[#FFFFFF] tabular-nums">
                    <tr>
                      <td className="px-3.5 py-2.5 font-medium text-[#475569]">KYC Disetujui / bln</td>
                      <td className="px-3.5 py-2.5 font-mono text-[#64748B]">
                        {ROI_BASELINE.approvedPerMonth} ({ROI_BASELINE.approvedRatePct.toFixed(2).replace(".", ",")}%)
                      </td>
                      <td className="px-3.5 py-2.5 font-mono font-bold text-[#0F172A]">
                        {roiData.approvedPerMonth} ({roiData.approvedRatePct.toFixed(2).replace(".", ",")}%)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2.5 font-medium text-[#475569]">Nasabah Transaksi / bln</td>
                      <td className="px-3.5 py-2.5 font-mono text-[#64748B]">
                        {ROI_BASELINE.transactingPerMonth} ({ROI_BASELINE.firstTradeRatePct.toFixed(1).replace(".", ",")}%)
                      </td>
                      <td className="px-3.5 py-2.5 font-mono font-bold text-[#047857]">
                        {roiData.transactingPerMonth} ({roiData.firstTradeRatePct.toFixed(1).replace(".", ",")}%)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2.5 font-medium text-[#475569]">Opex Bulanan SIMA</td>
                      <td className="px-3.5 py-2.5 font-mono text-[#64748B]">Rp0</td>
                      <td className="px-3.5 py-2.5 font-mono font-bold text-[#0F172A]">
                        Rp{roiData.opexPerMonthJt.toFixed(2).replace(".", ",")} jt/bln
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2.5 font-medium text-[#475569]">Avoided Ad Spend (Thn-1)</td>
                      <td className="px-3.5 py-2.5 font-mono text-[#64748B]">Rp0</td>
                      <td className="px-3.5 py-2.5 font-mono font-bold text-[#0F172A]">
                        Rp{roiData.avoidedAdSpendJt.toFixed(2).replace(".", ",")} jt
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2.5 font-medium text-[#475569]">Hard Cash (Brokerage + CS/RM)</td>
                      <td className="px-3.5 py-2.5 font-mono text-[#64748B]">Rp0</td>
                      <td className="px-3.5 py-2.5 font-mono font-bold text-[#047857]">
                        Rp{roiData.hardCashJt.toFixed(2).replace(".", ",")} jt ({roiData.hardCashCoveragePct.toFixed(1).replace(".", ",")}%)
                      </td>
                    </tr>
                    <tr className="border-t-2 border-[#0F172A]/15 bg-[#FFFFFF]">
                      <td className="px-3.5 py-2.5 font-extrabold text-[#0F172A]">Total Value Tahun-1</td>
                      <td className="px-3.5 py-2.5 font-mono text-[#64748B]">Baseline</td>
                      <td className="px-3.5 py-2.5 font-mono font-extrabold text-[#047857]">
                        Rp{roiData.totalValueYear1Jt.toFixed(2).replace(".", ",")} jt
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Crisp White Primary VoC Evidence Bar */}
              <div className="rounded-xl border border-[#E2E8F0] border-l-[3px] border-l-[#0F172A] bg-[#FFFFFF] p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <p className="text-[11px] font-bold text-[#0F172A]">
                  Basis Masalah Primer: {FUNNEL_BASELINE.vocTotalReviews.toLocaleString("id-ID")} Ulasan VoC (2.800 Play Store + 850 App Store)
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#475569]">
                  Funnel 100 install -&gt; 42 beranda -&gt; 9 mulai KYC -&gt; 7 selesai form -&gt; 5 disetujui (55,56%) -&gt; 3 transaksi (60,0%). 51,2% keluhan bintang 1-2 SimInvest ({FUNNEL_BASELINE.vocLowStarCount}) berpusat pada verifikasi (26,9%), RDN (23,4%), dan CS (19,4%).
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
