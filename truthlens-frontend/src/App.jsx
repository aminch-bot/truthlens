import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'

export default function App() {
  const [text, setText] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [health, setHealth] = useState('checking…')

  const api = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5001'

  // Check backend health once on load
  useEffect(() => {
    let cancelled = false
    axios.get(`${api}/health`)
      .then(() => !cancelled && setHealth('ok'))
      .catch(() => !cancelled && setHealth('down'))
    return () => { cancelled = true }
  }, [api])

  const analyze = async () => {
    setError(null); setLoading(true); setResult(null)
    try {
      const { data } = await axios.post(`${api}/analyze`, { text })
      setResult(data)
    } catch (e) {
      setError(e?.response?.data || e.message)
    } finally {
      setLoading(false)
    }
  }

  const onKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && text.trim() && !loading) {
      analyze()
    }
  }

  // --- Helpers to parse LLM output into Bias / Fallacy / Evidence buckets ---
  const parseTagged = (llmText) => {
    const buckets = { bias: [], fallacy: [], evidence: [] }
    if (!llmText) return buckets

    const lines = llmText
      .split('\n')
      .map(l => l.replace(/^\s*[-•]\s*/, '').trim())
      .filter(Boolean)

    for (const original of lines) {
      const lower = original.toLowerCase()

      // Try to extract "Source: <URL>" at end, else any URL in the line (fallback)
      let url = null
      const srcMatch = original.match(/Source:\s*(https?:\/\/\S+)/i)
      if (srcMatch) {
        url = srcMatch[1]
      } else {
        const anyUrl = original.match(/https?:\/\/\S+/i)
        url = anyUrl ? anyUrl[0] : null
      }

      // Remove "Source: <URL>" from the display text if present
      const textOnly = original.replace(/\s*Source:\s*https?:\/\/\S+$/i, '').trim()

      const item = { line: textOnly, url, original }

      if (/\[fallacy:/i.test(original)) {
        buckets.fallacy.push(item)
      } else if (/\[bias:/i.test(original)) {
        buckets.bias.push(item)
      } else if (/\[evidence:/i.test(original)) {
        buckets.evidence.push(item)
      } else {
        // If not explicitly tagged, drop it into Evidence as a sensible default
        buckets.evidence.push(item)
      }
    }

    return buckets
  }

  const groups = useMemo(() => parseTagged(result?.llm_analysis), [result?.llm_analysis])

  return (
    <div style={{ maxWidth: 900, margin: '40px auto', padding: 16, fontFamily: 'system-ui, Arial' }}>
      <h1 style={{ marginBottom: 8 }}>TruthLens</h1>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', color: '#666', fontSize: 13, marginBottom: 12 }}>
        <span>API: {api}</span>
        <span>•</span>
        <span>Health: {health === 'ok'
          ? <span style={{ color: '#0a7d39' }}>ok</span>
          : health === 'down'
            ? <span style={{ color: '#b00020' }}>down</span>
            : <span>{health}</span>}
        </span>
        <span style={{ marginLeft: 'auto' }}>Tip: press <kbd>Ctrl</kbd>+<kbd>Enter</kbd> to analyze</span>
      </div>

      <p>Paste a tweet/headline/post below and click <b>Analyze</b>.</p>

      <textarea
        value={text}
        onChange={e=>setText(e.target.value)}
        onKeyDown={onKeyDown}
        rows={7}
        style={{ width: '100%', padding: 10, fontSize: 14, borderRadius: 8, border: '1px solid #ccc' }}
        placeholder="Type something to analyze…"
      />
      <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
        <button onClick={analyze} disabled={loading || !text.trim()} style={{ padding: '10px 16px', borderRadius: 8 }}>
          {loading ? 'Analyzing…' : 'Analyze'}
        </button>
        <small style={{ color: '#666' }}>Characters: {text.length}</small>
      </div>

      {error && (
        <pre style={{ background: '#ffe9e9', color: '#900', padding: 12, borderRadius: 8, marginTop: 16 }}>
{typeof error === 'string' ? error : JSON.stringify(error, null, 2)}
        </pre>
      )}

      {result && (
        <div style={{ marginTop: 16, display: 'grid', gap: 16 }}>
          {/* LLM Summary (raw) */}
          {result.llm_analysis && (
            <div style={{ padding: 12, border: '1px solid #ddd', borderRadius: 8 }}>
              <h3 style={{ marginTop: 0 }}>LLM summary (grounded in sources)</h3>
              <pre style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{result.llm_analysis}</pre>
            </div>
          )}

          {/* Parsed sections */}
          {(groups.bias.length > 0 || groups.fallacy.length > 0 || groups.evidence.length > 0) && (
            <>
              {groups.bias.length > 0 && (
                <div style={{ padding: 12, border: '1px solid #ddd', borderRadius: 8 }}>
                  <h3 style={{ marginTop: 0 }}>Bias</h3>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {groups.bias.map((b, i) => (
                      <li key={i}>
                        {b.line}{' '}
                        {b.url && <a href={b.url} target="_blank" rel="noreferrer">[Source]</a>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {groups.fallacy.length > 0 && (
                <div style={{ padding: 12, border: '1px solid #ddd', borderRadius: 8 }}>
                  <h3 style={{ marginTop: 0 }}>Logical fallacies</h3>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {groups.fallacy.map((f, i) => (
                      <li key={i}>
                        {f.line}{' '}
                        {f.url && <a href={f.url} target="_blank" rel="noreferrer">[Source]</a>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {groups.evidence.length > 0 && (
                <div style={{ padding: 12, border: '1px solid #ddd', borderRadius: 8 }}>
                  <h3 style={{ marginTop: 0 }}>Evidence & context</h3>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {groups.evidence.map((e, i) => (
                      <li key={i}>
                        {e.line}{' '}
                        {e.url && <a href={e.url} target="_blank" rel="noreferrer">[Source]</a>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          {/* LLM Error (if any) */}
          {result.llm_error && !result.llm_analysis && (
            <div style={{ padding: 12, border: '1px solid #f5c2c7', background: '#fff5f5', borderRadius: 8 }}>
              <h3 style={{ marginTop: 0, color: '#b00020' }}>LLM summary is unavailable</h3>
              <pre style={{ whiteSpace: 'pre-wrap', margin: 0, color: '#b00020' }}>{result.llm_error}</pre>
            </div>
          )}

          {/* Red Flags */}
          {Array.isArray(result.flags) && result.flags.length > 0 && (
            <div style={{ padding: 12, border: '1px solid #ddd', borderRadius: 8 }}>
              <h3 style={{ marginTop: 0 }}>Red flags</h3>
              <ul>{result.flags.map((f, i) => <li key={i}>{f}</li>)}</ul>
            </div>
          )}

          {/* Fact Checks */}
          {Array.isArray(result.fact_checks) && result.fact_checks.length > 0 && (
            <div style={{ padding: 12, border: '1px solid #ddd', borderRadius: 8 }}>
              <h3 style={{ marginTop: 0 }}>Fact checks (Google Fact Check Tools)</h3>
              {result.fact_checks.slice(0, 5).map((c, i) => (
                <div key={i} style={{ padding: 12, border: '1px solid #eee', borderRadius: 8, marginBottom: 12 }}>
                  <div style={{ fontWeight: 600, marginBottom: 6 }}>{c.text}</div>
                  {Array.isArray(c.reviews) && c.reviews.length > 0 ? (
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      {c.reviews.slice(0, 3).map((r, j) => (
                        <li key={j} style={{ marginBottom: 6 }}>
                          <div><strong>{r.publisher}</strong>{r.rating ? ` — ${r.rating}` : ''}</div>
                          {r.title && <div>{r.title}</div>}
                          {r.url && <div><a href={r.url} target="_blank" rel="noreferrer">{r.url}</a></div>}
                        </li>
                      ))}
                    </ul>
                  ) : <div style={{ color: '#666' }}>No review details.</div>}
                </div>
              ))}
            </div>
          )}

          {/* Wikipedia */}
          {Array.isArray(result.wikipedia) && result.wikipedia.length > 0 && (
            <div style={{ padding: 12, border: '1px solid #ddd', borderRadius: 8 }}>
              <h3 style={{ marginTop: 0 }}>Related Wikipedia pages</h3>
              <ul>
                {result.wikipedia.slice(0, 5).map((w, i) => (
                  <li key={i}><a href={w.url} target="_blank" rel="noreferrer">{w.title}</a></li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
