"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from "lucide-react";
import type { ToastItem } from "@/lib/sima/types";

interface NumberOdometerProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

export function NumberOdometer({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  className = "",
}: NumberOdometerProps) {
  const reduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const prevValueRef = useRef(value);

  useEffect(() => {
    if (reduced) {
      prevValueRef.current = value;
      setDisplayValue(value);
      return;
    }

    const start = prevValueRef.current;
    const end = value;
    if (start === end) return;

    const durationMs = 360;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = start + (end - start) * eased;
      setDisplayValue(current);
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        prevValueRef.current = end;
        setDisplayValue(end);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, reduced]);

  const formatted = new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(displayValue);

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

export function EmeraldCheckDraw({
  size = 20,
  dark = false,
}: {
  size?: number;
  dark?: boolean;
}) {
  const reduced = useReducedMotion();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        fill={dark ? "#064E3B" : "#FFFFFF"}
        stroke={dark ? "#34D399" : "#047857"}
        strokeWidth="1.75"
      />
      <motion.path
        d="M7.5 12.5L10.5 15.5L16.5 9"
        stroke={dark ? "#34D399" : "#047857"}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={reduced ? { duration: 0 } : { duration: 0.35, ease: "easeOut" }}
      />
    </svg>
  );
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  const reduced = useReducedMotion();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 left-4 right-4 z-50 flex flex-col gap-2 sm:bottom-6 sm:left-auto sm:right-6 sm:w-full sm:max-w-[360px]"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {toasts.map((toast) => {
          const accentBorder =
            toast.tone === "emerald"
              ? "border-l-[#047857]"
              : toast.tone === "crimson"
                ? "border-l-[#C8102E]"
                : toast.tone === "amber"
                  ? "border-l-[#D97706]"
                  : "border-l-[#0F172A]";

          const Icon =
            toast.tone === "emerald"
              ? CheckCircle2
              : toast.tone === "crimson"
                ? ShieldAlert
                : toast.tone === "amber"
                  ? AlertTriangle
                  : Info;

          const iconColor =
            toast.tone === "emerald"
              ? "text-[#047857]"
              : toast.tone === "crimson"
                ? "text-[#C8102E]"
                : toast.tone === "amber"
                  ? "text-[#B45309]"
                  : "text-[#0F172A]";

          return (
            <motion.div
              key={toast.id}
              layout
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
              transition={
                reduced
                  ? { duration: 0.1 }
                  : { type: "spring", stiffness: 440, damping: 34 }
              }
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border border-[#E2E8F0] border-l-[3px] bg-[#FFFFFF] p-3.5 text-[#0F172A] shadow-[0_12px_28px_-8px_rgba(15,23,42,0.16)] ${accentBorder}`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold tracking-tight text-[#0F172A]">
                  {toast.title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#475569]">
                  {toast.detail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Tutup notifikasi"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#ECEFF3] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#047857]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
