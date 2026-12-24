# RiceLeafBD — Rice Leaf Disease Diagnosis Web App

A clean, production-ready web application based on the paper **“Empowering Agricultural Insights: RiceLeafBD”** (*arXiv:2501.08912*), rebuilt with:

- **ML Training (`ml/`):** Two-stage **EfficientNetV2B0** transfer learning notebook for **Google Colab** (`train_colab.ipynb`) and local script (`train.py`).
- **Backend API (`backend/`):** **FastAPI** Python server ready for **Hugging Face Spaces (Docker)**.
- **Frontend UI (`frontend/`):** Responsive **Next.js** dashboard at `/predict` with drag-and-drop upload, live diagnosis, probability breakdown across all 4 classes, field care advice, and a compact local scan history.

---

## Detectable Classes (1,560 Field Images in `Reference/Original Images`)

| Class | Images | Risk Level | Pathogen / Cause |
| :--- | :---: | :--- | :--- |
| **Healthy Leaf** | 252 | None | Healthy *Oryza sativa* foliage |
| **Bacterial Leaf Blight** | 422 | High | *Xanthomonas oryzae* (bacterium) |
| **Brown Spot** | 356 | Moderate | *Bipolaris oryzae* (fungus) |
| **Tungro Virus** | 530 | Critical | RTBV + RTSV (via green leafhoppers) |

---

## Folder Structure

```text
R:\RiceLeaf\
├── Reference\                  # Original paper & 1,560 leaf images
├── ml\
│   ├── train_colab.ipynb       # Upload this to Google Colab to train on free GPU
│   ├── train.py                # Same pipeline if you want to train locally
│   └── requirements.txt
├── backend\                    # Deploy this folder to Hugging Face Spaces
│   ├── app.py                  # FastAPI server (/, /health, /predict)
│   ├── disease_info.py         # Symptoms, actions & prevention info
│   ├── classes.json            # Exact sorted class list
│   ├── rice_model.keras        # ← Drop in after Colab training
│   ├── model_meta.json         # ← Drop in after Colab training
│   ├── requirements.txt
│   ├── Dockerfile              # Hugging Face Docker config (port 7860)
│   ├── .gitattributes          # Git LFS rules for *.keras
│   └── README.md               # Hugging Face Space metadata
└── frontend\                   # Deploy this folder to Vercel
    ├── src\app\page.tsx        # Redirects / -> /predict
    ├── src\app\predict\        # Main clean diagnosis dashboard
    ├── src\components\         # Uploader, ResultPanel, HistoryPanel, BrandHeader
    ├── .env.local              # Local API URL (http://localhost:8000)
    └── .env.local.example
```

---

## Part 1 — Train the Model on Google Colab & Get Your Files

This is the easiest free way to get `rice_model.keras` (takes roughly **10–20 minutes** on a free Colab T4 GPU).

### Step 1: Zip your dataset images
Open PowerShell inside `R:\RiceLeaf` and create `Original Images.zip`:

```powershell
Compress-Archive -Path "R:\RiceLeaf\Reference\Original Images" -DestinationPath "R:\RiceLeaf\Original Images.zip" -Force
```

*(Or right-click `R:\RiceLeaf\Reference\Original Images` → Send to → Compressed (zipped) folder.)*

### Step 2: Upload the zip to Google Drive
1. Go to [drive.google.com](https://drive.google.com).
2. Upload **`Original Images.zip`** directly into **My Drive** (the top-level root folder).

### Step 3: Run the Colab notebook
1. Go to [colab.research.google.com](https://colab.research.google.com).
2. Click **Upload** → select `R:\RiceLeaf\ml\train_colab.ipynb`.
3. In the top menu, click **Runtime → Change runtime type → T4 GPU → Save**.
4. Click **Runtime → Run all**.
5. Approve Google Drive access when prompted.

### Step 4: Copy the 3 trained files into `backend/`
When the notebook finishes:
- It plots accuracy/loss curves, a confusion matrix, and ROC curves.
- It saves a backup copy `riceleaf_model_bundle.zip` in your Google Drive.
- It automatically downloads **`riceleaf_model_bundle.zip`** to your computer.

Unzip `riceleaf_model_bundle.zip` and copy these **3 files** into `R:\RiceLeaf\backend\`:
- `rice_model.keras`
- `classes.json`
- `model_meta.json`

> **Tip:** You only need to train **once**. Once those 3 files are inside `backend/`, you never need to re-upload the 1,560 images to your server.

*(If you have an NVIDIA GPU locally and want to train on your PC instead: `cd R:\RiceLeaf\ml`, install `pip install -r requirements.txt`, then run `python train.py --data-dir "..\Reference\Original Images" --output-dir "..\backend"`.)*

---

## Part 2 — Run Locally on Your Computer

Open **two terminals** (PowerShell).

### Terminal 1 — Start the Python FastAPI Backend
```powershell
cd R:\RiceLeaf\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app:app --reload --host 0.0.0.0 --port 8000
```

> If PowerShell blocks script activation, run: `.\.venv\Scripts\python.exe -m pip install -r requirements.txt` and `.\.venv\Scripts\python.exe -m uvicorn app:app --reload --port 8000`.

Check that it works:
- Open `http://localhost:8000/health` in your browser.
- Once `rice_model.keras` is in `backend/`, it will show `"model_loaded": true`.
- Interactive API docs: `http://localhost:8000/docs`.

### Terminal 2 — Start the Next.js Frontend
```powershell
cd R:\RiceLeaf\frontend
npm.cmd install
npm.cmd run dev
```

Open **`http://localhost:3000`** — it automatically opens **`http://localhost:3000/predict`**!

- Drag & drop (or click to upload) any photo from `R:\RiceLeaf\Reference\Original Images`.
- Click **Analyze Leaf** to see the predicted class, confidence %, all 4 class probability bars, symptoms, treatment steps, and prevention advice.
- Recent scans are automatically saved in your browser's **Recent History** list so you can revisit them anytime.

---

## Part 3 — Deploy Backend to Hugging Face Spaces (Free)

Hugging Face Spaces hosts Docker containers with Python + TensorFlow + large `.keras` models effortlessly.

### Step 1: Create a new Space
1. Sign up / log in at [huggingface.co](https://huggingface.co).
2. Click your avatar → **New Space**.
3. Fill in:
   - **Space name:** `riceleaf-api` (or any name you like)
   - **License:** MIT
   - **Select the Space SDK:** **Docker** → **Blank**
   - **Space hardware:** CPU basic (Free)
   - **Visibility:** Public
4. Click **Create Space**.

### Step 2: Push the `backend/` folder (including `rice_model.keras`)
Make sure you have copied `rice_model.keras`, `classes.json`, and `model_meta.json` into `R:\RiceLeaf\backend\` first!

Install **Git LFS** once (if not installed):
```powershell
git lfs install
```

Now push your `backend/` folder to your Hugging Face Space:
```powershell
cd R:\RiceLeaf\backend
git init
git lfs track "*.keras"
git add .gitattributes .
git commit -m "Deploy RiceLeafBD FastAPI backend"
git branch -M main
git remote add origin https://huggingface.co/spaces/<YOUR_HF_USERNAME>/<YOUR_SPACE_NAME>
git push -u origin main
```

When prompted for a password, paste a **Hugging Face Access Token** (role: *Write*) created at `https://huggingface.co/settings/tokens`.

### Step 3: Verify your live API URL
Wait ~3–5 minutes for the Space status badge to turn green (**Running**).

Your live backend URL follows this format:
```text
https://<YOUR_HF_USERNAME>-<YOUR_SPACE_NAME>.hf.space
```
Test it by opening:
```text
https://<YOUR_HF_USERNAME>-<YOUR_SPACE_NAME>.hf.space/health
```
You should see `"status": "ok"` and `"model_loaded": true`.

---

## Part 4 — Deploy Frontend to Vercel (Free)

Vercel is built specifically for Next.js and connects cleanly to your Hugging Face backend.

1. Push the full `R:\RiceLeaf` repository to GitHub (make sure `backend/rice_model.keras` is **not** forced into GitHub — it is already listed in `.gitignore` so GitHub stays tiny and fast).
2. Go to [vercel.com](https://vercel.com) → **Add New → Project** → import your GitHub repository.
3. Configure:
   - **Framework Preset:** Next.js
   - **Root Directory:** `frontend`
4. Under **Environment Variables**, add:
   - **Name:** `NEXT_PUBLIC_API_URL`
   - **Value:** `https://<YOUR_HF_USERNAME>-<YOUR_SPACE_NAME>.hf.space` *(no trailing slash)*
5. Click **Deploy**.

Your live web app will be available at:
```text
https://<your-project>.vercel.app/predict
```

*(Optional hardening: Once deployed, go to your Hugging Face Space → **Settings → Variables and secrets** and add `ALLOWED_ORIGINS` = `https://<your-project>.vercel.app`.)*

---

## Troubleshooting

| Issue | Fix |
| :--- | :--- |
| **`Model file not found` (HTTP 503)** | You haven't copied `rice_model.keras` into `backend/` yet. Run `ml/train_colab.ipynb` on Colab, unzip the bundle, and place the 3 files in `backend/`. |
| **Frontend shows "Backend Offline"** | Make sure `uvicorn` is running locally on port `8000`, or check `NEXT_PUBLIC_API_URL` in `frontend/.env.local` (restart `npm.cmd run dev` after editing `.env.local`). |
| **First request on Hugging Face is slow** | Free Hugging Face Spaces go to sleep after inactivity. The first wake-up takes ~30–60 seconds; after that, predictions take under a second. |
| **PowerShell blocks `npm` or `Activate.ps1`** | Use `npm.cmd` and `npx.cmd` instead of `npm`/`npx`, or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. |
| **Push to Hugging Face rejects `.keras` file** | Run `git lfs install` and `git lfs track "*.keras"` before committing inside `backend/`. |

---

## Reference Paper

- Rimi, S. A., Chowdhury, M. J. U., Abdullah, R., Ahmed, I., Mim, M. A., & Rahman, M. S. (2025). *Empowering Agricultural Insights: RiceLeafBD — A Novel Dataset and Optimal Model Selection for Rice Leaf Disease Diagnosis through Transfer Learning Technique.* arXiv:2501.08912.
