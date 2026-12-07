import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient.js'
import { useAuth } from '../auth.jsx'
import { STATUS, KINDS, stepsFor, safeUrl } from '../constants.js'
import { fmtDate } from '../lib.jsx'
import { Gate } from './Gate.jsx'

export function Timeline({ current, kind }) {
  return (
    <ol className="timeline">
      {stepsFor(kind).map((s, i) => (
        <li key={s.title} className={i < current ? 'done' : i === current ? 'current' : ''}>
          <span className="dot">{i < current ? '✓' : i + 1}</span>
          <div>
            <strong>{s.title}</strong>
            <p>{s.text}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function StatusTag({ status }) {
  const st = STATUS[status]
  return st ? <span className={'tag ' + st.tone}>{st.label}</span> : null
}

export function InternshipHub() {
  const { session, loading } = useAuth()
  const [orgs, setOrgs] = useState([])
  const [periods, setPeriods] = useState([])

  useEffect(() => {
    if (!session) return
    supabase.from('internship_orgs').select('*').eq('active', true).order('name').then(({ data }) => setOrgs(data || []))
    supabase.from('internship_periods').select('*').order('starts_on', { ascending: false }).then(({ data }) => setPeriods(data || []))
  }, [session])

  if (loading) return <div className="wrap page"><p className="muted">Ачаалж байна...</p></div>
  if (!session) return <Gate title="Дадлага" text="Дадлагын мэдээллийг нэвтэрсэн оюутан, багш үзэх боломжтой." />

  return (
    <div className="wrap page">
      <h1>Дадлага</h1>
      <p className="lead">
        Дадлагын бүртгэл, байгууллага болон удирдагч багшийн томилгоо, явцын хяналт, тайлан, дүгнэлт бүгд
        энэ сайтаар явагдана.
      </p>
      <div className="kind-grid">
        {Object.entries(KINDS).map(([k, v]) => {
          const p = activePeriod(periods, k)
          return (
            <a key={k} href={'#/internship/' + k} className="card kind-card">
              <h2 className="mt0">{v.title}</h2>
              <p className="muted">{v.desc}</p>
              <p>{p ? <span className="tag green">Бүртгэл нээлттэй: {fmtDate(p.ends_on)} хүртэл</span> : <span className="tag red">Бүртгэл хаалттай</span>}</p>
              <span className="kind-go">Удирдамж үзэх, бүртгүүлэх</span>
            </a>
          )
        })}
      </div>
      <OrgList orgs={orgs} title="Хамтрагч байгууллагууд" />
    </div>
  )
}

export function activePeriod(periods, kind) {
  const today = new Date().toISOString().slice(0, 10)
  return periods.find((p) => p.kind === kind && p.is_open && p.starts_on <= today && p.ends_on >= today) || null
}

function PeriodBanner({ kind }) {
  const [periods, setPeriods] = useState(null)
  useEffect(() => {
    supabase
      .from('internship_periods')
      .select('*')
      .eq('kind', kind)
      .order('starts_on', { ascending: false })
      .then(({ data }) => setPeriods(data || []))
  }, [kind])
  if (!periods) return null
  const p = activePeriod(periods, kind) || periods[0]
  if (!p) return <p className="alert error">Энэ дадлагын бүртгэл хараахан зарлагдаагүй байна.</p>
  const open = activePeriod(periods, kind)?.id === p.id
  return (
    <section className={'card period' + (open ? ' open' : '')}>
      <div className="period-head">
        <div>
          <p className="eyebrow">{open ? 'Бүртгэл явагдаж байна' : 'Бүртгэл хаагдсан'}</p>
          <h2 className="mt0">{p.title}</h2>
          <p className="muted small">{fmtDate(p.starts_on)} — {fmtDate(p.ends_on)}</p>
        </div>
      </div>
      {p.guideline && (
        <details open className="guideline">
          <summary>Дадлагын удирдамж</summary>
          <p className="news-body">{p.guideline}</p>
        </details>
      )}
    </section>
  )
}

function KindTabs({ kind }) {
  return (
    <div className="kind-tabs">
      {Object.entries(KINDS).map(([k, v]) => (
        <a key={k} href={'#/internship/' + k} className={k === kind ? 'on' : ''}>
          {v.title}
        </a>
      ))}
    </div>
  )
}

export default function Internship({ kind }) {
  const { session, profile, role, loading } = useAuth()
  const meta = KINDS[kind]

  if (loading) return <div className="wrap page"><p className="muted">Ачаалж байна...</p></div>

  if (!session) return <Gate title={meta.title} text="Энэ хэсгийг нэвтэрсэн оюутан, багш, тэнхимийн ажилтан үзэх боломжтой." />

  if (!profile) {
    return (
      <div className="wrap page">
        <p className="alert error">Таны профайл олдсонгүй. Тэнхимийн админтай холбогдоно уу.</p>
      </div>
    )
  }

  return (
    <div className="wrap page">
      <KindTabs kind={kind} />
      <h1>{meta.title}</h1>
      <PeriodBanner kind={kind} />
      {role === 'student' && <StudentView userId={session.user.id} kind={kind} />}
      {role === 'teacher' && <TeacherView kind={kind} />}
      {role === 'admin' && <AdminSummary kind={kind} />}
    </div>
  )
}

/* ================= ОЮУТАН ================= */

const EMPTY = { full_name: '', student_code: '', phone: '', course_year: '', org_id: '', motivation: '' }

function StudentView({ userId, kind }) {
  const { profile } = useAuth()
  const [app, setApp] = useState(undefined)
  const [open, setOpen] = useState(null)
  const [msg, setMsg] = useState(null)

  async function load() {
    supabase.rpc('current_period', { p_kind: kind }).then(({ data }) => setOpen(!!data))
    const { data, error } = await supabase
      .from('internship_applications')
      .select('*, internship_orgs(name)')
      .eq('student_id', userId)
      .eq('kind', kind)
      .maybeSingle()
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    setApp(data ?? null)
  }

  useEffect(() => {
    load()
  }, [])

  if (app === undefined) return <p className="muted">Ачаалж байна...</p>

  return (
    <>
      <p className="lead">{KINDS[kind].desc}</p>
      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
      {app ? (
        <Registered app={app} kind={kind} open={open} onChange={load} />
      ) : open === false ? (
        <p className="alert error">Бүртгэл одоогоор хаалттай байна. Тэнхим бүртгэл зарласны дараа бүртгүүлэх боломжтой.</p>
      ) : (
        <ApplyForm userId={userId} kind={kind} profile={profile} onDone={load} />
      )}
    </>
  )
}

function Registered({ app, kind, open, onChange }) {
  return (
    <section className="card registered">
      <span className="tag green">Бүртгэгдсэн</span>
      <h2>Та {KINDS[kind].title.toLowerCase()}д бүртгэгдлээ</h2>
      <dl className="info">
        <dt>Овог нэр</dt><dd>{app.full_name || '—'}</dd>
        <dt>Оюутны код</dt><dd>{app.student_code || '—'}</dd>
        <dt>Утас</dt><dd>{app.phone || '—'}</dd>
        <dt>Курс</dt><dd>{app.course_year}-р курс</dd>
        {kind === 'professional' && (<><dt>Байгууллага</dt><dd>{app.internship_orgs?.name || 'Тэнхим томилно'}</dd></>)}
        <dt>Бүртгүүлсэн</dt><dd>{fmtDate(app.created_at)}</dd>
      </dl>
      <div className="grade-box">
        <span>Дүн</span>
        {app.score != null ? <b>{app.score}</b> : <em>Багш дүн оруулаагүй байна</em>}
      </div>
      {app.teacher_comment && <p className="note">{app.teacher_comment}</p>}
      {kind === 'professional' && <ReportBox app={app} open={open} onChange={onChange} />}
    </section>
  )
}

const LINKEDIN_RE = /^https?:\/\/([a-z]+\.)?linkedin\.com\//i

function ReportBox({ app, open, onChange }) {
  const [f, setF] = useState({
    url: app.report_url || '',
    cv: app.cv_url || '',
    linkedin: app.linkedin_url || '',
    supName: app.supervisor_name || '',
    supPosition: app.supervisor_position || '',
    supEmail: app.supervisor_email || '',
  })
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const sent = safeUrl(app.report_url)

  async function send(e) {
    e.preventDefault()
    if (!LINKEDIN_RE.test(f.linkedin.trim())) {
      return setMsg({ type: 'error', text: 'LinkedIn линк https://www.linkedin.com/in/... хэлбэртэй байх ёстой.' })
    }
    setBusy(true)
    setMsg(null)
    const { data, error } = await supabase.rpc('submit_report', {
      p_kind: 'professional',
      p_url: f.url.trim(),
      p_cv: f.cv.trim(),
      p_linkedin: f.linkedin.trim(),
      p_sup_name: f.supName.trim(),
      p_sup_position: f.supPosition.trim(),
      p_sup_email: f.supEmail.trim(),
    })
    setBusy(false)
    if (error) return setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    if (!data) return setMsg({ type: 'error', text: 'Тайлан илгээгдсэнгүй. Бүх талбарыг бөглөж, линкүүд https:// гэж эхэлж байгаа эсэхийг шалгана уу.' })
    setMsg({ type: 'ok', text: 'Тайлан амжилттай илгээгдлээ.' })
    onChange()
  }

  return (
    <div className="report-box">
      <h3 className="mt0">Дадлагын тайлан</h3>
      {open ? (
        <p className="muted small">Бүртгэл хаагдсаны дараа тайлан илгээх хэсэг нээгдэнэ.</p>
      ) : (
        <form className="form" onSubmit={send}>
          {sent && <ReportInfo r={app} />}

          <label>Тайлангийн линк (Google Drive, OneDrive)
            <input required type="url" value={f.url} onChange={set('url')} placeholder="https://..." />
          </label>
          <div className="row">
            <label>CV-ийн линк
              <input required type="url" value={f.cv} onChange={set('cv')} placeholder="https://drive.google.com/..." />
            </label>
            <label>LinkedIn профайл
              <input required type="url" value={f.linkedin} onChange={set('linkedin')} placeholder="https://www.linkedin.com/in/..." />
            </label>
          </div>

          <p className="form-sub">Байгууллагын удирдагч</p>
          <div className="row">
            <label>Овог нэр
              <input required value={f.supName} onChange={set('supName')} placeholder="Б.Болд" />
            </label>
            <label>Албан тушаал
              <input required value={f.supPosition} onChange={set('supPosition')} placeholder="Ахлах хөгжүүлэгч" />
            </label>
          </div>
          <label>И-мэйл
            <input required type="email" value={f.supEmail} onChange={set('supEmail')} placeholder="name@company.mn" />
          </label>

          <button disabled={busy}>{busy ? 'Илгээж байна...' : sent ? 'Тайлан шинэчлэх' : 'Тайлан илгээх'}</button>
        </form>
      )}
      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
    </div>
  )
}

/** Илгээсэн тайлан, CV, LinkedIn, удирдагчийн мэдээлэл (оюутан, багш, админ бүгд ашиглана) */
export function ReportInfo({ r }) {
  const report = safeUrl(r.report_url)
  const cv = safeUrl(r.cv_url)
  const li = safeUrl(r.linkedin_url)
  if (!report) return <span className="muted">Ирээгүй</span>
  return (
    <div className="report-info small">
      <div className="report-links">
        <a href={report} target="_blank" rel="noreferrer">Тайлан</a>
        {cv && <a href={cv} target="_blank" rel="noreferrer">CV</a>}
        {li && <a href={li} target="_blank" rel="noreferrer">LinkedIn</a>}
      </div>
      {r.supervisor_name && (
        <div className="muted">
          Удирдагч: <b>{r.supervisor_name}</b>{r.supervisor_position && ', ' + r.supervisor_position}
          {r.supervisor_email && <> · <a href={'mailto:' + r.supervisor_email}>{r.supervisor_email}</a></>}
        </div>
      )}
    </div>
  )
}

export function OrgLogo({ org, big }) {
  const logo = safeUrl(org.logo_url) || (org.logo_url && org.logo_url.startsWith('/') ? org.logo_url : null)
  return (
    <div className={'org-logo' + (big ? ' big' : '')}>
      {logo ? <img src={logo} alt={org.name} /> : <span>{org.name.replace(/[()]/g, '').split(' ').map((w) => w[0]).join('').slice(0, 3).toUpperCase()}</span>}
    </div>
  )
}

function OrgList({ orgs, title = 'Хамтрагч байгууллагууд' }) {
  const [sel, setSel] = useState(null)
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setSel(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <>
      <h2>{title}</h2>
      <div className="partners">
        {orgs.map((o) => (
          <button key={o.id} className="partner" onClick={() => setSel(o)} aria-label={o.name}>
            <OrgLogo org={o} />
            <span className="partner-name">{o.name}</span>
          </button>
        ))}
        {orgs.length === 0 && <p className="muted">Хамтрагч байгууллага хараахан бүртгэгдээгүй байна.</p>}
      </div>
      {sel && (
        <div className="modal-backdrop" onClick={() => setSel(null)}>
          <div className="modal card" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSel(null)} aria-label="Хаах"><span /><span /></button>
            <OrgLogo org={sel} big />
            <h2 className="mt0">{sel.name}</h2>
            {sel.field && <p className="role">{sel.field}</p>}
            {sel.description && <p className="news-body">{sel.description}</p>}
            <dl className="teacher-info small">
              <dt>Орон тоо</dt><dd>{sel.slots}</dd>
              {sel.contact && (<><dt>Холбоо</dt><dd>{sel.contact}</dd></>)}
            </dl>
          </div>
        </div>
      )}
    </>
  )
}

function ApplyForm({ userId, kind, profile, onDone }) {
  const [f, setF] = useState({ ...EMPTY, full_name: profile?.full_name || '', student_code: profile?.student_code || '' })
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    const { error } = await supabase.from('internship_applications').insert({
      student_id: userId,
      kind,
      full_name: f.full_name.trim(),
      student_code: f.student_code.trim().toUpperCase(),
      phone: f.phone.trim(),
      course_year: Number(f.course_year),
      org_id: null,
      motivation: null,
    })
    setBusy(false)
    if (error) {
      return setMsg({
        type: 'error',
        text: error.code === '23505' ? 'Та энэ дадлагад аль хэдийн бүртгүүлсэн байна.' : 'Алдаа: ' + error.message,
      })
    }
    onDone()
  }

  return (
    <form className="card form apply" onSubmit={submit}>
      <h2 className="mt0">Дадлагад бүртгүүлэх</h2>
      <div className="row">
        <label>Овог нэр<input required value={f.full_name} onChange={set('full_name')} placeholder="Б.Болд" /></label>
        <label>Оюутны код<input required value={f.student_code} onChange={set('student_code')} placeholder="B23FA0000" /></label>
      </div>
      <div className="row">
        <label>Утас<input required value={f.phone} onChange={set('phone')} placeholder="99xxxxxx" inputMode="tel" /></label>
        <label>Курс
          <select required value={f.course_year} onChange={set('course_year')}>
            <option value="" disabled>Курс сонгох</option>
            {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{y}-р курс</option>)}
          </select>
        </label>
      </div>
      <button disabled={busy}>{busy ? 'Бүртгэж байна...' : 'Дадлагад бүртгүүлэх'}</button>
      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
    </form>
  )
}

/* ================= БАГШ ================= */

function TeacherView({ kind }) {
  const [rows, setRows] = useState([])
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState(null)

  async function load() {
    const { data, error } = await supabase
      .from('internship_applications')
      .select('*')
      .eq('kind', kind)
      .order('full_name')
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else setRows(data)
  }

  useEffect(() => {
    load()
  }, [kind])

  async function save(id, patch) {
    const { error } = await supabase.from('internship_applications').update(patch).eq('id', id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else {
      setMsg({ type: 'ok', text: 'Дүн хадгалагдлаа.' })
      load()
    }
  }

  const term = q.trim().toLowerCase()
  const shown = rows.filter((r) => !term || [r.full_name, r.student_code].some((v) => v && v.toLowerCase().includes(term)))
  const graded = rows.filter((r) => r.score != null).length

  return (
    <>
      <p className="lead">Дадлагад бүртгүүлсэн оюутнуудын дүнг оруулна уу.</p>
      <div className="stats inline">
        <div className="stat"><span>{rows.length}</span>бүртгүүлсэн оюутан</div>
        <div className="stat"><span>{graded}</span>дүн орсон</div>
        <div className="stat"><span>{rows.length - graded}</span>дүн ороогүй</div>
      </div>
      <input className="search" placeholder="Нэр, оюутны кодоор хайх" value={q} onChange={(e) => setQ(e.target.value)} />
      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Оюутан</th><th>Курс</th><th>Утас</th>{kind === 'professional' && <th>Тайлан</th>}<th>Дүн</th></tr>
          </thead>
          <tbody>
            {shown.map((r) => <GradeRow key={r.id + '-' + r.score} r={r} kind={kind} onSave={save} />)}
            {shown.length === 0 && <tr><td colSpan="5" className="muted">Бүртгүүлсэн оюутан алга.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}

function GradeRow({ r, kind, onSave }) {
  const [score, setScore] = useState(r.score ?? '')
  const changed = String(score) !== String(r.score ?? '')
  return (
    <tr>
      <td>
        <strong>{r.full_name || '—'}</strong>
        <div className="muted small">{r.student_code}</div>
      </td>
      <td>{r.course_year}-р курс</td>
      <td>{r.phone || <span className="muted">—</span>}</td>
      {kind === 'professional' && (
        <td><ReportInfo r={r} /></td>
      )}
      <td className="grade-cell">
        <input type="number" min="0" max="100" value={score} onChange={(e) => setScore(e.target.value)} placeholder="0–100" />
        <button className="small" disabled={!changed} onClick={() => onSave(r.id, { score: score === '' ? null : Number(score) })}>
          Хадгалах
        </button>
      </td>
    </tr>
  )
}

/* ================= АДМИН ================= */

function AdminSummary({ kind }) {
  const [rows, setRows] = useState([])

  useEffect(() => {
    supabase
      .from('internship_applications')
      .select('score')
      .eq('kind', kind)
      .then(({ data }) => setRows(data || []))
  }, [kind])

  const graded = rows.filter((r) => r.score != null).length

  return (
    <>
      <p className="lead">Бүртгэлийн тойм. Бүртгүүлсэн оюутнуудын жагсаалтыг Админ самбараас харна.</p>
      <div className="stats inline">
        <div className="stat"><span>{rows.length}</span>бүртгүүлсэн оюутан</div>
        <div className="stat"><span>{graded}</span>дүн орсон</div>
        <div className="stat"><span>{rows.length - graded}</span>дүн ороогүй</div>
      </div>
      <a href="#/admin" className="btn">Админ самбар руу орох</a>
    </>
  )
}
