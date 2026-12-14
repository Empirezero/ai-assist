function getCookie(name) {
    const m = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'))
    return m ? decodeURIComponent(m[2]) : null
  }
  
  async function request(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase()
    const headers = { ...(options.headers || {}) }
    if (method !== 'GET') headers['X-CSRFToken'] = getCookie('csrftoken') || ''
    const res = await fetch('/api' + path, { credentials: 'same-origin', ...options, headers })
    let data = null
    try { data = await res.json() } catch { /* empty body */ }
    if (!res.ok) {
      const msg = data?.detail || (data && JSON.stringify(data)) || `Request failed (${res.status})`
      throw new Error(msg)
    }
    return data
  }
  
  const json = (method, body) => ({
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  
  export const getSession = () => request('/session/')
  export const login = (username, password) => request('/session/', json('POST', { username, password }))
  export const logout = () => request('/session/', { method: 'DELETE' })
  export const ask = (question) => request('/ask/', json('POST', { question }))
  export const listDocuments = () => request('/documents/')
  export const uploadDocument = (formData) => request('/documents/', { method: 'POST', body: formData })
  export const sendFeedback = (payload) => request('/feedback/', json('POST', payload))
  export const getInsights = () => request('/insights/')