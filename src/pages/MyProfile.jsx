import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient.js'
import { useAuth } from '../auth.jsx'
import StaffForm from '../components/StaffForm.jsx'

export default function MyProfile() {
  const { session, role, loading } = useAuth()
  const [card, setCard] = useState(undefined)

  async function load() {
    const { data } = await supabase.from('staff').select('*').eq('profile_id', session.user.id).maybeSingle()
    setCard(data ?? null)
  }

  useEffect(() => {
    if (session && role === 'teacher') load()
  }, [session, role])

  if (loading) return <div className="wrap page"><p className="muted">Ачаалж байна...</p></div>
  if (!session || role !== 'teacher') {
    return (
      <div className="wrap page narrow">
        <div className="card gate">
          <div className="gate-icon">⛔</div>
          <h1 className="mt0">Зөвхөн багшид</h1>
          <p className="muted">Энэ хэсэгт багшийн эрхтэй хэрэглэгч өөрийн танилцуулгыг засна.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="wrap page narrow-wide">
      <h1>Миний профайл</h1>
      <p className="lead">Энд оруулсан зураг, мэдээлэл "Удирдлага, багш нар" хуудсанд нийтэд харагдана.</p>
      {card === undefined && <p className="muted">Ачаалж байна...</p>}
      {card === null && (
        <p className="alert error">
          Таны аккаунт багшийн картад холбогдоогүй байна. Тэнхимийн админаас "Удирдлага, багш" табаар холбуулна уу.
        </p>
      )}
      {card && <StaffForm key={card.id} initial={card} mode="self" folder={session.user.id} onSaved={load} />}
    </div>
  )
}
