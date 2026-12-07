import { useEffect, useState } from 'react'
import { getSession, login, logout } from './api'
import Chat from './Chat'
import Documents from './Documents'

export default function App() {
  const [session, setSession] = useState(null)
  const [tab, setTab] = useState('chat')

  useEffect(() => { getSession().then(setSession).catch(() => setSession({ authenticated: false })) }, [])

  if (!session) return <p className="muted">Loading…</p>
  if (!session.authenticated) return <Login onLogin={setSession} />

  return (
    <div className="app">
      <header>
        <h1>Konza Assist</h1>
        <nav>
          <button className={tab === 'chat' ? 'active' : ''} onClick={() => setTab('chat')}>Ask</button>
          <button className={tab === 'docs' ? 'active' : ''} onClick={() => setTab('docs')}>Documents</button>
        </nav>
        <span className="muted">{session.username}</span>
        <button onClick={async () => { await logout(); setSession({ authenticated: false }) }}>Log out</button>
      </header>
      {tab === 'chat' ? <Chat /> : <Documents isStaff={session.is_staff} />}
    </div>
  )
}

function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    try {
      const u = await login(username, password)
      onLogin({ authenticated: true, ...u })
    } catch (err) { setError(err.message) }
  }

  return (
    <form className="login" onSubmit={submit}>
      <h1>Konza Assist</h1>
      <p className="muted">Ask. Retrieve. Understand. Verify.</p>
      <input placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} autoFocus />
      <input placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
      {error && <p className="error">{error}</p>}
      <button type="submit">Sign in</button>
    </form>
  )
}