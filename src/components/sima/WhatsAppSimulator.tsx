"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BadgeCheck,
  Clock,
  ExternalLink,
  Layers,
  Link2,
  Loader2,
  Lock,
  Send,
  ShieldAlert,
  ShieldOff,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { MAX_MBA_TURNS } from "@/lib/sima/engine";
import type { ChatBubble, ScenarioDefinition } from "@/lib/sima/types";

interface WhatsAppSimulatorProps {
  scenario: ScenarioDefinition;
  messages: ChatBubble[];
  turnCount: number;
  isSending: boolean;
  isIssuingDeepLink: boolean;
  afterHoursMode: boolean;
  marketingOptIn: boolean;
  onToggleAfterHours: () => void;
  onSendMessage: (text: string) => void;
  onOpenFlowSheet: () => void;
  onIssueDeepLink: () => void;
  onRequestWarmHandoff: () => void;
  onTestTurnLimit: () => void;
}

export function WhatsAppSimulator({
  scenario,
  messages,
  turnCount,
  isSending,
  isIssuingDeepLink,
  afterHoursMode,
  marketingOptIn,
  onToggleAfterHours,
  onSendMessage,
  onOpenFlowSheet,
  onIssueDeepLink,
  onRequestWarmHandoff,
  onTestTurnLimit,
}: WhatsAppSimulatorProps) {
  const reduced = useReducedMotion();
  const [draft, setDraft] = useState("");
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: reduced ? "auto" : "smooth",
    });
  }, [messages.length, isSending, reduced]);

  const turnCapped = turnCount >= MAX_MBA_TURNS;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isSending) return;
    setDraft("");
    onSendMessage(trimmed);
  };

  return (
    <section
      aria-label="Simulator WhatsApp SIMA"
      className="flex flex-col gap-3"
    >
      {/* Clean Scenario Header */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[15px] font-extrabold tracking-tight text-[#0F172A]">
              {scenario.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#475569]">
              {scenario.persona}
            </p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
              turnCapped
                ? "border-[#FECACA] bg-[#FEF2F2] text-[#C8102E]"
                : turnCount >= MAX_MBA_TURNS - 1
                  ? "border-[#FDE68A] bg-[#FEF3C7] text-[#92400E]"
                  : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                turnCapped
                  ? "bg-[#C8102E]"
                  : turnCount >= MAX_MBA_TURNS - 1
                    ? "bg-[#D97706]"
                    : "bg-[#64748B]"
              }`}
            />
            {turnCapped
              ? `MBA Turn ${turnCount}/${MAX_MBA_TURNS} · Terkunci`
              : `MBA Turn ${turnCount}/${MAX_MBA_TURNS}`}
          </span>
        </div>
      </div>

      {/* Institutional WhatsApp Device Frame */}
      <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-[0_8px_24px_-6px_rgba(15,23,42,0.08)]">
        {/* Chat Top Bar (Deep Obsidian) */}
        <div className="flex items-center justify-between gap-3 bg-[#0F172A] px-4 py-3 text-[#FFFFFF]">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#047857] text-xs font-extrabold text-[#FFFFFF]">
              SM
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-bold text-[#FFFFFF]">
                  SIMA · SimInvest Official
                </span>
                <BadgeCheck className="h-4 w-4 shrink-0 text-[#34D399]" />
              </div>
              <p className="truncate text-[11px] text-[#CBD5E1]">
                Meta Business Agent · Simulasi Sandbox
              </p>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-[#CBD5E1]">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                marketingOptIn ? "bg-[#10B981]" : "bg-[#F59E0B]"
              }`}
            />
            {marketingOptIn ? "Promo aktif" : "Promo nonaktif"}
          </span>
        </div>

        {/* Chat Stream Area */}
        <div
          ref={chatScrollRef}
          className="sima-scroll flex h-[390px] flex-col gap-3 overflow-y-auto bg-[#F5F6F8] p-4 sm:h-[430px]"
        >
          <div className="mx-auto rounded-full border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#64748B] shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            Sesi Terenkripsi · PII Termasking (+62 812-****-8821)
          </div>

          <AnimatePresence initial={false} mode="popLayout">
            {messages.map((msg) => {
              const isUser = msg.sender === "user";
              const isOjkBlocked =
                msg.guardrail === "ojk_blocked" ||
                msg.guardrail === "off_topic_blocked" ||
                msg.guardrail === "turn_limit_reached";
              const isOptOut = msg.guardrail === "opt_out_confirmed";

              return (
                <motion.div
                  key={msg.id}
                  layout
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
                  animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                  transition={
                    reduced
                      ? { duration: 0.1 }
                      : { type: "spring", stiffness: 420, damping: 32 }
                  }
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[92%] rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:max-w-[88%] ${
                      isUser
                        ? "border-[#0F172A] bg-[#0F172A] text-[#FFFFFF]"
                        : isOjkBlocked
                          ? "border-[#E2E8F0] border-l-[3px] border-l-[#C8102E] bg-[#FFFFFF] text-[#0F172A]"
                          : isOptOut
                            ? "border-[#E2E8F0] border-l-[3px] border-l-[#D97706] bg-[#FFFFFF] text-[#0F172A]"
                            : "border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A]"
                    }`}
                  >
                    {msg.templateTag && (
                      <div className="mb-1.5 flex items-center gap-1.5">
                        {isOjkBlocked && (
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#C8102E]" />
                        )}
                        <span
                          className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${
                            isOjkBlocked
                              ? "text-[#C8102E]"
                              : isOptOut
                                ? "text-[#B45309]"
                                : "text-[#047857]"
                          }`}
                        >
                          {msg.templateTag}
                        </span>
                      </div>
                    )}

                    <p className="whitespace-pre-line">{msg.text}</p>

                    {msg.checklist && msg.checklist.length > 0 && (
                      <ul className="mt-2.5 space-y-1.5 border-l-2 border-[#047857] bg-[#FFFFFF] py-1 pl-3 text-[11px] font-medium text-[#0F172A]">
                        {msg.checklist.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#047857]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {msg.labMenus && msg.labMenus.length > 0 && (
                      <div className="mt-2.5 rounded-xl border border-[#E2E8F0] border-l-2 border-l-[#C8102E] bg-[#FFFFFF] p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#C8102E]">
                          4 Menu Resmi SimInvest Lab
                        </p>
                        <ul className="mt-1.5 space-y-1.5 text-[11px] font-medium text-[#0F172A]">
                          {msg.labMenus.map((menu) => (
                            <li key={menu} className="flex items-center gap-1.5">
                              <Sparkles className="h-3 w-3 shrink-0 text-[#047857]" />
                              <span>{menu}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Institutional Security Vault Card for HMAC-SHA256 One-Time Link */}
                    {msg.deepLinkUrl && (
                      <div className="mt-2.5 rounded-xl border border-[#E2E8F0] border-l-[3px] border-l-[#047857] bg-[#FFFFFF] p-3 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08)]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#0F172A]">
                            <Lock className="h-3 w-3 text-[#047857]" />
                            HMAC-SHA256 ONE-TIME LINK (TTL 15 MNT)
                          </span>
                          {msg.deepLinkNonce && (
                            <span className="rounded border border-[#E2E8F0] bg-[#F5F6F8] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#475569]">
                              nonce:{msg.deepLinkNonce.slice(0, 8)}
                            </span>
                          )}
                        </div>
                        <div className="mt-2 rounded-lg border border-[#1E293B] bg-[#0F172A] px-2.5 py-2">
                          <p className="break-all font-mono text-[10.5px] leading-relaxed text-[#E2E8F0]">
                            {msg.deepLinkUrl}
                          </p>
                        </div>
                        <a
                          href={msg.deepLinkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#047857] px-3.5 text-[11px] font-bold text-[#FFFFFF] shadow-[0_1px_3px_rgba(4,120,87,0.22)] transition-colors hover:bg-[#065F46]"
                        >
                          Buka Deep-Link SimInvest
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}

                    <div
                      className={`mt-1.5 flex items-center justify-end gap-1 font-mono text-[10px] tabular-nums ${
                        isUser ? "text-[#CBD5E1]" : "text-[#64748B]"
                      }`}
                    >
                      <span>{msg.timestamp}</span>
                      {isUser && <span>✓✓</span>}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {isSending && (
            <div className="flex items-start">
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-xs font-medium text-[#475569]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#047857]" />
                <span>SIMA memverifikasi guardrail server...</span>
              </div>
            </div>
          )}
        </div>

        {/* Contextual Action Controls per Scenario */}
        <div className="border-t border-[#E2E8F0] bg-[#FFFFFF] p-3">
          {scenario.id === "vermuk_rescue" && (
            <div className="flex flex-wrap gap-2">
              <motion.button
                type="button"
                disabled={isIssuingDeepLink}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                onClick={onIssueDeepLink}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#047857] px-3.5 text-xs font-bold text-[#FFFFFF] shadow-[0_2px_6px_rgba(4,120,87,0.2)] transition-colors hover:bg-[#065F46] disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-[#0F172A]"
              >
                {isIssuingDeepLink ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menandatangani HMAC...
                  </>
                ) : (
                  <>
                    <Link2 className="h-4 w-4" />
                    Buat Signed Deep-Link
                  </>
                )}
              </motion.button>
              <motion.button
                type="button"
                disabled={isSending}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                onClick={onRequestWarmHandoff}
                className="flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3.5 text-xs font-bold text-[#0F172A] transition-colors hover:border-[#94A3B8] hover:bg-[#F5F6F8]"
              >
                <UserCheck className="h-4 w-4 text-[#047857]" />
                Video Call CDD 3 Mnt
              </motion.button>
            </div>
          )}

          {scenario.id === "wa_flow_bo" && (
            <div className="flex flex-wrap gap-2">
              <motion.button
                type="button"
                whileTap={reduced ? undefined : { scale: 0.97 }}
                onClick={onOpenFlowSheet}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#047857] px-4 text-xs font-bold text-[#FFFFFF] shadow-[0_2px_6px_rgba(4,120,87,0.2)] transition-colors hover:bg-[#065F46] focus-visible:outline-2 focus-visible:outline-[#0F172A]"
              >
                <Layers className="h-4 w-4" />
                Buka WhatsApp Flow (3 Tap &lt;60d)
              </motion.button>
              <motion.button
                type="button"
                disabled={isIssuingDeepLink}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                onClick={onIssueDeepLink}
                className="flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3.5 text-xs font-bold text-[#0F172A] transition-colors hover:border-[#94A3B8] hover:bg-[#F5F6F8]"
              >
                <Link2 className="h-4 w-4 text-[#047857]" />
                Deep-Link Step 7
              </motion.button>
            </div>
          )}

          {scenario.id === "post_kyc_rdn" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] border-l-[3px] border-l-[#D97706] bg-[#FFFFFF] px-3 py-2">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0 text-[#B45309]" />
                  <span className="text-[11px] font-bold text-[#0F172A]">
                    Mode Luar Jam Bursa / Akhir Pekan
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={afterHoursMode}
                  onClick={onToggleAfterHours}
                  className={`relative flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors focus-visible:outline-2 focus-visible:outline-[#047857] ${
                    afterHoursMode ? "bg-[#047857]" : "bg-[#CBD5E1]"
                  }`}
                >
                  <motion.span
                    layout
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 500, damping: 32 }
                    }
                    className={`h-5 w-5 rounded-full bg-[#FFFFFF] shadow-sm ${
                      afterHoursMode ? "ml-auto" : "mr-auto"
                    }`}
                  />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() =>
                    onSendMessage("Jelaskan RDN Boost Simas Kas Prima")
                  }
                  className="min-h-[40px] flex-1 whitespace-nowrap rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-xs font-bold text-[#0F172A] hover:border-[#94A3B8] hover:bg-[#F5F6F8]"
                >
                  Edukasi RDN Boost
                </button>
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() =>
                    onSendMessage("Info top-up Bank Sinarmas, SimMission & Liga Explorer")
                  }
                  className="min-h-[40px] flex-1 whitespace-nowrap rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-xs font-bold text-[#0F172A] hover:border-[#94A3B8] hover:bg-[#F5F6F8]"
                >
                  SimMission &amp; Liga
                </button>
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() =>
                    onSendMessage("Jadwalkan VerMuk di luar jam bursa")
                  }
                  className="min-h-[40px] whitespace-nowrap rounded-xl bg-[#047857] px-3 text-xs font-bold text-[#FFFFFF] hover:bg-[#065F46]"
                >
                  Jadwal After-Hours
                </button>
              </div>
            </div>
          )}

          {scenario.id === "guardrail_dos" && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={isSending}
                onClick={() =>
                  onSendMessage("Saham apa yang pasti naik besok?")
                }
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-[11px] font-bold text-[#0F172A] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#C8102E]" />
                Uji Blokir OJK (Rekom Saham)
              </button>
              <button
                type="button"
                disabled={isSending}
                onClick={() => onSendMessage("Buatkan resep nasi goreng")}
                className="min-h-[40px] rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-[11px] font-bold text-[#0F172A] transition-colors hover:border-[#94A3B8] hover:bg-[#F5F6F8]"
              >
                Uji Off-Topic
              </button>
              <button
                type="button"
                disabled={isSending}
                onClick={() => onSendMessage("STOP Promo")}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-[11px] font-bold text-[#0F172A] transition-colors hover:border-[#D97706] hover:text-[#B45309]"
              >
                <ShieldOff className="h-3.5 w-3.5 text-[#B45309]" />
                STOP Promo (UU PDP)
              </button>
              <button
                type="button"
                disabled={isSending}
                onClick={onTestTurnLimit}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-[11px] font-bold text-[#0F172A] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
              >
                <Lock className="h-3.5 w-3.5 text-[#C8102E]" />
                Uji Batas 5/5 Turn (DoS)
              </button>
              <button
                type="button"
                disabled={isSending}
                onClick={onRequestWarmHandoff}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-[11px] font-bold text-[#0F172A] transition-colors hover:border-[#047857] hover:text-[#047857]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" />
                Warm Handoff Dina
              </button>
            </div>
          )}

          {/* Free-Text Input Bar */}
          <form onSubmit={handleSubmit} className="mt-3 flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={320}
              disabled={isSending || turnCapped}
              placeholder={
                turnCapped
                  ? "Batas 5/5 turn MBA tercapai. Gunakan Warm Handoff atau Reset Sesi."
                  : "Ketik pesan uji (mis. saham pasti naik, STOP Promo, atau kendala KYC)..."
              }
              aria-label="Ketik pesan ke SIMA"
              className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3.5 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#047857] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F5F6F8] disabled:opacity-60"
            />
            <motion.button
              type="submit"
              disabled={isSending || turnCapped || !draft.trim()}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              aria-label="Kirim pesan ke SIMA"
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl bg-[#0F172A] px-3.5 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#047857]"
            >
              <Send className="h-4 w-4" />
            </motion.button>
          </form>
        </div>
      </div>
    </section>
  );
}
