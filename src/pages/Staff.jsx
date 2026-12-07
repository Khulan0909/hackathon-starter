import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient.js'
import { initials } from '../components/StaffForm.jsx'

function TeacherCard({ s }) {
  return (
    <article className="card teacher">
      <div className="teacher-photo">
        {s.photo_url ? (
          <img src={s.photo_url} alt={s.full_name} loading="lazy" />
        ) : (
          <span className="teacher-initials">{initials(s.full_name)}</span>
        )}
      </div>
      <div className="teacher-body">
        <h3>{s.full_name}</h3>
        <p className="role">{s.position}</p>
        {s.degree && <p className="small degree">{s.degree}</p>}
        {s.bio && <p className="small bio">{s.bio}</p>}
        <dl className="teacher-info small">
          {s.courses && (<><dt>Хичээл</dt><dd>{s.courses}</dd></>)}
          {s.email && (<><dt>Имэйл</dt><dd><a href={'mailto:' + s.email}>{s.email}</a></dd></>)}
          {s.room && (<><dt>Өрөө</dt><dd>{s.room}</dd></>)}
        </dl>
      </div>
    </article>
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

  return (
    <div className="wrap page">
      <h1>Багш нар</h1>
      <p className="lead">Мэдээллийн системийн менежментийн тэнхимийн багш нар.</p>
      {loading && <p className="muted">Ачаалж байна...</p>}
      {err && <p className="alert error">Мэдээлэл ачаалж чадсангүй: {err}</p>}
      <div className="teachers-grid">
        {staff.map((s) => <TeacherCard key={s.id} s={s} />)}
      </div>
      <p className="source">Мэдээллийн эх сурвалж: infosys.ufe.edu.mn, online.ufe.edu.mn</p>
    </div>
  )
}
