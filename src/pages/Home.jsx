import { useEffect, useRef, useState } from 'react'
import { DEPT, TIMELINE, PROGRAMS, COURSES } from '../data.js'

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
  return (
    <>
      <IntroVideo />

      <section className="hero">
        <div className="blobs" aria-hidden="true"><span /><span /><span /></div>
        <div className="dots" aria-hidden="true" />
        <div className="wrap hero-inner">
          <a href="#/staff" className="hero-badge reveal pop">СЭЗИС · {DEPT.short} тэнхим →</a>
          <h1 className="hero-title reveal">
            {DEPT.name.split(' ').map((w, i) => (
              <span key={i} className="word" style={{ transitionDelay: 0.12 + i * 0.12 + 's' }}>{w}</span>
            ))}
          </h1>
          <p className="hero-lead reveal pop" style={{ transitionDelay: '.55s' }}>{DEPT.mission}</p>
          <div className="hero-actions reveal pop" style={{ transitionDelay: '.7s' }}>
            <a href="#/staff" className="btn btn-lg">Багш нартай танилцах</a>
            <a href="#/internship" className="btn btn-ghost btn-lg">Дадлагын мэдээлэл</a>
          </div>
        </div>
      </section>

      <section className="wrap page home-body">
        <div className="stats reveal">
          <div className="stat"><span>2005</span>онд хөтөлбөр эхэлсэн</div>
          <div className="stat"><span>5 жил</span>хугацаатай магадлан итгэмжлэлтэй</div>
          <div className="stat"><span>3</span>гадаадын хамтрагч их сургууль</div>
          <div className="stat"><span>{COURSES.length}</span>мэргэжлийн хичээл</div>
        </div>

        <h2 className="reveal">Түүхэн замнал</h2>
        <ol className="history reveal">
          {TIMELINE.map((t) => (
            <li key={t.year}>
              <span className="year">{t.year}</span>
              <p>{t.text}</p>
            </li>
          ))}
        </ol>

        <h2 className="reveal">Хөтөлбөрүүд</h2>
        <div className="grid reveal">
          {PROGRAMS.map((p) => (
            <div className="card" key={p.title}>
              <h3>{p.title}</h3>
              <p className="muted">{p.text}</p>
            </div>
          ))}
        </div>

        <h2 className="reveal">Мэргэжлийн хичээлүүд</h2>
        <div className="chips reveal">
          {COURSES.map(([code, name]) => (
            <span className="chip" key={code}><b>{code}</b> {name}</span>
          ))}
        </div>
      </section>
    </>
  )
}
