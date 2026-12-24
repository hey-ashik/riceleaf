"use client";

import { BookOpen, History, Leaf, RefreshCw, ScanLine, Wifi, WifiOff } from "lucide-react";
import { UI_TEXT, type Lang } from "@/data/translations";
import type { HealthResponse } from "./types";

export type NavTab = "diagnose" | "history" | "guide";

interface BrandHeaderProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  historyCount: number;
  health: HealthResponse | null;
  checking: boolean;
  onRefresh: () => void;
  lang: Lang;
  onToggleLang: () => void;
}

export function BrandHeader({
  activeTab,
  onTabChange,
  historyCount,
  health,
  checking,
  onRefresh,
  lang,
  onToggleLang,
}: BrandHeaderProps) {
  const t = UI_TEXT[lang];

  let statusColor = "text-ink-muted";
  let statusDot = "bg-amber-500";
  let statusTitle = "Checking API status…";
  let statusLabel: string = t.statusChecking;
  let isOnline = false;

  if (!checking && !health) {
    statusColor = "text-[#824334]";
    statusDot = "bg-[#824334]";
    statusTitle = "Backend API offline — click to retry";
    statusLabel = t.statusOffline;
  } else if (
    !checking &&
    health &&
    !health.model_loaded &&
    (health.status === "model_error" || health.model_exists)
  ) {
    statusColor = "text-[#824334]";
    statusDot = "bg-[#824334]";
    statusTitle = health.load_error || "Model file found, but failed to load";
    statusLabel = t.statusError;
  } else if (!checking && health && !health.model_loaded) {
    statusColor = "text-[#a66706]";
    statusDot = "bg-[#a66706]";
    statusTitle = health.load_error || "Place rice_model.keras in backend/";
    statusLabel = t.statusMissing;
  } else if (!checking && health?.model_loaded) {
    statusColor = "text-brand";
    statusDot = "bg-brand";
    statusTitle = "Model loaded and ready for predictions";
    statusLabel = t.statusReady;
    isOnline = true;
  }

  const navItems: {
    id: NavTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: "diagnose", label: t.navDiagnose, icon: <ScanLine className="h-3.5 w-3.5 shrink-0" /> },
    {
      id: "history",
      label: t.navHistory,
      icon: <History className="h-3.5 w-3.5 shrink-0" />,
      badge: historyCount > 0 ? historyCount : undefined,
    },
    { id: "guide", label: t.navGuide, icon: <BookOpen className="h-3.5 w-3.5 shrink-0" /> },
  ];

  const isEnglish = lang === "en";

  return (
    <>
      <header className="sticky top-0 z-20 bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 pt-3.5 pb-2 sm:px-6 sm:pt-4">
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            {/* Left brand mark */}
            <button
              type="button"
              onClick={() => onTabChange("diagnose")}
              className="flex shrink-0 items-center gap-2.5 text-left"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink text-white">
                <Leaf className="h-4 w-4" strokeWidth={1.85} />
              </div>
              <div className="leading-tight">
                <p className="text-[15px] font-semibold tracking-tight text-ink">
                  RiceLeaf
                </p>
                <p className="hidden text-[11px] text-ink-muted sm:block">
                  {t.brandSub}
                </p>
              </div>
            </button>

            {/* Center floating pill navigation (desktop/tablet) */}
            <nav
              aria-label="Primary"
              className="hidden items-center gap-1 rounded-full border border-border-strong/70 bg-surface p-1.5 shadow-[0_1px_2px_rgba(17,19,16,0.04)] md:flex"
            >
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTabChange(item.id)}
                    className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-medium transition ${
                      active
                        ? "bg-ink text-white shadow-sm"
                        : "text-ink-secondary hover:bg-canvas hover:text-ink"
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                    {typeof item.badge === "number" && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-surface-subtle text-ink-secondary"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Right: iPhone-style EN/BN switch + API status pill */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                role="switch"
                aria-checked={isEnglish}
                aria-label="Toggle language between English and Bangla"
                onClick={onToggleLang}
                title={isEnglish ? "Switch to Bangla (BN)" : "Switch to English (EN)"}
                className="relative grid h-9 w-[76px] shrink-0 grid-cols-2 items-center rounded-full border border-border-strong/70 bg-surface p-1 shadow-[0_1px_2px_rgba(17,19,16,0.04)] transition"
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[33px] rounded-full transition-transform duration-200 ease-out ${
                    isEnglish
                      ? "translate-x-0 bg-ink"
                      : "translate-x-[33px] bg-brand"
                  }`}
                />
                <span
                  className={`relative z-10 text-center font-mono text-[10px] font-semibold leading-none transition-colors ${
                    isEnglish ? "text-white" : "text-ink-muted"
                  }`}
                >
                  EN
                </span>
                <span
                  className={`relative z-10 text-center font-mono text-[10px] font-semibold leading-none transition-colors ${
                    !isEnglish ? "text-white" : "text-ink-muted"
                  }`}
                >
                  BN
                </span>
              </button>

              <button
                type="button"
                onClick={onRefresh}
                title={statusTitle}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-strong/70 bg-surface px-2.5 text-xs font-medium shadow-[0_1px_2px_rgba(17,19,16,0.04)] transition hover:border-border-strong sm:px-3.5"
              >
                {isOnline ? (
                  <Wifi className={`h-3.5 w-3.5 ${statusColor}`} />
                ) : checking ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin text-ink-muted" />
                ) : (
                  <WifiOff className={`h-3.5 w-3.5 ${statusColor}`} />
                )}
                <span className="hidden text-ink-secondary sm:inline">{statusLabel}</span>
                <span className={`h-2 w-2 rounded-full ${statusDot}`} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Fixed floating bottom navigation bar for mobile phones */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-4 bottom-4 z-30 mx-auto max-w-sm rounded-full border border-border-strong bg-surface/95 p-1.5 shadow-[0_8px_28px_rgba(17,19,16,0.14)] backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-3 gap-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 py-2.5 text-xs font-medium transition ${
                  active
                    ? "bg-ink text-white shadow-sm"
                    : "text-ink-secondary active:bg-canvas"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {typeof item.badge === "number" && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-surface-subtle text-ink-secondary"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
