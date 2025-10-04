FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# System deps for chroma / tokenizers etc.
RUN apt-get update && apt-get install -y build-essential curl git && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY backend/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

COPY backend /app

EXPOSE 3001

ENV PORT=3001
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "3001"]
