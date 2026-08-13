@echo off
echo Starting FlowCRM Backend API Server...
cd backend
python -m pip install -r requirements.txt
python -m uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
pause
