"use client";

import { ArrowUpRight, History, Trash2, X } from "lucide-react";
import { CLASS_LABEL_BN, UI_TEXT, type Lang } from "@/data/translations";
import {
  formatRelativeTime,
  getClassTheme,
  type ScanHistoryItem,
} from "./types";

interface HistoryPanelProps {
  items: ScanHistoryItem[];
  activeId: string | null;
  onSelect: (item: ScanHistoryItem) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
  compact?: boolean;
  onViewAll?: () => void;
  lang?: Lang;
}

export function HistoryPanel({
  items,
  activeId,
  onSelect,
  onRemove,
  onClearAll,
  compact = false,
  onViewAll,
  lang = "en",
}: HistoryPanelProps) {
  const t = UI_TEXT[lang];
  const visibleItems = compact ? items.slice(0, 4) : items;

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-border-strong bg-surface p-4 shadow-[0_1px_2px_rgba(17,19,16,0.03)] sm:p-5">
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
          <h2 className="text-sm font-semibold text-ink">
            {compact ? t.recentScans : t.scanHistory}
          </h2>
          {items.length > 0 && (
            <span className="rounded-md bg-canvas px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-secondary">
              {items.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {compact && onViewAll && items.length > 4 && (
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary transition hover:text-ink"
            >
              {t.viewAll}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-canvas px-2.5 py-1 text-xs font-medium text-ink-muted transition hover:border-[#e5c3b9] hover:text-[#824334]"
            >
              <Trash2 className="h-3 w-3" />
              {t.clearAll}
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border-subtle bg-canvas/55 px-4 py-7 text-center text-xs text-ink-muted">
          {t.noScansYet}
        </div>
      ) : (
        <div
          className={
            compact
              ? "grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
              : "grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          }
        >
          {visibleItems.map((item) => {
            const theme = getClassTheme(item.result.details.severity);
            const active = item.id === activeId;
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(item)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(item);
                  }
                }}
                className={`group flex cursor-pointer items-center gap-3 rounded-lg border p-2.5 transition ${
                  active
                    ? "border-ink/25 bg-canvas"
                    : "border-border-subtle bg-canvas/45 hover:border-border-strong hover:bg-canvas"
                }`}
              >
                {item.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.thumbnail}
                    alt={item.result.prediction}
                    className="h-11 w-11 shrink-0 rounded-md border border-border-subtle object-cover"
                  />
                ) : (
                  <div className="h-11 w-11 shrink-0 rounded-md border border-border-subtle bg-surface-subtle" />
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-ink">
                      {lang === "bn"
                        ? CLASS_LABEL_BN[item.result.prediction] || item.result.details.short_name
                        : item.result.details.short_name}
                    </p>
                    <span
                      className="shrink-0 font-mono text-[11px] font-semibold"
                      style={{ color: theme.color }}
                    >
                      {item.result.confidence.toFixed(0)}%
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                    {item.result.meta.filename}
                  </p>
                  <p className="mt-0.5 text-[10px] text-ink-muted">
                    {formatRelativeTime(item.timestamp)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(item.id);
                  }}
                  title="Remove scan"
                  className="shrink-0 rounded-md p-1 text-ink-muted opacity-60 transition hover:bg-surface hover:text-[#824334] sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
