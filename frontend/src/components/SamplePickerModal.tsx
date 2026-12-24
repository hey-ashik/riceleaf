"use client";

import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { SAMPLE_LEAVES, type SampleLeaf } from "@/data/sampleLeaves";
import { UI_TEXT, type Lang } from "@/data/translations";
import { getClassTheme } from "./types";

interface SamplePickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (file: File) => void;
  lang?: Lang;
}

const FILTERS = [
  { id: "All", en: "All", bn: "সব" },
  { id: "Healthy Leaf", en: "Healthy", bn: "সুস্থ" },
  { id: "Bacterial Leaf Blight", en: "BLB", bn: "ব্লাইট" },
  { id: "Brown Spot", en: "Brown Spot", bn: "বাদামি দাগ" },
  { id: "Tungro Virus", en: "Tungro", bn: "টুংরো" },
];

export function SamplePickerModal({
  open,
  onClose,
  onSelect,
  lang = "en",
}: SamplePickerModalProps) {
  const t = UI_TEXT[lang];
  const [filter, setFilter] = useState("All");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const visible =
    filter === "All"
      ? SAMPLE_LEAVES
      : SAMPLE_LEAVES.filter((item) => item.label === filter);

  const handlePick = async (sample: SampleLeaf) => {
    setLoadingId(sample.id);
    setError(null);
    try {
      const res = await fetch(sample.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const file = new File([blob], sample.filename, {
        type: blob.type || "image/jpeg",
      });
      onSelect(file);
      onClose();
    } catch {
      setError(
        lang === "bn"
          ? "ছবি লোড করা যায়নি। অন্য একটি চেষ্টা করুন।"
          : "Could not load this image. Please try another."
      );
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.chooseLeafTitle}
    >
      <div
        className="flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-border-strong bg-surface shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile sheet drag handle */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-border-strong" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-5 py-3.5">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">
              {t.chooseLeafTitle}
            </h2>
            <p className="text-[11px] text-ink-muted">{t.chooseLeafSub}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-ink-muted transition hover:border-border-strong hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter pills */}
        <div className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-border-subtle bg-canvas/50 px-5 py-2.5">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ${
                  active
                    ? "bg-ink text-white"
                    : "border border-border-subtle bg-surface text-ink-secondary hover:border-border-strong hover:text-ink"
                }`}
              >
                {lang === "bn" ? f.bn : f.en}
              </button>
            );
          })}
        </div>

        {error && (
          <p className="mx-5 mt-3 shrink-0 rounded-lg border border-[#e5c3b9] bg-[#f8ebe7] px-3 py-2 text-xs text-[#824334]">
            {error}
          </p>
        )}

        {/* Scrollable 3-per-row image grid (2 on narrow phones) */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {visible.map((sample) => {
              const theme = getClassTheme(sample.label);
              const busy = loadingId === sample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handlePick(sample)}
                  disabled={loadingId !== null}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-canvas text-left transition hover:border-ink/40 disabled:opacity-60"
                >
                  <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-surface-subtle">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sample.url}
                      alt={sample.label}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    {busy && (
                      <div className="absolute inset-0 flex items-center justify-center bg-ink/45">
                        <Loader2 className="h-5 w-5 animate-spin text-white" />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 px-2.5 py-2">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: theme.dot }}
                    />
                    <span className="truncate text-[11px] font-medium text-ink">
                      {sample.short}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
