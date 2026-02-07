FROM python:3.12-slim

WORKDIR /app

# システム依存パッケージ（librosa, essentia, torchaudio 用）
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    libsndfile1 \
    libfftw3-dev \
    && rm -rf /var/lib/apt/lists/*

# Python 依存パッケージ（PyTorch は CPU 版を先にインストール）
RUN pip install --no-cache-dir \
    torch torchaudio \
    --index-url https://download.pytorch.org/whl/cpu

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# アプリケーションコード
COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
