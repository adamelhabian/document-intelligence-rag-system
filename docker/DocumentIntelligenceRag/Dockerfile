# لـ Dockerfile هو ملف يحتوي على تعليمات (Instructions) بتحدد إزاي Docker يبني Docker Image للتطبيق بتاعك.

# مثلاً بيحدد:
# - FROM: الـ Base Image اللي هتبدأ منها.
# - WORKDIR: مجلد العمل داخل الـ Container.
# - COPY: نسخ ملفات المشروع.
# - RUN: تنفيذ أوامر أثناء بناء الـ Image، زي تثبيت المكتبات. -> during building
# - EXPOSE: توضيح الـ Port اللي التطبيق بيستخدمه.
# - CMD: الأمر اللي بيشغّل التطبيق. -> after building



FROM ghcr.io/astral-sh/uv:0.6.14-python3.13-bookworm

WORKDIR /app

# Install additional system dependencies for lxml and other packages
RUN apt-get update && apt-get install -y \
    build-essential \
    libavif-dev pkg-config \
    libjpeg-dev \
    gcc unzip zip \
    python3-dev \
    libxml2-dev \
    libxslt1-dev \
    libffi-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*


# copy COPY src/requirements.txt inside the root dir (app)
COPY src/requirements.txt  .


RUN uv pip install -r requirements.txt --system

COPY src/ .

# Create directory structure for Alembic   -p if it exist continue
RUN mkdir -p /app/models/db_shemes/rag_db/

COPY docker/DocumentIntelligenceRag/alembic.ini  /app/models/db_shemes/rag_db/
COPY docker/DocumentIntelligenceRag/entrypoint.sh /entrypoint.sh

RUN chmod +x /entrypoint.sh

ENTRYPOINT ["/entrypoint.sh"]

# Command to run the application   we can't run more than one worker if we use --reload
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "4"]