import { useState } from 'react'
import { sendFeedback } from './api'

export default function Feedback({ queryId }) {
  const [state, setState] = useState(null) // null | 'up' | 'down' | 'sent'
  const [issue, setIssue] = useState('inaccurate')
  const [comment, setComment] = useState('')

  if (!queryId) return null
  if (state === 'sent') return <p className="muted fb-note">Thanks for the feedback.</p>

  const up = async () => { setState('up'); await sendFeedback({ query_id: queryId, rating: 1 }).catch(() => {}) }
  const submit = async () => {
    await sendFeedback({ query_id: queryId, rating: -1, issue, comment }).catch(() => {})
    setState('sent')
  }

  return (
    <div className="fb">
      <div className="fb-row">
        <button className={'chip' + (state === 'up' ? ' on' : '')} onClick={up}>👍 Helpful</button>
        <button className={'chip' + (state === 'down' ? ' on' : '')} onClick={() => setState('down')}>👎 Not helpful</button>
      </div>
      {state === 'down' && (
        <div className="fb-form">
          <select className="field" value={issue} onChange={e => setIssue(e.target.value)}>
            <option value="inaccurate">Inaccurate answer</option>
            <option value="outdated">Outdated document</option>
            <option value="incomplete">Incomplete answer</option>
            <option value="other">Other</option>
          </select>
          <input className="field" placeholder="Optional comment" value={comment} onChange={e => setComment(e.target.value)} />
          <button className="btn" onClick={submit}>Send</button>
        </div>
      )}
    </div>
  )
}