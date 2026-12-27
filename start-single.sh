#!/bin/sh
set -e

cd /app
python manage.py migrate --noinput
python manage.py runserver 0.0.0.0:8000 &
BACK_PID=$!

python -m http.server 3000 --directory /app/frontend_dist &
FRONT_PID=$!

wait $BACK_PID $FRONT_PID
