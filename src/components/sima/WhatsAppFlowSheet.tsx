"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Loader2, ShieldCheck, X } from "lucide-react";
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
  },
  {
    value: "ibu_rumah_tangga" as const,
    label: "Ibu Rumah Tangga",
    hint: "Memerlukan e-KTP Pemilik Manfaat (pasangan)",
  },
  {
    value: "karyawan_swasta" as const,
    label: "Karyawan Swasta",
    hint: "Atas nama pribadi (tanpa BO pihak lain)",
  },
  {
    value: "wiraswasta" as const,
    label: "Wiraswasta",
    hint: "Atas nama pribadi (tanpa BO pihak lain)",
  },
];

const RISK_OPTIONS = [
  {
    value: "konservatif" as const,
    label: "Risiko Rendah, Return Rendah",
    hint: "Konservatif · Fokus stabilitas nilai",
  },
  {
    value: "moderat" as const,
    label: "Risiko Menengah, Return Menengah",
    hint: "Moderat · Seimbang pertumbuhan & fluktuasi",
  },
  {
    value: "agresif" as const,
    label: "Risiko Tinggi, Return Tinggi",
    hint: "Agresif · Siap fluktuasi pasar saham",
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
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0F172A]/50 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wa-flow-title"
        >
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 36, scale: 0.98 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
            transition={
              reduced
                ? { duration: 0.1 }
                : { type: "spring", stiffness: 420, damping: 34, mass: 0.8 }
            }
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-[0_24px_48px_-12px_rgba(15,23,42,0.28)] sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-bold text-[#0F172A]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#047857]" />
                  WHATSAPP FLOW NATIVE · 3 TAP (&lt;60 DETIK)
                </span>
                <h2
                  id="wa-flow-title"
                  className="mt-2 text-lg font-extrabold tracking-tight text-[#0F172A]"
                >
                  Panduan Step 7: NPWP, Profil Risiko &amp; Pemilik Manfaat
                </h2>
                <p className="mt-0.5 text-xs text-[#475569]">
                  Berdasarkan Complete SimInvest Guidebook v.1.155.1 hal. 19 &amp; 21-27.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup WhatsApp Flow"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#64748B] hover:bg-[#ECEFF3] hover:text-[#0F172A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* Tap 1: NPWP Opsional */}
              <fieldset>
                <legend className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#0F172A]">
                  Tap 1 · Status NPWP (Opsional, Hal. 19)
                </legend>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    {
                      value: "belum_punya_lewati" as const,
                      label: "Belum Punya NPWP",
                      hint: "Boleh dilewati langsung",
                    },
                    {
                      value: "sudah_punya_unggah" as const,
                      label: "Sudah Punya NPWP",
                      hint: "Siap unggah di aplikasi",
                    },
                  ].map((opt) => {
                    const selected = npwpChoice === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setNpwpChoice(opt.value)}
                        className={`flex min-h-[54px] items-center justify-between gap-2 rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#047857] ${
                          selected
                            ? "border-[#047857] bg-[#FFFFFF] ring-1 ring-[#047857] shadow-[0_2px_8px_-2px_rgba(4,120,87,0.16)]"
                            : "border-[#E2E8F0] bg-[#FFFFFF] hover:border-[#94A3B8]"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-[#0F172A]">{opt.label}</p>
                          <p className="text-[11px] text-[#475569]">{opt.hint}</p>
                        </div>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            selected
                              ? "border-[#047857] bg-[#047857] text-[#FFFFFF]"
                              : "border-[#CBD5E1] bg-[#FFFFFF]"
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Tap 2: Profil Risiko Netral */}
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
                        onClick={() => setRiskProfile(opt.value)}
                        className={`flex min-h-[52px] w-full items-center justify-between gap-2 rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#047857] ${
                          selected
                            ? "border-[#047857] bg-[#FFFFFF] ring-1 ring-[#047857] shadow-[0_2px_8px_-2px_rgba(4,120,87,0.16)]"
                            : "border-[#E2E8F0] bg-[#FFFFFF] hover:border-[#94A3B8]"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-[#0F172A]">{opt.label}</p>
                          <p className="text-[11px] text-[#475569]">{opt.hint}</p>
                        </div>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            selected
                              ? "border-[#047857] bg-[#047857] text-[#FFFFFF]"
                              : "border-[#CBD5E1] bg-[#FFFFFF]"
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Tap 3: Status Pekerjaan & Pemilik Manfaat */}
              <fieldset>
                <legend className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#0F172A]">
                  Tap 3 · Status Pekerjaan &amp; Pemilik Manfaat (Hal. 21-27)
                </legend>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {OCCUPATION_OPTIONS.map((opt) => {
                    const selected = occupation === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setOccupation(opt.value)}
                        className={`flex min-h-[58px] items-center justify-between gap-2 rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#047857] ${
                          selected
                            ? "border-[#047857] bg-[#FFFFFF] ring-1 ring-[#047857] shadow-[0_2px_8px_-2px_rgba(4,120,87,0.16)]"
                            : "border-[#E2E8F0] bg-[#FFFFFF] hover:border-[#94A3B8]"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-[#0F172A]">{opt.label}</p>
                          <p className="text-[11px] text-[#475569]">{opt.hint}</p>
                        </div>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            selected
                              ? "border-[#047857] bg-[#047857] text-[#FFFFFF]"
                              : "border-[#CBD5E1] bg-[#FFFFFF]"
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2 border-t border-[#E2E8F0] pt-4">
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
        </div>
      )}
    </AnimatePresence>
  );
}
