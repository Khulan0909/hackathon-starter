import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient.js'
import { Avatar } from '../components/StaffForm.jsx'

function PersonCard({ s, leader }) {
  return (
    <div className={'card person' + (leader ? ' leader' : '')}>
      <Avatar person={s} big={leader} />
      <div>
        <h3>{s.full_name}</h3>
        <p className="role">{s.position}</p>
        {s.degree && <p className="small degree">{s.degree}</p>}
        {s.bio && <p className="small bio">{s.bio}</p>}
        {s.courses && <p className="muted small">📚 {s.courses}</p>}
        <div className="contact small">
          {s.email && <a href={'mailto:' + s.email}>✉ {s.email}</a>}
          {s.room && <span>🚪 {s.room} тоот</span>}
        </div>
      </div>
    </div>
  )
}

export default function Staff() {
  const [staff, setStaff] = useState([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  useEffect(() => {
    supabase
      .from('staff')
      .select('*')
      .order('is_leader', { ascending: false })
      .order('sort')
      .order('full_name')
      .then(({ data, error }) => {
        if (error) setErr(error.message)
        else setStaff(data)
        setLoading(false)
      })
  }, [])

  const leaders = staff.filter((s) => s.is_leader)
  const teachers = staff.filter((s) => !s.is_leader)

  return (
    <div className="wrap page">
      <h1>Удирдлага, багш нар</h1>
      <p className="lead">Мэдээллийн системийн менежментийн тэнхимийн хамт олон.</p>
      {loading && <p className="muted">Ачаалж байна...</p>}
      {err && <p className="alert error">Алдаа: {err}</p>}

      {leaders.length > 0 && (
        <>
          <h2>Тэнхимийн удирдлага</h2>
          <div className="grid grid-leaders">{leaders.map((s) => <PersonCard key={s.id} s={s} leader />)}</div>
        </>
      )}

      {teachers.length > 0 && (
        <>
          <h2>Багш нар</h2>
          <div className="grid grid-3">{teachers.map((s) => <PersonCard key={s.id} s={s} />)}</div>
        </>
      )}

      <p className="source">
        Эх сурвалж: infosys.ufe.edu.mn (багш нарын мэдээлэл), online.ufe.edu.mn (хичээлүүд). Зураг, дэлгэрэнгүй мэдээллийг багш өөрөө эсвэл тэнхимийн админ оруулна.
      </p>
    </div>
  )
}
