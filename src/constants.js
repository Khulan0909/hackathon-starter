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
    desc: 'Сургууль дээр, багшийн удирдлагаар програмчлалын дадлага хийнэ.',
  },
  professional: {
    title: 'Мэргэжлийн дадлага',
    short: 'Мэргэжлийн',
    desc: 'Мэдээллийн системийн чиглэлээр байгууллагын бодит ажил, төсөлд оролцож мэргэжлийн ур чадвараа хөгжүүлнэ.',
  },
}

export const STEPS_PRO = [
  { title: 'Бүртгүүлэх', text: 'Дадлагад бүртгүүлж, дадлага хийх байгууллагаа сонгоно.' },
  { title: 'Баталгаажуулалт', text: 'Тэнхим өргөдлийг хянаж, байгууллага болон удирдагч багшийг томилно.' },
  { title: 'Дадлага хийх', text: 'Томилогдсон байгууллагадаа дадлагаа хийнэ.' },
  { title: 'Тайлан илгээх', text: 'Дадлагын тайлангийн линкийг (Google Drive, OneDrive) илгээнэ.' },
  { title: 'Дүгнэлт', text: 'Удирдагч багш тайланг үнэлж, оноо болон зөвлөмж өгнө.' },
]

export const STEPS_INTRO = [
  { title: 'Бүртгүүлэх', text: 'Нэр, оюутны код, утас, курсээ бөглөж бүртгүүлнэ.' },
  { title: 'Баталгаажуулалт', text: 'Тэнхим бүртгэлийг хянаж, удирдагч багшийг томилно.' },
  { title: 'Дадлага хийх', text: 'Сургууль дээр програмчлалын дадлагаа хийнэ.' },
  { title: 'Тайлан илгээх', text: 'Дадлагын тайлангийн линкийг (Google Drive, OneDrive) илгээнэ.' },
  { title: 'Дүгнэлт', text: 'Удирдагч багш тайланг үнэлж, оноо болон зөвлөмж өгнө.' },
]

export const stepsFor = (kind) => (kind === 'intro' ? STEPS_INTRO : STEPS_PRO)
export const STEPS = STEPS_PRO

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
