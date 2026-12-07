import { useRef, useState } from 'react'
import { TIMELINE, PROGRAMS, COURSES } from '../data.js'

function IntroVideo() {
  const ref = useRef(null)
  const [muted, setMuted] = useState(true)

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

export default function Home() {
  return (
    <>
      <IntroVideo />

      <section className="wrap page">
        <div className="stats">
          <div className="stat"><span>2005</span>онд хөтөлбөр эхэлсэн</div>
          <div className="stat"><span>5 жил</span>хугацаатай магадлан итгэмжлэлтэй</div>
          <div className="stat"><span>3</span>гадаадын хамтрагч их сургууль</div>
          <div className="stat"><span>{COURSES.length}</span>мэргэжлийн хичээл</div>
        </div>

        <h2>Түүхэн замнал</h2>
        <ol className="history">
          {TIMELINE.map((t) => (
            <li key={t.year}>
              <span className="year">{t.year}</span>
              <p>{t.text}</p>
            </li>
          ))}
        </ol>

        <h2>Хөтөлбөрүүд</h2>
        <div className="grid">
          {PROGRAMS.map((p) => (
            <div className="card" key={p.title}>
              <h3>{p.title}</h3>
              <p className="muted">{p.text}</p>
            </div>
          ))}
        </div>

        <h2>Мэргэжлийн хичээлүүд</h2>
        <div className="chips">
          {COURSES.map(([code, name]) => (
            <span className="chip" key={code}><b>{code}</b> {name}</span>
          ))}
        </div>
      </section>
    </>
  )
}
