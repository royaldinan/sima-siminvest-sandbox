"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BadgeCheck,
  BookOpen,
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
      {/* Context Strip: Persona, Guidebook Ref & VoC Proof */}
      <div className="rounded-2xl border border-[#D9E0E7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D9E0E7] bg-[#F4F6F8] px-2.5 py-1 text-[11px] font-bold text-[#0F172A]">
            <BookOpen className="h-3.5 w-3.5 text-[#047857]" />
            {scenario.guidebookRef}
          </span>
          <span className="font-mono text-[11px] font-semibold text-[#475569] tabular-nums">
            MBA Turn: {turnCount}/{MAX_MBA_TURNS}
          </span>
        </div>
        <h2 className="mt-2.5 text-base font-extrabold tracking-tight text-[#0F172A]">
          {scenario.title}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#475569]">
          <strong className="text-[#0F172A]">{scenario.persona}</strong> · {scenario.vocStat}
        </p>
      </div>

      {/* Institutional WhatsApp Device Frame */}
      <div className="flex flex-col overflow-hidden rounded-2xl border border-[#D9E0E7] bg-[#FFFFFF] shadow-[0_8px_24px_-6px_rgba(15,23,42,0.09)]">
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
                <BadgeCheck className="h-4 w-4 shrink-0 text-[#A7F3D0]" />
              </div>
              <p className="truncate text-[11px] text-[#CBD5E1]">
                Meta Business Agent · Simulasi Sandbox
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
              marketingOptIn
                ? "bg-[#065F46] text-[#ECFDF5]"
                : "bg-[#7F1D1D] text-[#FEF2F2]"
            }`}
          >
            {marketingOptIn ? "Opt-In: Aktif" : "Promo: STOP"}
          </span>
        </div>

        {/* Chat Stream Area */}
        <div
          ref={chatScrollRef}
          className="flex h-[390px] flex-col gap-3 overflow-y-auto bg-[#F4F6F8] p-4 sm:h-[430px]"
        >
          <div className="mx-auto rounded-full border border-[#D9E0E7] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#64748B]">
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
                    className={`max-w-[92%] rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed shadow-[0_1px_2px_rgba(15,23,42,0.05)] sm:max-w-[88%] ${
                      isUser
                        ? "border-[#0F172A] bg-[#0F172A] text-[#FFFFFF]"
                        : isOjkBlocked
                          ? "border-[#FECACA] bg-[#FEF2F2] text-[#0F172A]"
                          : isOptOut
                            ? "border-[#FDE68A] bg-[#FFFBEB] text-[#0F172A]"
                            : "border-[#D9E0E7] bg-[#FFFFFF] text-[#0F172A]"
                    }`}
                  >
                    {msg.templateTag && (
                      <div className="mb-1.5 flex items-center gap-1.5">
                        {isOjkBlocked && (
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#B91C1C]" />
                        )}
                        <span
                          className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${
                            isOjkBlocked
                              ? "text-[#B91C1C]"
                              : isOptOut
                                ? "text-[#92400E]"
                                : "text-[#047857]"
                          }`}
                        >
                          {msg.templateTag}
                        </span>
                      </div>
                    )}

                    <p className="whitespace-pre-line">{msg.text}</p>

                    {msg.checklist && msg.checklist.length > 0 && (
                      <ul className="mt-2.5 space-y-1.5 rounded-xl bg-[#F4F6F8] p-2.5 text-[11px] text-[#0F172A]">
                        {msg.checklist.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#047857]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {msg.labMenus && msg.labMenus.length > 0 && (
                      <div className="mt-2.5 rounded-xl border border-[#FECACA] bg-[#FFFFFF] p-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#B91C1C]">
                          4 Menu Resmi SimInvest Lab (Guidebook hal. 51-52)
                        </p>
                        <ul className="mt-1.5 space-y-1 text-[11px] font-medium text-[#0F172A]">
                          {msg.labMenus.map((menu) => (
                            <li key={menu} className="flex items-center gap-1.5">
                              <Sparkles className="h-3 w-3 shrink-0 text-[#047857]" />
                              <span>{menu}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {msg.deepLinkUrl && (
                      <div className="mt-2.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#047857]">
                            <Lock className="h-3 w-3" />
                            HMAC-SHA256 ONE-TIME LINK (TTL 15 MNT)
                          </span>
                          {msg.deepLinkNonce && (
                            <span className="font-mono text-[10px] text-[#065F46]">
                              nonce:{msg.deepLinkNonce.slice(0, 8)}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 break-all font-mono text-[11px] text-[#0F172A]">
                          {msg.deepLinkUrl}
                        </p>
                        <a
                          href={msg.deepLinkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#047857] px-3 text-[11px] font-bold text-[#FFFFFF] transition-colors hover:bg-[#065F46]"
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
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#D9E0E7] bg-[#FFFFFF] px-3.5 py-2.5 text-xs font-medium text-[#475569]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#047857]" />
                <span>SIMA memverifikasi guardrail server...</span>
              </div>
            </div>
          )}
        </div>

        {/* Contextual Action Controls per Scenario */}
        <div className="border-t border-[#D9E0E7] bg-[#FFFFFF] p-3">
          {scenario.id === "vermuk_rescue" && (
            <div className="flex flex-wrap gap-2">
              <motion.button
                type="button"
                disabled={isIssuingDeepLink}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                onClick={onIssueDeepLink}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#047857] px-3.5 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#065F46] disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-[#0F172A]"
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
                className="flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#D9E0E7] bg-[#F4F6F8] px-3.5 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#E9EEF3]"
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
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#047857] px-4 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#065F46] focus-visible:outline-2 focus-visible:outline-[#0F172A]"
              >
                <Layers className="h-4 w-4" />
                Buka WhatsApp Flow (3 Tap &lt;60d)
              </motion.button>
              <motion.button
                type="button"
                disabled={isIssuingDeepLink}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                onClick={onIssueDeepLink}
                className="flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#D9E0E7] bg-[#F4F6F8] px-3.5 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#E9EEF3]"
              >
                <Link2 className="h-4 w-4 text-[#047857]" />
                Deep-Link Step 7
              </motion.button>
            </div>
          )}

          {scenario.id === "post_kyc_rdn" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0 text-[#92400E]" />
                  <span className="text-[11px] font-bold text-[#92400E]">
                    Mode Luar Jam Bursa / Akhir Pekan
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={afterHoursMode}
                  onClick={onToggleAfterHours}
                  className={`relative flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors focus-visible:outline-2 focus-visible:outline-[#047857] ${
                    afterHoursMode ? "bg-[#047857]" : "bg-[#D9E0E7]"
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
                  className="min-h-[40px] flex-1 whitespace-nowrap rounded-xl border border-[#D9E0E7] bg-[#F4F6F8] px-3 text-xs font-bold text-[#0F172A] hover:bg-[#E9EEF3]"
                >
                  Edukasi RDN Boost
                </button>
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() =>
                    onSendMessage("Info top-up Bank Sinarmas, SimMission & Liga Explorer")
                  }
                  className="min-h-[40px] flex-1 whitespace-nowrap rounded-xl border border-[#D9E0E7] bg-[#F4F6F8] px-3 text-xs font-bold text-[#0F172A] hover:bg-[#E9EEF3]"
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
                className="min-h-[40px] rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 text-[11px] font-bold text-[#B91C1C] transition-colors hover:bg-[#FEE2E2]"
              >
                Uji Blokir OJK (Rekom Saham)
              </button>
              <button
                type="button"
                disabled={isSending}
                onClick={() => onSendMessage("Buatkan resep nasi goreng")}
                className="min-h-[40px] rounded-xl border border-[#D9E0E7] bg-[#F4F6F8] px-3 text-[11px] font-bold text-[#0F172A] transition-colors hover:bg-[#E9EEF3]"
              >
                Uji Off-Topic
              </button>
              <button
                type="button"
                disabled={isSending}
                onClick={() => onSendMessage("STOP Promo")}
                className="min-h-[40px] inline-flex items-center gap-1 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 text-[11px] font-bold text-[#92400E] transition-colors hover:bg-[#FEF3C7]"
              >
                <ShieldOff className="h-3.5 w-3.5" />
                STOP Promo (UU PDP)
              </button>
              <button
                type="button"
                disabled={isSending}
                onClick={onRequestWarmHandoff}
                className="min-h-[40px] rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 text-[11px] font-bold text-[#047857] transition-colors hover:bg-[#D1FAE5]"
              >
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
              className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[#D9E0E7] bg-[#F4F6F8] px-3.5 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#047857] focus:bg-[#FFFFFF] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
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
