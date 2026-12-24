"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, UploadCloud } from "lucide-react";
import { UI_TEXT, type Lang } from "@/data/translations";

interface ImageUploaderProps {
  file: File | null;
  previewUrl: string | null;
  dimensions: { width: number; height: number } | null;
  analyzing: boolean;
  onSelectFile: (file: File) => void;
  onClear: () => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  lang?: Lang;
}

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/bmp"];

export function ImageUploader({
  file,
  previewUrl,
  dimensions,
  analyzing,
  onSelectFile,
  onClear,
  inputRef: externalRef,
  lang = "en",
}: ImageUploaderProps) {
  const t = UI_TEXT[lang];
  const internalRef = useRef<HTMLInputElement | null>(null);
  const inputRef = externalRef ?? internalRef;
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const validateAndPass = (candidate: File | undefined) => {
    if (!candidate) return;
    setLocalError(null);
    if (
      !ACCEPTED_TYPES.includes(candidate.type) &&
      !/\.(jpe?g|png|webp|bmp)$/i.test(candidate.name)
    ) {
      setLocalError("Please choose a JPG, PNG, WEBP, or BMP image.");
      return;
    }
    if (candidate.size > 15 * 1024 * 1024) {
      setLocalError("Image must be smaller than 15 MB.");
      return;
    }
    onSelectFile(candidate);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    validateAndPass(e.dataTransfer.files?.[0]);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <section className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border-strong bg-surface p-4 shadow-[0_1px_2px_rgba(17,19,16,0.03)] sm:p-5">
      <div className="mb-3.5 flex h-7 items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ImagePlus className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
          <h2 className="text-sm font-semibold text-ink">{t.uploaderTitle}</h2>
        </div>

        {previewUrl && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={analyzing}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-border-subtle bg-canvas px-2.5 text-xs font-medium text-ink transition hover:border-border-strong disabled:opacity-50"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              {file ? t.btnReplace : t.btnNew}
            </button>
            <button
              type="button"
              onClick={onClear}
              disabled={analyzing}
              title="Clear image"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-ink-muted transition hover:border-[#e5c3b9] hover:bg-[#f8ebe7] hover:text-[#824334] disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/bmp"
        className="hidden"
        onChange={(e) => {
          validateAndPass(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {!previewUrl ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`flex min-h-[200px] flex-1 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-6 py-6 text-center transition ${
            dragging
              ? "border-brand bg-brand-soft"
              : "border-border-strong bg-canvas/70 hover:border-ink/40 hover:bg-canvas"
          }`}
        >
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink">
            <UploadCloud className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <p className="text-sm font-medium text-ink">{t.dropTitle}</p>
          <p className="mt-1 text-xs text-ink-muted">{t.dropSub}</p>
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-2.5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`relative h-[205px] w-full overflow-hidden rounded-lg border bg-canvas sm:h-[220px] ${
              dragging ? "border-brand ring-2 ring-brand/20" : "border-border-subtle"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt={file?.name || "Uploaded rice leaf"}
              className="h-full w-full object-cover"
            />
            {analyzing && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-ink/45 backdrop-blur-[2px]">
                <Loader2 className="h-6 w-6 animate-spin text-white" />
                <span className="mt-2 text-xs font-medium text-white">
                  {t.analyzing}
                </span>
              </div>
            )}
          </div>

          <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-border-subtle bg-canvas px-3 py-2 text-xs">
            <p className="min-w-0 flex-1 truncate font-medium text-ink">
              {file ? file.name : t.savedPreview}
            </p>
            <p className="shrink-0 whitespace-nowrap font-mono text-[11px] text-ink-muted">
              {file ? formatSize(file.size) : ""}
              {file && dimensions ? " · " : ""}
              {dimensions ? `${dimensions.width}×${dimensions.height}` : ""}
            </p>
          </div>
        </div>
      )}

      {localError && (
        <p className="mt-2.5 rounded-lg border border-[#e5c3b9] bg-[#f8ebe7] px-3 py-2 text-xs text-[#824334]">
          {localError}
        </p>
      )}
    </section>
  );
}
