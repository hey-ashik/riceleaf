export type SeverityLevel = "none" | "medium" | "high" | "critical";

export interface ClassScore {
  label: string;
  probability: number;
  severity: SeverityLevel;
}

export interface DiseaseDetails {
  short_name: string;
  severity: SeverityLevel;
  severity_label: string;
  severity_level: number;
  pathogen: string;
  summary: string;
  symptoms: string[];
  actions: string[];
  prevention: string[];
}

export interface PredictionMeta {
  filename: string;
  original_size: { width: number; height: number };
  model_input_size: number;
  inference_ms: number;
  architecture: string;
  val_accuracy?: number | null;
}

export interface PredictionResult {
  is_leaf?: boolean;
  leaf_ratio?: number;
  prediction: string;
  confidence: number;
  low_confidence: boolean;
  scores: ClassScore[];
  details: DiseaseDetails;
  meta: PredictionMeta;
}

export interface HealthResponse {
  status: "ok" | "model_missing" | "model_error";
  model_loaded: boolean;
  model_exists?: boolean;
  load_error?: string | null;
  model_name?: string;
  architecture?: string;
  img_size?: number;
  classes?: string[];
  val_accuracy?: number | null;
  macro_f1?: number | null;
  macro_auc?: number | null;
  total_images?: number | null;
  trained_at?: string | null;
}

export interface ScanHistoryItem {
  id: string;
  timestamp: string;
  thumbnail: string;
  result: PredictionResult;
}

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export function getClassTheme(labelOrSeverity: string) {
  const key = labelOrSeverity.toLowerCase();
  if (key.includes("healthy") || key === "none") {
    return {
      color: "var(--healthy)",
      bg: "var(--healthy-bg)",
      border: "var(--healthy-border)",
      dot: "#1d5c3f",
    };
  }
  if (key.includes("tungro") || key === "critical") {
    return {
      color: "var(--tungro)",
      bg: "var(--tungro-bg)",
      border: "var(--tungro-border)",
      dot: "#9f6205",
    };
  }
  if (key.includes("blight") || key === "high") {
    return {
      color: "var(--blb)",
      bg: "var(--blb-bg)",
      border: "var(--blb-border)",
      dot: "#80493b",
    };
  }
  return {
    color: "var(--brown-spot)",
    bg: "var(--brown-spot-bg)",
    border: "var(--brown-spot-border)",
    dot: "#9a4d18",
  };
}

export const REFERENCE_CLASSES = [
  {
    name: "Healthy Leaf",
    cause: "Normal Oryza sativa foliage",
    risk: "Healthy",
    severity: "none" as SeverityLevel,
  },
  {
    name: "Bacterial Leaf Blight",
    cause: "Xanthomonas oryzae bacterium",
    risk: "High risk",
    severity: "high" as SeverityLevel,
  },
  {
    name: "Brown Spot",
    cause: "Bipolaris oryzae fungus",
    risk: "Moderate",
    severity: "medium" as SeverityLevel,
  },
  {
    name: "Tungro Virus",
    cause: "RTBV + RTSV via leafhoppers",
    risk: "Critical",
    severity: "critical" as SeverityLevel,
  },
];

/** Compress an uploaded image to a tiny JPEG data URL so localStorage stays lightweight. */
export function createThumbnail(file: File, maxSize = 128): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve("");
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = () => resolve("");
      img.src = typeof reader.result === "string" ? reader.result : "";
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

export function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
