export type Lang = "en" | "bn";

export const UI_TEXT = {
  en: {
    brandSub: "EfficientNetV2B0",
    navDiagnose: "Diagnose",
    navHistory: "History",
    navGuide: "Guide",
    statusReady: "Ready",
    statusOffline: "Offline",
    statusError: "Model Error",
    statusMissing: "Missing",
    statusChecking: "Checking",

    titleDiagnose: "Diagnosis",
    titleHistory: "Scan History",
    titleGuide: "Disease Guide",
    pillDataset: "RiceLeafBD",
    pillClasses: "4 classes",

    btnUpload: "Upload Leaf",
    btnUploadShort: "Upload",
    btnChoose: "Choose Leaf",
    btnChooseShort: "Choose",
    btnAnalyze: "Analyze Leaf",
    btnAnalyzeShort: "Analyze",
    btnScanning: "Scanning…",
    btnClear: "Clear",
    btnReplace: "Replace",
    btnNew: "New",

    kpiDiagnosis: "Diagnosis",
    kpiConfidence: "Confidence",
    kpiTotalScans: "Total Scans",
    kpiValAccuracy: "Val Accuracy",
    kpiInference: "Inference",
    kpiNoScan: "No scan yet",
    kpiAwaiting: "Awaiting upload",
    kpiSavedLocally: "Saved locally",
    kpiTopScore: "Top class score",
    kpiInput: "input",

    uploaderTitle: "Leaf Photograph",
    dropTitle: "Drop a leaf photo",
    dropSub: "JPG, PNG, WEBP",
    savedPreview: "Saved scan preview",
    analyzing: "Analyzing…",

    confidenceTitle: "Confidence",
    probsTitle: "Class Probabilities",
    classesLabel: "4 classes",
    awaitingScan: "Awaiting scan",
    noLeafYet: "No leaf analyzed yet",
    lowConfidence: "Low confidence — retake closer",
    unableAnalyze: "Unable to analyze image",
    recheckApi: "Recheck API",

    fieldGuidance: "Field Guidance",
    symptoms: "Symptoms",
    actionPlan: "Action Plan",
    action: "Action",
    prevention: "Prevention",

    recentScans: "Recent Scans",
    scanHistory: "Scan History",
    viewAll: "View all",
    clearAll: "Clear all",
    noScansYet: "No scans yet.",

    chooseLeafTitle: "Choose Leaf",
    chooseLeafSub: "Pick a sample leaf",
    filterAll: "All",

    footerRight: "Transfer Learning",
  },
  bn: {
    brandSub: "EfficientNetV2B0",
    navDiagnose: "রোগ নির্ণয়",
    navHistory: "ইতিহাস",
    navGuide: "নির্দেশিকা",
    statusReady: "প্রস্তুত",
    statusOffline: "অফলাইন",
    statusError: "মডেল ত্রুটি",
    statusMissing: "মডেল নেই",
    statusChecking: "যাচাই হচ্ছে",

    titleDiagnose: "রোগ নির্ণয়",
    titleHistory: "স্ক্যান ইতিহাস",
    titleGuide: "রোগ নির্দেশিকা",
    pillDataset: "RiceLeafBD",
    pillClasses: "৪টি ধরন",

    btnUpload: "পাতা আপলোড",
    btnUploadShort: "আপলোড",
    btnChoose: "পাতা বাছুন",
    btnChooseShort: "বাছুন",
    btnAnalyze: "বিশ্লেষণ করুন",
    btnAnalyzeShort: "বিশ্লেষণ",
    btnScanning: "স্ক্যান হচ্ছে…",
    btnClear: "মুছুন",
    btnReplace: "পরিবর্তন",
    btnNew: "নতুন",

    kpiDiagnosis: "রোগ",
    kpiConfidence: "নিশ্চয়তা",
    kpiTotalScans: "মোট স্ক্যান",
    kpiValAccuracy: "নির্ভুলতা",
    kpiInference: "সময়",
    kpiNoScan: "এখনও স্ক্যান হয়নি",
    kpiAwaiting: "ছবির অপেক্ষায়",
    kpiSavedLocally: "সংরক্ষিত",
    kpiTopScore: "সর্বোচ্চ স্কোর",
    kpiInput: "ইনপুট",

    uploaderTitle: "পাতার ছবি",
    dropTitle: "পাতার ছবি দিন",
    dropSub: "JPG, PNG, WEBP",
    savedPreview: "সংরক্ষিত ছবি",
    analyzing: "বিশ্লেষণ হচ্ছে…",

    confidenceTitle: "নিশ্চয়তা",
    probsTitle: "সম্ভাবনার হার",
    classesLabel: "৪টি ধরন",
    awaitingScan: "স্ক্যানের অপেক্ষায়",
    noLeafYet: "কোনো পাতা বিশ্লেষণ হয়নি",
    lowConfidence: "নিশ্চয়তা কম — কাছে থেকে ছবি তুলুন",
    unableAnalyze: "ছবি বিশ্লেষণ করা যায়নি",
    recheckApi: "পুনরায় যাচাই",

    fieldGuidance: "মাঠ পর্যায়ের নির্দেশিকা",
    symptoms: "লক্ষণ",
    actionPlan: "করণীয়",
    action: "করণীয়",
    prevention: "প্রতিরোধ",

    recentScans: "সাম্প্রতিক স্ক্যান",
    scanHistory: "স্ক্যান ইতিহাস",
    viewAll: "সব দেখুন",
    clearAll: "সব মুছুন",
    noScansYet: "কোনো স্ক্যান নেই।",

    chooseLeafTitle: "পাতা বাছুন",
    chooseLeafSub: "নমুনা পাতা নির্বাচন করুন",
    filterAll: "সব",

    footerRight: "ট্রান্সফার লার্নিং",
  },
} as const;

export const CLASS_LABEL_BN: Record<string, string> = {
  "Healthy Leaf": "সুস্থ পাতা",
  "Bacterial Leaf Blight": "ব্যাকটেরিয়াল ব্লাইট",
  "Brown Spot": "বাদামি দাগ",
  "Tungro Virus": "টুংরো ভাইরাস",
  "Not a Rice Leaf": "ধানের পাতা নয়",
  Invalid: "অবৈধ ছবি",
  Healthy: "সুস্থ",
  BLB: "ব্লাইট",
  "Brown Spot Short": "বাদামি দাগ",
  Tungro: "টুংরো",
};

export const SEVERITY_LABEL_BN: Record<string, string> = {
  "No Disease Detected": "রোগ নেই",
  "High Risk": "উচ্চ ঝুঁকি",
  "Moderate Risk": "মাঝারি ঝুঁকি",
  "Critical Risk": "গুরুতর ঝুঁকি",
  "Not a Leaf": "ধানের পাতা নয়",
  "Review Recommended": "যাচাই প্রয়োজন",
};

export const GUIDANCE_EN: Record<
  string,
  { symptoms: string[]; actions: string[]; prevention: string[] }
> = {
  "Healthy Leaf": {
    symptoms: [
      "Uniform deep-to-bright green leaf blade",
      "Smooth, intact margins with no dry edges",
      "No brown lesions or yellow discoloration",
    ],
    actions: [
      "Apply balanced NPK fertilization",
      "Maintain steady paddy water depth",
      "Inspect nearby plots every week",
    ],
    prevention: [
      "Use certified, resistant rice varieties",
      "Keep field borders free of weeds",
      "Avoid excessive nitrogen fertilizer",
    ],
  },
  "Bacterial Leaf Blight": {
    symptoms: [
      "Yellow-straw streaks along leaf tips",
      "Wavy margins around dried leaf tissue",
      "Milky ooze visible in morning dew",
    ],
    actions: [
      "Drain standing water temporarily",
      "Avoid walking through wet plots",
      "Consult local extension officer",
    ],
    prevention: [
      "Plant BLB-resistant rice varieties",
      "Split nitrogen into smaller doses",
      "Clear stubble and weeds after harvest",
    ],
  },
  "Brown Spot": {
    symptoms: [
      "Small oval dark brown leaf spots",
      "Gray centers with dark brown rings",
      "Yellow halos around older lesions",
    ],
    actions: [
      "Balance potassium and phosphorus",
      "Keep steady, even field irrigation",
      "Apply fungicide if spots spread",
    ],
    prevention: [
      "Use clean, treated seeds to sow",
      "Add organic matter to the soil",
      "Space plants properly for airflow",
    ],
  },
  "Tungro Virus": {
    symptoms: [
      "Golden-yellow tips on young leaves",
      "Stunted height with fewer tillers",
      "Mottled leaves and delayed flowering",
    ],
    actions: [
      "Remove severely infected hills early",
      "Control green leafhopper vectors",
      "Alert neighboring farmers promptly",
    ],
    prevention: [
      "Plant Tungro-resistant varieties",
      "Monitor leafhoppers with light traps",
      "Clear volunteer rice and weeds",
    ],
  },
};

export const GUIDANCE_BN: Record<
  string,
  { symptoms: string[]; actions: string[]; prevention: string[] }
> = {
  "Healthy Leaf": {
    symptoms: [
      "সম্পূর্ণ সবুজ ও সতেজ পাতা",
      "মসৃণ কিনারা, কোনো শুকনো বা ঢেউখেলানো দাগ নেই",
      "বাদামি বা হলুদ-কমলা বিবর্ণতা নেই",
    ],
    actions: [
      "সুষম নাইট্রোজেন, ফসফরাস ও পটাশ সার ব্যবহার করুন",
      "জমিতে সঠিক পানির স্তর ও নিষ্কাশন বজায় রাখুন",
      "সপ্তাহে একবার জমি পর্যবেক্ষণ করুন",
    ],
    prevention: [
      "প্রত্যয়িত ও রোগ প্রতিরোধী জাতের বীজ ব্যবহার করুন",
      "জমির আল ও আশেপাশের আগাছা পরিষ্কার রাখুন",
      "অতিরিক্ত ইউরিয়া সার ব্যবহার এড়িয়ে চলুন",
    ],
  },
  "Bacterial Leaf Blight": {
    symptoms: [
      "পাতার ডগা বা কিনারা থেকে ফ্যাকাশে হলুদ-খড়ের মতো দাগ",
      "সুস্থ ও আক্রান্ত অংশের মাঝে ঢেউখেলানো সীমারেখা",
      "সকালে আর্দ্র অবস্থায় পাতায় সাদাটে আঠালো রস",
    ],
    actions: [
      "জমে থাকা পানি সাময়িকভাবে নিষ্কাশন করুন",
      "ভেজা আক্রান্ত জমিতে অপ্রয়োজনে হাঁটাচলা এড়িয়ে চলুন",
      "উপজেলা কৃষি কর্মকর্তার পরামর্শ অনুযায়ী ব্যবস্থা নিন",
    ],
    prevention: [
      "ব্লাইট প্রতিরোধী ধানের জাত চাষ করুন",
      "একবারে নয়, কিস্তিতে সুষম ইউরিয়া সার দিন",
      "ফসল কাটার পর নাড়া ও আগাছা সরিয়ে ফেলুন",
    ],
  },
  "Brown Spot": {
    symptoms: [
      "পাতায় ছোট গোলাকার বা ডিম্বাকার গাঢ় বাদামি দাগ",
      "পুরোনো দাগের মাঝে ধূসর কেন্দ্র ও গাঢ় বাদামি বলয়",
      "দাগের চারপাশে হলুদ আভা ও পাতা শুকিয়ে যাওয়া",
    ],
    actions: [
      "মাটিতে পটাশ ও ফসফরাস সারের ঘাটতি পূরণ করুন",
      "নিয়মিত ও সুষম সেচ নিশ্চিত করুন",
      "ব্যাপক সংক্রমণে অনুমোদিত ছত্রাকনাশক ব্যবহার করুন",
    ],
    prevention: [
      "বপনের আগে পরিষ্কার ও শোধিত বীজ ব্যবহার করুন",
      "জমিতে জৈব সার ও সুষম এনপিকে সার প্রয়োগ করুন",
      "বাতাস চলাচলের জন্য সঠিক দূরত্বে চারা রোপণ করুন",
    ],
  },
  "Tungro Virus": {
    symptoms: [
      "পাতার ডগা থেকে উজ্জ্বল হলুদ বা সোনালি-কমলা রঙ",
      "গাছের বৃদ্ধি কমে যাওয়া ও কুশির সংখ্যা কম",
      "কচি পাতা হালকা মোচড়ানো ও দেরিতে ফুল আসা",
    ],
    actions: [
      "তীব্র আক্রান্ত গাছ দ্রুত তুলে নষ্ট করে ফেলুন",
      "সবুজ পাতাফড়িং বাহক পোকা দ্রুত দমন করুন",
      "ছড়িয়ে পড়া রোধে আশেপাশের কৃষকদের জানান",
    ],
    prevention: [
      "টুংরো প্রতিরোধী জাত চাষ করুন ও একসাথে রোপণ করুন",
      "আলোক ফাঁদ দিয়ে সবুজ পাতাফড়িং পর্যবেক্ষণ করুন",
      "দুই মৌসুমের মাঝে আগাছা ও পরিত্যক্ত ধানগাছ সরান",
    ],
  },
};
