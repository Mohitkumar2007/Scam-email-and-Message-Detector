# PhishGuard

PhishGuard is an AI-powered phishing email detection project built with Django, PyTorch, React, Tailwind CSS, and Framer Motion.

It combines:
- a modern phishing analysis interface for end users
- a Django-powered model training and dataset management backend
- a post-training model specs dashboard for reviewing accuracy, F1, ROC AUC, datasets, artifacts, and logs

## Features

- Phishing email analysis with subject + body input
- Risk score meter and phishing status badges
- Suspicious keyword highlighting
- Dark mode and light mode UI
- React + Tailwind + Framer Motion frontend
- Django API for email analysis
- Django admin dashboard for dataset upload and model training
- Advanced post-training metrics interface
- Training reports including confusion matrix and ROC curve

## Tech Stack

- Backend: Django, django-cors-headers
- ML: PyTorch, scikit-learn, pandas, matplotlib
- Frontend: React, Vite, Tailwind CSS, Framer Motion, Lucide Icons
- Storage: SQLite

## Included Trained Model

The repository includes `models/torch_model.pt`, `models/vocab.json`, and
`models/model_config.json`, so prediction does not require training first.
Keep these three files together: the weights, vocabulary, and configuration
must come from the same training run.

This LSTM was trained for one epoch using seven supplied CSV datasets. After
removing exact duplicates of normalized text and one empty row, 159,397 examples
remained: 114,765 for training, 12,752 for validation, and 31,880 for testing.
Held-out test accuracy was **95.05%**, phishing-class F1 was **95.23%**, and ROC
AUC was **0.9831**. These results use a random split of the supplied data; they
are not an independent external evaluation or a guarantee for new messages.

`models/training_metadata.json` records the source dataset hashes, training
settings, evaluation results, and artifact checksums. Source datasets, local
databases, logs, and intermediate training copies are excluded from Git.

## Project Structure

```text
frontend/                 React frontend
detector/                 Django app
ml/                       Model training code
datasets/                 CSV training datasets
models/                   Saved model artifacts
logs/                     Training logs and metrics
reports/                  ROC curve and confusion matrix outputs
scam_detector/            Django project config
```

## Local Setup

### 1. Create a virtual environment

```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

For CUDA-enabled PyTorch:

```powershell
.venv\Scripts\python.exe -m pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
```

### 2. Install frontend dependencies

```powershell
cd frontend
npm install
```

Create `frontend/.env.local`:

```env
VITE_API_URL=http://127.0.0.1:8000
```

## Run the Project

### Backend

```powershell
python manage.py runserver
```

Backend URLs:
- App/API root: `http://127.0.0.1:8000/`
- Django admin: `http://127.0.0.1:8000/admin/`
- Analyze API: `http://127.0.0.1:8000/api/analyze`

### Frontend

```powershell
cd frontend
npm run dev
```

Frontend URL:
- `http://127.0.0.1:3000`

### Windows dev shortcut

```bat
run-dev.bat
```

## Train the Model

Train on all CSV files inside `datasets/`:

```powershell
python ml\train_model.py --data-dir datasets
```

Train on a single dataset:

```powershell
python ml\train_model.py --data datasets\Phishing_Email.csv
```

Train a transformer model with validation split and early stopping:

```powershell
python ml\train_model.py --model transformer --val-split 0.1 --patience 2
```

Generated outputs:
- `models\torch_model.pt`
- `models\vocab.json`
- `models\model_config.json`
- `logs\training_metrics.jsonl`
- `reports\confusion_matrix.csv`
- `reports\roc_curve.csv`
- `reports\roc_curve.png`

## Check Model Accuracy

After training, accuracy is stored in the latest line of:

```powershell
Get-Content logs\training_metrics.jsonl -Tail 1
```

The admin dashboard also shows:
- Accuracy
- F1 score
- ROC AUC
- Confusion matrix summary
- Dataset coverage
- Model architecture and training settings
- Artifact availability

## Admin Dashboard

Create a superuser:

```powershell
python manage.py createsuperuser
```

Then open:

`http://127.0.0.1:8000/admin/`

From there you can:
- upload and manage CSV datasets
- trigger model training
- monitor live training logs
- review model specs after training

## API

### Analyze email

```bash
curl -X POST http://127.0.0.1:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d "{\"subject\":\"Urgent: Verify your account\",\"body\":\"Click here to confirm your bank details immediately.\"}"
```

### Predict raw text

```bash
curl -X POST http://127.0.0.1:8000/api/predict \
  -H "Content-Type: application/json" \
  -d "{\"text\":\"Urgent! Verify your account now\"}"
```

## Docker

Run these commands from the project root in PowerShell. SQLite must be a file:
Compose deliberately refuses to create a missing bind source, because the short
volume syntax can create a directory named `db.sqlite3` instead.

```powershell
Set-Location 'D:\Scam\Scam-email-and-Message-Detector'

if (Test-Path -LiteralPath .\db.sqlite3 -PathType Container) {
    if (@(Get-ChildItem -LiteralPath .\db.sqlite3 -Force).Count -ne 0) {
        throw 'db.sqlite3 is a nonempty directory. Inspect and preserve its contents before proceeding.'
    }
    Rename-Item -LiteralPath .\db.sqlite3 -NewName ('db.sqlite3.directory-backup-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
}
if (-not (Test-Path -LiteralPath .\db.sqlite3)) {
    New-Item -Path .\db.sqlite3 -ItemType File | Out-Null
}

docker compose config --quiet
if ($LASTEXITCODE -ne 0) { throw 'Compose configuration failed.' }
docker compose build backend frontend
if ($LASTEXITCODE -ne 0) { throw 'Docker build failed.' }
docker compose up -d --wait backend frontend
if ($LASTEXITCODE -ne 0) { throw 'Container startup failed. Check docker compose logs.' }
docker compose ps
docker compose logs --tail 100 backend frontend
```

URLs:
- Backend: `http://localhost:8000`
- Frontend: `http://localhost:3000`

The backend runs `migrate --noinput` before binding to `0.0.0.0:8000`.
The database file, datasets, models, training logs, and reports remain on the host
through bind mounts.
Existing SQLite files are left in place; the preparation commands only preserve
an empty directory under a backup name and create a file when none exists.
Do not remove database files or use `docker compose down -v` for this repair.

Both shell scripts use LF endings through `.gitattributes`. The Dockerfiles also
normalize CRLF before checking shell syntax, so Windows checkouts remain usable.
The frontend waits for the backend HTTP health check, which runs only after
migrations finish. Health checks verify HTTP availability, not trained model
availability.

For predictions, use the included `models/torch_model.pt`,
`models/vocab.json`, and `models/model_config.json`. Restore the matching files
from this repository if they are missing. These
files are included by the backend build context when present, and Compose uses
the host `models/` directory at runtime. Empty host directories hide image
contents, so check the host files too. Rebuilding does not recreate missing
artifacts or train a replacement model.

`VITE_API_URL` is a frontend **build argument**, because Vite embeds it during
`npm run build`. It defaults to `http://localhost:8000`, which the browser reaches
through Docker's published port. For access from another computer, set
`$env:VITE_API_URL = 'http://<docker-host-address>:8000'` before rebuilding the
frontend; `backend:8000` is only resolvable between containers.

If port 8000 or 3000 is occupied, inspect it with `docker ps` and
`Get-NetTCPConnection -LocalPort 8000,3000 -State Listen -ErrorAction SilentlyContinue`.
Resolve the conflict explicitly before launch without stopping unrelated containers.

## Single Container

```powershell
docker build -f Dockerfile.single -t phishguard .
docker run --rm -p 8000:8000 -p 3000:3000 phishguard
```

## Notes

- Training metrics are richer after newer training runs because the project now logs hyperparameters, split sizes, and artifact metadata.
- If older metrics were generated before the new logging format, some admin dashboard fields may show `-` until the model is trained again.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).
