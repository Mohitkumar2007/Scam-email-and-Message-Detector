FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements-docker.txt /app/requirements-docker.txt
RUN pip install --no-cache-dir torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu
RUN pip install --no-cache-dir -r /app/requirements-docker.txt

COPY . /app

COPY start-backend.sh /app/start-backend.sh
# Normalize Windows checkouts too; chmod alone cannot fix a CRLF shebang.
RUN sed -i 's/\r$//' /app/start-backend.sh \
    && chmod 755 /app/start-backend.sh \
    && /bin/sh -n /app/start-backend.sh \
    && test -f /app/manage.py

EXPOSE 8000

CMD ["/app/start-backend.sh"]
