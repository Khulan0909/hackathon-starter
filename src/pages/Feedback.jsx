import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient.js'
import { useAuth } from '../auth.jsx'
import { fmtDate } from '../lib.jsx'
import { Gate } from './Gate.jsx'

const TOPICS = ['Хичээл, сургалт', 'Дадлага', 'Ажлын байр', 'Төсөл, тэмцээн', 'Гадаад солилцоо', 'Бусад']

export default function Feedback() {
  const { session, role, loading } = useAuth()
  const [rows, setRows] = useState([])
  const [topic, setTopic] = useState('all')
  const [who, setWho] = useState('all')
  const [writing, setWriting] = useState(false)
  const [msg, setMsg] = useState(null)

  async function load() {
    const { data, error } = await supabase.from('experiences').select('*').order('created_at', { ascending: false })
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else setRows(data)
  }

  useEffect(() => {
    if (session) load()
  }, [session])

  if (loading) return <div className="wrap page"><p className="muted">Ачаалж байна...</p></div>
  if (!session) return <Gate title="Санал зөвлөмж" />

  const shown = rows
    .filter((r) => topic === 'all' || r.topic === topic)
    .filter((r) => who === 'all' || (who === 'alumni' ? r.is_alumni : !r.is_alumni))

  async function remove(id) {
    if (!window.confirm('Устгах уу?')) return
    const { error } = await supabase.from('experiences').delete().eq('id', id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else load()
  }

  return (
    <div className="wrap page">
      <div className="page-head">
        <div>
          <h1 className="mt0">Санал зөвлөмж</h1>
          <p className="lead">Суралцаж буй болон төгссөн оюутнууд туршлага, зөвлөгөөгөө бие биетэйгээ хуваалцана.</p>
        </div>
        {role === 'student' && !writing && <button onClick={() => setWriting(true)}>+ Туршлага хуваалцах</button>}
      </div>

      {writing && (
        <ExpForm
          onDone={() => {
            setWriting(false)
            load()
          }}
          onCancel={() => setWriting(false)}
        />
      )}

      <div className="toolbar">
        <div className="kind-tabs">
          {[['all', 'Бүгд'], ['student', 'Суралцаж буй'], ['alumni', 'Төгсөгчид']].map(([k, v]) => (
            <button key={k} className={who === k ? 'on' : ''} onClick={() => setWho(k)}>{v}</button>
          ))}
        </div>
        <select className="search" value={topic} onChange={(e) => setTopic(e.target.value)}>
          <option value="all">Бүх сэдэв</option>
          {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}

      <div className="exp-grid">
        {shown.map((x) => (
          <article key={x.id} className="card exp">
            <div className="exp-head">
              <div className="avatar">{(x.author_name || '?').slice(0, 2).toUpperCase()}</div>
              <div>
                <strong>{x.author_name || 'Оюутан'}</strong>
                <div className="muted small">
                  {x.is_alumni ? 'Төгсөгч' : 'Суралцаж буй'} · {fmtDate(x.created_at)}
                </div>
              </div>
              {x.topic && <span className="tag blue exp-topic">{x.topic}</span>}
            </div>
            <h3>{x.title}</h3>
            <p className="news-body">{x.body}</p>
            {(role === 'admin' || x.author_id === session.user.id) && (
              <button className="link-danger" onClick={() => remove(x.id)}>Устгах</button>
            )}
          </article>
        ))}
      </div>
      {shown.length === 0 && <p className="muted">Хуваалцсан туршлага хараахан алга.</p>}
    </div>
  )
}

function ExpForm({ onDone, onCancel }) {
  const [f, setF] = useState({ title: '', body: '', topic: TOPICS[0], is_alumni: false })
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    const { error } = await supabase.from('experiences').insert({
      title: f.title.trim(),
      body: f.body.trim(),
      topic: f.topic,
      is_alumni: f.is_alumni,
    })
    setBusy(false)
    if (error) return setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    onDone()
  }

  return (
    <form className="card form compose" onSubmit={submit}>
      <h2 className="mt0">Туршлагаа хуваалцах</h2>
      <div className="row">
        <label>Гарчиг<input required value={f.title} onChange={set('title')} placeholder="Жишээ: Дадлагын байгууллага сонгох зөвлөгөө" /></label>
        <label>Сэдэв
          <select value={f.topic} onChange={set('topic')}>
            {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
      </div>
      <label>Туршлага, зөвлөмж<textarea required rows="5" value={f.body} onChange={set('body')} /></label>
      <label className="check"><input type="checkbox" checked={f.is_alumni} onChange={set('is_alumni')} /> Би төгссөн</label>
      <div className="actions">
        <button disabled={busy}>Нийтлэх</button>
        <button type="button" className="btn-ghost" onClick={onCancel}>Болих</button>
      </div>
      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
    </form>
  )
}
