"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Info, RotateCcw, ShieldCheck, X } from "lucide-react";
import { SCENARIOS, SCENARIO_ORDER } from "@/lib/sima/data";
import type { ScenarioId } from "@/lib/sima/types";

interface TopHeaderProps {
  activeScenario: ScenarioId;
  onSelectScenario: (id: ScenarioId) => void;
  onResetSession: () => void;
}

export function TopHeader({
  activeScenario,
  onSelectScenario,
  onResetSession,
}: TopHeaderProps) {
  const reduced = useReducedMotion();
  const [infoOpen, setInfoOpen] = useState(false);
  const popoverWrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!infoOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInfoOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (
        popoverWrapperRef.current &&
        !popoverWrapperRef.current.contains(e.target as Node)
      ) {
        setInfoOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [infoOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-[#FFFFFF]">
      <div className="mx-auto max-w-[1440px] px-3 sm:px-6">
        {/* Row 1: Single-row institutional brand bar */}
        <div className="flex h-16 flex-nowrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-white shadow-[0_2px_6px_rgba(15,23,42,0.16)]">
              <ShieldCheck className="h-5 w-5 text-[#FFFFFF]" />
              <span
                aria-hidden="true"
                className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#FFFFFF] bg-[#C8102E]"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <span className="truncate text-sm font-extrabold tracking-tight text-[#0F172A] sm:text-base">
                  SIMA
                </span>
                <span
                  aria-hidden="true"
                  className="hidden h-4 w-px bg-[#CBD5E1] sm:inline-block"
                />
                <span className="hidden items-center gap-1.5 truncate text-xs font-bold tracking-tight text-[#0F172A] sm:inline-flex">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#C8102E]"
                  />
                  PT Sinar Mas Sekuritas · SimInvest
                </span>
              </div>
              <p className="truncate text-[11px] font-medium text-[#64748B]">
                Meta Business Agent x 1ENGAGE · Tim Sparkbyte
              </p>
            </div>
          </div>

          <div
            ref={popoverWrapperRef}
            className="relative flex shrink-0 items-center gap-2"
          >
            <button
              type="button"
              onClick={() => setInfoOpen((prev) => !prev)}
              aria-expanded={infoOpen}
              className="flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-full border border-[#0F172A] bg-[#0F172A] px-3.5 text-[11px] font-bold tracking-wide text-[#FFFFFF] shadow-[0_1px_3px_rgba(15,23,42,0.16)] transition-colors hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-[#047857]"
            >
              <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
              <span className="hidden sm:inline">INTERACTIVE SIMULATION MODE</span>
              <span className="sm:hidden">SIMULASI</span>
              <Info className="h-3.5 w-3.5 text-[#CBD5E1]" />
            </button>

            <motion.button
              type="button"
              whileTap={reduced ? undefined : { scale: 0.97 }}
              onClick={onResetSession}
              aria-label="Reset sesi simulasi"
              className="flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#94A3B8] hover:bg-[#F5F6F8] focus-visible:outline-2 focus-visible:outline-[#047857]"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#475569]" />
              <span className="hidden md:inline">Reset Sesi</span>
            </motion.button>

            {/* Origin-aware Transparency Popover */}
            <AnimatePresence>
              {infoOpen && (
                <motion.div
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -4 }}
                  animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -4 }}
                  transition={
                    reduced
                      ? { duration: 0.1 }
                      : { type: "spring", stiffness: 460, damping: 36 }
                  }
                  style={{ transformOrigin: "top right" }}
                  className="absolute right-0 top-13 z-50 w-[310px] rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_18px_36px_-10px_rgba(15,23,42,0.18)] sm:w-[360px]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0F172A]">
                        Transparansi Sandbox (Zero-Lie)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInfoOpen(false)}
                      aria-label="Tutup informasi simulasi"
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#ECEFF3] hover:text-[#0F172A]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#475569]">
                    Aplikasi ini adalah <strong className="text-[#0F172A]">Interactive Simulation Sandbox</strong> untuk penilaian juri Martech Hackathon 2026 (Tim Sparkbyte, SMH26-TRGC2D). Aplikasi ini belum terhubung ke API produksi live WhatsApp Business maupun core system PT Sinar Mas Sekuritas.
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                    Seluruh guardrail POJK 22/2023, batas 5 turn MBA, validasi Zod, token HMAC-SHA256 one-time, dan kalkulator ROI dijalankan nyata di backend Next.js server-side.
                  </p>
                  <div className="mt-3 border-t border-[#E2E8F0] pt-2.5">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#0F172A]">
                      Sumber Data &amp; Referensi
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                      Complete SimInvest Guidebook v.1.155.1 (KYC, NPWP/BO, RDN Bank Sinarmas, SimInvest Lab, RDN Boost, SimMission), POJK 8/2023, POJK 22/2023, UU PDP 27/2022, serta model kohort proposal Tim Sparkbyte.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Row 2: Scenario Switcher with Spring Tab Pill Glide */}
        <nav
          aria-label="Pilih skenario simulasi SIMA"
          className="flex items-center gap-1.5 overflow-x-auto pb-3 pt-1"
        >
          <div className="inline-flex min-w-max items-center gap-1 rounded-2xl border border-[#E2E8F0] bg-[#F5F6F8] p-1">
            {SCENARIO_ORDER.map((id) => {
              const item = SCENARIOS[id];
              const isActive = activeScenario === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectScenario(id)}
                  className={`relative min-h-[38px] whitespace-nowrap rounded-xl px-3.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#047857] ${
                    isActive
                      ? "text-[#FFFFFF]"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="sima-scenario-pill"
                      transition={
                        reduced
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 460, damping: 36 }
                      }
                      className="absolute inset-0 rounded-xl bg-[#0F172A] shadow-[0_2px_6px_rgba(15,23,42,0.16)]"
                    />
                  )}
                  <span className="relative z-10">{item.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </header>
  );
}
