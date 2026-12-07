import { DEPT, TIMELINE, PROGRAMS, COURSES } from '../data.js'

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="blobs" aria-hidden="true"><span /><span /><span /></div>
        <div className="dots" aria-hidden="true" />
        <div className="wrap hero-inner">
          <a href="#/staff" className="hero-badge">
            СЭЗИС · {DEPT.short} тэнхим <span aria-hidden="true">→</span>
          </a>
          <h1>{DEPT.name}</h1>
          <p className="hero-lead">{DEPT.mission}</p>
          <div className="hero-actions">
            <a href="#/staff" className="btn btn-lg">Багш нартай танилцах</a>
            <a href="#/internship" className="btn btn-ghost btn-lg">Дадлагын мэдээлэл</a>
          </div>
        </div>
      </section>

      <section className="wrap page">
        <div className="stats hero-stats">
          <div className="stat"><span>2005</span>оноос хойш</div>
          <div className="stat"><span>5 жил</span>магадлан итгэмжлэл</div>
          <div className="stat"><span>3</span>гадаад түнш их сургууль</div>
          <div className="stat"><span>{COURSES.length}+</span>мэргэжлийн хичээл</div>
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
