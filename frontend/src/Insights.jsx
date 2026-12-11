import { useEffect, useState } from 'react'
import { getInsights } from './api'

export default function Insights() {
  const [d, setD] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => { getInsights().then(setD).catch(e => setErr(e.message)) }, [])
  if (err) return <p className="error-msg">{err}</p>
  if (!d) return <p className="muted">Loading…</p>

  return (
    <div className="home-container">
      <div className="header-section">
        <h2>Insights</h2>
        <p className="text-muted">Where the knowledge base is working and where it has gaps.</p>
      </div>
      <div className="stats-grid">
        <div className="stat-card"><b>{d.total_questions}</b><span>Questions asked</span></div>
        <div className="stat-card"><b>{d.answered}</b><span>Answered</span></div>
        <div className="stat-card"><b>{d.unanswered_count}</b><span>Not found (gaps)</span></div>
        <div className="stat-card"><b>{d.helpful}/{d.not_helpful}</b><span>👍 / 👎</span></div>
      </div>

      <h3>Unanswered questions</h3>
      <p className="muted">Candidates for new documents.</p>
      <div className="doc-list">
        {d.unanswered.length === 0 && <p className="muted">None yet.</p>}
        {d.unanswered.map((q, i) => <div key={i} className="card"><b>{q.question}</b> <span className="muted">· {q.date}</span></div>)}
      </div>

      <h3 style={{ marginTop: 24 }}>Flagged answers</h3>
      <div className="doc-list">
        {d.flagged.length === 0 && <p className="muted">None yet.</p>}
        {d.flagged.map((f, i) => (
          <div key={i} className="card">
            <b>{f.question}</b> <span className="badge warn">{f.issue || 'not helpful'}</span>
            <p className="muted" style={{ margin: '6px 0' }}>{f.answer}</p>
            {f.comment && <p>“{f.comment}”</p>}
          </div>
        ))}
      </div>

      <h3 style={{ marginTop: 24 }}>Most used documents</h3>
      <div className="doc-list">
        {d.top_documents.map((t, i) => <div key={i} className="card">{t.title} <span className="badge">{t.count} retrievals</span></div>)}
      </div>
    </div>
  )
}