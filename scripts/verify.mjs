// Static verification: SEO, accessibility hooks, feature wiring, API handlers.
import { readFileSync, existsSync } from 'node:fs'
import courses from '../api/courses.js'
import health from '../api/health.js'
import stats from '../api/stats.js'

let pass = 0, fail = 0
const check = (name, ok) => { ok ? pass++ : fail++; console.log(`${ok ? '✓' : '✗'} ${name}`) }
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')

check('SEO: title + meta description + og tags + lang/dir', /<title>[^<]*LearnHub/.test(html) && html.includes('name="description"') && html.includes('og:title') && html.includes('lang="ar"') && html.includes('dir="rtl"'))
check('A11y: skip link, aria labels, roles, focus-visible, reduced motion',
  app.includes('skip') && (app.match(/aria-label/g) || []).length >= 10 && app.includes('role="progressbar"') && css.includes(':focus-visible') && css.includes('prefers-reduced-motion'))
check('A11y: form labels present', (app.match(/<label/g) || []).length >= 15)
check('Auth: register student/teacher + demo accounts', app.includes("role === 'teacher'") && app.includes('student@learnhub.demo') && app.includes('teacher@learnhub.demo'))
check('Teacher: create course + add lesson + file upload metadata', app.includes('CreateCourse') && app.includes('type="file"') && app.includes('formatBytes'))
check('Progress + quiz + certificate + print', app.includes('toggleLesson') && app.includes('gradeQuiz') && app.includes('window.print()'))
check('Subscription demo (no real payment wording)', app.includes('ترقية وهمية') && app.includes('لا يوجد أي دفع حقيقي'))
check('Extras: search/filter, reviews, XP/streak/badges, favorites, instructor page',
  app.includes('filterCourses') && app.includes('addReview') && app.includes('computeStreak') && app.includes('toggleFav') && app.includes('function Instructor'))
check('localStorage persistence', app.includes("localStorage.setItem(KEY"))
check('Responsive breakpoints', css.includes('@media (max-width:900px)'))
check('Print stylesheet for certificate', css.includes('@media print'))

const mockRes = () => ({ code: 0, body: null, status(c) { this.code = c; return this }, json(b) { this.body = b; return this } })
let r = mockRes(); health({}, r); check('API /api/health ok + demo flag', r.code === 200 && r.body.ok && r.body.demo)
r = mockRes(); courses({ query: {} }, r); check('API /api/courses returns 6 demo courses', r.body.count === 6 && r.body.demo)
r = mockRes(); courses({ query: { category: 'بيانات' } }, r); check('API /api/courses filters by category', r.body.count === 2)
r = mockRes(); stats({}, r); check('API /api/stats plans include free+pro demo', r.body.plans.length === 2)
check('dist build exists (run npm run build first)', existsSync(new URL('../dist/index.html', import.meta.url)))

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
