FROM python:3.13-alpine AS builder

WORKDIR /app

RUN apk update && \
    apk add --no-cache \
    gcc \
    musl-dev \
    linux-headers \
    && python -m venv /opt/venv

ENV PATH="/opt/venv/bin:$PATH"

# Copy requirements and install Python dependencies
COPY requirements.txt .

RUN pip install --no-cache-dir --upgrade pip==24.3.1 && \
    pip install --no-cache-dir -r requirements.txt


FROM python:3.13-alpine AS production

WORKDIR /app

# Copy virtual environment from builder
COPY --from=builder /opt/venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

# Install curl for healthcheck
RUN apk add --no-cache curl

# Copy application code (pure API — no templates or static files)
COPY app.py config.py ./
COPY services/ ./services/
COPY repositories/ ./repositories/
COPY utils/ ./utils/

RUN addgroup -g 1000 cine && \
    adduser -D -u 1000 -G cine cine && \
    chown -R cine:cine /app

USER cine

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:8080/health || exit 1

ENTRYPOINT ["gunicorn", "--bind", "0.0.0.0:8080", "app:app"]