"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Loader2, ShieldCheck, X } from "lucide-react";
import type { CapiEventLog, ChatBubble } from "@/lib/sima/types";

interface WhatsAppFlowSheetProps {
  open: boolean;
  onClose: () => void;
  onCompleted: (result: {
    reply: ChatBubble;
    capiEvent: CapiEventLog;
    requiresBo: boolean;
  }) => void;
  onError: (msg: string) => void;
}

const OCCUPATION_OPTIONS = [
  {
    value: "pelajar_mahasiswa" as const,
    label: "Pelajar / Mahasiswa",
    hint: "Memerlukan e-KTP Pemilik Manfaat (orang tua)",
    requiresBo: true,
  },
  {
    value: "ibu_rumah_tangga" as const,
    label: "Ibu Rumah Tangga",
    hint: "Memerlukan e-KTP Pemilik Manfaat (pasangan)",
    requiresBo: true,
  },
  {
    value: "karyawan_swasta" as const,
    label: "Karyawan Swasta",
    hint: "Atas nama pribadi (tanpa BO pihak lain)",
    requiresBo: false,
  },
  {
    value: "wiraswasta" as const,
    label: "Wiraswasta",
    hint: "Atas nama pribadi (tanpa BO pihak lain)",
    requiresBo: false,
  },
];

const RISK_OPTIONS = [
  {
    value: "konservatif" as const,
    label: "Risiko Rendah, Return Rendah",
    hint: "Konservatif · Fokus stabilitas nilai",
    selectedCard:
      "border-[#1D4ED8] bg-[#EFF6FF]/75 ring-1 ring-[#1D4ED8]/20 shadow-[0_2px_10px_-2px_rgba(29,78,216,0.14)]",
    selectedRadio: "border-[#1D4ED8] bg-[#1D4ED8]",
    dotColor: "bg-[#1D4ED8]",
  },
  {
    value: "moderat" as const,
    label: "Risiko Menengah, Return Menengah",
    hint: "Moderat · Seimbang pertumbuhan & fluktuasi",
    selectedCard:
      "border-[#0F766E] bg-[#F0FDFA]/85 ring-1 ring-[#0F766E]/20 shadow-[0_2px_10px_-2px_rgba(15,118,110,0.14)]",
    selectedRadio: "border-[#0F766E] bg-[#0F766E]",
    dotColor: "bg-[#0F766E]",
  },
  {
    value: "agresif" as const,
    label: "Risiko Tinggi, Return Tinggi",
    hint: "Agresif · Siap fluktuasi pasar saham",
    selectedCard:
      "border-[#C8102E] bg-[#FEF2F2]/75 ring-1 ring-[#C8102E]/20 shadow-[0_2px_10px_-2px_rgba(200,16,46,0.14)]",
    selectedRadio: "border-[#C8102E] bg-[#C8102E]",
    dotColor: "bg-[#C8102E]",
  },
];

export function WhatsAppFlowSheet({
  open,
  onClose,
  onCompleted,
  onError,
}: WhatsAppFlowSheetProps) {
  const reduced = useReducedMotion();
  const [npwpChoice, setNpwpChoice] = useState<
    "belum_punya_lewati" | "sudah_punya_unggah"
  >("belum_punya_lewati");
  const [riskProfile, setRiskProfile] = useState<
    "konservatif" | "moderat" | "agresif"
  >("moderat");
  const [occupation, setOccupation] = useState<
    "pelajar_mahasiswa" | "ibu_rumah_tangga" | "karyawan_swasta" | "wiraswasta"
  >("pelajar_mahasiswa");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, submitting, onClose]);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/sima/flow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ npwpChoice, riskProfile, occupation }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onError(data.error || "Gagal memproses WhatsApp Flow.");
        return;
      }
      onCompleted({
        reply: data.reply,
        capiEvent: data.capiEvent,
        requiresBo: data.requiresBo,
      });
      onClose();
    } catch {
      onError("Koneksi ke endpoint /api/sima/flow gagal.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0.08 : 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) {
              onClose();
            }
          }}
          className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0F172A]/[0.06] p-0 sm:items-stretch sm:justify-end sm:p-3"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wa-flow-title"
        >
          <motion.div
            initial={
              reduced
                ? { opacity: 0 }
                : { opacity: 0, x: 36, y: 0 }
            }
            animate={
              reduced
                ? { opacity: 1 }
                : { opacity: 1, x: 0, y: 0 }
            }
            exit={
              reduced
                ? { opacity: 0 }
                : { opacity: 0, x: 28, y: 0 }
            }
            transition={
              reduced
                ? { duration: 0.1 }
                : { type: "spring", stiffness: 420, damping: 36, mass: 0.85 }
            }
            className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-[#CBD5E1] bg-[#FFFFFF] ring-1 ring-[#0F172A]/[0.05] shadow-[-16px_0_48px_-12px_rgba(15,23,42,0.18),0_12px_32px_-8px_rgba(15,23,42,0.10)] sm:max-h-full sm:max-w-[470px] sm:rounded-2xl"
          >
            {/* Sticky Header */}
            <div className="shrink-0 flex items-start justify-between gap-3 border-b border-[#E2E8F0] bg-[#FFFFFF] px-5 pb-3.5 pt-4 sm:px-6 sm:pt-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-bold text-[#0F172A]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#047857]" />
                  WHATSAPP FLOW NATIVE · 3 TAP (&lt;60 DETIK)
                </span>
                <h2
                  id="wa-flow-title"
                  className="mt-1.5 text-base font-extrabold tracking-tight text-[#0F172A] sm:text-lg"
                >
                  Panduan Step 7: NPWP, Profil Risiko &amp; Pemilik Manfaat
                </h2>
                <p className="mt-0.5 text-xs text-[#475569]">
                  Lengkapi 3 pilihan cepat untuk menyiapkan panduan Tahap 7 di aplikasi SimInvest.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup WhatsApp Flow"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#64748B] hover:bg-[#ECEFF3] hover:text-[#0F172A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="sima-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
              {/* Tap 1: NPWP Opsional (Warm Amber Optional vs Emerald Ready) */}
              <fieldset>
                <legend className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#0F172A]">
                  Tap 1 · Status NPWP (Opsional)
                </legend>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    {
                      value: "belum_punya_lewati" as const,
                      label: "Belum Punya NPWP",
                      hint: "Boleh dilewati langsung",
                      badgeText: "Opsional · Dilewati",
                      dotColor: "bg-[#D97706]",
                      badgeStyle:
                        "border-[#FDE68A] bg-[#FEF3C7] text-[#92400E]",
                      selectedCard:
                        "border-[#D97706] bg-[#FFFBEB] ring-1 ring-[#D97706]/20 shadow-[0_2px_10px_-2px_rgba(217,119,6,0.16)]",
                      selectedRadio: "border-[#D97706] bg-[#D97706]",
                    },
                    {
                      value: "sudah_punya_unggah" as const,
                      label: "Sudah Punya NPWP",
                      hint: "Siap unggah di aplikasi",
                      badgeText: "Siap Unggah",
                      dotColor: "bg-[#047857]",
                      badgeStyle:
                        "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]",
                      selectedCard:
                        "border-[#047857] bg-[#ECFDF5]/70 ring-1 ring-[#047857]/20 shadow-[0_2px_10px_-2px_rgba(4,120,87,0.16)]",
                      selectedRadio: "border-[#047857] bg-[#047857]",
                    },
                  ].map((opt) => {
                    const selected = npwpChoice === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setNpwpChoice(opt.value)}
                        className={`flex min-h-[68px] items-start justify-between gap-2 rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#0F172A] ${
                          selected
                            ? opt.selectedCard
                            : "border-[#E2E8F0] bg-[#FFFFFF] hover:border-[#94A3B8]"
                        }`}
                      >
                        <div className="min-w-0">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold ${opt.badgeStyle}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${opt.dotColor}`} />
                            {opt.badgeText}
                          </span>
                          <p className="mt-1.5 text-xs font-bold text-[#0F172A]">
                            {opt.label}
                          </p>
                          <p className="text-[11px] text-[#475569]">{opt.hint}</p>
                        </div>
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            selected
                              ? opt.selectedRadio
                              : "border-[#CBD5E1] bg-[#FFFFFF]"
                          }`}
                        >
                          {selected && (
                            <span className="h-2 w-2 rounded-full bg-[#FFFFFF]" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Tap 2: Profil Risiko Netral (Semantic Risk Tier Accents) */}
              <fieldset>
                <legend className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#0F172A]">
                  Tap 2 · Profil Risiko Pribadi (Netral, POJK 22/2023)
                </legend>
                <div className="mt-2 space-y-2">
                  {RISK_OPTIONS.map((opt) => {
                    const selected = riskProfile === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setRiskProfile(opt.value)}
                        className={`flex min-h-[52px] w-full items-center justify-between gap-2 rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#0F172A] ${
                          selected
                            ? opt.selectedCard
                            : "border-[#E2E8F0] bg-[#FFFFFF] hover:border-[#94A3B8]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${opt.dotColor}`} />
                            <p className="text-xs font-bold text-[#0F172A]">{opt.label}</p>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#475569]">{opt.hint}</p>
                        </div>
                        <span
                          aria-hidden="true"
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            selected
                              ? opt.selectedRadio
                              : "border-[#CBD5E1] bg-[#FFFFFF]"
                          }`}
                        >
                          {selected && (
                            <span className="h-2 w-2 rounded-full bg-[#FFFFFF]" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Tap 3: Status Pekerjaan & Pemilik Manfaat */}
              <fieldset>
                <legend className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#0F172A]">
                  Tap 3 · Status Pekerjaan &amp; Pemilik Manfaat
                </legend>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {OCCUPATION_OPTIONS.map((opt) => {
                    const selected = occupation === opt.value;
                    const selectedCardStyle = opt.requiresBo
                      ? "border-[#D97706] bg-[#FFFBEB] ring-1 ring-[#D97706]/20 shadow-[0_2px_10px_-2px_rgba(217,119,6,0.16)]"
                      : "border-[#047857] bg-[#ECFDF5]/70 ring-1 ring-[#047857]/20 shadow-[0_2px_10px_-2px_rgba(4,120,87,0.16)]";
                    const selectedRadioStyle = opt.requiresBo
                      ? "border-[#D97706] bg-[#D97706]"
                      : "border-[#047857] bg-[#047857]";
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setOccupation(opt.value)}
                        className={`flex min-h-[64px] items-start justify-between gap-2 rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#0F172A] ${
                          selected
                            ? selectedCardStyle
                            : "border-[#E2E8F0] bg-[#FFFFFF] hover:border-[#94A3B8]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                opt.requiresBo ? "bg-[#D97706]" : "bg-[#047857]"
                              }`}
                            />
                            <p className="text-xs font-bold text-[#0F172A]">
                              {opt.label}
                            </p>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#475569]">
                            {opt.hint}
                          </p>
                        </div>
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            selected
                              ? selectedRadioStyle
                              : "border-[#CBD5E1] bg-[#FFFFFF]"
                          }`}
                        >
                          {selected && (
                            <span className="h-2 w-2 rounded-full bg-[#FFFFFF]" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>

            {/* Sticky Footer */}
            <div className="shrink-0 flex items-center justify-end gap-2 border-t border-[#E2E8F0] bg-[#FFFFFF] px-5 py-3.5 sm:px-6">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#475569] hover:border-[#94A3B8] hover:text-[#0F172A]"
              >
                Batal
              </button>
              <motion.button
                type="button"
                disabled={submitting}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                onClick={handleSubmit}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 text-xs font-bold text-[#FFFFFF] shadow-[0_2px_6px_rgba(4,120,87,0.22)] transition-colors hover:bg-[#065F46] disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-[#0F172A]"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memvalidasi di Server...
                  </>
                ) : (
                  "Kirim Ringkasan Flow ke WhatsApp"
                )}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
