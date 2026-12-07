import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient.js'
import { useAuth } from '../auth.jsx'
import { useCategories, CategoryTag, fmtDate } from '../lib.jsx'
import { Gate } from './Gate.jsx'

export default function News() {
  const { session, role, loading } = useAuth()
  const cats = useCategories('news')
  const [rows, setRows] = useState([])
  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const [writing, setWriting] = useState(false)
  const [msg, setMsg] = useState(null)

  async function load() {
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .order('pinned', { ascending: false })
      .order('created_at', { ascending: false })
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else setRows(data)
  }

  useEffect(() => {
    if (session) load()
  }, [session])

  if (loading) return <div className="wrap page"><p className="muted">Ачаалж байна...</p></div>
  if (!session) return <Gate title="Зар мэдээ" />

  const canWrite = role === 'teacher' || role === 'admin'
  const byId = Object.fromEntries(cats.map((c) => [c.id, c]))
  const term = q.trim().toLowerCase()
  const shown = rows
    .filter((r) => cat === 'all' || r.category_id === Number(cat))
    .filter((r) => !term || (r.title + ' ' + r.body).toLowerCase().includes(term))

  async function remove(id) {
    if (!window.confirm('Энэ зарыг устгах уу?')) return
    const { error } = await supabase.from('announcements').delete().eq('id', id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else load()
  }

  return (
    <div className="wrap page">
      <div className="page-head">
        <div>
          <h1 className="mt0">Зар мэдээ</h1>
          <p className="lead">Тэнхим болон багш нараас оюутнуудад хүргэх мэдээлэл.</p>
        </div>
        {canWrite && !writing && <button onClick={() => setWriting(true)}>+ Зар нэмэх</button>}
      </div>

      {writing && (
        <NewsForm
          cats={cats}
          isAdmin={role === 'admin'}
          onDone={() => {
            setWriting(false)
            load()
          }}
          onCancel={() => setWriting(false)}
        />
      )}

      <div className="toolbar">
        <div className="kind-tabs">
          <button className={cat === 'all' ? 'on' : ''} onClick={() => setCat('all')}>Бүгд</button>
          {cats.map((c) => (
            <button key={c.id} className={cat === String(c.id) ? 'on' : ''} onClick={() => setCat(String(c.id))}>
              {c.name}
            </button>
          ))}
        </div>
        <input className="search" placeholder="Зар хайх" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}

      <div className="news-list">
        {shown.map((n) => (
          <article key={n.id} className={'card news' + (n.pinned ? ' pinned' : '')}>
            <div className="news-meta">
              {n.pinned && <span className="tag amber">Онцлох</span>}
              <CategoryTag cat={byId[n.category_id]} />
              <span className="muted small">{fmtDate(n.created_at)} · {n.author_name || 'Тэнхим'}</span>
            </div>
            <h3>{n.title}</h3>
            <p className="news-body">{n.body}</p>
            {(role === 'admin' || n.author_id === session.user.id) && (
              <button className="link-danger" onClick={() => remove(n.id)}>Устгах</button>
            )}
          </article>
        ))}
        {shown.length === 0 && <p className="muted">Зар мэдээ олдсонгүй.</p>}
      </div>
    </div>
  )
}

function NewsForm({ cats, isAdmin, onDone, onCancel }) {
  const [f, setF] = useState({ title: '', body: '', category_id: '', pinned: false })
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    const { error } = await supabase.from('announcements').insert({
      title: f.title.trim(),
      body: f.body.trim(),
      category_id: f.category_id ? Number(f.category_id) : null,
      pinned: isAdmin ? f.pinned : false,
    })
    setBusy(false)
    if (error) return setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    onDone()
  }

  return (
    <form className="card form compose" onSubmit={submit}>
      <h2 className="mt0">Шинэ зар</h2>
      <div className="row">
        <label>Гарчиг<input required value={f.title} onChange={set('title')} /></label>
        <label>Ангилал
          <select required value={f.category_id} onChange={set('category_id')}>
            <option value="">Сонгох</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
      </div>
      <label>Агуулга<textarea required rows="5" value={f.body} onChange={set('body')} /></label>
      {isAdmin && (
        <label className="check"><input type="checkbox" checked={f.pinned} onChange={set('pinned')} /> Онцлох зар болгох (жагсаалтын эхэнд харагдана)</label>
      )}
      <div className="actions">
        <button disabled={busy}>Нийтлэх</button>
        <button type="button" className="btn-ghost" onClick={onCancel}>Болих</button>
      </div>
      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
    </form>
  )
}
