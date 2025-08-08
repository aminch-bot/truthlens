import { useState } from 'react'
import axios from 'axios'

export default function App() {
  const [text, setText] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const api = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5001'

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

  return (
    <div style={{ maxWidth: 900, margin: '40px auto', padding: 16, fontFamily: 'system-ui, Arial' }}>
      <h1>TruthLens</h1>
      <p>Paste a tweet/headline/post below and click <b>Analyze</b>.</p>

      <textarea
        value={text}
        onChange={e=>setText(e.target.value)}
        rows={7}
        style={{ width: '100%', padding: 10, fontSize: 14, borderRadius: 8, border: '1px solid #ccc' }}
        placeholder="Type something to analyze…"
      />
      <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
        <button onClick={analyze} disabled={loading || !text.trim()} style={{ padding: '10px 16px', borderRadius: 8 }}>
          {loading ? 'Analyzing…' : 'Analyze'}
        </button>
        <small style={{ color: '#666' }}>API: {api}</small>
      </div>

      {error && (
        <pre style={{ background: '#ffe9e9', color: '#900', padding: 12, borderRadius: 8, marginTop: 16 }}>
{typeof error === 'string' ? error : JSON.stringify(error, null, 2)}
        </pre>
      )}

      {result && (
        <div style={{ marginTop: 16, display: 'grid', gap: 16 }}>
          {Array.isArray(result.flags) && result.flags.length > 0 && (
            <div style={{ padding: 12, border: '1px solid #ddd', borderRadius: 8 }}>
              <h3 style={{ marginTop: 0 }}>Red flags</h3>
              <ul>{result.flags.map((f, i) => <li key={i}>{f}</li>)}</ul>
            </div>
          )}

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
