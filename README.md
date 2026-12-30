# Prelegal

A local workspace for drafting, saving, and reviewing mutual NDA drafts.

## Start the app

Docker is required. Start it with `scripts/start-mac.sh`, `scripts/start-linux.sh`, or `scripts/start-windows.ps1`. Open `http://localhost:8000`. Stop it with the matching `stop-*.sh` or `stop-windows.ps1` script. AI chat requires `OPENROUTER_API_KEY` in the project-root `.env` file or the host environment; launchers pass only that key to a newly created container. Recreate an existing container after changing the key.

## Data and legal notice

Accounts and saved drafts live in a temporary SQLite database that is recreated whenever the backend starts. After a restart, users must register again and previous drafts are gone. Chat messages and current NDA fields are sent to OpenRouter for processing with Cerebras inference; Prelegal does not save the chat transcript, but third-party data policies may apply. Avoid unnecessary confidential details. NDA output is a draft, not legal advice, and must be reviewed by qualified legal counsel before signing or use.

## Checks

Run `uv run pytest` from `backend/`. Run `npm run typecheck` and `npm run build` from `frontend/`.
