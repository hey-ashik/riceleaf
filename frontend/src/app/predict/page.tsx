"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Clock,
  Database,
  Gauge,
  Images,
  Loader2,
  RotateCcw,
  ScanLine,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { AppFooter } from "@/components/AppFooter";
import { BrandHeader, type NavTab } from "@/components/BrandHeader";
import { DiseaseGuide } from "@/components/DiseaseGuide";
import { HistoryPanel } from "@/components/HistoryPanel";
import { ImageUploader } from "@/components/ImageUploader";
import { GuidanceSection, ResultPanel } from "@/components/ResultPanel";
import { SamplePickerModal } from "@/components/SamplePickerModal";
import { UI_TEXT, type Lang } from "@/data/translations";
import {
  API_BASE_URL,
  createThumbnail,
  type HealthResponse,
  type PredictionResult,
  type ScanHistoryItem,
} from "@/components/types";

const HISTORY_STORAGE_KEY = "riceleaf_scan_history_v1";
const MAX_HISTORY_ITEMS = 12;

export default function PredictPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>("diagnose");
  const [lang, setLang] = useState<Lang>("en");
  const t = UI_TEXT[lang];

  // Sync initial tab from URL path (/history, /guide, /predict, /)
  useEffect(() => {
    const path = window.location.pathname.toLowerCase();
    let initial: NavTab | null = null;
    if (path === "/history") initial = "history";
    else if (path === "/guide") initial = "guide";
    if (initial) {
      Promise.resolve().then(() => setActiveTab(initial));
    }
  }, []);

  const handleTabChange = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    const target = tab === "diagnose" ? "/predict" : `/${tab}`;
    if (typeof window !== "undefined" && window.location.pathname !== target) {
      window.history.replaceState(null, "", target);
    }
  }, []);

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(true);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  // Load saved local history once on mount (deferred for React 19 lint rule)
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setHistory(parsed);
        }
      } catch {
        // Ignore corrupt localStorage entries
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const saveHistory = useCallback((next: ScanHistoryItem[]) => {
    setHistory(next);
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage full — keep in memory only
    }
  }, []);

  const checkHealth = useCallback(async () => {
    setCheckingHealth(true);
    try {
      const res = await fetch(`${API_BASE_URL}/health`, {
        method: "GET",
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: HealthResponse = await res.json();
      setHealth(data);
    } catch {
      setHealth(null);
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/health`, { method: "GET", cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<HealthResponse>;
      })
      .then((data) => {
        if (active) setHealth(data);
      })
      .catch(() => {
        if (active) setHealth(null);
      })
      .finally(() => {
        if (active) setCheckingHealth(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleSelectFile = (nextFile: File) => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    const url = URL.createObjectURL(nextFile);
    setFile(nextFile);
    setPreviewUrl(url);
    setDimensions(null);
    setResult(null);
    setError(null);
    setActiveHistoryId(null);
    setActiveTab("diagnose");

    const img = new Image();
    img.onload = () => setDimensions({ width: img.width, height: img.height });
    img.src = url;
  };

  const handleClear = () => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setFile(null);
    setPreviewUrl(null);
    setDimensions(null);
    setResult(null);
    setError(null);
    setActiveHistoryId(null);
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setAnalyzing(true);
    setError(null);
    setActiveHistoryId(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`${API_BASE_URL}/predict`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        let message = `Server returned HTTP ${res.status}.`;
        try {
          const payload = await res.json();
          if (payload?.detail) message = String(payload.detail);
        } catch {
          // Keep default error message
        }
        throw new Error(message);
      }

      const data: PredictionResult = await res.json();
      setResult(data);

      const thumbnail = await createThumbnail(file, 128);
      const entry: ScanHistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        thumbnail,
        result: data,
      };
      const updated = [entry, ...history].slice(0, MAX_HISTORY_ITEMS);
      saveHistory(updated);
      setActiveHistoryId(entry.id);

      if (!health?.model_loaded) {
        checkHealth();
      }
    } catch (err) {
      if (err instanceof TypeError) {
        setError(
          `Cannot reach the backend API at ${API_BASE_URL}. Make sure the FastAPI server is running (or verify NEXT_PUBLIC_API_URL in production).`
        );
      } else {
        setError(err instanceof Error ? err.message : "Prediction failed.");
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSelectHistory = (item: ScanHistoryItem) => {
    setResult(item.result);
    setError(null);
    setActiveHistoryId(item.id);
    setActiveTab("diagnose");
    if (item.thumbnail) {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
      setFile(null);
      setPreviewUrl(item.thumbnail);
      setDimensions(item.result.meta.original_size);
    }
  };

  const handleRemoveHistory = (id: string) => {
    const updated = history.filter((item) => item.id !== id);
    saveHistory(updated);
    if (activeHistoryId === id) {
      setActiveHistoryId(null);
    }
  };

  const handleClearAllHistory = () => {
    saveHistory([]);
    setActiveHistoryId(null);
  };

  const pageTitles: Record<NavTab, string> = {
    diagnose: t.titleDiagnose,
    history: t.titleHistory,
    guide: t.titleGuide,
  };

  const kpiCards = [
    {
      label: t.kpiDiagnosis,
      value: result ? result.details.short_name : "—",
      sub: result ? result.details.severity_label : t.kpiNoScan,
      icon: <Sparkles className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />,
      onClick: () => setActiveTab("diagnose"),
    },
    {
      label: t.kpiConfidence,
      value: result ? `${result.confidence.toFixed(1)}%` : "—",
      sub: result ? t.kpiTopScore : t.kpiAwaiting,
      icon: <Gauge className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />,
      onClick: () => setActiveTab("diagnose"),
    },
    {
      label: t.kpiTotalScans,
      value: `${history.length}`,
      sub: t.kpiSavedLocally,
      icon: <Database className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />,
      onClick: () => setActiveTab("history"),
    },
    {
      label: t.kpiValAccuracy,
      value:
        typeof health?.val_accuracy === "number"
          ? `${(health.val_accuracy * 100).toFixed(1)}%`
          : "—",
      sub: health?.architecture || "EfficientNetV2B0",
      icon: <Activity className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />,
      onClick: () => setActiveTab("guide"),
    },
    {
      label: t.kpiInference,
      value: result ? `${result.meta.inference_ms} ms` : "—",
      sub: health?.img_size ? `${health.img_size}×${health.img_size} ${t.kpiInput}` : `224×224 ${t.kpiInput}`,
      icon: <Clock className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />,
      onClick: () => setActiveTab("diagnose"),
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <BrandHeader
        activeTab={activeTab}
        onTabChange={handleTabChange}
        historyCount={history.length}
        health={health}
        checking={checkingHealth}
        onRefresh={checkHealth}
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === "en" ? "bn" : "en"))}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 overflow-x-hidden px-4 pt-3 pb-6 sm:px-6 sm:pt-4 sm:pb-10">
        {/* Title + clean pill action row */}
        <div className="space-y-3.5">
          <h1 className="text-[28px] font-semibold tracking-tight text-ink sm:text-[32px]">
            {pageTitles[activeTab]}
          </h1>

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            {/* Slim contextual pill info */}
            <div className="inline-flex w-fit items-center gap-1 rounded-full bg-surface-subtle p-1 text-xs font-medium text-ink-secondary">
              <span className="rounded-full bg-surface px-3 py-1 text-ink shadow-[0_1px_2px_rgba(17,19,16,0.05)]">
                {t.pillDataset}
              </span>
              <span className="px-2.5 py-1 text-ink-muted">{t.pillClasses}</span>
              <span className="hidden px-2.5 py-1 text-ink-muted sm:inline">
                {health?.img_size ? `${health.img_size}×${health.img_size}px` : "224×224px"}
              </span>
            </div>

            {/* Clean action pills with leading icons */}
            <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("diagnose");
                  setTimeout(() => fileInputRef.current?.click(), 0);
                }}
                disabled={analyzing}
                className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-3 text-xs font-medium text-white shadow-sm transition hover:bg-ink/90 disabled:opacity-50 sm:gap-2 sm:px-4"
              >
                <UploadCloud className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">{t.btnUploadShort}</span>
                <span className="hidden sm:inline">{t.btnUpload}</span>
              </button>

              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                disabled={analyzing}
                className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-border-strong bg-surface px-3 text-xs font-medium text-ink shadow-[0_1px_2px_rgba(17,19,16,0.03)] transition hover:border-ink/40 hover:bg-canvas disabled:opacity-50 sm:gap-2 sm:px-4"
              >
                <Images className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">{t.btnChooseShort}</span>
                <span className="hidden sm:inline">{t.btnChoose}</span>
              </button>

              <button
                type="button"
                onClick={handleAnalyze}
                disabled={!file || analyzing}
                className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-brand px-3 text-xs font-medium text-white shadow-sm transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-border-strong disabled:text-ink-muted sm:gap-2 sm:px-4"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                    <span>{t.btnScanning}</span>
                  </>
                ) : (
                  <>
                    <ScanLine className="h-3.5 w-3.5 shrink-0" />
                    <span className="sm:hidden">{t.btnAnalyzeShort}</span>
                    <span className="hidden sm:inline">{t.btnAnalyze}</span>
                  </>
                )}
              </button>

              {(previewUrl || result || error) && (
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={analyzing}
                  className="col-span-3 inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-border-subtle bg-surface px-4 text-xs font-medium text-ink-secondary shadow-[0_1px_2px_rgba(17,19,16,0.03)] transition hover:border-border-strong hover:text-ink disabled:opacity-50 sm:col-span-1 sm:h-10"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.btnClear}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 5-card minimalist KPI strip */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {kpiCards.map((card, idx) => (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className={`group flex flex-col justify-between rounded-2xl border border-border-strong bg-surface p-4 text-left shadow-[0_1px_2px_rgba(17,19,16,0.03)] transition hover:border-ink/40 ${
                idx === kpiCards.length - 1 ? "col-span-2 sm:col-span-1" : ""
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                {card.icon}
                <span>{card.label}</span>
              </div>
              <p className="mt-2.5 truncate font-sans text-xl font-semibold tracking-tight text-ink sm:text-[22px]">
                {card.value}
              </p>
              <div className="mt-2 flex items-center justify-between text-[11px] text-ink-muted">
                <span className="truncate">{card.sub}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-60 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink group-hover:opacity-100" />
              </div>
            </button>
          ))}
        </section>

        {/* Tab content */}
        {activeTab === "diagnose" && (
          <div className="space-y-5">
            {/* Main 2-column bento aligned to the exact same 5-column grid as the KPI row */}
            <div className="grid items-stretch gap-3 lg:grid-cols-5">
              <div className="min-w-0 lg:col-span-2">
                <ImageUploader
                  file={file}
                  previewUrl={previewUrl}
                  dimensions={dimensions}
                  analyzing={analyzing}
                  onSelectFile={handleSelectFile}
                  onClear={handleClear}
                  inputRef={fileInputRef}
                  lang={lang}
                />
              </div>

              <div className="min-w-0 lg:col-span-3">
                <ResultPanel
                  result={result}
                  analyzing={analyzing}
                  error={error}
                  onRetryHealth={checkHealth}
                  lang={lang}
                />
              </div>
            </div>

            {/* Clean 3-column Symptoms / Action Plan / Prevention guidance */}
            <GuidanceSection result={result} lang={lang} />

            {/* Compact Recent Scans row */}
            <HistoryPanel
              items={history}
              activeId={activeHistoryId}
              onSelect={handleSelectHistory}
              onRemove={handleRemoveHistory}
              onClearAll={handleClearAllHistory}
              compact
              onViewAll={() => setActiveTab("history")}
              lang={lang}
            />
          </div>
        )}

        {activeTab === "history" && (
          <HistoryPanel
            items={history}
            activeId={activeHistoryId}
            onSelect={handleSelectHistory}
            onRemove={handleRemoveHistory}
            onClearAll={handleClearAllHistory}
            lang={lang}
          />
        )}

        {activeTab === "guide" && <DiseaseGuide lang={lang} />}
      </main>

      <SamplePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={handleSelectFile}
        lang={lang}
      />

      <AppFooter lang={lang} imgSize={health?.img_size ?? 224} />
    </div>
  );
}
