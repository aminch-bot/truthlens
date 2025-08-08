from flask import Flask, request, jsonify
from dotenv import load_dotenv
import os, requests, traceback

# --- Load env early
load_dotenv()

# Optional: OpenAI (for grounded summaries)
try:
    from openai import OpenAI
except Exception:
    OpenAI = None

from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# --- ENV ---
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
FACTCHECK_API_KEY = os.getenv("FACTCHECK_API_KEY")

# Let the SDK read OPENAI_API_KEY from env if present
client = OpenAI() if (OpenAI and OPENAI_API_KEY) else None


@app.get("/health")
def health():
    return jsonify({"status": "ok"}), 200


def wikipedia_search(query: str, limit: int = 5):
    """Very simple Wikipedia search using MediaWiki API"""
    try:
        resp = requests.get(
            "https://en.wikipedia.org/w/api.php",
            params={
                "action": "query",
                "list": "search",
                "format": "json",
                "srsearch": query,
                "srlimit": limit,
            },
            timeout=15,
        )
        data = resp.json()
        results = data.get("query", {}).get("search", [])
        pages = []
        for r in results:
            title = r.get("title")
            page_url = f"https://en.wikipedia.org/wiki/{title.replace(' ', '_')}"
            pages.append({"title": title, "url": page_url, "snippet": r.get("snippet")})
        return pages
    except Exception as e:
        return [{"error": f"Wikipedia error: {e}"}]


def factcheck_search(query: str, limit: int = 5):
    """Google Fact Check Tools API (ClaimReview)"""
    if not FACTCHECK_API_KEY:
        return []
    try:
        resp = requests.get(
            "https://factchecktools.googleapis.com/v1alpha1/claims:search",
            params={
                "query": query,
                "pageSize": limit,
                "key": FACTCHECK_API_KEY,
            },
            timeout=15,
        )
        data = resp.json()
        claims = data.get("claims", [])
        out = []
        for c in claims:
            text = c.get("text")
            claim_review = c.get("claimReview", [])
            reviews = []
            for cr in claim_review:
                reviews.append(
                    {
                        "publisher": cr.get("publisher", {}).get("name"),
                        "url": cr.get("url"),
                        "title": cr.get("title"),
                        "rating": cr.get("textualRating"),
                    }
                )
            out.append({"text": text, "reviews": reviews})
        return out
    except Exception as e:
        return [{"error": f"FactCheck error: {e}"}]


@app.post("/analyze")
def analyze():
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()

    if not text:
        return jsonify({"error": "Missing required field 'text'"}), 400

    # Step 1: naive heuristics
    red_flags = []
    lowered = text.lower()
    if any(x in lowered for x in ["100%", "guaranteed", "shocking", "you won't believe", "you wont believe"]):
        red_flags.append("Sensational or absolute language detected.")

    # Step 2: external lookups
    wiki = wikipedia_search(text)
    checks = factcheck_search(text)

    # Step 3: LLM analysis (GROUND ONLY IN SOURCES WE FETCHED)
    fc_urls = []
    for c in checks:
        for r in c.get("reviews", []):
            url = r.get("url")
            if url:
                fc_urls.append(url)
    wiki_urls = [w.get("url") for w in wiki if w.get("url")]
    allowed_urls = [u for u in (fc_urls + wiki_urls) if u]

    llm_analysis = None
    llm_error = None

    if client and allowed_urls:
        messages = [
            {
                "role": "system",
                "content": (
                    "You are a cautious misinformation analyst. Use ONLY the URLs provided below. "
                    "Do NOT invent facts. Write 4–8 bullet points. "
                    "Explicitly tag items as [Bias: ...] or [Fallacy: ...] when applicable "
                    "(e.g., confirmation bias, selection bias, loaded language, cherry picking, "
                    "ad hominem, false cause, straw man, appeal to authority, whataboutism). "
                    "If it's neutral factual context or corrective info from a source, use [Evidence: ...]. "
                    "Each line MUST end with: Source: <URL> (URL must be from the allowed list). "
                    "If no supporting URL exists, skip that line."
                ),
            },
            {
                "role": "user",
                "content": (
                    f"CLAIM:\n{text}\n\nALLOWED SOURCES:\n" + "\n".join(allowed_urls)
                    + "\n\nInstructions: Only cite the URLs above. "
                      "Avoid verdicts; focus on what the sources actually say, the presence of bias/fallacies, "
                      "and what's unsupported."
                ),
            },
        ]
        try:
            print("Using OpenAI model:", OPENAI_MODEL)
            print("Allowed source URLs:", len(allowed_urls))
            completion = client.chat.completions.create(
                model=OPENAI_MODEL,
                temperature=0.2,
                messages=messages,
            )
            llm_analysis = completion.choices[0].message.content
        except Exception as e:
            llm_error = f"{type(e).__name__}: {e}"
            print("LLM error:", llm_error)
            traceback.print_exc()

    return jsonify(
        {
            "input": text,
            "flags": red_flags,
            "wikipedia": wiki,
            "fact_checks": checks,
            "llm_analysis": llm_analysis,
            "llm_error": llm_error,
        }
    ), 200


if __name__ == "__main__":
    port = int(os.getenv("PORT", "5001"))
    host = os.getenv("HOST", "127.0.0.1")
    print(f"Starting Flask on http://{host}:{port} ...")
    print("OpenAI key detected:", bool(OPENAI_API_KEY))
    print("FactCheck key detected:", bool(FACTCHECK_API_KEY))
    app.run(host=host, port=port, debug=True)
