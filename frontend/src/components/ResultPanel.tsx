"use client";

import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Gauge,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import {
  CLASS_LABEL_BN,
  GUIDANCE_BN,
  GUIDANCE_EN,
  SEVERITY_LABEL_BN,
  UI_TEXT,
  type Lang,
} from "@/data/translations";
import { ConfidenceGauge } from "./ConfidenceGauge";
import { ProbabilityBars } from "./ProbabilityBars";
import { getClassTheme, type PredictionResult } from "./types";

interface ResultPanelProps {
  result: PredictionResult | null;
  analyzing: boolean;
  error: string | null;
  onRetryHealth: () => void;
  lang?: Lang;
}

export function ResultPanel({
  result,
  analyzing,
  error,
  onRetryHealth,
  lang = "en",
}: ResultPanelProps) {
  const t = UI_TEXT[lang];
  const theme = result ? getClassTheme(result.details.severity) : null;

  return (
    <section className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border-strong bg-surface p-4 shadow-[0_1px_2px_rgba(17,19,16,0.03)] sm:p-5">
      {error ? (
        <div className="flex h-full flex-col items-center justify-center py-10 text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-[#e5c3b9] bg-[#f8ebe7] text-[#824334]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h2 className="text-sm font-semibold text-ink">
            {t.unableAnalyze}
          </h2>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-ink-secondary">
            {error}
          </p>
          <button
            type="button"
            onClick={onRetryHealth}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-canvas px-3.5 py-2 text-xs font-medium text-ink transition hover:bg-surface-subtle"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {t.recheckApi}
          </button>
        </div>
      ) : (
        <div className="grid h-full gap-6 md:grid-cols-12 md:gap-0">
          {/* Left column: Confidence Gauge (header pinned to top, gauge centered cleanly) */}
          <div className="flex h-full flex-col md:col-span-5 md:border-r md:border-border-subtle md:pr-6">
            <div className="mb-3.5 flex h-7 items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gauge className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
                <h2 className="text-sm font-semibold text-ink">{t.confidenceTitle}</h2>
              </div>
              {result && theme && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.border,
                    color: theme.color,
                  }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: theme.dot }}
                  />
                  {result.details.short_name}
                </span>
              )}
            </div>

            <div
              className={`flex flex-1 flex-col items-center justify-center py-1 ${
                analyzing ? "animate-pulse opacity-60" : ""
              }`}
            >
              <ConfidenceGauge
                value={result ? result.confidence : null}
                color={theme ? theme.dot : "#111310"}
                label={
                  analyzing
                    ? t.btnScanning
                    : result
                    ? lang === "bn"
                      ? SEVERITY_LABEL_BN[result.details.severity_label] ||
                        result.details.severity_label
                      : result.details.severity_label
                    : t.awaitingScan
                }
                subtitle={
                  result
                    ? `${lang === "bn" ? CLASS_LABEL_BN[result.prediction] || result.prediction : result.prediction} · ${result.meta.inference_ms} ms`
                    : t.noLeafYet
                }
              />

              {result?.is_leaf === false ? (
                <div className="mt-3 flex items-center gap-1.5 rounded-md border border-[#e5c3b9] bg-[#f8ebe7] px-2.5 py-1 text-[11px] font-medium text-[#824334]">
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  {lang === "bn" ? "ধানের পাতার ছবি দিন" : "Upload a rice leaf photo"}
                </div>
              ) : (
                result?.low_confidence && (
                  <div className="mt-3 flex items-center gap-1.5 rounded-md border border-[#edd395] bg-[#fcf3de] px-2.5 py-1 text-[11px] font-medium text-[#a66706]">
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                    {t.lowConfidence}
                  </div>
                )
              )}
            </div>
          </div>

          {/* Right column: Class Probabilities (exact same top header height + vertically centered chart) */}
          <div className="flex h-full flex-col border-t border-border-subtle pt-5 md:col-span-7 md:border-t-0 md:pt-0 md:pl-6">
            <div className="mb-3.5 flex h-7 items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
                <h2 className="text-sm font-semibold text-ink">
                  {t.probsTitle}
                </h2>
              </div>
              <span className="font-mono text-[11px] text-ink-muted">
                {t.classesLabel}
              </span>
            </div>

            <div className="flex flex-1 items-center justify-center py-1">
              <ProbabilityBars scores={result ? result.scores : null} lang={lang} />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

interface GuidanceSectionProps {
  result: PredictionResult | null;
  lang?: Lang;
}

export function GuidanceSection({ result, lang = "en" }: GuidanceSectionProps) {
  if (!result || result.is_leaf === false) return null;
  const t = UI_TEXT[lang];
  const displayName =
    lang === "bn"
      ? CLASS_LABEL_BN[result.prediction] || result.prediction
      : result.prediction;
  const bnGuidance = lang === "bn" ? GUIDANCE_BN[result.prediction] : null;
  const enGuidance = lang === "en" ? GUIDANCE_EN[result.prediction] : null;

  const symptomCard = {
    title: t.symptoms,
    icon: <Stethoscope className="h-4 w-4 text-ink" strokeWidth={1.75} />,
    items: bnGuidance
      ? bnGuidance.symptoms
      : enGuidance
      ? enGuidance.symptoms
      : result.details.symptoms,
  };
  const actionCard = {
    title: t.actionPlan,
    icon: <CheckCircle2 className="h-4 w-4 text-ink" strokeWidth={1.75} />,
    items: bnGuidance
      ? bnGuidance.actions
      : enGuidance
      ? enGuidance.actions
      : result.details.actions,
  };
  const preventionCard = {
    title: t.prevention,
    icon: <ShieldCheck className="h-4 w-4 text-ink" strokeWidth={1.75} />,
    items: bnGuidance
      ? bnGuidance.prevention
      : enGuidance
      ? enGuidance.prevention
      : result.details.prevention,
  };

  const renderCard = (card: { title: string; icon: React.ReactNode; items: string[] }) => (
    <div
      key={card.title}
      className="flex h-full flex-col rounded-2xl border border-border-strong bg-surface p-4 shadow-[0_1px_2px_rgba(17,19,16,0.03)]"
    >
      <div className="mb-3 flex items-center gap-2.5">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-canvas">
          {card.icon}
        </div>
        <h3 className="text-sm font-semibold text-ink">{card.title}</h3>
      </div>
      <ul className="space-y-2">
        {card.items.map((item, idx) => (
          <li
            key={idx}
            className="flex items-start gap-2 text-xs leading-relaxed text-ink-secondary"
          >
            <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-ink-muted" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <section className="space-y-3">
      <h2 className="text-[15px] font-semibold text-ink">
        {displayName} — {t.fieldGuidance}
      </h2>

      {/* Exact same 5-column grid (2 + 3) as Leaf Photograph and Confidence/Probabilities above */}
      <div className="grid items-stretch gap-3 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-2">{renderCard(symptomCard)}</div>
        <div className="grid min-w-0 gap-3 md:grid-cols-2 lg:col-span-3">
          {renderCard(actionCard)}
          {renderCard(preventionCard)}
        </div>
      </div>
    </section>
  );
}
