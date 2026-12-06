import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

export default function App() {
  const [notes, setNotes] = useState([])
  const [text, setText] = useState('')
  const [status, setStatus] = useState('Холбогдож байна...')

  async function loadNotes() {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setStatus('Алдаа: ' + error.message)
    } else {
      setNotes(data)
      setStatus('Supabase-тэй холбогдсон ✅')
    }
  }

  async function addNote(e) {
    e.preventDefault()
    if (!text.trim()) return
    const { error } = await supabase.from('notes').insert({ content: text.trim() })
    if (error) return setStatus('Алдаа: ' + error.message)
    setText('')
    loadNotes()
  }

  async function deleteNote(id) {
    const { error } = await supabase.from('notes').delete().eq('id', id)
    if (error) return setStatus('Алдаа: ' + error.message)
    loadNotes()
  }

  useEffect(() => {
    loadNotes()
  }, [])

  return (
    <main className="container">
      <h1>Hackathon Starter</h1>
      <p className="status">{status}</p>

      <form onSubmit={addNote} className="row">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Тэмдэглэл бичих..."
        />
        <button type="submit">Нэмэх</button>
      </form>

      <ul>
        {notes.map((n) => (
          <li key={n.id}>
            <span>{n.content}</span>
            <button className="ghost" onClick={() => deleteNote(n.id)}>✕</button>
          </li>
        ))}
      </ul>
    </main>
  )
}
