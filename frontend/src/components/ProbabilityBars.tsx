"use client";

import { CLASS_LABEL_BN, type Lang } from "@/data/translations";
import { getClassTheme, type ClassScore } from "./types";

interface ProbabilityBarsProps {
  scores: ClassScore[] | null;
  lang?: Lang;
}

const DEFAULT_CLASSES = [
  { label: "Healthy Leaf", short: "Healthy" },
  { label: "Bacterial Leaf Blight", short: "BLB" },
  { label: "Brown Spot", short: "Brown Spot" },
  { label: "Tungro Virus", short: "Tungro" },
];

function shortLabel(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("healthy")) return "Healthy";
  if (lower.includes("blight")) return "BLB";
  if (lower.includes("brown")) return "Brown Spot";
  if (lower.includes("tungro")) return "Tungro";
  return name;
}

export function ProbabilityBars({ scores, lang = "en" }: ProbabilityBarsProps) {
  const items = scores
    ? DEFAULT_CLASSES.map((def) => {
        const match = scores.find((s) => s.label === def.label);
        return {
          label: def.label,
          short: shortLabel(def.label),
          probability: match ? match.probability : 0,
        };
      })
    : DEFAULT_CLASSES.map((def) => ({
        label: def.label,
        short: def.short,
        probability: 0,
      }));

  const maxProb = Math.max(...items.map((i) => i.probability), 0);

  return (
    <div className="flex w-full flex-col">
      <div className="relative grid h-[146px] grid-cols-4 items-end gap-2.5 border-b border-dashed border-border-strong px-1 pb-0 sm:gap-4 sm:px-2">
        {/* Subtle horizontal reference lines */}
        <div className="pointer-events-none absolute inset-x-0 top-0 bottom-0 flex flex-col justify-between">
          <div className="border-t border-border-subtle/70" />
          <div className="border-t border-border-subtle/70" />
          <div className="border-t border-border-subtle/70" />
          <div />
        </div>

        {items.map((item) => {
          const isWinner = maxProb > 0 && item.probability === maxProb;
          const theme = getClassTheme(item.label);
          const heightPct = scores
            ? Math.max(item.probability, item.probability > 0 ? 4 : 0)
            : 0;

          return (
            <div
              key={item.label}
              className="relative z-10 flex h-full flex-col items-center justify-end"
            >
              <span
                className={`mb-1.5 font-mono text-[11px] ${
                  isWinner ? "font-semibold text-ink" : "text-ink-muted"
                }`}
              >
                {scores ? `${item.probability.toFixed(0)}%` : "0%"}
              </span>

              <div className="relative flex h-[116px] w-full max-w-[50px] items-end overflow-hidden rounded-t-lg bg-canvas">
                <div
                  className="w-full rounded-t-lg transition-all duration-500 ease-out"
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor: isWinner ? theme.dot : "#c9c7be",
                  }}
                />
                {isWinner && heightPct > 16 && (
                  <span
                    className="absolute left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-white"
                    style={{ bottom: `calc(${heightPct}% - 10px)` }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Category labels tightly aligned under each bar */}
      <div className="mt-2.5 grid grid-cols-4 gap-2.5 px-1 sm:gap-4 sm:px-2">
        {items.map((item) => {
          const isWinner = maxProb > 0 && item.probability === maxProb;
          return (
            <span
              key={item.label}
              className={`text-center text-[11px] leading-tight whitespace-nowrap ${
                isWinner ? "font-semibold text-ink" : "text-ink-muted"
              }`}
              title={item.label}
            >
              {lang === "bn" ? CLASS_LABEL_BN[item.label] || item.short : item.short}
            </span>
          );
        })}
      </div>
    </div>
  );
}
