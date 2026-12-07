import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient.js'
import { useCategories, CategoryTag, fmtDate } from '../lib.jsx'
import { safeUrl } from '../constants.js'

export function WorkCard({ w, cat, showAuthor = true, actions }) {
  const link = safeUrl(w.link_url)
  const file = safeUrl(w.file_url)
  const imgs = (w.images?.length ? w.images : [w.cover_url]).map(safeUrl).filter(Boolean)
  const [idx, setIdx] = useState(0)
  const go = (d) => (e) => { e.preventDefault(); setIdx((i) => (i + d + imgs.length) % imgs.length) }
  return (
    <article className="card work">
      <div className="work-cover">
        {imgs.length ? (
          <div className="slides" style={{ transform: `translateX(-${idx * 100}%)` }}>
            {imgs.map((u) => <img key={u} src={u} alt="" loading="lazy" />)}
          </div>
        ) : <span>{(w.course_code || w.title).slice(0, 6)}</span>}
        {imgs.length > 1 && (
          <>
            <button type="button" className="slide-btn prev" onClick={go(-1)} aria-label="Өмнөх зураг">‹</button>
            <button type="button" className="slide-btn next" onClick={go(1)} aria-label="Дараагийн зураг">›</button>
            <div className="slide-dots">
              {imgs.map((u, i) => (
                <button type="button" key={u} className={i === idx ? 'on' : ''} onClick={(e) => { e.preventDefault(); setIdx(i) }} aria-label={i + 1 + '-р зураг'} />
              ))}
            </div>
          </>
        )}
        {!w.is_public && <span className="work-private">Хувийн</span>}
      </div>
      <div className="work-body">
        <div className="news-meta">
          <CategoryTag cat={cat} />
          {w.course_code && <span className="tag blue">{w.course_code}</span>}
        </div>
        <h3>{w.title}</h3>
        {w.description && <p className="muted small clamp">{w.description}</p>}
        <div className="work-foot small">
          {showAuthor && (
            <a href={'#/portfolio/' + w.author_id} className="work-author">{w.author_name || 'Оюутан'}</a>
          )}
          <span className="muted">{w.semester || fmtDate(w.created_at)}</span>
        </div>
        {(link || file || actions) && (
          <div className="actions">
            {link && <a className="btn btn-ghost small-btn" href={link} target="_blank" rel="noreferrer">Үзэх</a>}
            {file && <a className="btn btn-ghost small-btn" href={file} target="_blank" rel="noreferrer">Файл татах</a>}
            {actions}
          </div>
        )}
      </div>
    </article>
  )
}

export default function Works() {
  const cats = useCategories('work')
  const [rows, setRows] = useState([])
  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    supabase
      .from('works')
      .select('*')
      .eq('is_public', true)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => (error ? setErr(error.message) : setRows(data)))
  }, [])

  const byId = Object.fromEntries(cats.map((c) => [c.id, c]))
  const term = q.trim().toLowerCase()
  const shown = rows
    .filter((r) => cat === 'all' || r.category_id === Number(cat))
    .filter((r) => !term || [r.title, r.description, r.course_code, r.author_name].some((v) => v && v.toLowerCase().includes(term)))

  return (
    <div className="wrap page">
      <h1>Оюутны бүтээлүүд</h1>
      <p className="lead">Тэнхимийн оюутнуудын бие даалт, төсөл болон судалгааны ажлууд.</p>
      <div className="toolbar">
        <div className="kind-tabs">
          <button className={cat === 'all' ? 'on' : ''} onClick={() => setCat('all')}>Бүгд</button>
          {cats.map((c) => (
            <button key={c.id} className={cat === String(c.id) ? 'on' : ''} onClick={() => setCat(String(c.id))}>
              {c.name}
            </button>
          ))}
        </div>
        <input className="search" placeholder="Бүтээл, хичээл, оюутнаар хайх" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {err && <p className="alert error">Алдаа: {err}</p>}
      <div className="works-grid">
        {shown.map((w) => <WorkCard key={w.id} w={w} cat={byId[w.category_id]} />)}
      </div>
      {!err && shown.length === 0 && <p className="muted">Бүтээл олдсонгүй.</p>}
    </div>
  )
}
