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

Run both services:

```powershell
docker compose up --build
```

URLs:
- Backend: `http://localhost:8000`
- Frontend: `http://localhost:3000`

## Single Container

```powershell
docker build -f Dockerfile.single -t phishguard .
docker run --rm -p 8000:8000 -p 3000:3000 phishguard
```

## Notes

- Training metrics are richer after newer training runs because the project now logs hyperparameters, split sizes, and artifact metadata.
- If older metrics were generated before the new logging format, some admin dashboard fields may show `-` until the model is trained again.

## License

Add your preferred license before publishing if you want others to reuse the code.
