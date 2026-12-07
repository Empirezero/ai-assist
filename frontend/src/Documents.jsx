import { useEffect, useState } from 'react'
import { listDocuments, uploadDocument } from './api'

const CATEGORIES = ['policy', 'procedure', 'guideline', 'manual', 'technical', 'project', 'training', 'faq', 'other']

export default function Documents({ isStaff }) {
  const [docs, setDocs] = useState([])
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => listDocuments().then(setDocs).catch(e => setMsg(e.message))
  useEffect(() => { load() }, [])

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setMsg('')
    try {
      const doc = await uploadDocument(new FormData(e.target))
      setMsg(`Uploaded “${doc.title}”: ${doc.processing_status}. It becomes searchable once an admin approves it.`)
      e.target.reset()
      load()
    } catch (err) { setMsg(err.message) } finally { setBusy(false) }
  }

  return (
    <main className="docs">
      {isStaff && (
        <form onSubmit={submit}>
          <h2>Upload a document</h2>
          <input name="title" placeholder="Title" required />
          <input name="department" placeholder="Department / owner" />
          <select name="category" defaultValue="other">
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
          <select name="access_level" defaultValue="public">
            <option value="public">All staff</option>
            <option value="restricted">Restricted</option>
          </select>
          <input name="file" type="file" accept=".pdf,.docx,.txt" required />
          <button disabled={busy}>{busy ? 'Processing…' : 'Upload and index'}</button>
        </form>
      )}
      {msg && <p className="note">{msg}</p>}
      <h2>Documents</h2>
      <table>
        <thead><tr><th>Title</th><th>Category</th><th>Access</th><th>Approved</th><th>Status</th></tr></thead>
        <tbody>
          {docs.map(d => (
            <tr key={d.id}>
              <td>{d.title}</td><td>{d.category}</td><td>{d.access_level}</td>
              <td>{d.is_approved ? 'Yes' : 'No'}</td>
              <td>{d.processing_status}{d.processing_error && ` (${d.processing_error})`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  )
}