# Scam Detecting AI (Django + ML)

This project trains a phishing/scam detector from datasets in `datasets/` and serves a Django web UI to classify text.

## Setup

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

For GPU (CUDA) PyTorch, install the CUDA wheel explicitly:

```bash
.venv\Scripts\python.exe -m pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
```

## Train the model

Train on a single dataset:

```bash
python ml\train_model.py --data datasets\Phishing_Email.csv
```

Train on all CSV files in the datasets folder:

```bash
python ml\train_model.py --data-dir datasets
```

Train with Transformer + validation split + early stopping:

```bash
python ml\train_model.py --model transformer --val-split 0.1 --patience 2
```

Metrics are logged to `logs\training_metrics.jsonl` by default.

This writes:
- `models\torch_model.pt`
- `models\vocab.json`
- `models\model_config.json`

Reports are exported to `reports\`:
- `confusion_matrix.csv`
- `roc_curve.csv`
- `roc_curve.png`

## Run the web app

```bash
python manage.py runserver
```

Admin panel is at `http://127.0.0.1:8000/`.

The app UI (email/message analyzer) is at `http://127.0.0.1:8000/app/`.

## Run frontend + backend (single command, Windows)

```bat
run-dev.bat
```

## API

POST JSON to `/api/predict` with `text`:

```bash
curl -X POST http://127.0.0.1:8000/api/predict \
  -H "Content-Type: application/json" \
  -d "{\"text\": \"Urgent! Verify your account now\"}"
```

## Dataset management (Django admin)

1. Create an admin user:
```bash
python manage.py createsuperuser
```

2. Open the admin panel:
`http://127.0.0.1:8000/`

3. Upload or delete CSVs under **Datasets**. Files are saved into `datasets/`.

## Frontend (React)

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

The React app calls the Django API at `VITE_API_URL` (default: `http://localhost:8000`).

## Docker

Build and run both services:

```bash
docker compose up --build
```

Backend: `http://localhost:8000/`  
Frontend: `http://localhost:3000/`

## Docker (Single Container)

```bash
docker build -f Dockerfile.single -t scam-detector-single .
docker run --rm -p 8000:8000 -p 3000:3000 scam-detector-single
```

Admin panel: `http://localhost:8000/`  
App UI: `http://localhost:8000/app/`  
Frontend static build: `http://localhost:3000/`
