
# TruthLens

Minimal misinformation triage tool. Paste a claim; get:
- Red-flag heuristics (sensational language)
- Reputable external sources:
  - Google Fact Check Tools (ClaimReview) — publishers, ratings, links
  - Wikipedia (MediaWiki Search) — related pages
- (Optional) LLM summary (disabled by default)

## Architecture

```
[React (Vite)]  →  POST /analyze  →  [Flask API]
                         |                |
                         |                ├─ MediaWiki Search (Wikipedia)
                         |                └─ Google Fact Check Tools (ClaimReview)
```

## Prereqs

- Python 3.11+
- Node 18+
- Google Cloud API key with Fact Check Tools API enabled

## Quickstart

### Backend
```powershell
cd truthlens-backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

copy .env.example .env
# set FACTCHECK_API_KEY=... (leave OPENAI_API_KEY empty to skip LLM)

python app.py
# http://127.0.0.1:5001/health → {"status":"ok"}
```

### Frontend
```powershell
cd truthlens-frontend
copy .env.example .env   # VITE_API_URL=http://127.0.0.1:5001
npm install
npm run dev    # Vite prints the exact URL (http://127.0.0.1:5173 or next free port)
```

## API

### GET /health
200 → {"status":"ok"}

### POST /analyze
Body:
```json
{"text": "Your tweet/headline here"}
```
Response:
```json
{
  "input": "...",
  "flags": ["..."],
  "wikipedia": [{"title":"...","url":"...","snippet":"..."}],
  "fact_checks": [{"text":"...","reviews":[{"publisher":"...","url":"...","rating":"..."}]}],
  "llm_analysis": null
}
```

## Testing

PowerShell:
```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:5001/analyze `
  -Body (@{text="5G causes COVID-19"} | ConvertTo-Json) `
  -ContentType 'application/json' | ConvertTo-Json -Depth 6
```

Or import truthlens.postman_collection.json into Postman. Set {{base}} = http://127.0.0.1:5001.

## Notes

- CORS: add `from flask_cors import CORS; CORS(app)` on the backend to allow browser calls.
- Keys: never commit .env. Rotate leaked keys immediately.

## References (official docs)
- Flask Quickstart — https://flask.palletsprojects.com/en/stable/quickstart/
- Flask-CORS — https://flask-cors.readthedocs.io/en/latest/
- MediaWiki API: Search — https://www.mediawiki.org/wiki/API:Search
- Google Fact Check Tools API — https://developers.google.com/fact-check/tools/api
- Vite server options — https://vite.dev/config/server-options
- Axios getting started — https://axios-http.com/docs/intro
- Git docs — https://git-scm.com/doc
