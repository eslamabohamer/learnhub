import type { Course, QuizAttempt, Store, User } from './types'

export const progressPercent = (done: number, total: number) =>
  total === 0 ? 0 : Math.round((done / total) * 100)

export function gradeQuiz(course: Course, answers: Record<string, number>): QuizAttempt {
  const score = course.quiz.filter(q => answers[q.id] === q.answer).length
  const percent = course.quiz.length ? Math.round((score / course.quiz.length) * 100) : 0
  return { courseId: course.id, score, total: course.quiz.length, percent, passed: percent >= 70, date: new Date().toISOString() }
}

export const isComplete = (store: Store, userId: string, course: Course) =>
  course.lessons.length > 0 && (store.progress[`${userId}:${course.id}`]?.length ?? 0) >= course.lessons.length

export const hasPassedQuiz = (store: Store, userId: string, courseId: string) =>
  (store.attempts[userId] ?? []).some(a => a.courseId === courseId && a.passed)

export const canCertify = (store: Store, userId: string, course: Course) =>
  isComplete(store, userId, course) && hasPassedQuiz(store, userId, course.id)

export function computeXP(store: Store, userId: string): number {
  const lessons = Object.entries(store.progress)
    .filter(([k]) => k.startsWith(`${userId}:`)).reduce((s, [, v]) => s + v.length, 0)
  const quizzes = (store.attempts[userId] ?? []).filter(a => a.passed).length
  const certs = store.certificates[userId]?.length ?? 0
  const reviews = store.reviews.filter(r => r.author === store.users.find(u => u.id === userId)?.name).length
  return lessons * 20 + quizzes * 50 + certs * 200 + reviews * 10
}

export function computeStreak(days: string[], today = new Date()): number {
  const set = new Set(days)
  let streak = 0
  const d = new Date(today)
  // allow streak to count from today or yesterday
  if (!set.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1)
  while (set.has(d.toISOString().slice(0, 10))) { streak++; d.setDate(d.getDate() - 1) }
  return streak
}

export interface Badge { id: string; label: string; icon: string; earned: boolean }
export function badges(store: Store, userId: string): Badge[] {
  const xp = computeXP(store, userId)
  const enrolled = store.enrollments[userId]?.length ?? 0
  const certs = store.certificates[userId]?.length ?? 0
  const passed = (store.attempts[userId] ?? []).filter(a => a.passed).length
  return [
    { id: 'first', label: 'أول خطوة', icon: '🌱', earned: enrolled >= 1 },
    { id: 'quiz', label: 'عقل حاد', icon: '🧠', earned: passed >= 1 },
    { id: 'xp300', label: '300 نقطة', icon: '⚡', earned: xp >= 300 },
    { id: 'cert', label: 'خريج معتمد', icon: '🎓', earned: certs >= 1 },
    { id: 'explorer', label: 'مستكشف', icon: '🧭', earned: enrolled >= 3 },
  ]
}

export function filterCourses(courses: Course[], q: string, category: string, level: string, sort: string): Course[] {
  let list = courses.filter(c =>
    (category === 'الكل' || c.category === category) &&
    (level === 'الكل' || c.level === level) &&
    (q.trim() === '' || `${c.title} ${c.subtitle} ${c.tags.join(' ')} ${c.instructorName}`.toLowerCase().includes(q.trim().toLowerCase())))
  if (sort === 'rating') list = [...list].sort((a, b) => b.rating - a.rating)
  if (sort === 'students') list = [...list].sort((a, b) => b.students - a.students)
  if (sort === 'price-low') list = [...list].sort((a, b) => a.price - b.price)
  if (sort === 'price-high') list = [...list].sort((a, b) => b.price - a.price)
  return list
}

export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim())
export const validateRegistration = (name: string, email: string, password: string): string | null => {
  if (name.trim().length < 2) return 'اكتب اسمك الكامل (حرفان على الأقل).'
  if (!validEmail(email)) return 'اكتب بريدًا إلكترونيًا صحيحًا.'
  if (password.length < 6) return 'كلمة المرور 6 أحرف على الأقل.'
  return null
}
export const validateCourse = (title: string, subtitle: string): string | null => {
  if (title.trim().length < 4) return 'عنوان الدورة قصير جدًا.'
  if (subtitle.trim().length < 10) return 'اكتب وصفًا مختصرًا (10 أحرف على الأقل).'
  return null
}
export const formatBytes = (n: number) =>
  n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`

export function teacherStats(store: Store, teacher: User) {
  const mine = store.courses.filter(c => c.instructorId === teacher.id)
  const ids = new Set(mine.map(c => c.id))
  let enrollCount = 0; const studentIds = new Set<string>(); let completionSum = 0; let completionN = 0
  for (const [uid, cids] of Object.entries(store.enrollments)) {
    for (const cid of cids) if (ids.has(cid)) {
      enrollCount++; studentIds.add(uid)
      const course = mine.find(c => c.id === cid)!
      completionSum += progressPercent(store.progress[`${uid}:${cid}`]?.length ?? 0, course.lessons.length); completionN++
    }
  }
  const baseStudents = mine.reduce((s, c) => s + c.students, 0)
  return {
    courses: mine.length, enrollments: enrollCount, students: studentIds.size,
    demoStudents: baseStudents,
    avgCompletion: completionN ? Math.round(completionSum / completionN) : 0,
    avgRating: mine.length ? (mine.reduce((s, c) => s + c.rating, 0) / mine.length).toFixed(1) : '—',
    studentList: [...studentIds].map(id => store.users.find(u => u.id === id)).filter(Boolean) as User[],
  }
}
