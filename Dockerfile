FROM python:3.11-slim

WORKDIR /app

# Install system & python dependencies
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application source code
COPY backend /app/backend

# Create static reports folder
RUN mkdir -p /app/backend/static/reports

ENV PYTHONPATH=/app

EXPOSE 8000

CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
