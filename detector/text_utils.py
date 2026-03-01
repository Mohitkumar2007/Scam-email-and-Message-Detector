import re
from typing import Tuple

URL_RE = re.compile(r'https?://\S+|www\.\S+')
HTML_TAG_RE = re.compile(r'<[^>]+>')


def clean_text(text: str) -> str:
    if not isinstance(text, str):
        text = str(text)
    text = HTML_TAG_RE.sub(' ', text)
    text = URL_RE.sub(' URL ', text)
    text = re.sub(r'\s+', ' ', text)
    return text.strip()
