---
title: RiceLeafBD Disease Diagnosis API
emoji: 🌾
colorFrom: green
colorTo: yellow
sdk: gradio
python_version: "3.11"
app_file: app.py
pinned: false
license: mit
---

# RiceLeafBD Disease Diagnosis API

FastAPI inference server for detecting rice leaf diseases using an **EfficientNetV2B0** transfer learning model trained on the **RiceLeafBD** dataset (1,560 real field images across 4 classes).

## Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Basic service status |
| `GET` | `/health` | Model load status, classes, image size, and validation metrics |
| `POST` | `/predict` | Upload an image (`multipart/form-data`, field `file`) and receive diagnosis, class probabilities, and agronomic advice |
| `GET` | `/docs` | Interactive Swagger API documentation |

## Required Model Files

Before predictions can run, place the files downloaded from Google Colab (`riceleaf_model_bundle.zip`) in this folder:

- `rice_model.keras`
- `classes.json`
- `model_meta.json`

## Environment Variables (Optional)

- `ALLOWED_ORIGINS`: Comma-separated list of allowed frontend URLs (default: `*`). Example: `https://your-app.vercel.app,http://localhost:3000`
- `MAX_UPLOAD_MB`: Maximum upload image size in MB (default: `15`)
- `MODEL_PATH`: Custom path to the `.keras` file (default: `./rice_model.keras`)
