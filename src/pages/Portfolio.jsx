import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient.js'
import { useCategories } from '../lib.jsx'
import { WorkCard } from './Works.jsx'

/** Оюутны нийтэд нээлттэй портфолио: #/portfolio/<user id> */
export default function Portfolio({ userId }) {
  const cats = useCategories('work')
  const [rows, setRows] = useState(null)

  useEffect(() => {
    supabase
      .from('works')
      .select('*')
      .eq('author_id', userId)
      .eq('is_public', true)
      .order('folder')
      .order('created_at', { ascending: false })
      .then(({ data }) => setRows(data || []))
  }, [userId])

  if (rows === null) return <div className="wrap page"><p className="muted">Ачаалж байна...</p></div>

  const byId = Object.fromEntries(cats.map((c) => [c.id, c]))
  const folders = groupBy(rows, 'folder')
  const name = rows[0]?.author_name || 'Оюутан'

  return (
    <div className="wrap page">
      <div className="portfolio-head card">
        <div className="avatar big">{name.slice(0, 2).toUpperCase()}</div>
        <div>
          <p className="eyebrow">Портфолио</p>
          <h1 className="mt0">{name}</h1>
          <p className="muted">{rows.length} бүтээл · {Object.keys(folders).length} хавтас</p>
        </div>
      </div>
      {rows.length === 0 && <p className="muted">Нийтэд харагдах бүтээл алга байна.</p>}
      {Object.entries(folders).map(([folder, items]) => (
        <section key={folder}>
          <h2>{folder}</h2>
          <div className="works-grid">
            {items.map((w) => <WorkCard key={w.id} w={w} cat={byId[w.category_id]} showAuthor={false} />)}
          </div>
        </section>
      ))}
    </div>
  )
}

export function groupBy(rows, key) {
  return rows.reduce((acc, r) => {
    const k = r[key] || 'Ерөнхий'
    ;(acc[k] ||= []).push(r)
    return acc
  }, {})
}
