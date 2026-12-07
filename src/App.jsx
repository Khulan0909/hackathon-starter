import { useEffect, useState } from 'react'
import Home from './pages/Home.jsx'
import Staff from './pages/Staff.jsx'
import Internship, { InternshipHub } from './pages/Internship.jsx'
import { KINDS } from './constants.js'
import Admin from './pages/Admin.jsx'
import Login from './pages/Login.jsx'
import MyProfile from './pages/MyProfile.jsx'
import { DEPT, LINKS } from './data.js'
import { useAuth, ROLES } from './auth.jsx'

function useRoute() {
  const get = () => window.location.hash.replace(/^#/, '') || '/'
  const [route, setRoute] = useState(get)
  useEffect(() => {
    const onChange = () => {
      setRoute(get())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export default function App() {
  const route = useRoute()
  const { session, profile, role, signOut } = useAuth()
  const [open, setOpen] = useState(false)

  const nav = [
    ['/', 'Нүүр'],
    ['/staff', 'Удирдлага, багш нар'],
  ]
  const after = role === 'admin' ? [['/admin', 'Админ']] : role === 'teacher' ? [['/me', 'Миний профайл']] : []
  const close = () => setOpen(false)

  let page
  if (route === '/staff') page = <Staff />
  else if (route === '/internship') page = <InternshipHub />
  else if (route === '/internship/intro') page = <Internship key="intro" kind="intro" />
  else if (route === '/internship/professional') page = <Internship key="professional" kind="professional" />
  else if (route === '/admin') page = <Admin />
  else if (route === '/login') page = <Login />
  else if (route === '/me') page = <MyProfile />
  else page = <Home />

  return (
    <>
      <header className="topbar">
        <div className="wrap topbar-inner">
          <a href="#/" className="brand">
            <span className="logo">{DEPT.short}</span>
            <span className="brand-text">
              {DEPT.name}
              <small>{DEPT.school}</small>
            </span>
          </a>
          <button className="menu-btn" onClick={() => setOpen(!open)} aria-label="Цэс">{open ? '✕' : '☰'}</button>
          <nav className={open ? 'nav open' : 'nav'}>
            {nav.map(([href, label]) => (
              <a key={href} href={'#' + href} className={route === href ? 'active' : ''} onClick={close}>
                {label}
              </a>
            ))}
            <div className="dropdown">
              <a href="#/internship" className={'drop-btn' + (route.startsWith('/internship') ? ' active' : '')} onClick={close}>
                Дадлага{session ? '' : ' 🔒'} <span className="caret">▾</span>
              </a>
              <div className="menu">
                {Object.entries(KINDS).map(([k, v]) => (
                  <a
                    key={k}
                    href={'#/internship/' + k}
                    className={route === '/internship/' + k ? 'active' : ''}
                    onClick={close}
                  >
                    <span>{v.icon}</span> {v.title}
                  </a>
                ))}
              </div>
            </div>
            {after.map(([href, label]) => (
              <a key={href} href={'#' + href} className={route === href ? 'active' : ''} onClick={close}>
                {label}
              </a>
            ))}
            {session ? (
              <span className="user-chip">
                <span>
                  {profile?.full_name || session.user.email}
                  {role && <em className={'role-badge ' + role}>{ROLES[role]}</em>}
                </span>
                <button className="link-btn" onClick={signOut}>Гарах</button>
              </span>
            ) : (
              <a href="#/login" className={'login-link' + (route === '/login' ? ' active' : '')} onClick={close}>
                Нэвтрэх
              </a>
            )}
          </nav>
        </div>
      </header>

      <main>{page}</main>

      <footer className="footer">
        <div className="blobs left" aria-hidden="true"><span /><span /><span /></div>
        <div className="wrap footer-inner">
          <div>
            <strong>{DEPT.name}</strong>
            <p className="muted">{DEPT.school}</p>
          </div>
          <div className="footer-links">
            {LINKS.map(([label, url]) => (
              <a key={url} href={url} target="_blank" rel="noreferrer">{label} ↗</a>
            ))}
          </div>
        </div>
        <p className="wrap source">Мэдээллийн эх сурвалж: ufe.edu.mn, online.ufe.edu.mn</p>
      </footer>
    </>
  )
}
