"use client";

import { Leaf, Users } from "lucide-react";
import { UI_TEXT, type Lang } from "@/data/translations";

interface AppFooterProps {
  lang?: Lang;
  imgSize?: number;
}

const CONTRIBUTORS = [
  { name: "Ashikul Islam", id: "0242310005131126" },
  { name: "Al-Amin Islam", id: "0242310005131128" },
  { name: "Adnan Nur Junaid", id: "0242310005131152" },
];

export function AppFooter({ lang = "en" }: AppFooterProps) {
  const t = UI_TEXT[lang];
  const isBn = lang === "bn";

  return (
    <footer className="mt-auto pb-24 md:pb-8">
      <div className="mx-auto w-full max-w-6xl px-4 pt-2 sm:px-6">
        <div className="rounded-xl border border-border-strong bg-surface p-5 shadow-[0_1px_2px_rgba(17,19,16,0.03)]">
          <div className="grid gap-5 lg:grid-cols-5 lg:items-center">
            {/* Left brand block */}
            <div className="space-y-1.5 lg:col-span-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-white">
                  <Leaf className="h-4 w-4" strokeWidth={1.85} />
                </div>
                <span className="text-[15px] font-semibold tracking-tight text-ink">
                  RiceLeaf
                </span>
              </div>
              <p className="text-xs whitespace-nowrap text-ink-muted">
                {isBn
                  ? "ট্রান্সফার লার্নিং দ্বারা পরিচালিত।"
                  : "Powered by Transfer Learning."}
              </p>
            </div>

            {/* Right contributors grid (no initials icon, subtle see-through ash boxes) */}
            <div className="space-y-2 lg:col-span-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{isBn ? "নির্মাতা ও অবদানকারী" : "Contributors · Developed by"}</span>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                {CONTRIBUTORS.map((person) => (
                  <div
                    key={person.id}
                    className="rounded-lg border border-border-subtle bg-canvas/45 px-3 py-2 transition hover:border-border-strong hover:bg-canvas"
                  >
                    <p className="truncate text-xs font-semibold text-ink">
                      {person.name}
                    </p>
                    <p className="truncate font-mono text-[10px] text-ink-muted">
                      {person.id}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Clean bottom meta row */}
          <div className="mt-4 flex flex-col justify-between gap-2 border-t border-border-subtle pt-3.5 text-[11px] text-ink-muted sm:flex-row sm:items-center">
            <span className="font-mono">EfficientNetV2B0</span>

            <div className="flex items-center gap-2">
              <span className="font-semibold text-ink">RiceLeaf</span>
              <span className="h-3 w-px bg-border-strong" aria-hidden="true" />
              <span className="font-mono">{t.footerRight}</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
