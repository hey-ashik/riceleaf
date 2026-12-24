"""
RiceLeafBD — FastAPI Inference Backend
Ready for both local development (port 8000) and Hugging Face Spaces Docker (port 7860).
"""

from __future__ import annotations

import io
import json
import logging
import os
import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, ImageOps, UnidentifiedImageError

from disease_info import DISEASE_INFO, get_disease_info

logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)s | %(message)s")
logger = logging.getLogger("riceleaf-api")

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = Path(os.getenv("MODEL_PATH", str(BASE_DIR / "rice_model.keras")))
CLASSES_PATH = Path(os.getenv("CLASSES_PATH", str(BASE_DIR / "classes.json")))
META_PATH = Path(os.getenv("META_PATH", str(BASE_DIR / "model_meta.json")))
MAX_UPLOAD_MB = float(os.getenv("MAX_UPLOAD_MB", "15"))
MAX_UPLOAD_BYTES = int(MAX_UPLOAD_MB * 1024 * 1024)
# Minimum fraction of natural rice-foliage HSV pixels required to accept an image as a leaf.
# Calibrated on RiceLeafBD (min real leaf=0.230, median=0.80+; non-leaf circuit diagram=0.022).
MIN_LEAF_RATIO = float(os.getenv("MIN_LEAF_RATIO", "0.15"))
# Optional pretrained ImageNet MobileNetV2 gatekeeper to catch humans/objects/UI screenshots
GATEKEEPER_ENABLED = os.getenv("GATEKEEPER_ENABLED", "true").lower() in {"1", "true", "yes"}
GATEKEEPER_THRESHOLD = float(os.getenv("GATEKEEPER_THRESHOLD", "0.22"))

# Obvious non-leaf ImageNet labels (avoids rice-leaf lookalikes like zucchini/vine_snake/walking_stick/ear)
NON_LEAF_KEYWORDS = (
    "web_site", "laptop", "notebook", "desktop_computer", "monitor", "screen", "television",
    "cellular_telephone", "mobile_phone", "keyboard", "mouse", "remote_control", "oscilloscope",
    "menu", "book_jacket", "envelope", "comic_book", "scoreboard", "street_sign",
    "abaya", "sari", "sarong", "kimono", "suit", "jersey", "trench_coat", "cardigan", "poncho",
    "gown", "cloak", "vestment", "wig", "mask", "sunglass", "shoe", "sandal", "boot", "hat",
    "bikini", "brassiere", "jean", "pajama", "sock", "neck_brace", "groom", "bride", "scuba",
    "car", "cab", "limousine", "jeep", "minivan", "truck", "trailer", "bus", "tractor",
    "bicycle", "moped", "scooter", "motorcycle", "airliner", "boat", "canoe", "ship",
    "dog", "cat", "terrier", "retriever", "hound", "poodle", "horse", "cow", "ox", "sheep",
    "chair", "desk", "sofa", "couch", "bed", "table", "lamp", "toilet", "refrigerator",
    "pizza", "burger", "sandwich", "burrito", "cake", "plate", "cup", "mug", "bottle", "wine",
    "house", "palace", "church", "mosque", "castle", "bridge", "building", "shop", "restaurant",
)
ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/bmp",
}
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "*").split(",")
    if origin.strip()
]

# In-memory model state loaded once at startup
state: dict[str, Any] = {
    "model": None,
    "model_loaded": False,
    "model_exists": False,
    "load_error": None,
    "gatekeeper": None,
    "gatekeeper_decode": None,
    "gatekeeper_preprocess": None,
    "classes": [],
    "img_size": 224,
    "meta": {},
    "preprocessing": "raw_0_255_float32_builtin_efficientnetv2",
}


def _strip_unsupported_keras_keys(obj: Any, drop_keys: set[str]) -> int:
    """Recursively remove keys added in newer Keras versions (e.g. input_axes/output_axes)."""
    removed = 0
    if isinstance(obj, dict):
        for key in list(obj.keys()):
            if key in drop_keys:
                del obj[key]
                removed += 1
            else:
                removed += _strip_unsupported_keras_keys(obj[key], drop_keys)
    elif isinstance(obj, list):
        for item in obj:
            removed += _strip_unsupported_keras_keys(item, drop_keys)
    return removed


def _load_keras_model_compat(tf_module: Any, model_path: Path) -> Any:
    """Load .keras model, stripping newer VarianceScaling keys if running on older Keras (e.g. Python 3.10)."""
    try:
        return tf_module.keras.models.load_model(str(model_path), compile=False)
    except TypeError as exc:
        err_text = str(exc)
        if not any(
            k in err_text
            for k in (
                "input_axes",
                "output_axes",
                "renorm",
                "quantization_config",
                "Unrecognized keyword",
                "unexpected keyword",
            )
        ):
            raise
        logger.warning(
            "Detected newer Keras schema (%s); creating a compatible copy in /tmp...",
            exc,
        )
        import tempfile
        import zipfile

        drop_keys = {
            "input_axes",
            "output_axes",
            "renorm",
            "renorm_clipping",
            "renorm_momentum",
            "quantization_config",
        }
        with tempfile.NamedTemporaryFile(suffix=".keras", delete=False) as tmp:
            compat_path = Path(tmp.name)

        try:
            with zipfile.ZipFile(model_path, "r") as zin, zipfile.ZipFile(
                compat_path, "w", compression=zipfile.ZIP_DEFLATED
            ) as zout:
                for item in zin.infolist():
                    data = zin.read(item.filename)
                    if item.filename == "config.json":
                        cfg = json.loads(data.decode("utf-8"))
                        removed = _strip_unsupported_keras_keys(cfg, drop_keys)
                        logger.info("Stripped %d unsupported Keras keys from config.json", removed)
                        data = json.dumps(cfg).encode("utf-8")
                    zout.writestr(item, data)
            return tf_module.keras.models.load_model(str(compat_path), compile=False)
        finally:
            try:
                compat_path.unlink(missing_ok=True)
            except OSError:
                pass


def load_artifacts() -> None:
    """Load classes.json, model_meta.json, and rice_model.keras once."""
    # 1. Load class labels
    if CLASSES_PATH.exists():
        with open(CLASSES_PATH, "r", encoding="utf-8") as f:
            state["classes"] = json.load(f)
    else:
        state["classes"] = sorted(DISEASE_INFO.keys())

    # 2. Load optional training metadata
    if META_PATH.exists():
        try:
            with open(META_PATH, "r", encoding="utf-8") as f:
                meta = json.load(f)
            state["meta"] = meta
            if isinstance(meta.get("img_size"), int):
                state["img_size"] = meta["img_size"]
            if isinstance(meta.get("classes"), list) and meta["classes"]:
                state["classes"] = meta["classes"]
            if meta.get("preprocessing"):
                state["preprocessing"] = meta["preprocessing"]
        except Exception as exc:
            logger.warning("Failed to parse model_meta.json: %s", exc)

    # 3. Load Keras model if present
    state["model_exists"] = MODEL_PATH.exists()
    if not state["model_exists"]:
        msg = (
            f"Model file not found at '{MODEL_PATH.name}'. "
            "Train your model using ml/train_colab.ipynb on Google Colab, download "
            "riceleaf_model_bundle.zip, and copy rice_model.keras, classes.json, and "
            "model_meta.json into backend/."
        )
        state["model"] = None
        state["model_loaded"] = False
        state["load_error"] = msg
        logger.warning(msg)
        return

    try:
        import tensorflow as tf

        logger.info("Loading model from %s (TensorFlow %s)...", MODEL_PATH, tf.__version__)
        model = _load_keras_model_compat(tf, MODEL_PATH)

        # Infer spatial input size directly from the model if possible
        inferred_shape = model.input_shape
        if isinstance(inferred_shape, list):
            inferred_shape = inferred_shape[0]
        if inferred_shape and len(inferred_shape) == 4 and inferred_shape[1]:
            state["img_size"] = int(inferred_shape[1])

        # Warm up with one dummy forward pass so the first user request is snappy
        dummy = np.zeros((1, state["img_size"], state["img_size"], 3), dtype=np.float32)
        _ = model.predict(dummy, verbose=0)

        state["model"] = model
        state["model_loaded"] = True
        state["load_error"] = None
        logger.info(
            "Model loaded successfully! Classes=%s | img_size=%d",
            state["classes"],
            state["img_size"],
        )

        # Load lightweight pretrained ImageNet MobileNetV2 gatekeeper (optional)
        if GATEKEEPER_ENABLED:
            try:
                gk = tf.keras.applications.MobileNetV2(weights="imagenet")
                state["gatekeeper"] = gk
                state["gatekeeper_decode"] = tf.keras.applications.mobilenet_v2.decode_predictions
                state["gatekeeper_preprocess"] = tf.keras.applications.mobilenet_v2.preprocess_input
                logger.info("Non-leaf ImageNet MobileNetV2 gatekeeper loaded.")
            except Exception as gk_exc:
                logger.warning("Gatekeeper unavailable (HSV guard remains active): %s", gk_exc)
    except Exception as exc:
        msg = f"Failed to load model '{MODEL_PATH.name}': {exc}"
        state["model"] = None
        state["model_loaded"] = False
        state["load_error"] = msg
        logger.exception(msg)


@asynccontextmanager
async def lifespan(_: FastAPI):
    load_artifacts()
    yield
    state["model"] = None


app = FastAPI(
    title="RiceLeafBD Disease Diagnosis API",
    description=(
        "FastAPI inference server for classifying rice leaf diseases "
        "(Healthy Leaf, Bacterial Leaf Blight, Brown Spot, Tungro Virus) "
        "using EfficientNetV2 trained on the RiceLeafBD dataset."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# If ALLOWED_ORIGINS is "*", credentials must be False per CORS specification.
allow_all = "*" in ALLOWED_ORIGINS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if allow_all else ALLOWED_ORIGINS,
    allow_credentials=not allow_all,
    allow_methods=["*"],
    allow_headers=["*"],
)


def compute_plant_ratio(rgb_img: Image.Image) -> float:
    """Estimate fraction of pixels matching natural rice foliage hues (green/yellow-green/golden-brown)."""
    small = rgb_img.resize((128, 128), Image.Resampling.BILINEAR)
    hsv = np.asarray(small.convert("HSV"), dtype=np.uint8)
    h, s, v = hsv[:, :, 0], hsv[:, :, 1], hsv[:, :, 2]
    green_yellow = (h >= 20) & (h <= 115) & (s >= 45) & (v >= 35)
    warm_foliage = (h >= 12) & (h < 20) & (s >= 65) & (v >= 55)
    return float((green_yellow | warm_foliage).mean())


def preprocess_image(image_bytes: bytes, img_size: int) -> tuple[np.ndarray, dict[str, int], float]:
    """Decode uploaded image bytes safely, fix EXIF rotation, convert to RGB, and resize."""
    try:
        with Image.open(io.BytesIO(image_bytes)) as raw:
            raw.load()
            fixed = ImageOps.exif_transpose(raw)
            rgb = fixed.convert("RGB")
            orig_size = {"width": rgb.width, "height": rgb.height}
            leaf_ratio = compute_plant_ratio(rgb)
            resized = rgb.resize((img_size, img_size), Image.Resampling.BILINEAR)
    except (UnidentifiedImageError, OSError) as exc:
        raise HTTPException(
            status_code=400,
            detail="Invalid image file. Please upload a valid JPG, PNG, WEBP, or BMP photo.",
        ) from exc

    arr = np.asarray(resized, dtype=np.float32)

    # Match training preprocessing exactly
    if state["preprocessing"] == "rescale_0_1":
        arr = arr / 255.0

    batch = np.expand_dims(arr, axis=0)
    return batch, orig_size, round(leaf_ratio, 4)


@app.get("/")
def root() -> dict[str, Any]:
    status = "ready" if state["model_loaded"] else ("model_error" if state["model_exists"] else "model_missing")
    return {
        "service": "RiceLeafBD Disease Diagnosis API",
        "status": status,
        "model_loaded": state["model_loaded"],
        "model_exists": state["model_exists"],
        "endpoints": {
            "health": "/health",
            "predict": "/predict",
            "docs": "/docs",
        },
    }


@app.get("/health")
def health() -> dict[str, Any]:
    meta = state["meta"]
    status = "ok" if state["model_loaded"] else ("model_error" if state["model_exists"] else "model_missing")
    return {
        "status": status,
        "model_loaded": state["model_loaded"],
        "model_exists": state["model_exists"],
        "load_error": state["load_error"],
        "model_name": meta.get("model_name", "RiceLeafBD-EfficientNetV2B0"),
        "architecture": meta.get("architecture", "EfficientNetV2B0"),
        "img_size": state["img_size"],
        "classes": state["classes"],
        "val_accuracy": meta.get("val_accuracy"),
        "macro_f1": meta.get("macro_f1"),
        "macro_auc": meta.get("macro_auc"),
        "total_images": meta.get("total_images"),
        "trained_at": meta.get("trained_at"),
    }


def detect_non_leaf_object(batch_rgb_0_255: np.ndarray) -> tuple[bool, str | None]:
    """Run pretrained MobileNetV2 (ImageNet) to flag obvious non-leaf photos (people, UI, vehicles, etc.)."""
    gk = state.get("gatekeeper")
    decode = state.get("gatekeeper_decode")
    preprocess = state.get("gatekeeper_preprocess")
    if gk is None or decode is None or preprocess is None:
        return False, None

    try:
        # Ensure 224x224 input for ImageNet MobileNetV2
        if batch_rgb_0_255.shape[1:3] != (224, 224):
            pil_tmp = Image.fromarray(batch_rgb_0_255[0].astype(np.uint8)).resize(
                (224, 224), Image.Resampling.BILINEAR
            )
            gk_in = np.expand_dims(np.asarray(pil_tmp, dtype=np.float32), axis=0)
        else:
            gk_in = batch_rgb_0_255.copy()

        gk_in = preprocess(gk_in)
        preds = decode(gk.predict(gk_in, verbose=0), top=5)[0]
        for _, label, prob in preds:
            low = label.lower()
            if float(prob) >= GATEKEEPER_THRESHOLD and any(kw in low for kw in NON_LEAF_KEYWORDS):
                return True, f"{label} ({float(prob)*100:.0f}%)"
    except Exception as exc:
        logger.warning("Gatekeeper check skipped: %s", exc)
    return False, None


def _not_a_leaf_response(
    classes: list[str],
    filename: str,
    orig_size: dict[str, int],
    leaf_ratio: float,
    reason: str,
) -> dict[str, Any]:
    zero_scores = [
        {
            "label": cls,
            "probability": 0.0,
            "severity": get_disease_info(cls)["severity"],
        }
        for cls in classes
    ]
    return {
        "is_leaf": False,
        "leaf_ratio": leaf_ratio,
        "prediction": "Not a Rice Leaf",
        "confidence": 0.0,
        "low_confidence": True,
        "scores": zero_scores,
        "details": {
            "short_name": "Invalid",
            "severity": "medium",
            "severity_label": "Not a Leaf",
            "severity_level": -1,
            "pathogen": reason,
            "summary": (
                "This image does not appear to contain a rice leaf. "
                "Please upload a clear photo of a rice leaf in daylight."
            ),
            "symptoms": [],
            "actions": [],
            "prevention": [],
        },
        "meta": {
            "filename": filename,
            "original_size": orig_size,
            "model_input_size": state["img_size"],
            "inference_ms": 0.0,
            "architecture": state["meta"].get("architecture", "EfficientNetV2B0"),
            "val_accuracy": state["meta"].get("val_accuracy"),
        },
    }


@app.post("/predict")
async def predict(file: UploadFile = File(...)) -> dict[str, Any]:
    if not state["model_loaded"] or state["model"] is None:
        raise HTTPException(
            status_code=503,
            detail=state["load_error"]
            or "Model is not loaded yet. Please place rice_model.keras in backend/ and restart the server.",
        )

    content_type = (file.content_type or "").lower()
    if content_type and content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{content_type}'. Please upload a JPG, PNG, WEBP, or BMP image.",
        )

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(image_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Image exceeds the {MAX_UPLOAD_MB:.0f} MB upload limit.",
        )

    batch, orig_size, leaf_ratio = preprocess_image(image_bytes, state["img_size"])
    classes: list[str] = state["classes"]

    # Layer 1: Fast HSV rice-foliage color check (catches paper, diagrams, logos, dark/blue scenes)
    if leaf_ratio < MIN_LEAF_RATIO:
        return _not_a_leaf_response(
            classes,
            file.filename or "uploaded_image",
            orig_size,
            leaf_ratio,
            "Low rice-foliage color ratio",
        )

    # Layer 2: Pretrained ImageNet MobileNetV2 gatekeeper (catches humans, clothing, vehicles, UI)
    gk_batch = batch * 255.0 if state["preprocessing"] == "rescale_0_1" else batch
    is_non_leaf, detected_label = detect_non_leaf_object(gk_batch)
    if is_non_leaf:
        return _not_a_leaf_response(
            classes,
            file.filename or "uploaded_image",
            orig_size,
            leaf_ratio,
            f"Non-leaf object detected ({detected_label})",
        )

    start = time.perf_counter()
    raw_probs = state["model"].predict(batch, verbose=0)[0]
    inference_ms = round((time.perf_counter() - start) * 1000, 1)

    probs = np.asarray(raw_probs, dtype=np.float64)
    # Safeguard if a model returns logits instead of softmax probabilities
    if probs.min() < 0 or abs(float(probs.sum()) - 1.0) > 1e-2:
        exp = np.exp(probs - np.max(probs))
        probs = exp / exp.sum()

    if len(classes) != len(probs):
        raise HTTPException(
            status_code=500,
            detail=(
                f"Class label count ({len(classes)}) does not match model outputs ({len(probs)}). "
                "Make sure classes.json came from the same training run as rice_model.keras."
            ),
        )

    pred_idx = int(np.argmax(probs))
    predicted_class = classes[pred_idx]
    confidence = round(float(probs[pred_idx]) * 100, 2)

    scores = sorted(
        [
            {
                "label": cls,
                "probability": round(float(p) * 100, 2),
                "severity": get_disease_info(cls)["severity"],
            }
            for cls, p in zip(classes, probs)
        ],
        key=lambda item: item["probability"],
        reverse=True,
    )

    info = get_disease_info(predicted_class)
    return {
        "is_leaf": True,
        "leaf_ratio": leaf_ratio,
        "prediction": predicted_class,
        "confidence": confidence,
        "low_confidence": confidence < 60.0,
        "scores": scores,
        "details": info,
        "meta": {
            "filename": file.filename or "uploaded_leaf",
            "original_size": orig_size,
            "model_input_size": state["img_size"],
            "inference_ms": inference_ms,
            "architecture": state["meta"].get("architecture", "EfficientNetV2B0"),
            "val_accuracy": state["meta"].get("val_accuracy"),
        },
    }


# Module-level Gradio + ZeroGPU entrypoint for Hugging Face Spaces.
# Uses Gradio's SINGLE built-in server on port 7860 (no duplicate uvicorn bind / Errno 98)
# and attaches our /health, /predict, and CORS preflight handlers directly to it.
if os.getenv("SPACE_ID") and __name__ == "__main__":
    import threading
    import gradio as gr
    import spaces  # type: ignore
    from fastapi import APIRouter
    from fastapi.responses import JSONResponse, Response

    @spaces.GPU(duration=60)
    def _zerogpu_ping() -> str:
        return "ready"

    def _cors_headers() -> dict[str, str]:
        return {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
            "Access-Control-Allow-Headers": "*",
        }

    with gr.Blocks(title="RiceLeafBD Disease Diagnosis API") as demo:
        gr.Markdown(
            "# RiceLeafBD Disease Diagnosis API\n"
            "FastAPI inference backend is online.\n\n"
            "- `GET /health` — Model status & metrics\n"
            "- `POST /predict` — Upload a leaf photo (`file` field)"
        )
        _btn = gr.Button("Check GPU Hook", visible=False)
        _out = gr.Textbox(visible=False)
        _btn.click(fn=_zerogpu_ping, outputs=_out)

    # Load model once before opening traffic
    load_artifacts()

    port = int(os.getenv("PORT", os.getenv("GRADIO_SERVER_PORT", "7860")))
    try:
        import uvicorn  # noqa: F401
    except ImportError:
        pass

    gr_app, local_url, _ = demo.launch(
        server_name="0.0.0.0",
        server_port=port,
        prevent_thread_lock=True,
        ssr_mode=False,
    )
    logger.info("Gradio launched cleanly at %s — attaching /health and /predict", local_url)

    api_router = APIRouter()

    @api_router.options("/health")
    @api_router.options("/predict")
    async def _preflight() -> Response:
        return Response(status_code=204, headers=_cors_headers())

    @api_router.get("/health")
    async def _hf_health() -> JSONResponse:
        return JSONResponse(content=health(), headers=_cors_headers())

    @api_router.post("/predict")
    async def _hf_predict(file: UploadFile = File(...)) -> JSONResponse:
        try:
            payload = await predict(file)
            return JSONResponse(content=payload, headers=_cors_headers())
        except HTTPException as exc:
            return JSONResponse(
                status_code=exc.status_code,
                content={"detail": exc.detail},
                headers=_cors_headers(),
            )

    # Prepend our API routes directly on Gradio's router so they match before Gradio's SPA catch-all
    for route in reversed(api_router.routes):
        gr_app.router.routes.insert(0, route)
    logger.info("Registered %d API routes on Gradio router", len(api_router.routes))

    # Keep the process alive cleanly
    threading.Event().wait()

elif __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8000"))
    uvicorn.run(app, host="0.0.0.0", port=port, reload=False)
