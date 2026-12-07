import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient.js'
import { useAuth } from '../auth.jsx'
import { STATUS, KINDS, stepsFor, stepOf, safeUrl } from '../constants.js'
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

const EMPTY = { full_name: '', student_code: '', phone: '', course_year: '2', org_id: '', motivation: '' }

function StudentView({ userId, kind }) {
  const { profile } = useAuth()
  const [app, setApp] = useState(undefined)
  const [orgs, setOrgs] = useState([])
  const [open, setOpen] = useState(null)
  const [msg, setMsg] = useState(null)

  async function load() {
    supabase.rpc('current_period', { p_kind: kind }).then(({ data }) => setOpen(!!data))
    const [a, o] = await Promise.all([
      supabase
        .from('internship_applications')
        .select('*, internship_orgs(name), teacher:profiles!teacher_id(full_name, email)')
        .eq('student_id', userId)
        .eq('kind', kind)
        .maybeSingle(),
      supabase.from('internship_orgs').select('*').eq('active', true).order('name'),
    ])
    if (a.error) setMsg({ type: 'error', text: 'Алдаа: ' + a.error.message })
    setApp(a.data ?? null)
    if (!o.error) setOrgs(o.data)
  }

  useEffect(() => {
    load()
  }, [])

  if (app === undefined) return <p className="muted">Ачаалж байна...</p>

  return (
    <>
      <p className="lead">
        {app
          ? 'Таны дадлагын явц. Тэнхим болон удирдагч багш шийдвэр гаргах бүрт төлөв шинэчлэгдэнэ.'
          : KINDS[kind].desc}
      </p>

      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}

      {app ? (
        <MyProgress app={app} kind={kind} onChange={load} />
      ) : (
        <>
          <section className="card">
            <h2 className="mt0">Дадлагын явц</h2>
            <Timeline current={0} kind={kind} />
          </section>
          {open === false ? (
            <p className="alert error">Бүртгэл одоогоор хаалттай байна. Тэнхим бүртгэл зарласны дараа бүртгүүлэх боломжтой.</p>
          ) : (
            <ApplyForm userId={userId} kind={kind} orgs={orgs} profile={profile} onDone={load} />
          )}
        </>
      )}
    </>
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

function ApplyForm({ userId, kind, orgs, profile, onDone }) {
  const isPro = kind === 'professional'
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
      org_id: isPro && f.org_id ? Number(f.org_id) : null,
      motivation: isPro ? f.motivation.trim() || null : null,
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
          <select value={f.course_year} onChange={set('course_year')}>
            {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{y}-р курс</option>)}
          </select>
        </label>
      </div>
      {isPro && (
        <>
          <label>Дадлага хийх байгууллага
            <select value={f.org_id} onChange={set('org_id')}>
              <option value="">Тэнхимээс томилуулах</option>
              {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </label>
          <label>Энэ байгууллагыг сонгосон шалтгаан (заавал биш)
            <textarea rows="3" value={f.motivation} onChange={set('motivation')} />
          </label>
        </>
      )}
      <button disabled={busy}>{busy ? 'Бүртгэж байна...' : 'Дадлагад бүртгүүлэх'}</button>
      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
    </form>
  )
}

function MyProgress({ app, kind, onChange }) {
  const [url, setUrl] = useState(app.report_url || '')
  const [msg, setMsg] = useState(null)
  const canReport = ['approved', 'in_progress', 'report_submitted'].includes(app.status)
  const report = safeUrl(app.report_url)

  async function sendReport(e) {
    e.preventDefault()
    const { data, error } = await supabase.rpc('submit_report', { p_kind: kind, p_url: url.trim() })
    if (error) return setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    if (!data) return setMsg({ type: 'error', text: 'Тайлан илгээгдсэнгүй. Линк https:// гэж эхэлж байгаа эсэхийг шалгана уу.' })
    setMsg({ type: 'ok', text: 'Тайлан амжилттай илгээгдлээ.' })
    onChange()
  }

  return (
    <div className="two-col mt0">
      <section className="card">
        <h2 className="mt0">Явц <StatusTag status={app.status} /></h2>
        {app.status === 'rejected' ? (
          <p className="alert error">Таны бүртгэлийг баталгаажуулаагүй байна. Дэлгэрэнгүйг тэнхимээс лавлана уу.</p>
        ) : (
          <Timeline current={stepOf(app.status)} kind={kind} />
        )}
      </section>

      <section className="card form">
        <h2 className="mt0">Дэлгэрэнгүй</h2>
        <dl className="info">
          <dt>Байгууллага</dt><dd>{kind === 'intro' ? 'Сургууль дээр' : app.internship_orgs?.name || 'Томилогдоогүй'}</dd>
          <dt>Удирдагч багш</dt><dd>{app.teacher?.full_name || app.teacher?.email || 'Томилогдоогүй'}</dd>
          <dt>Илгээсэн огноо</dt><dd>{fmtDate(app.created_at)}</dd>
          {app.score != null && (<><dt>Үнэлгээ</dt><dd><b>{app.score}/100</b></dd></>)}
        </dl>
        {app.teacher_comment && <p className="note">{app.teacher_comment}</p>}
        {report && <p className="small">Илгээсэн тайлан: <a href={report} target="_blank" rel="noreferrer">нээх</a></p>}

        {canReport && (
          <form onSubmit={sendReport}>
            <label>Тайлангийн линк (Google Drive, OneDrive)
              <input required type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
            </label>
            <button>{app.report_url ? 'Тайлан шинэчлэх' : 'Тайлан илгээх'}</button>
          </form>
        )}
        {app.status === 'pending' && <p className="muted small">Таны бүртгэлийг тэнхим хянаж байна.</p>}
        {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
      </section>
    </div>
  )
}

/* ================= БАГШ ================= */

const TEACHER_STATUSES = ['approved', 'in_progress', 'report_submitted', 'completed']

function TeacherView({ kind }) {
  const [rows, setRows] = useState([])
  const [msg, setMsg] = useState(null)

  async function load() {
    const { data, error } = await supabase
      .from('internship_applications')
      .select('*, internship_orgs(name), student:profiles!student_id(full_name, student_code, email)')
      .eq('kind', kind)
      .order('created_at', { ascending: false })
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else setRows(data)
  }

  useEffect(() => {
    load()
  }, [])

  async function save(id, patch) {
    const { error } = await supabase.from('internship_applications').update(patch).eq('id', id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else {
      setMsg({ type: 'ok', text: 'Хадгалагдлаа.' })
      load()
    }
  }

  const waiting = rows.filter((r) => r.status === 'report_submitted').length

  return (
    <>
      <p className="lead">Таныг удирдагчаар томилсон оюутнууд. Тайланг нь шалгаад оноо, зөвлөмжөө үлдээнэ үү.</p>
      <div className="stats inline">
        <div className="stat"><span>{rows.length}</span>нийт оюутан</div>
        <div className="stat"><span>{waiting}</span>тайлан хүлээж буй</div>
        <div className="stat"><span>{rows.filter((r) => r.status === 'completed').length}</span>дүгнэгдсэн</div>
      </div>
      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Оюутан</th><th>Байгууллага</th><th>Төлөв</th><th>Тайлан</th><th>Үнэлгээ</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => <TeacherRow key={r.id} r={r} onSave={save} />)}
            {rows.length === 0 && (
              <tr><td colSpan="5" className="muted">Танд одоогоор оюутан томилогдоогүй байна.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}

function TeacherRow({ r, onSave }) {
  const [score, setScore] = useState(r.score ?? '')
  const [comment, setComment] = useState(r.teacher_comment || '')
  const report = safeUrl(r.report_url)
  const options = TEACHER_STATUSES.includes(r.status) ? TEACHER_STATUSES : [r.status, ...TEACHER_STATUSES]

  return (
    <tr>
      <td>
        <strong>{r.full_name || r.student?.full_name || '—'}</strong>
        <div className="muted small">{r.student_code || r.student?.student_code} · {r.course_year}-р курс{r.phone ? ' · ' + r.phone : ''}</div>
        <div className="muted small">{r.student?.email}</div>
      </td>
      <td>{r.kind === 'intro' ? 'Сургууль дээр' : r.internship_orgs?.name || <span className="muted">—</span>}</td>
      <td>
        <select value={r.status} onChange={(e) => onSave(r.id, { status: e.target.value })}>
          {options.map((k) => <option key={k} value={k}>{STATUS[k].label}</option>)}
        </select>
      </td>
      <td>{report ? <a href={report} target="_blank" rel="noreferrer">Нээх</a> : <span className="muted">—</span>}</td>
      <td className="eval">
        <input type="number" min="0" max="100" value={score} onChange={(e) => setScore(e.target.value)} placeholder="Оноо /100" />
        <textarea rows="2" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Зөвлөмж" />
        <button
          className="small"
          onClick={() => onSave(r.id, { teacher_comment: comment.trim() || null, score: score === '' ? null : Number(score) })}
        >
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
      .select('status')
      .eq('kind', kind)
      .then(({ data }) => setRows(data || []))
  }, [kind])

  const count = (k) => rows.filter((r) => r.status === k).length

  return (
    <>
      <p className="lead">Дадлагын нийт явцын тойм. Өргөдөл баталгаажуулах, байгууллага болон удирдагч багш томилох ажлыг Админ самбараас хийнэ.</p>
      <div className="stats inline">
        <div className="stat"><span>{rows.length}</span>нийт өргөдөл</div>
        <div className="stat"><span>{count('pending')}</span>хүлээгдэж буй</div>
        <div className="stat"><span>{count('approved') + count('in_progress')}</span>дадлага хийж буй</div>
        <div className="stat"><span>{count('completed')}</span>дүгнэгдсэн</div>
      </div>
      <a href="#/admin" className="btn">Админ самбар руу орох</a>
    </>
  )
}
