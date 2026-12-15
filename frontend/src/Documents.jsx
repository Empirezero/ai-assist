import { useEffect, useState } from 'react'
import { listDocuments, uploadDocument } from './api'

const CATEGORIES = ['policy', 'procedure', 'guideline', 'manual', 'technical', 'project', 'training', 'faq', 'other']

export default function Documents({ isStaff }) {
  const [docs, setDocs] = useState([])
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => listDocuments().then(setDocs).catch(e => setMsg(e.message))
  useEffect(() => { load() }, [])

  const working = docs.some((d) =>
    ["pending", "processing"].includes(d.processing_status),
  );
  useEffect(() => {
    if (!working) return;
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [working]);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const form = e.target;
      const doc = await uploadDocument(new FormData(form));
      setMsg(
        `Uploaded “${doc.title}”. It is queued for indexing and will become searchable once indexed and approved.`,
      );
      form.reset();
      load();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  const shown = docs.filter(d =>
    (filter === 'all' || d.category === filter) &&
    d.title.toLowerCase().includes(query.toLowerCase()))
  const present = ['all', ...new Set(docs.map(d => d.category))]

  return (
    <>
      <h2 className="page-title">Knowledge Base</h2>
      <p className="muted">Approved policies, guidelines and resources.</p>

      {isStaff && (
        <form className="card upload" onSubmit={submit} style={{ marginTop: 16 }}>
          <b>Upload a document</b>
          <div className="two">
            <input className="field" name="title" placeholder="Title" required />
            <input className="field" name="department" placeholder="Department / owner" />
          </div>
          <div className="two">
            <select className="field" name="category" defaultValue="other">
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
            <select className="field" name="access_level" defaultValue="public">
              <option value="public">All staff</option>
              <option value="restricted">Restricted</option>
            </select>
          </div>
          <input className="field" name="file" type="file" accept=".pdf,.docx,.txt" required />
          <button className="btn" disabled={busy} style={{ justifySelf: 'start' }}>{busy ? 'Processing…' : 'Upload and index'}</button>
        </form>
      )}
      {msg && <p className="note">{msg}</p>}

      <div className="toolbar">
        <input className="field" placeholder="Search documents…" value={query} onChange={e => setQuery(e.target.value)} />
        {present.map(c => (
          <button key={c} className={'chip' + (filter === c ? ' on' : '')} onClick={() => setFilter(c)}>{c === 'all' ? 'All' : c}</button>
        ))}
      </div>

      <div className="doc-list">
        {shown.length === 0 && <p className="muted">No documents found.</p>}
        {shown.map(d => (
          <div className="card doc" key={d.id}>
            <div className="ico">📄</div>
            <div className="info">
              <b>{d.title}</b><br />
              <span>{d.category}{d.department && ` · ${d.department}`} · uploaded {d.uploaded_at.slice(0, 10)}</span>
            </div>
            {d.access_level === 'restricted' && <span className="badge warn">Restricted</span>}
            {!d.is_approved && <span className="badge warn">Awaiting approval</span>}
            <span className={'badge' + (d.processing_status === 'failed' ? ' bad' : '')}>{d.processing_status}</span>
          </div>
        ))}
      </div>
    </>
  )
}