FROM node:26-bookworm-slim AS frontend-build

WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.15-slim AS runtime

COPY --from=ghcr.io/astral-sh/uv:0.12.22 /uv /uvx /bin/
WORKDIR /app/backend
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY backend/app ./app
COPY --from=frontend-build /app/frontend/out /app/frontend/out

RUN groupadd --system --gid 10001 prelegal \
    && useradd --system --uid 10001 --gid prelegal --home-dir /app prelegal \
    && mkdir -p /app/backend/data \
    && chown -R prelegal:prelegal /app

EXPOSE 8000
USER prelegal
CMD ["/app/backend/.venv/bin/uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
