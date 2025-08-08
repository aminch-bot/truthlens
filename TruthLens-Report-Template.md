
# TruthLens — Reflective Report (5–8 pages)

Template: fill in your reflections (what you learned, what you would change), add screenshots, and link to your repo.

## 1) Purpose & Problem Statement
- What misinformation problem does TruthLens address?
- Who is the target user, and what is the primary use case?

## 2) System Design & Architecture
- Describe the components and how they interact.
- Include an architecture diagram (paste a screenshot from the README diagram).
- Key design choices (Flask + Vite, API-first, external reputable sources).

## 3) AI Usage & Limitations
- ClaimReview (Google Fact Check Tools API): how you query claims, how results are displayed, and why it is a reputable source.
- Wikipedia (MediaWiki Search): how related pages provide context; note that Wikipedia itself cites sources.
- LLM (optional): if you enable it, scope it to summarization/explanations, not truth adjudication. Note limits (hallucinations, quota).

### Prompts (if LLM used)
- System prompt and user prompt examples.
- Guardrails to avoid ungrounded assertions.

### Limitations & Risks
- API coverage gaps (some claims may not have reviews).
- Biases in source coverage and language.
- Network/latency constraints.

## 4) Implementation Notes & Key Decisions
- Windows setup, Python venv, port conflicts, CORS.
- Error handling (e.g., OpenAI 429 quota → set llm_analysis=null).
- Output schema choices and UI card layout.

## 5) Biases & Cognitive Pitfalls (>=3)
- Confirmation bias: tendency to interpret results that support expectations; mitigations (show multiple sources, avoid default verdicts).
- Framing effect: sensational language may sway perception; mitigations (neutral UI copy, explain flags).
- Recency bias: recent claims dominate; mitigations (surface publisher/time where available).
- Optional: availability heuristic, anchoring, group polarization.

## 6) Ethics & Responsible Use
- Why the tool avoids making absolute truth claims.
- Transparency: show sources, publisher names, and direct links.
- Privacy and API key handling; rate limits; fair use of content.

## 7) Testing & Evaluation
- Test prompts used (benign, misleading, sensational).
- Screenshots of successful analyses (fact checks + Wikipedia + flags).
- Known failure cases and future tests.

## 8) Future Work
- Source diversification (e.g., more fact-check orgs).
- Confidence signals (count of agreeing reviews, recency).
- UI polish (badges, history, export to PDF).

## 9) Collaboration & Workflow (if applicable)
- Division of work and review process.
- GitHub link to repository and commit history.

## References
- Flask Quickstart — https://flask.palletsprojects.com/en/stable/quickstart/
- Flask-CORS — https://flask-cors.readthedocs.io/en/latest/
- MediaWiki API: Search — https://www.mediawiki.org/wiki/API:Search
- Google Fact Check Tools API — https://developers.google.com/fact-check/tools/api
- Vite server options — https://vite.dev/config/server-options
- Axios getting started — https://axios-http.com/docs/intro
- Git docs — https://git-scm.com/doc
