import { describe, expect, it } from 'vitest'
import { seedStore } from './seed'
import { badges, canCertify, computeStreak, computeXP, filterCourses, formatBytes, gradeQuiz, isComplete, progressPercent, teacherStats, validateCourse, validateRegistration } from './logic'

describe('registration & roles', () => {
  it('seeds demo student and teacher accounts', () => {
    const s = seedStore()
    expect(s.users.find(u => u.email === 'student@learnhub.demo')?.role).toBe('student')
    expect(s.users.find(u => u.email === 'teacher@learnhub.demo')?.role).toBe('teacher')
  })
  it('validates registration input', () => {
    expect(validateRegistration('أ', 'x@y.com', '123456')).toBeTruthy()
    expect(validateRegistration('أحمد', 'bad', '123456')).toBeTruthy()
    expect(validateRegistration('أحمد', 'a@b.com', '123')).toBeTruthy()
    expect(validateRegistration('أحمد محمد', 'a@b.com', '123456')).toBeNull()
  })
})

describe('enrollment, progress, completion', () => {
  it('computes progress percent', () => {
    expect(progressPercent(0, 4)).toBe(0); expect(progressPercent(2, 4)).toBe(50)
    expect(progressPercent(4, 4)).toBe(100); expect(progressPercent(1, 0)).toBe(0)
  })
  it('detects course completion from lesson progress', () => {
    const s = seedStore(); const c = s.courses[0]
    expect(isComplete(s, 's1', c)).toBe(false)
    s.progress[`s1:${c.id}`] = c.lessons.map(l => l.id)
    expect(isComplete(s, 's1', c)).toBe(true)
  })
})

describe('quiz & certificate', () => {
  it('grades a perfect quiz as passed', () => {
    const s = seedStore(); const c = s.courses[0]
    const answers = Object.fromEntries(c.quiz.map(q => [q.id, q.answer]))
    const att = gradeQuiz(c, answers)
    expect(att.percent).toBe(100); expect(att.passed).toBe(true)
  })
  it('grades wrong answers as failed', () => {
    const s = seedStore(); const c = s.courses[0]
    const answers = Object.fromEntries(c.quiz.map(q => [q.id, (q.answer + 1) % q.options.length]))
    expect(gradeQuiz(c, answers).passed).toBe(false)
  })
  it('certificate requires completion AND passed quiz', () => {
    const s = seedStore(); const c = s.courses[0]
    expect(canCertify(s, 's1', c)).toBe(false)
    s.progress[`s1:${c.id}`] = c.lessons.map(l => l.id)
    expect(canCertify(s, 's1', c)).toBe(false)
    s.attempts['s1'] = [{ courseId: c.id, score: 4, total: 4, percent: 100, passed: true, date: '2026-12-13' }]
    expect(canCertify(s, 's1', c)).toBe(true)
  })
})

describe('teacher course creation & dashboard', () => {
  it('validates course input', () => {
    expect(validateCourse('ab', 'وصف طويل كفاية هنا')).toBeTruthy()
    expect(validateCourse('دورة Docker', 'قصير')).toBeTruthy()
    expect(validateCourse('دورة Docker', 'وصف طويل كفاية هنا')).toBeNull()
  })
  it('teacher stats count courses and real enrollments', () => {
    const s = seedStore(); const t = s.users.find(u => u.id === 't1')!
    const st = teacherStats(s, t)
    expect(st.courses).toBe(2); expect(st.enrollments).toBe(1); expect(st.students).toBe(1)
    expect(st.avgCompletion).toBe(25)
  })
})

describe('discovery, gamification, misc', () => {
  it('filters by search, category and level, sorts by rating', () => {
    const s = seedStore()
    expect(filterCourses(s.courses, 'react', 'الكل', 'الكل', 'popular')).toHaveLength(1)
    expect(filterCourses(s.courses, '', 'بيانات', 'الكل', 'popular')).toHaveLength(2)
    expect(filterCourses(s.courses, '', 'الكل', 'مبتدئ', 'rating')[0].rating).toBeGreaterThanOrEqual(4.7)
    expect(filterCourses(s.courses, 'zzz-no-match', 'الكل', 'الكل', 'popular')).toHaveLength(0)
  })
  it('XP grows with lessons, quizzes, certificates', () => {
    const s = seedStore(); const before = computeXP(s, 's1')
    s.certificates['s1'] = ['react-ts']
    expect(computeXP(s, 's1')).toBe(before + 200)
  })
  it('streak counts consecutive days ending today/yesterday', () => {
    const d = (n: number) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10)
    expect(computeStreak([d(0), d(1), d(2)])).toBe(3)
    expect(computeStreak([d(1), d(2)])).toBe(2)
    expect(computeStreak([d(5)])).toBe(0)
  })
  it('badges unlock with enrollment', () => {
    const s = seedStore()
    expect(badges(s, 's1').find(b => b.id === 'first')?.earned).toBe(true)
    expect(badges(s, 's1').find(b => b.id === 'cert')?.earned).toBe(false)
  })
  it('formats file sizes for uploads', () => {
    expect(formatBytes(500)).toBe('500 B'); expect(formatBytes(2048)).toBe('2.0 KB'); expect(formatBytes(3 * 1024 * 1024)).toBe('3.0 MB')
  })
  it('subscription plans exist on users (free/pro demo)', () => {
    const s = seedStore()
    expect(s.users.find(u => u.id === 's1')?.plan).toBe('free')
    expect(s.users.find(u => u.id === 't1')?.plan).toBe('pro')
  })
})
