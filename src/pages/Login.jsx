import { useState } from 'react'
import { supabase } from '../supabaseClient.js'

export default function Login() {
  const [mode, setMode] = useState('login')
  const [f, setF] = useState({ full_name: '', student_code: '', email: '', password: '' })
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password })
      setBusy(false)
      if (error) return setMsg({ type: 'error', text: 'Нэвтрэх боломжгүй: имэйл эсвэл нууц үг буруу байна.' })
      window.location.hash = '#/internship'
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: f.email.trim(),
        password: f.password,
        options: { data: { full_name: f.full_name.trim(), student_code: f.student_code.trim() } },
      })
      setBusy(false)
      if (error) return setMsg({ type: 'error', text: 'Бүртгүүлэх боломжгүй: ' + error.message })
      if (!data.session) {
        return setMsg({ type: 'ok', text: 'Бүртгэл үүслээ. Имэйл рүү ирсэн линкээр баталгаажуулаад нэвтэрнэ үү.' })
      }
      window.location.hash = '#/internship'
    }
  }

  return (
    <div className="wrap page narrow">
      <form className="card form" onSubmit={submit}>
        <div className="seg">
          <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Нэвтрэх</button>
          <button type="button" className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')}>Бүртгүүлэх</button>
        </div>

        {mode === 'signup' && (
          <>
            <label>Овог нэр<input required value={f.full_name} onChange={set('full_name')} placeholder="Б.Болд" /></label>
            <label>Оюутны код (багш бол хоосон үлдээнэ)
              <input value={f.student_code} onChange={set('student_code')} placeholder="B23FA0000" />
            </label>
          </>
        )}
        <label>Имэйл<input required type="email" value={f.email} onChange={set('email')} /></label>
        <label>Нууц үг<input required type="password" minLength={6} value={f.password} onChange={set('password')} /></label>

        <button disabled={busy}>{busy ? 'Түр хүлээнэ үү...' : mode === 'login' ? 'Нэвтрэх' : 'Бүртгүүлэх'}</button>
        {mode === 'signup' && (
          <p className="muted small">Шинээр бүртгүүлсэн хүн бүр анх <b>Оюутан</b> эрхтэй болно. Багшийн эрхийг тэнхимийн админ олгоно.</p>
        )}
        {msg && <p className={'alert ' + msg.type}>{msg.text}</p>}
      </form>
    </div>
  )
}
