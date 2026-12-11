import { useEffect, useState } from 'react';
import { getSession, login, logout, listDocuments } from './api';
import Chat from './Chat';
import Documents from './Documents';
import './App.css';

const initials = (name = '') => (name || '').slice(0, 2).toUpperCase();

// --- ICONS ---
const Svg = ({ children, size = 18, stroke = '#64748b' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);
const IconTree = () => (
  <Svg size={32} stroke="#107c41"><path d="M12 22v-7l-2-2" /><path d="M12 15l2-2" /><path d="M12 15v7" /><path d="M12 11a4 4 0 0 0-4-4 4 4 0 0 0-4 4 3 3 0 0 0 3 3h10a3 3 0 0 0 3-3 4 4 0 0 0-4-4 4 4 0 0 0-4 4Z" /></Svg>
);
const IconUser = () => (<Svg><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></Svg>);
const IconLock = () => (<Svg><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></Svg>);
const IconEye = () => (<Svg><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></Svg>);
const IconEyeOff = () => (<Svg><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" /><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" /><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" /><line x1="2" x2="22" y1="2" y2="22" /></Svg>);
const IconArrowRight = ({ size = 18 }) => (<Svg size={size} stroke="currentColor"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></Svg>);
const IconGoogle = () => (
  <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
);
const IconMicrosoft = () => (
  <svg width="18" height="18" viewBox="0 0 23 23"><path fill="#f35325" d="M1 1h10v10H1z" /><path fill="#81bc06" d="M12 1h10v10H12z" /><path fill="#05a6f0" d="M1 12h10v10H1z" /><path fill="#ffba08" d="M12 12h10v10H12z" /></svg>
);
const IconShield = () => (<Svg size={20} stroke="#107c41"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></Svg>);
const IconRocket = () => (<Svg size={20} stroke="#107c41"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" /><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" /><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" /><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" /></Svg>);
const IconUsers = () => (<Svg size={20} stroke="#107c41"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></Svg>);

// --- APP ---
export default function App() {
  const [session, setSession] = useState(null);
  const [page, setPage] = useState('home');
  const [seed, setSeed] = useState(null);

  useEffect(() => {
    getSession().then(setSession).catch(() => setSession({ authenticated: false }));
  }, []);

  if (!session) return <p style={{ padding: 24, fontFamily: 'sans-serif' }}>Loading…</p>;
  if (!session.authenticated) return <Login onLogin={setSession} />;

  const go = (p, question = null) => { setSeed(question); setPage(p); };
  const nav = [['home', '🏠', 'Dashboard'], ['chat', '💬', 'Ask Konza Assist'], ['kb', '📚', 'Knowledge Base']];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-side">
          <IconTree />
          <div><b>KONZA</b><small>ASSIST</small></div>
        </div>
        <div className="nav-links">
          {nav.map(([id, icon, label]) => (
            <button key={id} className={`nav-btn ${page === id ? 'active' : ''}`} onClick={() => go(id)}>
              <span>{icon}</span>{label}
            </button>
          ))}
        </div>
        <div className="user-box">
          <div className="avatar">{initials(session.username)}</div>
          <div className="who">{session.username}<span>{session.is_staff ? 'Admin' : 'Staff'}</span></div>
          <button
            className="link-btn"
            onClick={async () => {
              try { await logout(); } finally { setSession({ authenticated: false }); }
            }}
          >
            Log out
          </button>
        </div>
      </aside>
      <div className="content-area">
        {page === 'home' && <Home name={session.username} go={go} />}
        {page === 'chat' && <Chat key={seed || 'chat'} seed={seed} />}
        {page === 'kb' && <Documents isStaff={session.is_staff} />}
      </div>
    </div>
  );
}

// --- HOME ---
function Home({ name, go }) {
  const [docs, setDocs] = useState([]);

  useEffect(() => {
    listDocuments().then(d => setDocs(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const ready = docs.filter(d => d.processing_status === 'ready' && d.is_approved).length;
  const pending = docs.filter(d => !d.is_approved).length;
  const cats = new Set(docs.map(d => d.category)).size;

  return (
    <div className="home-container">
      <div className="header-section">
        <h2>Welcome back, {name}!</h2>
        <p className="text-muted">Ask questions about approved Konza documents and verify every answer.</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><b>{docs.length}</b><span>Documents</span></div>
        <div className="stat-card"><b>{ready}</b><span>Searchable</span></div>
        <div className="stat-card"><b>{pending}</b><span>Awaiting approval</span></div>
        <div className="stat-card"><b>{cats}</b><span>Categories</span></div>
      </div>

      <div className="hero-banner">
        <h2>Konza Assist</h2>
        <p>Ask. Retrieve. Understand. Verify. Answers come only from approved documents, with sources.</p>
        <button className="primary-btn" onClick={() => go('chat')}>Start chat <IconArrowRight /></button>
      </div>

      <div className="actions-grid">
        <button className="action-card" onClick={() => go('chat', 'Summarize the recommendations in the documents')}>
          <span className="action-ico">📝</span>
          <div><b>Summarize recommendations</b><small>Get quick overviews</small></div>
        </button>
        <button className="action-card" onClick={() => go('chat', 'Which documents mention verification?')}>
          <span className="action-ico">🔎</span>
          <div><b>Find a document</b><small>Search the knowledge base</small></div>
        </button>
        <button className="action-card" onClick={() => go('kb')}>
          <span className="action-ico">📚</span>
          <div><b>Browse knowledge base</b><small>View all resources</small></div>
        </button>
      </div>
    </div>
  );
}

// --- LOGIN ---
function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u = await login(username, password);
      onLogin({ authenticated: true, ...u });
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrapper">
      <section className="login-hero">
        <div className="hero-overlay"></div>
        <div className="hero-content">
          <div className="brand-top">
            <IconTree />
            <div>
              <div className="brand-name">KONZA</div>
              <div className="brand-sub">TECHNOLOGIES</div>
            </div>
          </div>

          <div className="hero-text">
            <h1>Welcome to<br /><span>Konza Assist</span></h1>
            <p className="tagline">Innovate • Collaborate • Transform</p>
            <p className="description">Your smart workspace for finding and understanding approved institutional documents at Konza Technopolis.</p>

            <ul className="features-list">
              <li>
                <div className="icon-bubble"><IconRocket /></div>
                <div><b>Find answers faster</b><br /><small>Ask in plain language.</small></div>
              </li>
              <li>
                <div className="icon-bubble"><IconUsers /></div>
                <div><b>Always cited</b><br /><small>Every answer shows its source.</small></div>
              </li>
              <li>
                <div className="icon-bubble"><IconShield /></div>
                <div><b>Stay secure</b><br /><small>Access follows document permissions.</small></div>
              </li>
            </ul>
          </div>

          <div className="hero-quote">
            <span className="quote-mark">“</span>
            <p>Building a smarter, more innovative Kenya together.</p>
          </div>
        </div>
      </section>

      <section className="login-side">
        <div className="login-card">
          <div className="tabs">
            <button type="button" className="tab active"><IconArrowRight /> Login</button>
            <button type="button" className="tab" disabled title="Coming soon"><IconUsers /> Sign Up</button>
          </div>

          <div className="form-header">
            <h2>Welcome Back!</h2>
            <p>Sign in to continue to your Konza Assist account.</p>
          </div>

          <form onSubmit={submit} className="login-form">
            <div className="input-group">
              <span className="input-icon"><IconUser /></span>
              <input
                type="text"
                placeholder="Username"
                autoComplete="username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <span className="input-icon"><IconLock /></span>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Password"
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="eye-btn"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword(s => !s)}
              >
                {showPassword ? <IconEye /> : <IconEyeOff />}
              </button>
            </div>

            <div className="form-options">
              <span className="forgot-link" title="Contact your administrator to reset your password">Forgot password?</span>
            </div>

            {error && <p className="error-msg">{error}</p>}

            <button type="submit" className="submit-btn" disabled={busy}>
              {busy ? 'Signing in…' : <><IconArrowRight /> Login</>}
            </button>
          </form>

          <div className="divider"><span>OR</span></div>

          <div className="social-login">
            <button type="button" className="social-btn" disabled title="Coming soon"><IconGoogle /> Google</button>
            <button type="button" className="social-btn" disabled title="Coming soon"><IconMicrosoft /> Microsoft</button>
          </div>

          <p className="signup-footer">
            Don't have an account? Contact your administrator.
          </p>
        </div>
      </section>
    </div>
  );
}