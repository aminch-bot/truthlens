
# TruthLens Backend (Flask)

Minimal Flask API to analyze short text for potential misinformation signals.

## Quickstart (Windows PowerShell)

```powershell
# 1) Clone or unzip this folder
cd truthlens-backend

# 2) Create & activate a virtual environment (Python 3.11+ recommended)
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1

# 3) Install dependencies
pip install -r requirements.txt

# 4) Configure environment
copy .env.example .env
# Edit .env and paste your keys (never commit real keys)

# 5) Run
python app.py
# or: set FLASK_APP=app.py; flask run --port 5001
```

## API

### `GET /health`
Health check endpoint.

### `POST /analyze`
Body:
```json
{"text": "Your tweet/headline here"}
```

Returns JSON with simple heuristics, Wikipedia search, optional Google Fact Check results,
and optional LLM analysis (if `OPENAI_API_KEY` is provided).

## Notes
- Do **NOT** share your API keys. Use `.env` and environment variables.
- For Fact Check Tools API, create a key in Google Cloud and enable the API.
- Frontend can call this API from `http://localhost:5001/analyze` during local dev.
