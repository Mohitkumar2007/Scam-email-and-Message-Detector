@echo off
setlocal

REM Run Django backend (uses local venv Python).
start "backend" cmd /k ".venv\Scripts\python.exe manage.py runserver"

REM Run React frontend.
start "frontend" cmd /k "cd /d frontend && npm run dev"
