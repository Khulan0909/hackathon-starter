import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient.js'

export function fmtDate(d) {
  if (!d) return ''
  const x = new Date(d)
  return `${x.getFullYear()}.${String(x.getMonth() + 1).padStart(2, '0')}.${String(x.getDate()).padStart(2, '0')}`
}

/** Ангиллын жагсаалт (scope: 'news' | 'work') */
export function useCategories(scope) {
  const [cats, setCats] = useState([])
  useEffect(() => {
    supabase
      .from('categories')
      .select('*')
      .eq('scope', scope)
      .order('sort')
      .order('name')
      .then(({ data }) => setCats(data || []))
  }, [scope])
  return cats
}

export function CategoryTag({ cat }) {
  if (!cat) return null
  return <span className={'tag ' + (cat.color || 'blue')}>{cat.name}</span>
}

/** Storage руу файл upload хийгээд нийтийн URL буцаана */
export async function uploadFile(bucket, folder, file, maxMb = 10) {
  if (file.size > maxMb * 1024 * 1024) throw new Error(`Файлын хэмжээ ${maxMb}MB-аас бага байх ёстой.`)
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase()
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type })
  if (error) throw error
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}

/** Семестрийн сонголтууд: одоогийн хичээлийн жилээс 5 жил ухраад */
export function semesterOptions() {
  const now = new Date()
  const start = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1
  const out = []
  for (let y = start; y > start - 5; y--) {
    out.push(`${y}-${y + 1} Хавар`, `${y}-${y + 1} Намар`)
  }
  return out
}
