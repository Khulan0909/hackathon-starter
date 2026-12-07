import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient.js'
import { useAuth } from '../auth.jsx'
import { useCategories, uploadFile, semesterOptions } from '../lib.jsx'
import { WorkCard } from './Works.jsx'
import { groupBy } from './Portfolio.jsx'
import { Gate, NoAccess } from './Gate.jsx'

export default function MyWorks() {
  const { session, role, loading } = useAuth()
  const cats = useCategories('work')
  const [rows, setRows] = useState([])
  const [folder, setFolder] = useState('all')
  const [editing, setEditing] = useState(null) // null | 'new' | row
  const [msg, setMsg] = useState(null)

  async function load() {
    const { data, error } = await supabase
      .from('works')
      .select('*')
      .eq('author_id', session.user.id)
      .order('created_at', { ascending: false })
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else setRows(data)
  }

  useEffect(() => {
    if (session && role === 'student') load()
  }, [session, role])

  if (loading) return <div className="wrap page"><p className="muted">Ачаалж байна...</p></div>
  if (!session) return <Gate title="Миний бүтээлүүд" />
  if (role !== 'student') return <NoAccess text="Энэ хэсэг зөвхөн оюутанд зориулагдсан." />

  const byId = Object.fromEntries(cats.map((c) => [c.id, c]))
  const folders = groupBy(rows, 'folder')
  const folderNames = Object.keys(folders).sort()
  const shown = folder === 'all' ? rows : folders[folder] || []
  const portfolioUrl = `${window.location.origin}${window.location.pathname}#/portfolio/${session.user.id}`

  async function remove(w) {
    if (!window.confirm(`"${w.title}" бүтээлийг устгах уу?`)) return
    const { error } = await supabase.from('works').delete().eq('id', w.id)
    if (error) setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    else load()
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(portfolioUrl)
      setMsg({ type: 'ok', text: 'Портфолиогийн линк хуулагдлаа.' })
    } catch {
      setMsg({ type: 'ok', text: portfolioUrl })
    }
  }

  return (
    <div className="wrap page">
      <div className="page-head">
        <div>
          <h1 className="mt0">Миний бүтээлүүд</h1>
          <p className="lead">
            Суралцах хугацаандаа хийсэн бие даалт, төслөө хавтсаар ангилж хадгална уу. Төгсөх үед энэ нь таны портфолио болно.
          </p>
        </div>
        <div className="actions">
          <a className="btn btn-ghost" href={'#/portfolio/' + session.user.id}>Портфолио харах</a>
          <button className="btn-ghost" onClick={copyLink}>Линк хуулах</button>
          {!editing && <button onClick={() => setEditing('new')}>+ Бүтээл нэмэх</button>}
        </div>
      </div>
      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}

      {editing && (
        <WorkForm
          key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? (folder !== 'all' ? { folder } : null) : editing}
          cats={cats}
          folders={folderNames}
          userId={session.user.id}
          onDone={() => {
            setEditing(null)
            load()
          }}
          onCancel={() => setEditing(null)}
        />
      )}

      <div className="folders-layout">
        <aside className="folders card">
          <p className="eyebrow">Дижитал хавтас</p>
          <button className={'folder' + (folder === 'all' ? ' on' : '')} onClick={() => setFolder('all')}>
            Бүгд <b>{rows.length}</b>
          </button>
          {folderNames.map((f) => (
            <button key={f} className={'folder' + (folder === f ? ' on' : '')} onClick={() => setFolder(f)}>
              {f} <b>{folders[f].length}</b>
            </button>
          ))}
          <p className="muted small">Шинэ хавтас үүсгэхийн тулд бүтээл нэмэхдээ хавтасны шинэ нэр бичнэ үү.</p>
        </aside>
        <div>
          <div className="works-grid">
            {shown.map((w) => (
              <WorkCard
                key={w.id}
                w={w}
                cat={byId[w.category_id]}
                showAuthor={false}
                actions={
                  <>
                    <button className="btn-ghost small" onClick={() => setEditing(w)}>Засах</button>
                    <button className="danger small" onClick={() => remove(w)}>Устгах</button>
                  </>
                }
              />
            ))}
          </div>
          {shown.length === 0 && (
            <div className="card empty">
              <p>Танд одоогоор бүтээл алга байна.</p>
              <button onClick={() => setEditing('new')}>+ Эхний бүтээлээ нэмэх</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const EMPTY = {
  title: '', description: '', folder: '', course_code: '', semester: '', category_id: '',
  link_url: '', file_url: '', cover_url: '', is_public: true,
}

function WorkForm({ initial, cats, folders, userId, onDone, onCancel }) {
  const [f, setF] = useState({
    ...EMPTY,
    ...Object.fromEntries(Object.entries(initial || {}).map(([k, v]) => [k, v ?? ''])),
  })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  async function onUpload(e, key, max) {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true)
    setMsg(null)
    try {
      const url = await uploadFile('works', userId, file, max)
      setF((p) => ({ ...p, [key]: url }))
      setMsg({ type: 'ok', text: 'Файл хавсаргагдлаа. Өөрчлөлтөө хадгална уу.' })
    } catch (err) {
      setMsg({ type: 'error', text: 'Файл оруулж чадсангүй: ' + err.message })
    }
    setBusy(false)
    e.target.value = ''
  }

  async function submit(e) {
    e.preventDefault()
    if (f.link_url && !/^https?:\/\//i.test(f.link_url)) {
      return setMsg({ type: 'error', text: 'Линк https:// гэж эхлэх ёстой.' })
    }
    setBusy(true)
    const row = {
      title: f.title.trim(),
      description: f.description.trim() || null,
      folder: f.folder.trim() || 'Ерөнхий',
      course_code: f.course_code.trim().toUpperCase() || null,
      semester: f.semester || null,
      category_id: f.category_id ? Number(f.category_id) : null,
      link_url: f.link_url.trim() || null,
      file_url: f.file_url || null,
      cover_url: f.cover_url || null,
      is_public: !!f.is_public,
    }
    const q = initial?.id ? supabase.from('works').update(row).eq('id', initial.id) : supabase.from('works').insert(row)
    const { error } = await q
    setBusy(false)
    if (error) return setMsg({ type: 'error', text: 'Алдаа: ' + error.message })
    onDone()
  }

  return (
    <form className="card form compose" onSubmit={submit}>
      <h2 className="mt0">{initial?.id ? 'Бүтээл засах' : 'Шинэ бүтээл'}</h2>
      <div className="row">
        <label>Нэр<input required value={f.title} onChange={set('title')} placeholder="Жишээ: Хандивын нэгдсэн систем" /></label>
        <label>Хавтас
          <input list="folder-list" value={f.folder} onChange={set('folder')} placeholder="Жишээ: 3-р курс, ISM432" />
          <datalist id="folder-list">{folders.map((x) => <option key={x} value={x} />)}</datalist>
        </label>
      </div>
      <div className="row">
        <label>Хичээлийн код<input value={f.course_code} onChange={set('course_code')} placeholder="ISM432" /></label>
        <label>Улирал
          <select value={f.semester} onChange={set('semester')}>
            <option value="">Сонгох</option>
            {semesterOptions().map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>
      <div className="row">
        <label>Ангилал
          <select value={f.category_id} onChange={set('category_id')}>
            <option value="">Сонгох</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>Линк (GitHub, сайт, Drive)<input value={f.link_url} onChange={set('link_url')} placeholder="https://..." /></label>
      </div>
      <label>Тайлбар<textarea rows="3" value={f.description} onChange={set('description')} /></label>
      <div className="row">
        <div>
          <span className="field-label">Хавтасны зураг</span>
          <label className="file-btn">
            {f.cover_url ? 'Зураг солих' : 'Зураг оруулах'}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onUpload(e, 'cover_url', 3)} disabled={busy} />
          </label>
          {f.cover_url && <img className="cover-preview" src={f.cover_url} alt="" />}
        </div>
        <div>
          <span className="field-label">Файл (PDF, PPTX, DOCX, ZIP · 10MB)</span>
          <label className="file-btn">
            {f.file_url ? 'Файл солих' : 'Файл оруулах'}
            <input type="file" accept=".pdf,.pptx,.docx,.zip" onChange={(e) => onUpload(e, 'file_url', 10)} disabled={busy} />
          </label>
          {f.file_url && <p className="small">Файл хавсаргасан</p>}
        </div>
      </div>
      <label className="check">
        <input type="checkbox" checked={!!f.is_public} onChange={set('is_public')} /> Бүх хүнд харуулах (Оюутны бүтээлүүд болон портфолио хуудсанд)
      </label>
      <div className="actions">
        <button disabled={busy}>{busy ? 'Түр хүлээнэ үү...' : 'Хадгалах'}</button>
        <button type="button" className="btn-ghost" onClick={onCancel}>Болих</button>
      </div>
      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
    </form>
  )
}
