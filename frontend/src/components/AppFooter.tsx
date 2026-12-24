"use client";

import { Leaf, Users } from "lucide-react";
import { type Lang } from "@/data/translations";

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
  const isBn = lang === "bn";

  return (
    <footer className="mt-auto pb-24 md:pb-8">
      <div className="mx-auto w-full max-w-6xl px-4 pt-2 sm:px-6">
        <div className="flex flex-col justify-between gap-5 rounded-xl border border-border-strong bg-surface p-5 shadow-[0_1px_2px_rgba(17,19,16,0.03)] md:flex-row md:items-center">
          {/* Left brand block */}
          <div className="space-y-1">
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

          {/* Right contributors: no inner boxes, just Name + ID separated by vertical lines */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
              <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{isBn ? "নির্মাতা ও অবদানকারী" : "Contributors · Developed by"}</span>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-0">
              {CONTRIBUTORS.map((person, idx) => (
                <div
                  key={person.id}
                  className={`flex flex-col ${
                    idx > 0 ? "sm:border-l sm:border-border-strong sm:pl-5" : ""
                  } ${idx < CONTRIBUTORS.length - 1 ? "sm:pr-5" : ""}`}
                >
                  <span className="whitespace-nowrap text-xs font-semibold text-ink">
                    {person.name}
                  </span>
                  <span className="whitespace-nowrap font-mono text-[10px] text-ink-muted">
                    {person.id}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
