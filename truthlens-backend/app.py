
from flask import Flask, request, jsonify
from dotenv import load_dotenv
import os, requests

# Optional: OpenAI
try:
    from openai import OpenAI
except Exception:
    OpenAI = None

load_dotenv()
from flask_cors import CORS  

app = Flask(__name__)

CORS(app)
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
FACTCHECK_API_KEY = os.getenv("FACTCHECK_API_KEY")

client = None
if OPENAI_API_KEY and OpenAI:
    client = OpenAI(api_key=OPENAI_API_KEY)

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
            timeout=10,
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
        return [{"error": str(e)}]

def factcheck_search(query: str, limit: int = 5):
    """Google Fact Check Tools API (optional)"""
    if not FACTCHECK_API_KEY:
        return []
    try:
        resp = requests.get(
            "https://factchecktools.googleapis.com/v1alpha1/claims:search",
            params={
                "query": query,
                "pageSize": limit,
                "key": FACTCHECK_API_KEY
            },
            timeout=10,
        )
        data = resp.json()
        claims = data.get("claims", [])
        out = []
        for c in claims:
            text = c.get("text")
            claim_review = c.get("claimReview", [])
            reviews = []
            for cr in claim_review:
                reviews.append({
                    "publisher": cr.get("publisher", {}).get("name"),
                    "url": cr.get("url"),
                    "title": cr.get("title"),
                    "rating": cr.get("textualRating"),
                })
            out.append({"text": text, "reviews": reviews})
        return out
    except Exception as e:
        return [{"error": str(e)}]

@app.post("/analyze")
def analyze():
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()

    if not text:
        return jsonify({"error": "Missing required field 'text'"}), 400

    # Step 1: naive heuristics
    red_flags = []
    if any(x in text.lower() for x in ["100%", "guaranteed", "shocking", "you won't believe"]):
        red_flags.append("Sensational or absolute language detected.")

    # Step 2: external lookups
    wiki = wikipedia_search(text)
    checks = factcheck_search(text)

    # Step 3: (optional) LLM analysis
    llm_analysis = None
    if client:
        msg = [
            {"role": "system", "content": "You are a cautious misinformation analyst. You look for unverifiable claims, missing sources, logical fallacies, and bias. You never assert facts you cannot source."},
            {"role": "user", "content": f"Analyze this content for potential misinformation or bias. Return concise bullet points.\n\nCONTENT:\n{text}"}
        ]
        try:
            completion = client.chat.completions.create(
                model=OPENAI_MODEL,
                messages=msg,
                temperature=0.2,
            )
            llm_analysis = completion.choices[0].message.content
        except Exception:
            llm_analysis = None


    return jsonify({
        "input": text,
        "flags": red_flags,
        "wikipedia": wiki,
        "fact_checks": checks,
        "llm_analysis": llm_analysis
    }), 200

if __name__ == "__main__":
    port = int(os.getenv("PORT", "5001"))
    host = os.getenv("HOST", "127.0.0.1")
    app.run(host=host, port=port, debug=True)
