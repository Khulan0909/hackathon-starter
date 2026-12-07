import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import Home from './pages/Home.jsx'
import Staff from './pages/Staff.jsx'
import Internship, { InternshipHub } from './pages/Internship.jsx'
import Admin from './pages/Admin.jsx'
import Login from './pages/Login.jsx'
import MyProfile from './pages/MyProfile.jsx'
import News from './pages/News.jsx'
import Works from './pages/Works.jsx'
import MyWorks from './pages/MyWorks.jsx'
import Portfolio from './pages/Portfolio.jsx'
import Feedback from './pages/Feedback.jsx'
import { DEPT, LINKS, CONTACT } from './data.js'
import { useAuth, ROLES } from './auth.jsx'

function useRoute() {
  const get = () => window.location.hash.replace(/^#/, '') || '/'
  const [route, setRoute] = useState(get)
  useEffect(() => {
    // Хуудас солигдохдоо зөөлөн (cross-fade) шилжинэ
    const onChange = () => {
      const go = () => {
        flushSync(() => setRoute(get()))
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      if (document.startViewTransition && !reduce) document.startViewTransition(go)
      else go()
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

const INTERNSHIP_MENU = ['/internship', 'Дадлага']

/** Эрх бүрийн цэс. [href, label] эсвэл dropdown объект */
function navFor(role) {
  const home = ['/', 'Нүүр']
  const staff = ['/staff', 'Багш нар']
  const news = ['/news', 'Зар мэдээ']
  const works = ['/works', 'Оюутны бүтээл']
  const feedback = ['/feedback', 'Санал зөвлөмж']
  switch (role) {
    case 'student':
      return [
        home, staff, news, INTERNSHIP_MENU,
        { label: 'Бүтээл', base: '/works', items: [['/works', 'Оюутны бүтээлүүд'], ['/works/mine', 'Миний бүтээлүүд']] },
        feedback,
      ]
    case 'teacher':
      return [home, staff, news, INTERNSHIP_MENU, works, ['/me', 'Миний профайл']]
    case 'admin':
      return [home, staff, news, INTERNSHIP_MENU, works, feedback, ['/admin', 'Админ']]
    default:
      return [home, staff, works]
  }
}

function page(route) {
  if (route.startsWith('/portfolio/')) return <Portfolio key={route} userId={route.split('/')[2]} />
  switch (route) {
    case '/staff': return <Staff />
    case '/news': return <News />
    case '/works': return <Works />
    case '/works/mine': return <MyWorks />
    case '/feedback': return <Feedback />
    case '/internship': return <InternshipHub />
    case '/internship/intro': return <Internship key="intro" kind="intro" />
    case '/internship/professional': return <Internship key="professional" kind="professional" />
    case '/me': return <MyProfile />
    case '/admin': return <Admin />
    case '/login': return <Login />
    default: return <Home />
  }
}

export default function App() {
  const route = useRoute()
  const { session, profile, role, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const nav = navFor(session ? role : null)

  return (
    <>
      <header className="topbar">
        <div className="wrap topbar-inner">
          <a href="#/" className="brand" aria-label="ISMD нүүр хуудас">
            <img src="/ufe-logo.png" alt="UFE" className="brand-logo" />
            <span className="brand-name">ISMD</span>
          </a>
          <button className={'menu-btn' + (open ? ' open' : '')} onClick={() => setOpen(!open)} aria-label="Цэс"><span /><span /><span /></button>
          <nav className={open ? 'nav open' : 'nav'}>
            {nav.map((item) =>
              Array.isArray(item) ? (
                <a key={item[0]} href={'#' + item[0]} className={route === item[0] || (item[0] !== '/' && route.startsWith(item[0] + '/')) ? 'active' : ''} onClick={close}>
                  {item[1]}
                </a>
              ) : (
                <div className="dropdown" key={item.label}>
                  <a
                    href={'#' + item.items[0][0]}
                    className={'drop-btn' + (route.startsWith(item.base) ? ' active' : '')}
                    onClick={close}
                  >
                    {item.label} <span className="caret" />
                  </a>
                  <div className="menu">
                    {item.items.map(([href, label]) => (
                      <a key={href} href={'#' + href} className={route === href ? 'active' : ''} onClick={close}>
                        {label}
                      </a>
                    ))}
                  </div>
                </div>
              )
            )}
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

      <main key={route}>{page(route)}</main>

      <footer className="footer">
        <div className="blobs left" aria-hidden="true"><span /><span /><span /></div>
        <div className="wrap footer-inner">
          <div>
            <p className="footer-school">{DEPT.school}</p>
            <strong>{DEPT.name}</strong>
            <div className="footer-contact">
              <a href={'mailto:' + CONTACT.email}>✉ {CONTACT.email}</a>
              <a href={CONTACT.facebook} target="_blank" rel="noreferrer">ƒ Facebook</a>
            </div>
          </div>
          <div className="footer-links">
            {LINKS.slice(0, 2).map(([label, url]) => (
              <a key={url} href={url} target="_blank" rel="noreferrer">{label}</a>
            ))}
          </div>
        </div>
        <p className="wrap source">Мэдээллийн эх сурвалж: ufe.edu.mn, infosys.ufe.edu.mn, online.ufe.edu.mn</p>
      </footer>
    </>
  )
}
