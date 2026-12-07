import { useState, useRef, useEffect } from 'react'
import { ask } from './api'

export default function Chat() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const bottom = useRef(null)

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, busy])

  async function send(e) {
    e.preventDefault()
    const q = input.trim()
    if (!q || busy) return
    setInput('')
    setMessages(m => [...m, { role: 'user', text: q }])
    setBusy(true)
    try {
      const res = await ask(q)
      setMessages(m => [...m, { role: 'assistant', text: res.answer, sources: res.sources }])
    } catch (err) {
      setMessages(m => [...m, { role: 'assistant', text: 'Error: ' + err.message, sources: [] }])
    } finally { setBusy(false) }
  }

  return (
    <main className="chat">
      <div className="messages">
        {messages.length === 0 && (
          <p className="muted">Ask a question about the approved documents, for example “What were the recommendations?”</p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={'msg ' + m.role}>
            <p>{m.text}</p>
            {m.sources?.length > 0 && (
              <details>
                <summary>{m.sources.length} sources</summary>
                {m.sources.map(s => (
                  <div className="source" key={s.ref}>
                    <strong>[{s.ref}] {s.document}</strong>
                    {s.section && <> · {s.section}</>}
                    {s.page && <> · page {s.page}</>}
                    <span className="muted"> · match {s.score}</span>
                    <blockquote>{s.excerpt}…</blockquote>
                  </div>
                ))}
              </details>
            )}
          </div>
        ))}
        {busy && <p className="muted">Searching the documents…</p>}
        <div ref={bottom} />
      </div>
      <form onSubmit={send}>
        <input value={input} onChange={e => setInput(e.target.value)} placeholder="Ask a question…" />
        <button disabled={busy}>Send</button>
      </form>
    </main>
  )
}