# Prelegal

A local workspace for drafting, saving, and reviewing mutual NDA drafts.

## Start the app

Docker is required. Start it with `scripts/start-mac.sh`, `scripts/start-linux.sh`, or `scripts/start-windows.ps1`. Open `http://localhost:8000`. Stop it with the matching `stop-*.sh` or `stop-windows.ps1` script.

## Data and legal notice

Accounts and saved drafts live in a temporary SQLite database that is recreated whenever the backend starts. After a restart, users must register again and previous drafts are gone. NDA output is a draft, not legal advice, and must be reviewed by qualified legal counsel before signing or use.

## Checks

Run `uv run pytest` from `backend/`. Run `npm run typecheck` and `npm run build` from `frontend/`.
