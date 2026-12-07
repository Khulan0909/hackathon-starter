export const STATUS = {
  pending: { label: 'Хүлээгдэж буй', tone: 'amber' },
  approved: { label: 'Зөвшөөрсөн', tone: 'blue' },
  in_progress: { label: 'Дадлага хийж байна', tone: 'blue' },
  report_submitted: { label: 'Тайлан ирүүлсэн', tone: 'violet' },
  completed: { label: 'Дүгнэгдсэн', tone: 'green' },
  rejected: { label: 'Татгалзсан', tone: 'red' },
}

export const KINDS = {
  intro: {
    title: 'Танилцах дадлага',
    short: 'Танилцах',
    desc: 'Байгууллагын үйл ажиллагаа, бизнесийн процесс, ашиглаж буй мэдээллийн системтэй танилцах дадлага.',
    icon: '🔎',
  },
  professional: {
    title: 'Мэргэжлийн дадлага',
    short: 'Мэргэжлийн',
    desc: 'Мэдээллийн системийн чиглэлээр байгууллагын бодит ажил, төсөлд оролцож мэргэжлийн ур чадвараа хөгжүүлэх дадлага.',
    icon: '💼',
  },
}

export const STEPS = [
  { title: 'Бүртгүүлэх', text: 'Сайт дээрх маягтаар бүртгүүлж, дадлага хийх байгууллагаа сонгоно.' },
  { title: 'Тэнхим баталгаажуулах', text: 'Тэнхим өргөдлийг хянаж, байгууллагад хуваарилна.' },
  { title: 'Дадлага хийх', text: 'Байгууллагын үйл ажиллагаа, мэдээллийн системтэй танилцана.' },
  { title: 'Тайлан илгээх', text: 'Дадлагын тайлангаа (Google Drive, OneDrive линк) сайтаар илгээнэ.' },
  { title: 'Дүгнэгдэх', text: 'Тэнхим тайланг үнэлж, оноо болон сэтгэгдэл өгнө.' },
]

// Төлөв бүрт timeline-ийн аль алхам идэвхтэй байхыг заана
export function stepOf(status) {
  switch (status) {
    case 'pending': return 1
    case 'approved':
    case 'in_progress': return 2
    case 'report_submitted': return 4
    case 'completed': return 5
    default: return -1
  }
}

export function safeUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url) ? url : null
}
