"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ShieldCheck } from "lucide-react";

const SESSION_KEY = "sima_editorial_loader_seen_v1";

export function EditorialLoader() {
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === "1") {
        return;
      }
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      return;
    }

    if (reduced) {
      setVisible(false);
      return;
    }

    setVisible(true);
    const totalMs = 1150;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const ratio = Math.min(1, (now - start) / totalMs);
      const eased = 1 - Math.pow(1 - ratio, 2.4);
      setProgress(Math.round(eased * 100));
      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setTimeout(() => setVisible(false), 180);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reduced]);

  const dismissNow = () => {
    setProgress(100);
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-label="Memuat SIMA Interactive Simulation Sandbox"
          initial={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[70] flex flex-col justify-between bg-[#F4F6F8] px-6 py-8 sm:px-12 sm:py-10"
        >
          <div className="flex items-center justify-between border-b border-[#D9E0E7] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0F172A] text-white">
                <ShieldCheck className="h-4 w-4 text-[#A7F3D0]" />
              </span>
              <div>
                <p className="text-xs font-extrabold tracking-tight text-[#0F172A]">
                  SIMA · PT Sinar Mas Sekuritas
                </p>
                <p className="text-[11px] font-medium text-[#64748B]">
                  Meta Business Agent x 1ENGAGE Sandbox
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissNow}
              className="min-h-[44px] rounded-xl border border-[#D9E0E7] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#E9EEF3] focus-visible:outline-2 focus-visible:outline-[#047857]"
            >
              Lewati
            </button>
          </div>

          <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#047857]">
              INTERACTIVE SIMULATION MODE · TIM SPARKBYTE (SMH26-TRGC2D)
            </p>
            <div className="flex items-end justify-between gap-4">
              <h1 className="max-w-md text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
                Memuat Lingkungan Uji Kepatuhan &amp; Funnel SimInvest
              </h1>
              <span className="font-mono text-4xl font-semibold tracking-tight text-[#0F172A] tabular-nums sm:text-5xl">
                {String(progress).padStart(2, "0")}
              </span>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E9EEF3]">
              <motion.div
                className="h-full rounded-full bg-[#047857]"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
              <span>
                {progress < 45
                  ? "Memverifikasi guardrail POJK 22/2023 & skema Zod..."
                  : progress < 85
                    ? "Menyiapkan 4 skenario Guidebook v.1.155.1 & HMAC token..."
                    : "Siap digunakan (Simulasi Independen, Non-Produksi)"}
              </span>
              <span className="font-mono text-[11px] text-[#64748B]">
                {progress}%
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E7] pt-4 text-[11px] text-[#64748B]">
            <span>Martech Hackathon 2026 (1ENGAGE x Meta)</span>
            <span>President University · Studi Kasus SimInvest</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
