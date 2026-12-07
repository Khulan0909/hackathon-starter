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

  // Картгүй бол бүртгэлийн мэдээллээр урьдчилан бөглөнө
  const view = card || {
    full_name: profile?.full_name || '',
    email: profile?.email || session.user.email,
    position: 'Багш',
  }

  return (
    <div className="wrap page">
      <div className="page-head">
        <div>
          <h1 className="mt0">Миний профайл</h1>
          <p className="lead">Энэ мэдээлэл "Багш нар" хуудсанд бүх хүнд харагдана.</p>
        </div>
        {card !== undefined && !editing && <button onClick={() => setEditing(true)}>Мэдээлэл засах</button>}
      </div>

      {card === undefined && <p className="muted">Ачаалж байна...</p>}

      {card !== undefined && (
        <div className="profile-layout">
          <div className="profile-preview">
            <TeacherCard s={{ id: 0, ...view }} />
          </div>
          {editing ? (
            <StaffForm
              key={(card?.id || 'new') + '-' + (card?.photo_url || '')}
              initial={card || view}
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
              <h2 className="mt0">{view.full_name || 'Нэр оруулаагүй'}</h2>
              <dl className="info">
                <dt>Албан тушаал</dt><dd>{view.position}</dd>
                <dt>Зэрэг</dt><dd>{view.degree || '—'}</dd>
                <dt>Имэйл</dt><dd>{view.email || '—'}</dd>
                <dt>Өрөө</dt><dd>{view.room || '—'}</dd>
              </dl>
              {!card && <p className="muted small">"Мэдээлэл засах" товчоор зураг, зэрэг, өрөөгөө нэмж хадгална уу.</p>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
