export function Gate({ title, text }) {
  return (
    <div className="wrap page narrow">
      <div className="card gate">
        <h1 className="mt0">{title}</h1>
        <p className="muted">{text || 'Энэ хэсгийг үзэхийн тулд нэвтэрнэ үү.'}</p>
        <a href="#/login" className="btn">Нэвтрэх</a>
      </div>
    </div>
  )
}

export function NoAccess({ title = 'Хандах эрх байхгүй', text }) {
  return (
    <div className="wrap page narrow">
      <div className="card gate">
        <h1 className="mt0">{title}</h1>
        <p className="muted">{text || 'Энэ хэсэг таны эрхэд нээлттэй биш байна.'}</p>
      </div>
    </div>
  )
}
