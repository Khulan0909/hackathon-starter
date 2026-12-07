import { useState } from 'react'
import { supabase } from '../supabaseClient.js'

export function initials(name = '') {
  const parts = name.split('.')
  return (parts[parts.length - 1] || name).trim().slice(0, 2).toUpperCase()
}

export function Avatar({ person, big }) {
  if (person.photo_url) {
    return <img className={'avatar photo' + (big ? ' big' : '')} src={person.photo_url} alt={person.full_name} />
  }
  return <div className={'avatar' + (big ? ' big' : '')}>{initials(person.full_name)}</div>
}

const MAX = 2 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

async function uploadPhoto(file, folder) {
  if (!TYPES.includes(file.type)) throw new Error('Зөвхөн JPG, PNG, WEBP зураг оруулна.')
  if (file.size > MAX) throw new Error('Зургийн хэмжээ 2MB-аас бага байх ёстой.')
  const ext = file.name.split('.').pop().toLowerCase()
  const path = `${folder}/${Date.now()}.${ext}`
  const { error } = await supabase.storage.from('staff-photos').upload(path, file, { contentType: file.type })
  if (error) throw error
  return supabase.storage.from('staff-photos').getPublicUrl(path).data.publicUrl
}

/**
 * Багшийн карт засах форм.
 * mode="admin": бүх талбар; mode="self": зөвхөн зураг, зэрэг, танилцуулга, хичээл, имэйл.
 */
export default function StaffForm({ initial, mode, folder, teachers = [], onSaved, onCancel }) {
  const [f, setF] = useState({
    full_name: '',
    position: 'Багш',
    is_leader: false,
    degree: '',
    courses: '',
    email: '',
    room: '',
    bio: '',
    sort: 20,
    photo_url: '',
    profile_id: '',
    ...Object.fromEntries(Object.entries(initial || {}).map(([k, v]) => [k, v ?? ''])),
  })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const isAdmin = mode === 'admin'

  async function onFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true)
    setMsg(null)
    try {
      const url = await uploadPhoto(file, folder)
      setF((prev) => ({ ...prev, photo_url: url }))
      setMsg({ type: 'ok', text: 'Зураг орлоо. Өөрчлөлтөө хадгална уу.' })
    } catch (err) {
      setMsg({ type: 'error', text: 'Зураг оруулж чадсангүй: ' + err.message })
    }
    setBusy(false)
    e.target.value = ''
  }

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    const common = {
      degree: f.degree.trim() || null,
      courses: f.courses.trim() || null,
      email: f.email.trim() || null,
      room: f.room.trim() || null,
      bio: f.bio.trim() || null,
      photo_url: f.photo_url || null,
    }
    const row = isAdmin
      ? {
          ...common,
          full_name: f.full_name.trim(),
          position: f.position.trim(),
          is_leader: !!f.is_leader,
          sort: Number(f.sort) || 100,
          profile_id: f.profile_id || null,
        }
      : initial?.id
        ? { ...common, full_name: f.full_name.trim() }
        : { ...common, full_name: f.full_name.trim(), position: 'Багш', profile_id: folder }
    const q = initial?.id
      ? supabase.from('staff').update(row).eq('id', initial.id)
      : supabase.from('staff').insert(row)
    const { error } = await q
    setBusy(false)
    if (error) {
      return setMsg({
        type: 'error',
        text: error.code === '23505' ? 'Энэ багшийн аккаунт өөр картад холбогдсон байна.' : 'Алдаа: ' + error.message,
      })
    }
    setMsg({ type: 'ok', text: 'Хадгалагдлаа.' })
    onSaved?.()
  }

  return (
    <form className="card form" onSubmit={submit}>
      <div className="photo-row">
        <Avatar person={f} big />
        <div>
          <label className="file-btn">
            {busy ? 'Түр хүлээнэ үү...' : f.photo_url ? 'Зураг солих' : 'Зураг оруулах'}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} disabled={busy} hidden />
          </label>
          {f.photo_url && (
            <button type="button" className="link-danger" onClick={() => setF({ ...f, photo_url: '' })}>Зураг хасах</button>
          )}
          <p className="muted small">JPG, PNG, WEBP, 2MB хүртэл. Босоо хөрөг зураг тохиромжтой.</p>
        </div>
      </div>

      {isAdmin ? (
        <>
          <label>Нэр<input required value={f.full_name} onChange={set('full_name')} placeholder="Н.Саранчимэг" /></label>
          <div className="row">
            <label>Албан тушаал<input required value={f.position} onChange={set('position')} /></label>
            <label>Эрэмбэ<input type="number" value={f.sort} onChange={set('sort')} /></label>
          </div>
          <label className="check">
            <input type="checkbox" checked={!!f.is_leader} onChange={set('is_leader')} /> Жагсаалтын эхэнд харуулах
          </label>
          <label>Холбогдох багшийн аккаунт (багш өөрөө засах боломжтой болно)
            <select value={f.profile_id} onChange={set('profile_id')}>
              <option value="">Холбоогүй</option>
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name || t.email}</option>)}
            </select>
          </label>
        </>
      ) : (
        <>
          <label>Нэр<input required value={f.full_name} onChange={set('full_name')} placeholder="Б.Болд" /></label>
          <p className="muted small">Албан тушаал: {f.position || 'Багш'} (тэнхимийн админ өөрчилнө)</p>
        </>
      )}

      <label>Эрдмийн зэрэг, цол<input value={f.degree} onChange={set('degree')} placeholder="Жишээ: Магистр, Доктор (Ph.D)" /></label>
      <label>Заадаг хичээлүүд<input value={f.courses} onChange={set('courses')} /></label>
      <div className="row">
        <label>Имэйл<input type="email" value={f.email} onChange={set('email')} /></label>
        <label>Өрөө<input value={f.room} onChange={set('room')} placeholder="B702" /></label>
      </div>
      <label>Товч танилцуулга
        <textarea rows="3" value={f.bio} onChange={set('bio')} placeholder="Судалгааны чиглэл, туршлага..." />
      </label>

      <div className="actions">
        <button disabled={busy}>Хадгалах</button>
        {onCancel && <button type="button" className="btn-ghost" onClick={onCancel}>Болих</button>}
      </div>
      {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
    </form>
  )
}
