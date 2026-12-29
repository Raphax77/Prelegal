# Prelegal frontend

The Next.js app exports static pages that FastAPI serves with the account and saved-draft API.

For the complete app, use the Docker start/stop scripts in the repository root. For frontend development, run the backend with `uv run uvicorn app.main:app --host 127.0.0.1 --port 8000` from `backend/`, then run `npm install` and `npm run dev` from `frontend/`. Do not enable backend reload while preserving drafts: every backend process start clears the temporary database.

Run `npm run typecheck` and `npm run build` before submitting changes. Accounts and saved drafts are reset whenever the backend starts. Draft documents are not legal advice and should be reviewed by qualified counsel before signing or use.
