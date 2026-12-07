import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient.js'
import { useAuth, ROLES } from '../auth.jsx'
import { STATUS, KINDS, safeUrl } from '../constants.js'
import StaffForm, { Avatar } from '../components/StaffForm.jsx'

export default function Admin() {
  const { session, role, loading } = useAuth()
  const [tab, setTab] = useState('apps')

  if (loading) return <div className="wrap page"><p className="muted">Ачаалж байна...</p></div>
  if (!session || role !== 'admin') {
    return (
      <div className="wrap page narrow">
        <div className="card gate">
          <div className="gate-icon">⛔</div>
          <h1 className="mt0">Хандах эрхгүй</h1>
          <p className="muted">Энэ хэсэг зөвхөн тэнхимийн админд харагдана.</p>
          {!session && <a href="#/login" className="btn">Нэвтрэх</a>}
        </div>
      </div>
    )
  }

  const tabs = [
    ['apps', 'Дадлагын өргөдөл'],
    ['orgs', 'Байгууллагууд'],
    ['users', 'Хэрэглэгч, эрх'],
    ['staff', 'Багш нарын карт'],
  ]

  return (
    <div className="wrap page">
      <h1 className="mt0">Админ самбар</h1>
      <div className="tabs">
        {tabs.map(([k, label]) => (
          <button key={k} className={tab === k ? 'tab active' : 'tab'} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      {tab === 'apps' && <Applications />}
      {tab === 'orgs' && <Orgs />}
      {tab === 'users' && <Users />}
      {tab === 'staff' && <StaffAdmin />}
    </div>
  )
}

/* ---------- Өргөдлүүд ---------- */

function Applications() {
  const [rows, setRows] = useState([])
  const [orgs, setOrgs] = useState([])
  const [teachers, setTeachers] = useState([])
  const [filter, setFilter] = useState('all')
  const [kind, setKind] = useState('all')
  const [msg, setMsg] = useState(null)

  async function load() {
    const [a, o, t] = await Promise.all([
      supabase
        .from('internship_applications')
        .select('*, student:profiles!student_id(full_name, student_code, email)')
        .order('created_at', { ascending: false }),
      supabase.from('internship_orgs').select('id, name').order('name'),
      supabase.from('profiles').select('id, full_name, email').eq('role', 'teacher').order('full_name'),
    ])
    if (a.error) setMsg({ type: 'error', text: 'Алдаа: ' + a.error.message })
    else setRows(a.data)
    if (!o.error) setOrgs(o.data)
    if (!t.error) setTeachers(t.data)
  }

  useEffect(() => {
    load()
  }, [])

  async function save(id, patch) {
    const { error } = await supabase.from('internship_applications').update(patch).eq('id', id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else {
      setMsg({ type: 'ok', text: 'Хадгаллаа ✅' })
      load()
    }
  }

  const byKind = kind === 'all' ? rows : rows.filter((r) => r.kind === kind)
  const count = (k) => byKind.filter((r) => r.status === k).length
  const shown = filter === 'all' ? byKind : byKind.filter((r) => r.status === filter)

  return (
    <>
      <div className="kind-tabs">
        <button className={kind === 'all' ? 'on' : ''} onClick={() => setKind('all')}>Бүх дадлага</button>
        {Object.entries(KINDS).map(([k, v]) => (
          <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>
            {v.icon} {v.title} <b>{rows.filter((r) => r.kind === k).length}</b>
          </button>
        ))}
      </div>
      <div className="filters">
        <button className={filter === 'all' ? 'pill active' : 'pill'} onClick={() => setFilter('all')}>
          Бүгд <b>{byKind.length}</b>
        </button>
        {Object.entries(STATUS).map(([k, v]) => (
          <button key={k} className={filter === k ? 'pill active' : 'pill'} onClick={() => setFilter(k)}>
            {v.label} <b>{count(k)}</b>
          </button>
        ))}
      </div>
      {teachers.length === 0 && (
        <p className="alert error">Багшийн эрхтэй хэрэглэгч алга. "Хэрэглэгч, эрх" табаас багш томилно уу.</p>
      )}
      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Оюутан</th><th>Байгууллага</th><th>Удирдагч багш</th><th>Төлөв</th><th>Тайлан / дүгнэлт</th></tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const report = safeUrl(r.report_url)
              return (
                <tr key={r.id}>
                  <td>
                    <strong>{r.student?.full_name || '—'}</strong>{' '}
                    <span className={'kind-tag ' + r.kind}>{KINDS[r.kind]?.short}</span>
                    <div className="muted small">{r.student?.student_code} · {r.course_year}-р курс</div>
                    <div className="muted small">{r.student?.email}{r.phone ? ' · ' + r.phone : ''}</div>
                    {r.motivation && (
                      <details className="small"><summary>Сэдэл</summary>{r.motivation}</details>
                    )}
                  </td>
                  <td>
                    <select value={r.org_id ?? ''} onChange={(e) => save(r.id, { org_id: e.target.value ? Number(e.target.value) : null })}>
                      <option value="">— Сонгоогүй —</option>
                      {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                    </select>
                  </td>
                  <td>
                    <select value={r.teacher_id ?? ''} onChange={(e) => save(r.id, { teacher_id: e.target.value || null })}>
                      <option value="">— Томилоогүй —</option>
                      {teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name || t.email}</option>)}
                    </select>
                  </td>
                  <td>
                    <select value={r.status} onChange={(e) => save(r.id, { status: e.target.value })}>
                      {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                  </td>
                  <td className="small">
                    {report ? <a href={report} target="_blank" rel="noreferrer">Тайлан ↗</a> : <span className="muted">Тайлангүй</span>}
                    {r.score != null && <div>Оноо: <b>{r.score}</b></div>}
                    {r.teacher_comment && <div className="muted">💬 {r.teacher_comment}</div>}
                  </td>
                </tr>
              )
            })}
            {shown.length === 0 && <tr><td colSpan="5" className="muted">Өргөдөл алга.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}

/* ---------- Хэрэглэгч, эрх ---------- */

function Users() {
  const { session } = useAuth()
  const [rows, setRows] = useState([])
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState(null)

  async function load() {
    const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false })
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else setRows(data)
  }
  useEffect(() => {
    load()
  }, [])

  async function setRole(id, role) {
    if (id === session.user.id && role !== 'admin' && !window.confirm('Өөрийнхөө админ эрхийг хасах уу?')) return
    const { error } = await supabase.from('profiles').update({ role }).eq('id', id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else {
      setMsg({ type: 'ok', text: 'Эрх шинэчлэгдлээ ✅' })
      load()
    }
  }

  const term = q.trim().toLowerCase()
  const shown = term
    ? rows.filter((r) => [r.full_name, r.email, r.student_code].some((v) => v && v.toLowerCase().includes(term)))
    : rows

  return (
    <>
      <p className="muted">Шинээр бүртгүүлсэн хүн бүр <b>Оюутан</b> эрхтэй. Багш нарыг энд томилно.</p>
      <input className="search" placeholder="Нэр, имэйл, оюутны кодоор хайх..." value={q} onChange={(e) => setQ(e.target.value)} />
      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Нэр</th><th>Имэйл</th><th>Оюутны код</th><th>Эрх</th></tr></thead>
          <tbody>
            {shown.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.full_name || '—'}</strong></td>
                <td>{u.email}</td>
                <td>{u.student_code || <span className="muted">—</span>}</td>
                <td>
                  <select value={u.role} onChange={(e) => setRole(u.id, e.target.value)}>
                    {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

/* ---------- Байгууллагууд ---------- */

const ORG_EMPTY = { name: '', field: '', description: '', slots: '1', contact: '' }

function Orgs() {
  const [rows, setRows] = useState([])
  const [f, setF] = useState(ORG_EMPTY)
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function load() {
    const { data, error } = await supabase.from('internship_orgs').select('*').order('created_at')
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else setRows(data)
  }
  useEffect(() => {
    load()
  }, [])

  async function add(e) {
    e.preventDefault()
    const { error } = await supabase.from('internship_orgs').insert({ ...f, slots: Number(f.slots) || 1 })
    if (error) return setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    setF(ORG_EMPTY)
    setMsg({ type: 'ok', text: 'Нэмэгдлээ ✅' })
    load()
  }
  async function update(id, patch) {
    const { error } = await supabase.from('internship_orgs').update(patch).eq('id', id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else load()
  }
  async function remove(id) {
    if (!window.confirm('Энэ байгууллагыг устгах уу?')) return
    const { error } = await supabase.from('internship_orgs').delete().eq('id', id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else load()
  }

  return (
    <div className="two-col mt0">
      <form className="card form" onSubmit={add}>
        <h2 className="mt0">Байгууллага нэмэх</h2>
        <label>Нэр<input required value={f.name} onChange={set('name')} /></label>
        <div className="row">
          <label>Салбар<input value={f.field} onChange={set('field')} placeholder="Банк, санхүү" /></label>
          <label>Орон тоо<input type="number" min="1" value={f.slots} onChange={set('slots')} /></label>
        </div>
        <label>Тайлбар<textarea rows="2" value={f.description} onChange={set('description')} /></label>
        <label>Холбоо барих<input value={f.contact} onChange={set('contact')} /></label>
        <button>Нэмэх</button>
        {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
      </form>
      <div>
        {rows.map((o) => (
          <div className="card list-item" key={o.id}>
            <div>
              <strong>{o.name}</strong> <span className="badge">{o.slots}</span>
              {!o.active && <span className="badge muted-badge">нуусан</span>}
              <div className="muted small">{o.field}</div>
            </div>
            <div className="actions">
              <button className="btn-ghost small" onClick={() => update(o.id, { active: !o.active })}>
                {o.active ? 'Нуух' : 'Харуулах'}
              </button>
              <button className="danger small" onClick={() => remove(o.id)}>Устгах</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------- Удирдлага, багш (нийтэд харагдах карт) ---------- */

function StaffAdmin() {
  const [rows, setRows] = useState([])
  const [teachers, setTeachers] = useState([])
  const [editing, setEditing] = useState(null) // null | 'new' | row
  const [msg, setMsg] = useState(null)

  async function load() {
    const [s, t] = await Promise.all([
      supabase.from('staff').select('*').order('is_leader', { ascending: false }).order('sort').order('full_name'),
      supabase.from('profiles').select('id, full_name, email').eq('role', 'teacher').order('full_name'),
    ])
    if (s.error) setMsg({ type: 'error', text: 'Алдаа: ' + s.error.message })
    else setRows(s.data)
    if (!t.error) setTeachers(t.data)
  }
  useEffect(() => {
    load()
  }, [])

  async function remove(id) {
    if (!window.confirm('Энэ картыг устгах уу?')) return
    const { error } = await supabase.from('staff').delete().eq('id', id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else load()
  }

  return (
    <div className="two-col mt0">
      <div>
        {editing ? (
          <StaffForm
            key={editing === 'new' ? 'new' : editing.id}
            initial={editing === 'new' ? null : editing}
            mode="admin"
            folder="admin"
            teachers={teachers}
            onSaved={() => {
              setEditing(null)
              load()
            }}
            onCancel={() => setEditing(null)}
          />
        ) : (
          <div className="card">
            <h2 className="mt0">Багш нарын карт</h2>
            <p className="muted small">
              Картыг засахдаа зураг, зэрэг цол, танилцуулга оруулна. Багшийн аккаунттай холбовол тухайн багш
              "Миний профайл" хэсгээс өөрөө засах боломжтой болно.
            </p>
            <button onClick={() => setEditing('new')}>+ Шинэ хүн нэмэх</button>
          </div>
        )}
        {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
      </div>
      <div>
        {rows.map((s) => (
          <div className="card list-item" key={s.id}>
            <div className="list-person">
              <Avatar person={s} />
              <div>
                <strong>{s.full_name}</strong> {s.is_leader && <span className="badge">Удирдлага</span>}
                <div className="muted small">
                  {s.position}
                  {s.profile_id ? ' · 🔗 аккаунттай' : ''}
                  {s.photo_url ? '' : ' · зураггүй'}
                </div>
              </div>
            </div>
            <div className="actions">
              <button className="btn-ghost small" onClick={() => setEditing(s)}>Засах</button>
              <button className="danger small" onClick={() => remove(s.id)}>Устгах</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
