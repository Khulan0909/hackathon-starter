import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient.js'
import { useAuth } from '../auth.jsx'
import StaffForm from '../components/StaffForm.jsx'
import { TeacherCard } from './Staff.jsx'
import { NoAccess } from './Gate.jsx'

export default function MyProfile() {
  const { session, profile, role, loading } = useAuth()
  const [card, setCard] = useState(undefined)
  const [editing, setEditing] = useState(false)

  async function load() {
    // Имэйл таарч буй багшийн картыг энэ бүртгэлтэй автоматаар холбоно
    await supabase.rpc('claim_staff_card')
    const { data } = await supabase.from('staff').select('*').eq('profile_id', session.user.id).maybeSingle()
    setCard(data ?? null)
  }

  useEffect(() => {
    if (session && role === 'teacher') load()
  }, [session, role])

  if (loading) return <div className="wrap page"><p className="muted">Ачаалж байна...</p></div>
  if (!session || role !== 'teacher') return <NoAccess title="Зөвхөн багшид" text="Энэ хэсэгт багш өөрийн мэдээллийг засна." />

  return (
    <div className="wrap page">
      <div className="page-head">
        <div>
          <h1 className="mt0">Миний профайл</h1>
          <p className="lead">Энэ мэдээлэл "Багш нар" хуудсанд бүх хүнд харагдана.</p>
        </div>
        {card && !editing && <button onClick={() => setEditing(true)}>Мэдээлэл засах</button>}
      </div>

      {card === undefined && <p className="muted">Ачаалж байна...</p>}

      {card && (
        <div className="profile-layout">
          <div className="profile-preview">
            <TeacherCard s={card} />
          </div>
          {editing ? (
            <StaffForm
              key={card.id + '-' + card.photo_url}
              initial={card}
              mode="self"
              folder={session.user.id}
              onSaved={() => {
                setEditing(false)
                load()
              }}
              onCancel={() => setEditing(false)}
            />
          ) : (
            <div className="card profile-info">
              <h2 className="mt0">{card.full_name}</h2>
              <dl className="info">
                <dt>Албан тушаал</dt><dd>{card.position}</dd>
                <dt>Зэрэг</dt><dd>{card.degree || '—'}</dd>
                <dt>Имэйл</dt><dd>{card.email || '—'}</dd>
                <dt>Өрөө</dt><dd>{card.room || '—'}</dd>
                <dt>Хичээлүүд</dt><dd>{card.courses || '—'}</dd>
              </dl>
              {card.bio ? <p className="news-body">{card.bio}</p> : <p className="muted small">Товч танилцуулга оруулаагүй байна.</p>}
            </div>
          )}
        </div>
      )}

      {card === null && (
        <>
          <p className="alert ok">Таны мэдээлэл "Багш нар" хуудсанд хараахан алга байна. Доорх маягтыг бөглөж нэмнэ үү.</p>
          <div className="narrow-wide">
            <StaffForm
              key="new"
              initial={{ full_name: profile?.full_name || '', email: profile?.email || session.user.email, position: 'Багш' }}
              mode="self"
              folder={session.user.id}
              onSaved={load}
            />
          </div>
        </>
      )}
    </div>
  )
}
