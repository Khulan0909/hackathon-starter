export function Gate({ title, text, icon = '🔒' }) {
  return (
    <div className="wrap page narrow">
      <div className="card gate">
        <div className="gate-icon">{icon}</div>
        <h1 className="mt0">{title}</h1>
        <p className="muted">{text || 'Энэ хэсгийг харахын тулд нэвтэрнэ үү.'}</p>
        <a href="#/login" className="btn">Нэвтрэх / Бүртгүүлэх</a>
      </div>
    </div>
  )
}

export function NoAccess({ title = 'Хандах эрхгүй', text }) {
  return (
    <div className="wrap page narrow">
      <div className="card gate">
        <div className="gate-icon">⛔</div>
        <h1 className="mt0">{title}</h1>
        <p className="muted">{text || 'Энэ хэсэг таны эрхэд харагдахгүй.'}</p>
      </div>
    </div>
  )
}
