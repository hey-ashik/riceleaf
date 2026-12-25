"""
Agronomic information for the 4 RiceLeafBD classification categories.
Used by the FastAPI backend to enrich predictions with practical field guidance.
"""

from __future__ import annotations

DISEASE_INFO: dict[str, dict] = {
    "Healthy Leaf": {
        "short_name": "Healthy",
        "severity": "none",
        "severity_label": "No Disease Detected",
        "severity_level": 0,
        "pathogen": "None (healthy Oryza sativa foliage)",
        "summary": (
            "The uploaded rice leaf shows uniform green coloration without visible "
            "lesions, blight streaks, necrotic spots, or viral yellowing."
        ),
        "symptoms": [
            "Uniform deep-to-bright green leaf blade",
            "Smooth, intact margins without dry or wavy edges",
            "No dark brown oval lesions or yellow-orange discoloration",
        ],
        "actions": [
            "Continue balanced nitrogen, phosphorus, and potassium fertilization",
            "Maintain proper paddy water depth and field drainage",
            "Inspect surrounding plots weekly to catch early stress signals",
        ],
        "prevention": [
            "Use certified, disease-resistant local rice varieties",
            "Keep bunds and field borders free of weeds that harbor pests",
            "Avoid excessive nitrogen application, which weakens leaf tissue",
        ],
    },
    "Bacterial Leaf Blight": {
        "short_name": "BLB",
        "severity": "high",
        "severity_label": "High Risk",
        "severity_level": 1,
        "pathogen": "Xanthomonas oryzae pv. oryzae (bacterium)",
        "summary": (
            "Bacterial Leaf Blight (BLB) causes water-soaked lesions along leaf edges "
            "that rapidly turn pale yellow to grayish-white and dry out like straw."
        ),
        "symptoms": [
            "Pale yellow to straw-colored streaks starting from leaf tips or edges",
            "Wavy, irregular margins between healthy and dried leaf tissue",
            "Milky bacterial ooze droplets visible in early morning humidity",
        ],
        "actions": [
            "Drain standing water temporarily if flooding is contributing to spread",
            "Avoid walking through wet infected fields to prevent mechanical spread",
            "Consult a local agricultural extension officer about copper-based bactericides",
        ],
        "prevention": [
            "Plant BLB-resistant rice varieties suited to your season (e.g., Aman/Boro)",
            "Apply split, balanced doses of nitrogen rather than heavy single applications",
            "Remove infected crop stubble and weed hosts after harvest",
        ],
    },
    "Brown Spot": {
        "short_name": "Brown Spot",
        "severity": "medium",
        "severity_label": "Moderate Risk",
        "severity_level": 2,
        "pathogen": "Bipolaris oryzae (fungus)",
        "summary": (
            "Brown Spot is a fungal disease often linked to nutrient-deficient or "
            "water-stressed soils, producing small circular to oval dark brown lesions."
        ),
        "symptoms": [
            "Small circular or oval brown spots scattered across the leaf blade",
            "Older lesions may show a gray or pale center with a dark brown ring",
            "Yellow halo surrounding spots that can merge and dry the leaf",
        ],
        "actions": [
            "Check soil fertility, especially potassium, phosphorus, and silicon levels",
            "Ensure steady irrigation — avoid alternating severe drought and flooding",
            "Apply a recommended fungicide (such as propiconazole or azoxystrobin) if widespread",
        ],
        "prevention": [
            "Use clean, hot-water-treated or fungicide-treated seeds before sowing",
            "Incorporate organic matter and balanced NPK fertilizer based on soil tests",
            "Maintain proper plant spacing for airflow and faster foliage drying",
        ],
    },
    "Tungro Virus": {
        "short_name": "Tungro",
        "severity": "critical",
        "severity_label": "Critical Risk",
        "severity_level": 3,
        "pathogen": "RTBV + RTSV (transmitted by green leafhoppers)",
        "summary": (
            "Rice Tungro is a serious viral complex spread by green leafhoppers (Nephotettix spp.). "
            "It causes vivid yellow-to-orange leaf discoloration and stunted growth."
        ),
        "symptoms": [
            "Bright yellow to golden-orange discoloration starting from leaf tips",
            "Stunted plant height with fewer tillers compared to healthy hills",
            "Slightly twisted or mottled young leaves and delayed flowering",
        ],
        "actions": [
            "Rogue (carefully pull out and destroy) severely infected hills early",
            "Control green leafhopper vectors promptly following local extension guidance",
            "Notify neighboring farmers because leafhoppers spread Tungro rapidly between fields",
        ],
        "prevention": [
            "Plant Tungro-resistant varieties and synchronize planting dates regionally",
            "Use light traps or sweep nets to monitor green leafhopper populations",
            "Clear volunteer rice plants and grassy weeds between cropping seasons",
        ],
    },
    "Not a Rice Leaf": {
        "short_name": "Not Rice Leaf",
        "severity": "none",
        "severity_label": "Invalid Image",
        "severity_level": -1,
        "pathogen": "N/A — image does not appear to be a rice leaf",
        "summary": (
            "The uploaded image does not look like a rice leaf (Oryza sativa). "
            "Please upload a clear, well-lit close-up photo of a single rice leaf."
        ),
        "symptoms": [],
        "actions": [
            "Upload a focused photo showing a single rice leaf blade",
            "Avoid screenshots, people, animals, cars, buildings, or unrelated plants",
            "Keep the leaf centered against a plain or natural paddy background",
        ],
        "prevention": [],
    },
}


def get_disease_info(label: str) -> dict:
    """Return agronomy metadata for a predicted class label with a safe fallback."""
    if label in DISEASE_INFO:
        return DISEASE_INFO[label]
    return {
        "short_name": label,
        "severity": "medium",
        "severity_label": "Review Recommended",
        "severity_level": -1,
        "pathogen": "Unknown",
        "summary": f"Predicted class: {label}. Consult a local agronomist for verification.",
        "symptoms": [],
        "actions": ["Verify diagnosis with an agricultural extension specialist."],
        "prevention": [],
    }
