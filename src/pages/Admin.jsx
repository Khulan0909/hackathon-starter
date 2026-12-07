import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient.js'
import { useAuth, ROLES } from '../auth.jsx'
import { STATUS, KINDS, safeUrl } from '../constants.js'
import StaffForm, { Avatar } from '../components/StaffForm.jsx'
import { OrgLogo } from './Internship.jsx'
import { uploadFile, fmtDate } from '../lib.jsx'

export default function Admin() {
  const { session, role, loading } = useAuth()
  const [tab, setTab] = useState('stats')

  if (loading) return <div className="wrap page"><p className="muted">Ачаалж байна...</p></div>
  if (!session || role !== 'admin') {
    return (
      <div className="wrap page narrow">
        <div className="card gate">
          <h1 className="mt0">Хандах эрх байхгүй</h1>
          <p className="muted">Энэ хэсгийг зөвхөн тэнхимийн админ үзнэ.</p>
          {!session && <a href="#/login" className="btn">Нэвтрэх</a>}
        </div>
      </div>
    )
  }

  const tabs = [
    ['stats', 'Статистик'],
    ['apps', 'Дадлагын бүртгэл'],
    ['periods', 'Бүртгэл зарлах'],
    ['orgs', 'Хамтрагч байгууллагууд'],
    ['cats', 'Ангилал'],
    ['users', 'Хэрэглэгчийн эрх'],
    ['staff', 'Багш нар'],
  ]

  return (
    <div className="wrap page">
      <h1 className="mt0">Админ самбар</h1>
      <div className="tabs">
        {tabs.map(([k, label]) => (
          <button key={k} className={tab === k ? 'tab active' : 'tab'} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      {tab === 'stats' && <Stats />}
      {tab === 'apps' && <Applications />}
      {tab === 'periods' && <Periods />}
      {tab === 'cats' && <Categories />}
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
  const [kind, setKind] = useState('all')
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState(null)

  async function load() {
    const [a, o] = await Promise.all([
      supabase.from('internship_applications').select('*').order('created_at', { ascending: false }),
      supabase.from('internship_orgs').select('id, name').order('name'),
    ])
    if (a.error) setMsg({ type: 'error', text: 'Алдаа: ' + a.error.message })
    else setRows(a.data)
    if (!o.error) setOrgs(o.data)
  }

  useEffect(() => {
    load()
  }, [])

  async function save(id, patch) {
    const { error } = await supabase.from('internship_applications').update(patch).eq('id', id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else load()
  }
  async function remove(r) {
    if (!window.confirm(`${r.full_name || 'Энэ оюутны'} бүртгэлийг устгах уу?`)) return
    const { error } = await supabase.from('internship_applications').delete().eq('id', r.id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else load()
  }

  const term = q.trim().toLowerCase()
  const shown = rows
    .filter((r) => kind === 'all' || r.kind === kind)
    .filter((r) => !term || [r.full_name, r.student_code, r.phone].some((v) => v && v.toLowerCase().includes(term)))

  return (
    <>
      <div className="toolbar">
        <div className="kind-tabs">
          <button className={kind === 'all' ? 'on' : ''} onClick={() => setKind('all')}>Бүгд <b>{rows.length}</b></button>
          {Object.entries(KINDS).map(([k, v]) => (
            <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>
              {v.title} <b>{rows.filter((r) => r.kind === k).length}</b>
            </button>
          ))}
        </div>
        <input className="search" placeholder="Нэр, код, утсаар хайх" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Оюутан</th><th>Утас</th><th>Курс</th><th>Дадлага</th><th>Байгууллага</th><th>Тайлан</th><th>Дүн</th><th>Огноо</th><th></th></tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.full_name || '—'}</strong>
                  <div className="muted small">{r.student_code}</div>
                </td>
                <td>{r.phone || <span className="muted">—</span>}</td>
                <td>{r.course_year}-р курс</td>
                <td><span className={'kind-tag ' + r.kind}>{KINDS[r.kind]?.short}</span></td>
                <td>
                  {r.kind === 'intro' ? (
                    <span className="muted">Сургууль дээр</span>
                  ) : (
                    <select value={r.org_id ?? ''} onChange={(e) => save(r.id, { org_id: e.target.value ? Number(e.target.value) : null })}>
                      <option value="">Томилоогүй</option>
                      {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                    </select>
                  )}
                </td>
                <td>
                  {r.kind === 'intro' ? <span className="muted">—</span> : safeUrl(r.report_url) ? (
                    <a href={safeUrl(r.report_url)} target="_blank" rel="noreferrer">Нээх</a>
                  ) : <span className="muted">Ирээгүй</span>}
                </td>
                <td>{r.score != null ? <b>{r.score}</b> : <span className="muted">—</span>}</td>
                <td className="small muted">{fmtDate(r.created_at)}</td>
                <td><button className="danger small" onClick={() => remove(r)}>Устгах</button></td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan="9" className="muted">Бүртгүүлсэн оюутан алга.</td></tr>}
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
      setMsg({ type: 'ok', text: 'Эрх шинэчлэгдлээ.' })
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

const ORG_EMPTY = { name: '', field: '', description: '', slots: '1', contact: '', logo_url: '' }

function Orgs() {
  const [rows, setRows] = useState([])
  const [f, setF] = useState(ORG_EMPTY)
  const [editId, setEditId] = useState(null)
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

  async function submit(e) {
    e.preventDefault()
    const row = {
      name: f.name.trim(),
      field: f.field.trim() || null,
      description: f.description.trim() || null,
      slots: Number(f.slots) || 1,
      contact: f.contact.trim() || null,
      logo_url: f.logo_url || null,
    }
    const q = editId ? supabase.from('internship_orgs').update(row).eq('id', editId) : supabase.from('internship_orgs').insert(row)
    const { error } = await q
    if (error) return setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    setMsg({ type: 'ok', text: editId ? 'Шинэчиллээ.' : 'Нэмэгдлээ.' })
    setF(ORG_EMPTY)
    setEditId(null)
    load()
  }
  async function onLogo(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const url = await uploadFile('staff-photos', 'org', file, 2)
      setF((p) => ({ ...p, logo_url: url }))
      setMsg({ type: 'ok', text: 'Лого орлоо. Өөрчлөлтөө хадгална уу.' })
    } catch (err) {
      setMsg({ type: 'error', text: 'Лого оруулж чадсангүй: ' + err.message })
    }
    e.target.value = ''
  }
  function edit(o) {
    setEditId(o.id)
    setF({ ...ORG_EMPTY, ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v ?? ''])), slots: String(o.slots) })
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
      <form className="card form" onSubmit={submit}>
        <h2 className="mt0">{editId ? 'Байгууллага засах' : 'Хамтрагч байгууллага нэмэх'}</h2>
        <label>Нэр<input required value={f.name} onChange={set('name')} /></label>
        <div className="row">
          <label>Салбар<input value={f.field} onChange={set('field')} placeholder="Банк, санхүү" /></label>
          <label>Орон тоо<input type="number" min="1" value={f.slots} onChange={set('slots')} /></label>
        </div>
        <label>Тайлбар<textarea rows="3" value={f.description} onChange={set('description')} /></label>
        <label>Холбоо барих<input value={f.contact} onChange={set('contact')} /></label>
        <div className="photo-row">
          <OrgLogo org={{ name: f.name || '?', logo_url: f.logo_url }} />
          <div>
            <label className="file-btn">
              {f.logo_url ? 'Лого солих' : 'Лого оруулах'}
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={onLogo} />
            </label>
            {f.logo_url && <button type="button" className="link-danger" onClick={() => setF({ ...f, logo_url: '' })}>Лого хасах</button>}
            <p className="muted small">PNG, JPG, WEBP, 2MB хүртэл.</p>
          </div>
        </div>
        <div className="actions">
          <button>{editId ? 'Хадгалах' : 'Нэмэх'}</button>
          {editId && <button type="button" className="btn-ghost" onClick={() => { setEditId(null); setF(ORG_EMPTY) }}>Болих</button>}
        </div>
        {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
      </form>
      <div>
        {rows.map((o) => (
          <div className="card list-item" key={o.id}>
            <div className="list-person">
              <OrgLogo org={o} />
              <div>
              <strong>{o.name}</strong> <span className="badge">{o.slots}</span>
              {!o.active && <span className="badge muted-badge">нуусан</span>}
              <div className="muted small">{o.field}</div>
              </div>
            </div>
            <div className="actions">
              <button className="btn-ghost small" onClick={() => edit(o)}>Засах</button>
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
            <h2 className="mt0">Багш нарын мэдээлэл</h2>
            <p className="muted small">
              Багш бүрийн зураг, эрдмийн зэрэг, танилцуулгыг энд засна. Багшийн бүртгэлтэй холбосон тохиолдолд тухайн багш "Миний профайл" хэсгээс өөрөө засах боломжтой болно.
            </p>
            <button onClick={() => setEditing('new')}>+ Багш нэмэх</button>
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
                <strong>{s.full_name}</strong> {s.is_leader && <span className="badge">Эхэнд</span>}
                <div className="muted small">
                  {s.position}
                  {s.profile_id ? ' · аккаунттай' : ''}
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

/* ---------- Статистик ---------- */

function Bars({ title, data }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="card">
      <h3 className="mt0">{title}</h3>
      <div className="bars">
        {data.map((d) => (
          <div className="bar-row" key={d.label}>
            <span className="bar-label">{d.label}</span>
            <span className="bar-track"><span className={'bar-fill ' + (d.tone || '')} style={{ width: (d.value / max) * 100 + '%' }} /></span>
            <b>{d.value}</b>
          </div>
        ))}
        {data.length === 0 && <p className="muted small">Өгөгдөл алга.</p>}
      </div>
    </div>
  )
}

function Stats() {
  const [apps, setApps] = useState([])
  const [orgs, setOrgs] = useState([])
  const [counts, setCounts] = useState({})

  useEffect(() => {
    supabase.from('internship_applications').select('kind, score, org_id, course_year').then(({ data }) => setApps(data || []))
    supabase.from('internship_orgs').select('id, name').then(({ data }) => setOrgs(data || []))
    const count = (t) => supabase.from(t).select('*', { count: 'exact', head: true })
    Promise.all([count('profiles'), count('works'), count('announcements'), count('experiences')]).then(([u, w, n, e]) =>
      setCounts({ users: u.count ?? 0, works: w.count ?? 0, news: n.count ?? 0, exp: e.count ?? 0 })
    )
  }, [])

  const orgName = Object.fromEntries(orgs.map((o) => [o.id, o.name]))
  const tally = (list, fn) => {
    const m = {}
    list.forEach((a) => {
      const k = fn(a)
      m[k] = (m[k] || 0) + 1
    })
    return Object.entries(m).map(([label, value]) => ({ label, value }))
  }
  const graded = apps.filter((a) => a.score != null)
  const avg = graded.length ? Math.round(graded.reduce((t, a) => t + a.score, 0) / graded.length) : 0
  const pro = apps.filter((a) => a.kind === 'professional')

  return (
    <>
      <div className="stats inline">
        <div className="stat"><span>{apps.length}</span>дадлагад бүртгүүлсэн</div>
        <div className="stat"><span>{graded.length}</span>дүн орсон</div>
        <div className="stat"><span>{avg}</span>дундаж дүн</div>
        <div className="stat"><span>{counts.users ?? '…'}</span>бүртгэлтэй хэрэглэгч</div>
      </div>
      <div className="two-col mt0">
        <Bars title="Дадлагын төрлөөр" data={Object.entries(KINDS).map(([k, v]) => ({ label: v.title, value: apps.filter((a) => a.kind === k).length }))} />
        <Bars title="Курсээр" data={tally(apps, (a) => (a.course_year ? a.course_year + '-р курс' : '—')).sort((a, b) => a.label.localeCompare(b.label))} />
        <Bars
          title="Дүнгийн байдал"
          data={[
            { label: 'Дүн орсон', value: graded.length, tone: 'green' },
            { label: 'Дүн ороогүй', value: apps.length - graded.length, tone: 'amber' },
          ]}
        />
        <Bars title="Мэргэжлийн дадлага: байгууллагаар" data={tally(pro, (a) => (a.org_id ? orgName[a.org_id] || '—' : 'Томилоогүй')).sort((a, b) => b.value - a.value)} />
      </div>
      <div className="stats inline" style={{ marginTop: 22 }}>
        <div className="stat"><span>{counts.works ?? '…'}</span>оюутны бүтээл</div>
        <div className="stat"><span>{counts.news ?? '…'}</span>зар мэдээ</div>
        <div className="stat"><span>{counts.exp ?? '…'}</span>хуваалцсан туршлага</div>
        <div className="stat"><span>{orgs.length}</span>хамтрагч байгууллага</div>
      </div>
    </>
  )
}

/* ---------- Бүртгэл зарлах ---------- */

const PERIOD_EMPTY = { kind: 'intro', title: '', starts_on: '', ends_on: '', guideline: '', is_open: true }

function Periods() {
  const [rows, setRows] = useState([])
  const [f, setF] = useState(PERIOD_EMPTY)
  const [editId, setEditId] = useState(null)
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  async function load() {
    const { data, error } = await supabase.from('internship_periods').select('*').order('starts_on', { ascending: false })
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else setRows(data)
  }
  useEffect(() => {
    load()
  }, [])

  async function submit(e) {
    e.preventDefault()
    if (f.ends_on < f.starts_on) return setMsg({ type: 'error', text: 'Дуусах огноо эхлэхээс өмнө байна.' })
    const row = { kind: f.kind, title: f.title.trim(), starts_on: f.starts_on, ends_on: f.ends_on, guideline: f.guideline.trim() || null, is_open: !!f.is_open }
    const q = editId ? supabase.from('internship_periods').update(row).eq('id', editId) : supabase.from('internship_periods').insert(row)
    const { error } = await q
    if (error) return setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    setMsg({ type: 'ok', text: editId ? 'Шинэчиллээ.' : 'Бүртгэл зарлагдлаа.' })
    setF(PERIOD_EMPTY)
    setEditId(null)
    load()
  }
  async function toggle(p) {
    const { error } = await supabase.from('internship_periods').update({ is_open: !p.is_open }).eq('id', p.id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else load()
  }
  async function remove(id) {
    if (!window.confirm('Энэ бүртгэлийн зарыг устгах уу? (Өргөдлүүд устахгүй)')) return
    const { error } = await supabase.from('internship_periods').delete().eq('id', id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else load()
  }
  function edit(p) {
    setEditId(p.id)
    setF({ ...p, guideline: p.guideline || '' })
  }

  const today = new Date().toISOString().slice(0, 10)

  return (
    <div className="two-col mt0">
      <form className="card form" onSubmit={submit}>
        <h2 className="mt0">{editId ? 'Бүртгэл засах' : 'Шинэ бүртгэл зарлах'}</h2>
        <div className="row">
          <label>Дадлагын төрөл
            <select value={f.kind} onChange={set('kind')}>
              {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v.title}</option>)}
            </select>
          </label>
          <label>Гарчиг<input required value={f.title} onChange={set('title')} placeholder="2026-2027 оны хаврын улирал" /></label>
        </div>
        <div className="row">
          <label>Эхлэх<input required type="date" value={f.starts_on} onChange={set('starts_on')} /></label>
          <label>Дуусах<input required type="date" value={f.ends_on} onChange={set('ends_on')} /></label>
        </div>
        <label>Удирдамж (оюутнуудад харагдана)<textarea rows="6" value={f.guideline} onChange={set('guideline')} /></label>
        <label className="check"><input type="checkbox" checked={!!f.is_open} onChange={set('is_open')} /> Бүртгэлийг нээх</label>
        <div className="actions">
          <button>{editId ? 'Хадгалах' : 'Зарлах'}</button>
          {editId && <button type="button" className="btn-ghost" onClick={() => { setEditId(null); setF(PERIOD_EMPTY) }}>Болих</button>}
        </div>
        {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
      </form>
      <div>
        {rows.map((p) => {
          const live = p.is_open && p.starts_on <= today && p.ends_on >= today
          return (
            <div className="card list-item" key={p.id}>
              <div>
                <span className={'kind-tag ' + p.kind}>{KINDS[p.kind]?.short}</span>{' '}
                <strong>{p.title}</strong>
                <div className="muted small">
                  {p.starts_on} — {p.ends_on} · {live ? <span className="tag green">Нээлттэй</span> : <span className="tag red">Хаалттай</span>}
                </div>
              </div>
              <div className="actions">
                <button className="btn-ghost small" onClick={() => edit(p)}>Засах</button>
                <button className="btn-ghost small" onClick={() => toggle(p)}>{p.is_open ? 'Хаах' : 'Нээх'}</button>
                <button className="danger small" onClick={() => remove(p.id)}>Устгах</button>
              </div>
            </div>
          )
        })}
        {rows.length === 0 && <p className="muted">Бүртгэл зарлагдаагүй байна.</p>}
      </div>
    </div>
  )
}

/* ---------- Ангилал ---------- */

const TONES = ['blue', 'green', 'amber', 'violet', 'red']
const TONE_NAMES = { blue: 'Цэнхэр', green: 'Ногоон', amber: 'Шар', violet: 'Ягаан', red: 'Улаан' }

function Categories() {
  const [rows, setRows] = useState([])
  const [f, setF] = useState({ name: '', scope: 'news', color: 'blue' })
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function load() {
    const { data, error } = await supabase.from('categories').select('*').order('scope').order('sort').order('name')
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else setRows(data)
  }
  useEffect(() => {
    load()
  }, [])

  async function add(e) {
    e.preventDefault()
    const { error } = await supabase.from('categories').insert({ ...f, name: f.name.trim() })
    if (error) return setMsg({ type: 'error', text: error.code === '23505' ? 'Ийм ангилал аль хэдийн байна.' : 'Алдаа: ' + error.message })
    setF({ ...f, name: '' })
    setMsg({ type: 'ok', text: 'Нэмэгдлээ.' })
    load()
  }
  async function rename(c) {
    const name = window.prompt('Шинэ нэр', c.name)
    if (!name || name.trim() === c.name) return
    const { error } = await supabase.from('categories').update({ name: name.trim() }).eq('id', c.id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else load()
  }
  async function recolor(c, color) {
    const { error } = await supabase.from('categories').update({ color }).eq('id', c.id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else load()
  }
  async function remove(c) {
    if (!window.confirm(`"${c.name}" ангиллыг устгах уу? Холбоотой зар, бүтээл ангилалгүй болно.`)) return
    const { error } = await supabase.from('categories').delete().eq('id', c.id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else load()
  }

  const groups = [['news', 'Зар мэдээний ангилал'], ['work', 'Бүтээлийн ангилал']]

  return (
    <div className="two-col mt0">
      <form className="card form" onSubmit={add}>
        <h2 className="mt0">Ангилал нэмэх</h2>
        <label>Нэр<input required value={f.name} onChange={set('name')} /></label>
        <div className="row">
          <label>Хамаарах хэсэг
            <select value={f.scope} onChange={set('scope')}>
              <option value="news">Зар мэдээ</option>
              <option value="work">Оюутны бүтээл</option>
            </select>
          </label>
          <label>Өнгө
            <select value={f.color} onChange={set('color')}>
              {TONES.map((t) => <option key={t} value={t}>{TONE_NAMES[t]}</option>)}
            </select>
          </label>
        </div>
        <button>Нэмэх</button>
        {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
      </form>
      <div>
        {groups.map(([scope, label]) => (
          <div key={scope} className="card cat-group">
            <h3 className="mt0">{label}</h3>
            {rows.filter((c) => c.scope === scope).map((c) => (
              <div className="cat-row" key={c.id}>
                <span className={'tag ' + c.color}>{c.name}</span>
                <span className="swatches">
                  {TONES.map((t) => (
                    <button key={t} title={TONE_NAMES[t]} className={'swatch ' + t + (c.color === t ? ' on' : '')} onClick={() => recolor(c, t)} />
                  ))}
                </span>
                <span className="actions">
                  <button className="btn-ghost small" onClick={() => rename(c)}>Нэр солих</button>
                  <button className="danger small" onClick={() => remove(c)}>Устгах</button>
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
