import { useState } from 'react'
import { sendFeedback } from './api'

export default function Feedback({ queryId }) {
  const [state, setState] = useState(null) // null | 'up' | 'down' | 'sent'
  const [issue, setIssue] = useState('inaccurate')
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!queryId) return null
  if (state === 'sent') return <p className="muted fb-note">Thanks for the feedback.</p>

  async function send(payload, nextState) {
    setBusy(true); setError('')
    try {
      await sendFeedback({ query_id: queryId, ...payload })
      setState(nextState)
    } catch (err) {
      setError(err.message || 'Could not send feedback')
    } finally { setBusy(false) }
  }

  return (
    <div className="fb">
      <div className="fb-row">
        <button className={'chip' + (state === 'up' ? ' on' : '')} disabled={busy}
          onClick={() => send({ rating: 1 }, 'up')}>👍 Helpful</button>
        <button className={'chip' + (state === 'down' ? ' on' : '')} disabled={busy}
          onClick={() => setState('down')}>👎 Not helpful</button>
      </div>
      {state === 'down' && (
        <div className="fb-form">
          <select className="field" value={issue} onChange={e => setIssue(e.target.value)}>
            <option value="inaccurate">Inaccurate answer</option>
            <option value="outdated">Outdated document</option>
            <option value="incomplete">Incomplete answer</option>
            <option value="other">Other</option>
          </select>
          <input className="field" placeholder="Optional comment" value={comment}
            onChange={e => setComment(e.target.value)} />
          <button className="btn" disabled={busy}
            onClick={() => send({ rating: -1, issue, comment }, 'sent')}>Send</button>
        </div>
      )}
      {error && <p className="error-msg">{error}</p>}
    </div>
  )
}