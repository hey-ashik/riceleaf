"use client";

import { CheckCircle2, ShieldCheck, Stethoscope } from "lucide-react";
import { type Lang } from "@/data/translations";
import { getClassTheme } from "./types";

const GUIDE_DATA = {
  en: [
    {
      name: "Healthy Leaf",
      severity: "none",
      risk: "No Disease",
      symptoms: "Uniform green blade with smooth, intact edges.",
      action: "Maintain balanced fertilizer and steady water level.",
      prevention: "Use certified seeds and inspect fields weekly.",
    },
    {
      name: "Bacterial Leaf Blight",
      severity: "high",
      risk: "High Risk",
      symptoms: "Yellow to dry straw streaks along leaf tips and edges.",
      action: "Drain standing water and consult local extension staff.",
      prevention: "Plant resistant varieties and split nitrogen doses.",
    },
    {
      name: "Brown Spot",
      severity: "medium",
      risk: "Moderate Risk",
      symptoms: "Small dark brown oval spots with yellow halos.",
      action: "Balance potassium/phosphorus and steady irrigation.",
      prevention: "Use treated seeds and proper plant spacing.",
    },
    {
      name: "Tungro Virus",
      severity: "critical",
      risk: "Critical Risk",
      symptoms: "Golden-yellow discoloration from tips and stunted growth.",
      action: "Remove infected hills early and control vectors.",
      prevention: "Plant resistant varieties and clear weed hosts.",
    },
  ],
  bn: [
    {
      name: "সুস্থ পাতা",
      severity: "none",
      risk: "রোগ নেই",
      symptoms: "সমতল সবুজ পাতা, কোনো দাগ বা শুকনো কিনারা নেই।",
      action: "সুষম সার ও সঠিক পানির স্তর বজায় রাখুন।",
      prevention: "উন্নত বীজ ব্যবহার করুন ও নিয়মিত জমি পর্যবেক্ষণ করুন।",
    },
    {
      name: "ব্যাকটেরিয়াল ব্লাইট",
      severity: "high",
      risk: "উচ্চ ঝুঁকি",
      symptoms: "পাতার ডগা ও কিনারা বরাবর হলুদ থেকে শুকনো খড়ের মতো দাগ।",
      action: "জমে থাকা পানি নিষ্কাশন করুন ও কৃষি কর্মকর্তার পরামর্শ নিন।",
      prevention: "রোগ প্রতিরোধী জাত চাষ করুন ও কিস্তিতে ইউরিয়া দিন।",
    },
    {
      name: "বাদামি দাগ",
      severity: "medium",
      risk: "মাঝারি ঝুঁকি",
      symptoms: "পাতায় ছোট গাঢ় বাদামি ডিম্বাকার দাগ ও হলুদ বলয়।",
      action: "পটাশ ও ফসফরাস সারের ভারসাম্য রাখুন ও নিয়মিত সেচ দিন।",
      prevention: "শোধিত বীজ ব্যবহার করুন ও সঠিক দূরত্বে চারা রোপণ করুন।",
    },
    {
      name: "টুংরো ভাইরাস",
      severity: "critical",
      risk: "গুরুতর ঝুঁকি",
      symptoms: "ডগা থেকে সোনালি-হলুদ বর্ণ ও গাছের বৃদ্ধি কমে যাওয়া।",
      action: "আক্রান্ত গাছ তুলে নষ্ট করুন ও বাহক পোকা দমন করুন।",
      prevention: "প্রতিরোধী জাত চাষ করুন ও জমির আগাছা পরিষ্কার রাখুন।",
    },
  ],
};

interface DiseaseGuideProps {
  lang?: Lang;
}

export function DiseaseGuide({ lang = "en" }: DiseaseGuideProps) {
  const items = GUIDE_DATA[lang];
  const labels =
    lang === "bn"
      ? { symptoms: "লক্ষণ", action: "করণীয়", prevention: "প্রতিরোধ" }
      : { symptoms: "Symptoms", action: "Action", prevention: "Prevention" };

  return (
    <section className="grid gap-4 md:grid-cols-2">
      {items.map((item) => {
        const theme = getClassTheme(item.severity);
        return (
          <article
            key={item.name}
            className="rounded-2xl border border-border-strong bg-surface p-5 shadow-[0_1px_2px_rgba(17,19,16,0.03)]"
          >
            <div className="mb-3.5 flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold tracking-tight text-ink">
                {item.name}
              </h2>
              <span
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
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
                {item.risk}
              </span>
            </div>

            <div className="space-y-2.5 border-t border-border-subtle pt-3.5 text-xs leading-relaxed text-ink-secondary">
              <div className="flex items-start gap-2.5">
                <Stethoscope className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" />
                <span>
                  <strong className="font-semibold text-ink">
                    {labels.symptoms}:
                  </strong>{" "}
                  {item.symptoms}
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" />
                <span>
                  <strong className="font-semibold text-ink">
                    {labels.action}:
                  </strong>{" "}
                  {item.action}
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" />
                <span>
                  <strong className="font-semibold text-ink">
                    {labels.prevention}:
                  </strong>{" "}
                  {item.prevention}
                </span>
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}
