import { useEffect, useRef, useState } from 'react'
import { DEPT, TIMELINE, PROGRAMS, COURSES, ADMISSION_URL } from '../data.js'

function IntroVideo() {
  const ref = useRef(null)
  const [muted, setMuted] = useState(true)

  // Бичлэг дэлгэц дээр харагдах үед тоглож, доош гүйлгэхэд зогсоно
  useEffect(() => {
    const v = ref.current
    if (!v || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => {})
        else v.pause()
      },
      { threshold: 0.35 }
    )
    io.observe(v)
    return () => io.disconnect()
  }, [])

  function toggleSound() {
    const v = ref.current
    if (!v) return
    v.muted = !v.muted
    if (!v.muted) v.play()
    setMuted(v.muted)
  }

  return (
    <section className="intro-video">
      <video
        ref={ref}
        src="/ismd-intro.mp4"
        poster="/ismd-intro-poster.jpg"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
      />
      <button className="sound-btn" onClick={toggleSound}>{muted ? 'Дуу асаах' : 'Дуу хаах'}</button>
    </section>
  )
}

/** Доош гүйлгэхэд .reveal элементүүдийг зөөлөн гаргана */
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal')
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in')
            io.unobserve(e.target)
          }
        }),
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

export default function Home() {
  useReveal()
  const [open, setOpen] = useState(null)
  return (
    <>
      <IntroVideo />

      <section className="hero">
        <div className="blobs" aria-hidden="true"><span /><span /><span /></div>
        <div className="dots" aria-hidden="true" />
        <div className="wrap hero-inner">
          <h1 className="hero-title reveal">
            {DEPT.name.split(' ').map((w, i) => (
              <span key={i} className="word" style={{ transitionDelay: 0.12 + i * 0.12 + 's' }}>{w}</span>
            ))}
          </h1>
          <p className="hero-lead reveal pop" style={{ transitionDelay: '.55s' }}>{DEPT.mission}</p>
          <div className="hero-actions reveal pop" style={{ transitionDelay: '.7s' }}>
            <a href="#/staff" className="btn btn-lg">Багш нартай танилцах</a>
            <a href="#/works" className="btn btn-ghost btn-lg">Оюутны бүтээл</a>
          </div>
        </div>
      </section>

      <section className="wrap page home-body">
        <div className="stats reveal">
          <div className="stat"><Icon name="cap" /><span>2005</span>онд хөтөлбөр эхэлсэн</div>
          <div className="stat"><Icon name="badge" /><span>5 жил</span>магадлан итгэмжлэлтэй</div>
          <div className="stat"><Icon name="globe" /><span>3</span>гадаадын хамтрагч сургууль</div>
          <div className="stat"><Icon name="book" /><span>{COURSES.length}</span>мэргэжлийн хичээл</div>
        </div>

        <p className="eyebrow sec-eyebrow reveal">Түүх</p>
        <h2 className="sec-title reveal">Түүхэн замнал</h2>
        <ol className="htimeline reveal">
          {TIMELINE.map((t) => (
            <li key={t.year}>
              <span className="dot" aria-hidden="true" />
              <span className="year">{t.year}</span>
              {t.badge && <span className="tl-badge">{t.badge}</span>}
              <p>{t.text}</p>
            </li>
          ))}
        </ol>

        <p className="eyebrow sec-eyebrow reveal">Хөтөлбөр</p>
        <h2 className="sec-title reveal">Хөтөлбөрүүд</h2>
        <div className="program-grid reveal">
          {PROGRAMS.map((p) => (
            <div className={'card program-card' + (p.featured ? ' featured' : '')} key={p.title}>
              <div className="tags">
                {p.tags.map((t) => <span key={t} className="tag">{t}</span>)}
              </div>
              <h3>{p.title}</h3>
              <p className="muted">{p.text}</p>
              <button type="button" className="more-link" onClick={() => setOpen(p)}>
                Дэлгэрэнгүй <span aria-hidden="true">→</span>
              </button>
            </div>
          ))}
        </div>

        <div className="admission-cta reveal">
          <div>
            <h3>2026–2027 оны элсэлт нээлттэй</h3>
            <p>Мэдээллийн системийн мэргэжлээр ирээдүйгээ эхлүүл</p>
          </div>
          <a className="btn" href={ADMISSION_URL} target="_blank" rel="noreferrer">Элсэлтэд бүртгүүлэх</a>
        </div>
      </section>

      {open && <ProgramModal program={open} onClose={() => setOpen(null)} />}
    </>
  )
}

function ProgramModal({ program, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal program-modal" role="dialog" aria-modal="true" aria-labelledby="pm-title" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Хаах"><span /><span /></button>
        <div className="tags">
          {program.tags.map((t) => <span key={t} className="tag">{t}</span>)}
        </div>
        <h2 id="pm-title" className="mt0">{program.title}</h2>
        <p className="muted">{program.text}</p>
        <dl className="pm-details">
          {program.details.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <div className="pm-actions">
          <a className="btn" href={ADMISSION_URL} target="_blank" rel="noreferrer">Элсэлтэд бүртгүүлэх</a>
          <a className="btn btn-ghost" href="https://ufe.edu.mn/widgetDetail/277" target="_blank" rel="noreferrer">ufe.edu.mn дээр үзэх</a>
        </div>
      </div>
    </div>
  )
}

function Icon({ name }) {
  const p = {
    cap: <><path d="M2 9l10-5 10 5-10 5L2 9z" /><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5" /></>,
    badge: <><circle cx="12" cy="12" r="8" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>,
    globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18" /></>,
    book: <><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5z" /><path d="M4 19a2 2 0 012-2h13" /></>,
  }[name]
  return (
    <svg className="stat-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p}</svg>
  )
}
