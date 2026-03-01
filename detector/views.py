import json
from django.conf import settings
from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import csrf_exempt
from .forms import TextCheckForm
from .text_utils import clean_text

import torch

from ml.text_model import TextClassifier, TransformerClassifier, load_vocab, tokenize

_model = None
_vocab = None
_config = None


def _load_artifacts():
    global _model, _vocab, _config
    if _model is not None and _vocab is not None and _config is not None:
        return _model, _vocab, _config
    model_path = settings.MODEL_PATH
    vocab_path = settings.VOCAB_PATH
    config_path = settings.CONFIG_PATH
    if not model_path.exists() or not vocab_path.exists() or not config_path.exists():
        return None, None, None
    with config_path.open("r", encoding="utf-8") as f:
        _config = json.load(f)
    _vocab = load_vocab(vocab_path)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model_type = _config.get("model_type", "lstm")
    if model_type == "transformer":
        _model = TransformerClassifier(
            vocab_size=_vocab.size,
            embedding_dim=_config["embedding_dim"],
            num_layers=_config["num_layers"],
            num_heads=_config["num_heads"],
            ff_dim=_config["ff_dim"],
            max_len=_config["max_len"],
            dropout=_config["dropout"],
        ).to(device)
    else:
        _model = TextClassifier(
            vocab_size=_vocab.size,
            embedding_dim=_config["embedding_dim"],
            hidden_dim=_config["hidden_dim"],
            num_layers=_config["num_layers"],
            bidirectional=_config["bidirectional"],
            dropout=_config["dropout"],
        ).to(device)
    checkpoint = torch.load(model_path, map_location=device)
    _model.load_state_dict(checkpoint["state_dict"])
    _model.eval()
    return _model, _vocab, _config


def _predict(text: str):
    model, vocab, config = _load_artifacts()
    if model is None or vocab is None or config is None:
        return None, None, 'Model artifacts not found. Train the model first.'
    cleaned = clean_text(text)
    tokens = tokenize(cleaned)
    input_ids = vocab.encode(tokens, config["max_len"])
    device = next(model.parameters()).device
    with torch.no_grad():
        logits = model(torch.tensor([input_ids], dtype=torch.long, device=device))
        prob = torch.sigmoid(logits)[0].item()
    label = 'Phishing / Scam' if prob >= 0.5 else 'Safe'
    return label, prob, None


def _build_analysis_response(label: str, probability: float):
    if probability >= 0.8:
        risk = "High"
    elif probability >= 0.5:
        risk = "Medium"
    else:
        risk = "Low"

    summary = (
        f"Model confidence: {probability:.2%}. "
        f"This message is classified as {label}."
    )
    detailed = (
        f"**Model output:** {label}\n\n"
        f"**Phishing probability:** {probability:.2%}\n\n"
        "This score is based on patterns learned from labeled datasets. "
        "Always verify links and sender identities."
    )
    recommendations = [
        "Avoid clicking suspicious links or downloading attachments.",
        "Verify the sender address through official channels.",
        "Report suspicious messages to your IT/security team.",
    ]
    red_flags = []
    return {
        "riskLevel": risk,
        "summary": summary,
        "redFlags": red_flags,
        "detailedAnalysis": detailed,
        "recommendations": recommendations,
        "label": label,
        "phishing_probability": probability,
    }


def index(request):
    result = None
    probability = None
    error = None

    if request.method == 'POST':
        form = TextCheckForm(request.POST)
        if form.is_valid():
            text = form.cleaned_data['text']
            result, probability, error = _predict(text)
        else:
            error = 'Please provide some text.'
    else:
        form = TextCheckForm()

    return render(
        request,
        'detector/index.html',
        {
            'form': form,
            'result': result,
            'probability': probability,
            'error': error,
        },
    )


@csrf_exempt
def api_predict(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Use POST with JSON body.'}, status=405)

    try:
        payload = json.loads(request.body.decode('utf-8')) if request.body else {}
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON.'}, status=400)

    text = payload.get('text')
    if not text:
        return JsonResponse({'error': 'Missing "text" field.'}, status=400)

    label, probability, error = _predict(text)
    if error:
        return JsonResponse({'error': error}, status=500)

    return JsonResponse(
        {
            'label': label,
            'phishing_probability': probability,
        }
    )


@csrf_exempt
def api_analyze(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Use POST with JSON body.'}, status=405)

    try:
        payload = json.loads(request.body.decode('utf-8')) if request.body else {}
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON.'}, status=400)

    subject = payload.get('subject', '')
    body = payload.get('body', '')
    if not body:
        return JsonResponse({'error': 'Missing "body" field.'}, status=400)

    combined = f"{subject}\n\n{body}" if subject else body
    label, probability, error = _predict(combined)
    if error:
        return JsonResponse({'error': error}, status=500)

    return JsonResponse(_build_analysis_response(label, probability))
