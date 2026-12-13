// Demo catalog API (fictional data, clearly labelled). No real people, no real payments.
const courses = [
  { id: 'react-ts', title: 'React + TypeScript من الصفر للاحتراف', category: 'برمجة', level: 'متوسط', rating: 4.9, students: 2840, price: 0, demo: true },
  { id: 'node-api', title: 'Node.js وبناء APIs احترافية', category: 'برمجة', level: 'متقدم', rating: 4.8, students: 1910, price: 249, demo: true },
  { id: 'python-data', title: 'Python لتحليل البيانات', category: 'بيانات', level: 'مبتدئ', rating: 4.7, students: 3275, price: 0, demo: true },
  { id: 'ui-design', title: 'تصميم واجهات تُعشق من أول نظرة', category: 'تصميم', level: 'مبتدئ', rating: 4.9, students: 4120, price: 179, demo: true },
  { id: 'ai-ml', title: 'مدخل عملي للذكاء الاصطناعي', category: 'بيانات', level: 'متوسط', rating: 4.6, students: 2680, price: 299, demo: true },
  { id: 'english-pro', title: 'إنجليزية مهنية للمطورين', category: 'لغات', level: 'مبتدئ', rating: 4.5, students: 1540, price: 0, demo: true },
]
export default function handler(req, res) {
  const { category, level, q } = req.query ?? {}
  let list = courses
  if (category) list = list.filter(c => c.category === category)
  if (level) list = list.filter(c => c.level === level)
  if (q) list = list.filter(c => c.title.toLowerCase().includes(String(q).toLowerCase()))
  res.status(200).json({ demo: true, notice: 'Demo data only — no real people or payments.', count: list.length, courses: list })
}
