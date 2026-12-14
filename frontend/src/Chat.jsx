import { useState, useRef, useEffect } from 'react'
import { ask } from './api'
import Feedback from './Feedback'

const SUGGESTIONS = [
  'What were the recommendations?',
  'Were there any exam malpractice cases?',
  'Which institutions were visited?',
  'How many candidates were verified at Belgut?',
]

export default function Chat({ seed }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const bottom = useRef(null)
  const started = useRef(false)

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, busy])
  useEffect(() => {
    if (seed && !started.current) { started.current = true; send(seed) }
  }, [seed])

  async function send(question) {
    const q = question.trim()
    if (!q || busy) return
    setInput('')
    setMessages(m => [...m, { role: 'user', text: q }])
    setBusy(true)
    try {
      const res = await ask(q)
      setMessages(m => [...m, {
        role: 'assistant',
        text: res.answer,
        sources: res.sources,
        queryId: res.query_id,
      }])
    } catch (err) {
      setMessages(m => [...m, { role: 'assistant', text: err.message, sources: [] }])
    } finally { setBusy(false) }
  }

  return (
    <div className="chat-wrap">
      <div className="chat-head">
        <div className="avatar" style={{ background: 'var(--primary-green)', color: '#fff' }}>K</div>
        <div><b>Konza Assist</b> <span className="online">● Online</span></div>
      </div>
      <div className="messages">
        {messages.length === 0 && (
          <div className="row assistant">
            <div>
              <div className="bubble">Hello! 👋 Ask me anything about the approved documents. I will answer only from them and show my sources.</div>
              <div className="chips">
                {SUGGESTIONS.map(s => <button key={s} className="chip" onClick={() => send(s)}>{s}</button>)}
              </div>
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={'row ' + m.role}>
            <div className="bubble">
              {m.text}
              {m.sources?.length > 0 && (
                <details className="sources">
                  <summary>{m.sources.length} sources</summary>
                  {m.sources.map(s => (
                    <div className="source" key={s.ref}>
                      <b>[{s.ref}] {s.document}</b>
                      {s.section && <> · {s.section}</>}
                      {s.page && <> · page {s.page}</>}
                      <span className="muted"> · match {s.score}</span>
                      <blockquote>{s.excerpt}…</blockquote>
                    </div>
                  ))}
                </details>
              )}
              {m.role === 'assistant' && m.queryId && <Feedback queryId={m.queryId} />}
            </div>
          </div>
        ))}
        {busy && <p className="muted">Searching the documents…</p>}
        <div ref={bottom} />
      </div>
      <form className="composer" onSubmit={e => { e.preventDefault(); send(input) }}>
        <input className="field" value={input} onChange={e => setInput(e.target.value)} placeholder="Ask anything…" />
        <button className="btn send" disabled={busy} aria-label="Send">➤</button>
      </form>
    </div>
  )
}