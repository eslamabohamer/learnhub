import { useEffect, useMemo, useRef, useState } from 'react'
import type { Attachment, Course, Role, Store, User } from './lib/types'
import { seedStore } from './lib/seed'
import { badges, canCertify, computeStreak, computeXP, filterCourses, formatBytes, gradeQuiz, isComplete, progressPercent, teacherStats, validateCourse, validateRegistration } from './lib/logic'

type View = { name: 'home' } | { name: 'course'; id: string } | { name: 'dashboard' } | { name: 'pricing' } | { name: 'instructor'; id: string } | { name: 'certificate'; courseId: string }
const KEY = 'learnhub-v1'
const uid = () => Math.random().toString(36).slice(2, 9)
const today = () => new Date().toISOString().slice(0, 10)

function load(): Store {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) as Store } catch { /* ignore */ }
  return seedStore()
}

export default function App() {
  const [store, setStore] = useState<Store>(load)
  const [view, setView] = useState<View>({ name: 'home' })
  const [authOpen, setAuthOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [query, setQuery] = useState(''); const [category, setCategory] = useState('الكل')
  const [level, setLevel] = useState('الكل'); const [sort, setSort] = useState('popular')
  const toastTimer = useRef<number>(0)

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(store)) }, [store])
  useEffect(() => { window.scrollTo({ top: 0 }) }, [view])
  const me: User | null = store.users.find(u => u.id === store.currentUserId) ?? null
  const say = (m: string) => { setToast(m); clearTimeout(toastTimer.current); toastTimer.current = window.setTimeout(() => setToast(''), 4200) }
  const patch = (fn: (s: Store) => Store) => setStore(fn)
  const touchActivity = (s: Store, userId: string): Store => ({
    ...s, activityDays: { ...s.activityDays, [userId]: [...new Set([...(s.activityDays[userId] ?? []), today()])] },
  })

  const categories = ['الكل', ...new Set(store.courses.map(c => c.category))]
  const visible = useMemo(() => filterCourses(store.courses, query, category, level, sort), [store.courses, query, category, level, sort])
  const course = view.name === 'course' ? store.courses.find(c => c.id === view.id) : undefined

  const requireAuth = () => { if (!me) { setAuthOpen(true); say('سجّل دخولك أولًا — أو جرّب الحساب التجريبي الجاهز.') ; return false } return true }

  const enroll = (c: Course) => {
    if (!requireAuth() || !me) return
    if (c.price > 0 && me.plan === 'free') { setView({ name: 'pricing' }); say('هذه دورة ضمن خطة Pro التجريبية — رقِّ حسابك مجانًا في العرض.') ; return }
    patch(s => touchActivity({ ...s, enrollments: { ...s.enrollments, [me.id]: [...new Set([...(s.enrollments[me.id] ?? []), c.id])] } }, me.id))
    say(`تم تسجيلك في «${c.title}» 🎉 ابدأ أول درس الآن.`)
  }
  const toggleLesson = (c: Course, lessonId: string) => {
    if (!me) return
    const key = `${me.id}:${c.id}`; const done = store.progress[key] ?? []
    const next = done.includes(lessonId) ? done.filter(x => x !== lessonId) : [...done, lessonId]
    patch(s => touchActivity({ ...s, progress: { ...s.progress, [key]: next } }, me.id))
    if (!done.includes(lessonId)) say(next.length >= c.lessons.length ? 'أنهيت كل الدروس! اجتز الاختبار لتحصل على الشهادة 🏆' : 'أحسنت! +20 نقطة XP ⚡')
  }
  const toggleFav = (id: string) => {
    if (!requireAuth() || !me) return
    const favs = store.favorites[me.id] ?? []
    patch(s => ({ ...s, favorites: { ...s.favorites, [me.id]: favs.includes(id) ? favs.filter(f => f !== id) : [...favs, id] } }))
    say(favs.includes(id) ? 'أُزيلت من المفضلة.' : 'أُضيفت إلى المفضلة ❤️')
  }

  return (
    <div className="app">
      <a className="skip" href="#main">تخطَّ إلى المحتوى</a>
      <header className="nav">
        <button className="brand" onClick={() => setView({ name: 'home' })} aria-label="LearnHub — الرئيسية">
          <span className="brand-mark" aria-hidden="true">L</span> Learn<b>Hub</b>
        </button>
        <nav aria-label="التنقل الرئيسي" className="nav-links">
          <button onClick={() => setView({ name: 'home' })}>الدورات</button>
          <button onClick={() => setView({ name: 'pricing' })}>الاشتراكات</button>
          {me && <button onClick={() => setView({ name: 'dashboard' })}>{me.role === 'teacher' ? 'لوحة المدرس' : 'تعلّمي'}</button>}
        </nav>
        <div className="nav-actions">
          {me ? <>
            <span className="xp-chip" title="نقاط الخبرة وسلسلة التعلم">⚡ {computeXP(store, me.id)} XP · 🔥 {computeStreak(store.activityDays[me.id] ?? [])}</span>
            <span className="avatar" style={{ background: `hsl(${me.avatarHue} 80% 45%)` }} aria-hidden="true">{me.name[0]}</span>
            <span className="me-name">{me.name}<small>{me.role === 'teacher' ? 'مدرس' : 'طالب'} · {me.plan === 'pro' ? 'Pro تجريبي' : 'مجاني'}</small></span>
            <button className="btn ghost sm" onClick={() => { patch(s => ({ ...s, currentUserId: null })); setView({ name: 'home' }); say('تم تسجيل الخروج. إلى اللقاء 👋') }}>خروج</button>
          </> : <button className="btn primary" onClick={() => setAuthOpen(true)}>تسجيل الدخول / حساب جديد</button>}
        </div>
      </header>

      <main id="main">
        {view.name === 'home' && (
          <Home store={store} me={me} visible={visible} query={query} setQuery={setQuery} category={category} setCategory={setCategory}
            categories={categories} level={level} setLevel={setLevel} sort={sort} setSort={setSort}
            open={(id) => setView({ name: 'course', id })} enroll={enroll} toggleFav={toggleFav}
            instructor={(id) => setView({ name: 'instructor', id })} goPricing={() => setView({ name: 'pricing' })} goDash={() => setView({ name: 'dashboard' })} />
        )}
        {view.name === 'course' && course && (
          <CoursePage key={course.id} store={store} me={me} course={course} patch={patch} say={say} enroll={enroll}
            toggleLesson={toggleLesson} toggleFav={toggleFav} requireAuth={requireAuth}
            instructor={(id) => setView({ name: 'instructor', id })}
            certificate={() => setView({ name: 'certificate', courseId: course.id })} touchActivity={touchActivity} />
        )}
        {view.name === 'course' && !course && <p className="empty">الدورة غير موجودة. <button className="link" onClick={() => setView({ name: 'home' })}>عودة للدورات</button></p>}
        {view.name === 'dashboard' && me && (
          <Dashboard store={store} me={me} patch={patch} say={say} open={(id) => setView({ name: 'course', id })}
            certificate={(id) => setView({ name: 'certificate', courseId: id })} goHome={() => setView({ name: 'home' })} />
        )}
        {view.name === 'dashboard' && !me && <p className="empty">سجّل دخولك لعرض لوحتك. <button className="link" onClick={() => setAuthOpen(true)}>تسجيل الدخول</button></p>}
        {view.name === 'pricing' && <Pricing me={me} patch={patch} say={say} requireAuth={requireAuth} />}
        {view.name === 'instructor' && (
          <Instructor store={store} id={view.id} open={(id) => setView({ name: 'course', id })} enroll={enroll} me={me} toggleFav={toggleFav} />
        )}
        {view.name === 'certificate' && me && (
          <Certificate store={store} me={me} courseId={view.courseId} back={() => setView({ name: 'course', id: view.courseId })} />
        )}
      </main>

      <footer className="footer">
        <p><b>LearnHub</b> — مشروع عرض احترافي ببيانات تجريبية موسومة بوضوح؛ لا أشخاص حقيقيون، ولا دفع حقيقي. تُحفظ بياناتك في متصفحك (localStorage).</p>
        <p>بُني بـ React + TypeScript + Node.js serverless API على Vercel.</p>
      </footer>

      {authOpen && <AuthModal store={store} patch={patch} say={say} close={() => setAuthOpen(false)} />}
      {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
    </div>
  )
}

/* ---------------- Home ---------------- */
function CourseCard({ c, store, me, open, enroll, toggleFav, instructor }: {
  c: Course; store: Store; me: User | null; open: (id: string) => void; enroll: (c: Course) => void
  toggleFav: (id: string) => void; instructor: (id: string) => void
}) {
  const enrolled = me ? (store.enrollments[me.id] ?? []).includes(c.id) : false
  const fav = me ? (store.favorites[me.id] ?? []).includes(c.id) : false
  const pct = me ? progressPercent(store.progress[`${me.id}:${c.id}`]?.length ?? 0, c.lessons.length) : 0
  return (
    <article className="card">
      <div className="card-head" style={{ background: `linear-gradient(135deg,hsl(${c.hue} 85% 42%),hsl(${(c.hue + 70) % 360} 85% 32%))` }}>
        <span className="card-emoji" aria-hidden="true">{c.emoji}</span>
        <span className="pill">{c.category} · {c.level}</span>
        <button className="fav" aria-pressed={fav} aria-label={fav ? `إزالة ${c.title} من المفضلة` : `إضافة ${c.title} للمفضلة`} onClick={() => toggleFav(c.id)}>{fav ? '❤️' : '🤍'}</button>
      </div>
      <div className="card-body">
        <h3><button className="link title-link" onClick={() => open(c.id)}>{c.title}</button></h3>
        <p className="muted">{c.subtitle}</p>
        <p className="meta">⭐ {c.rating.toFixed(1)} · 👥 {c.students.toLocaleString('ar-EG')} طالب (تجريبي) · ⏱ {c.hours} ساعة · {c.lessons.length} دروس</p>
        <p className="meta">المدرس: <button className="link" onClick={() => instructor(c.instructorId)}>{c.instructorName}</button></p>
        {enrolled && <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`تقدمك في ${c.title}`}><span style={{ width: `${pct}%` }} /></div>}
        {enrolled && <p className="meta">تقدمك: {pct}%</p>}
        <div className="card-foot">
          <strong className="price">{c.price === 0 ? 'مجاني' : `${c.price} ج.م · Pro`}</strong>
          {enrolled
            ? <button className="btn primary sm" onClick={() => open(c.id)}>{pct >= 100 ? 'مراجعة الدورة' : 'أكمل التعلم ←'}</button>
            : <button className="btn primary sm" onClick={() => enroll(c)}>سجّل الآن</button>}
        </div>
      </div>
    </article>
  )
}

function Home(p: {
  store: Store; me: User | null; visible: Course[]; query: string; setQuery: (v: string) => void
  category: string; setCategory: (v: string) => void; categories: string[]; level: string; setLevel: (v: string) => void
  sort: string; setSort: (v: string) => void; open: (id: string) => void; enroll: (c: Course) => void
  toggleFav: (id: string) => void; instructor: (id: string) => void; goPricing: () => void; goDash: () => void
}) {
  const myCourses = p.me ? p.store.courses.filter(c => (p.store.enrollments[p.me!.id] ?? []).includes(c.id)) : []
  const cont = myCourses.find(c => progressPercent(p.store.progress[`${p.me!.id}:${c.id}`]?.length ?? 0, c.lessons.length) < 100) ?? myCourses[0]
  return <>
    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow">✦ منصة تعليمية تفاعلية — بيانات تجريبية</p>
        <h1>تعلّم كأنك في <span className="hl">مهمة فضائية</span>،<br />واحصد شهادتك نجمةً نجمة.</h1>
        <p className="hero-sub">دورات برمجة وتصميم وبيانات ولغات، مع متابعة تقدم لحظية، اختبارات بنتيجة فورية، نقاط XP وسلسلة تعلم، وشهادات إتمام قابلة للطباعة.</p>
        <div className="hero-cta">
          <a className="btn lime lg" href="#courses">استكشف الدورات ↓</a>
          <button className="btn outline lg" onClick={p.goPricing}>خطط الاشتراك التجريبية</button>
        </div>
        <ul className="hero-stats" aria-label="إحصائيات تجريبية">
          <li><b>{p.store.courses.length}</b> دورة</li>
          <li><b>{p.store.courses.reduce((s, c) => s + c.lessons.length, 0)}</b> درسًا</li>
          <li><b>{p.store.courses.reduce((s, c) => s + c.quiz.length, 0)}</b> سؤال اختبار</li>
          <li><b>4.8⭐</b> متوسط التقييم</li>
        </ul>
      </div>
      <div className="hero-orbit" aria-hidden="true">
        <div className="orbit-card oc1">⚛️ React<br /><small>تقدم 75%</small><div className="progress"><span style={{ width: '75%' }} /></div></div>
        <div className="orbit-card oc2">🏆 شهادة إتمام<br /><small>قابلة للطباعة</small></div>
        <div className="orbit-card oc3">🔥 سلسلة 7 أيام<br /><small>+300 XP ⚡</small></div>
        <div className="planet">🎓</div>
      </div>
    </section>

    {p.me && cont && (
      <section className="continue" aria-label="أكمل من حيث توقفت">
        <div><p className="eyebrow dark">أكمل من حيث توقفت يا {p.me.name}</p>
          <h2>{cont.emoji} {cont.title}</h2>
          <p className="muted">أنهيت {p.store.progress[`${p.me.id}:${cont.id}`]?.length ?? 0} من {cont.lessons.length} دروس ({progressPercent(p.store.progress[`${p.me.id}:${cont.id}`]?.length ?? 0, cont.lessons.length)}%)</p></div>
        <button className="btn primary lg" onClick={() => p.open(cont.id)}>متابعة الدرس ←</button>
      </section>
    )}

    <section id="courses" className="section">
      <h2 className="section-title">📚 كتالوج الدورات</h2>
      <div className="filters" role="search">
        <label className="field grow"><span>ابحث عن دورة أو مهارة أو مدرس</span>
          <input type="search" value={p.query} onChange={e => p.setQuery(e.target.value)} placeholder="مثال: React، تصميم، Python…" /></label>
        <label className="field"><span>التصنيف</span>
          <select value={p.category} onChange={e => p.setCategory(e.target.value)}>{p.categories.map(c => <option key={c}>{c}</option>)}</select></label>
        <label className="field"><span>المستوى</span>
          <select value={p.level} onChange={e => p.setLevel(e.target.value)}>{['الكل', 'مبتدئ', 'متوسط', 'متقدم'].map(l => <option key={l}>{l}</option>)}</select></label>
        <label className="field"><span>الترتيب</span>
          <select value={p.sort} onChange={e => p.setSort(e.target.value)}>
            <option value="popular">الأكثر شيوعًا</option><option value="rating">الأعلى تقييمًا</option>
            <option value="students">الأكثر طلابًا</option><option value="price-low">السعر: من الأقل</option><option value="price-high">السعر: من الأعلى</option>
          </select></label>
      </div>
      <p className="muted" aria-live="polite">{p.visible.length} دورة مطابقة</p>
      {p.visible.length === 0
        ? <p className="empty">لا دورات مطابقة لبحثك. جرّب كلمة أخرى أو امسح الفلاتر. <button className="link" onClick={() => { p.setQuery(''); p.setCategory('الكل'); p.setLevel('الكل') }}>إعادة تعيين</button></p>
        : <div className="grid">{p.visible.map(c => <CourseCard key={c.id} c={c} store={p.store} me={p.me} open={p.open} enroll={p.enroll} toggleFav={p.toggleFav} instructor={p.instructor} />)}</div>}
    </section>

    <section className="section features" aria-label="لماذا LearnHub">
      <h2 className="section-title">لماذا يتعلّم الناس هنا؟</h2>
      <div className="grid3">
        {[['🧪', 'اختبارات فورية', 'نتيجة وشرح فوري بعد كل اختبار، مع إعادة المحاولة حتى الإتقان.'],
          ['🏅', 'شهادات حقيقية الشكل', 'شهادة برقم تحقق عند إتمام الدروس واجتياز الاختبار — اطبعها أو احفظها PDF.'],
          ['⚡', 'تحفيز يومي', 'نقاط XP وسلسلة تعلم وشارات إنجاز تبقيك مستمرًا.'],
          ['👩‍🏫', 'لوحة مدرس كاملة', 'إنشاء دورات ودروس ورفع ملفات ومتابعة طلاب وإحصائيات.'],
          ['⭐', 'تقييمات ومراجعات', 'آراء الطلاب تساعدك تختار الدورة المناسبة قبل التسجيل.'],
          ['❤️', 'مفضلة واكتشاف ذكي', 'بحث وفلترة بالمستوى والتصنيف، واحفظ ما يعجبك لوقت لاحق.'],
        ].map(([i, t, d]) => <article key={t} className="feature"><span aria-hidden="true">{i}</span><h3>{t}</h3><p className="muted">{d}</p></article>)}
      </div>
    </section>
  </>
}

/* ---------------- Course page ---------------- */
function CoursePage(p: {
  store: Store; me: User | null; course: Course; patch: (fn: (s: Store) => Store) => void; say: (m: string) => void
  enroll: (c: Course) => void; toggleLesson: (c: Course, id: string) => void; toggleFav: (id: string) => void
  requireAuth: () => boolean; instructor: (id: string) => void; certificate: () => void
  touchActivity: (s: Store, id: string) => Store
}) {
  const { course: c, me, store } = p
  const enrolled = me ? (store.enrollments[me.id] ?? []).includes(c.id) : false
  const done = me ? (store.progress[`${me.id}:${c.id}`] ?? []) : []
  const pct = progressPercent(done.length, c.lessons.length)
  const fav = me ? (store.favorites[me.id] ?? []).includes(c.id) : false
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [result, setResult] = useState<{ percent: number; passed: boolean; score: number } | null>(null)
  const [reviewText, setReviewText] = useState(''); const [reviewRating, setReviewRating] = useState(5)
  const [lessonTitle, setLessonTitle] = useState(''); const [lessonBody, setLessonBody] = useState('')
  const [files, setFiles] = useState<Attachment[]>([])
  const reviews = store.reviews.filter(r => r.courseId === c.id)
  const attempts = me ? (store.attempts[me.id] ?? []).filter(a => a.courseId === c.id) : []
  const certReady = me ? canCertify(store, me.id, c) : false
  const isOwner = me?.role === 'teacher' && me.id === c.instructorId

  const submitQuiz = () => {
    if (!me) return
    if (Object.keys(answers).length < c.quiz.length) { p.say('أجب عن كل الأسئلة أولًا ✍️'); return }
    const att = gradeQuiz(c, answers)
    p.patch(s => p.touchActivity({ ...s, attempts: { ...s.attempts, [me.id]: [...(s.attempts[me.id] ?? []), att] } }, me.id))
    setResult(att)
    p.say(att.passed ? `نجحت بنسبة ${att.percent}% 🎉 +50 XP` : `نتيجتك ${att.percent}% — راجع الدروس وحاول مجددًا 💪`)
  }
  const issueCert = () => {
    if (!me) return
    p.patch(s => ({ ...s, certificates: { ...s.certificates, [me.id]: [...new Set([...(s.certificates[me.id] ?? []), c.id])] } }))
    p.certificate()
  }
  const addReview = (e: React.FormEvent) => {
    e.preventDefault(); if (!me) return
    if (reviewText.trim().length < 4) { p.say('اكتب مراجعة أطول قليلًا.'); return }
    p.patch(s => ({ ...s, reviews: [{ id: uid(), courseId: c.id, author: me.name, rating: reviewRating, text: reviewText.trim(), date: today() }, ...s.reviews] }))
    setReviewText(''); p.say('نُشرت مراجعتك ⭐ +10 XP')
  }
  const addLesson = (e: React.FormEvent) => {
    e.preventDefault()
    if (lessonTitle.trim().length < 3) { p.say('عنوان الدرس قصير جدًا.'); return }
    const lesson = { id: uid(), title: lessonTitle.trim(), duration: '10 د', body: lessonBody.trim() || 'درس جديد أضافه المدرس.', attachments: files }
    p.patch(s => ({ ...s, courses: s.courses.map(x => x.id === c.id ? { ...x, lessons: [...x.lessons, lesson] } : x) }))
    setLessonTitle(''); setLessonBody(''); setFiles([]); p.say('أُضيف الدرس وملفاته إلى الدورة ✅')
  }
  const onFiles = (list: FileList | null) => {
    if (!list) return
    setFiles([...list].map(f => ({ name: f.name, size: f.size, type: f.type || 'ملف', addedAt: today() })))
    p.say(`تم تجهيز ${list.length} ملف للرفع (تُحفظ بيانات الملف في العرض).`)
  }

  return <section className="section">
    <div className="course-hero" style={{ background: `linear-gradient(135deg,hsl(${c.hue} 80% 30%),hsl(${(c.hue + 80) % 360} 80% 22%))` }}>
      <span className="big-emoji" aria-hidden="true">{c.emoji}</span>
      <div>
        <p className="pill">{c.category} · {c.level} {c.demo ? '· بيانات تجريبية' : ''}</p>
        <h1>{c.title}</h1><p>{c.subtitle}</p>
        <p>⭐ {c.rating.toFixed(1)} · 👥 {c.students.toLocaleString('ar-EG')} طالب (تجريبي) · ⏱ {c.hours} ساعة · {c.lessons.length} دروس · {c.quiz.length} أسئلة</p>
        <p>المدرس: <button className="link light" onClick={() => p.instructor(c.instructorId)}>{c.instructorName}</button></p>
        <div className="row">
          {!enrolled && <button className="btn lime lg" onClick={() => p.enroll(c)}>{c.price === 0 ? 'سجّل مجانًا' : 'سجّل مع Pro التجريبي'}</button>}
          <button className="btn outline" aria-pressed={fav} onClick={() => p.toggleFav(c.id)}>{fav ? '❤️ في المفضلة' : '🤍 أضف للمفضلة'}</button>
          <strong className="price light">{c.price === 0 ? 'مجاني' : `${c.price} ج.م (تجريبي)`}</strong>
        </div>
        {enrolled && <>
          <div className="progress big" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="تقدمك في الدورة"><span style={{ width: `${pct}%` }} /></div>
          <p>تقدمك: {pct}% ({done.length}/{c.lessons.length} دروس)</p>
        </>}
      </div>
    </div>

    <div className="two-col">
      <div>
        <h2>🎯 ماذا ستتعلم؟</h2>
        <ul className="outcomes">{c.outcomes.map(o => <li key={o}>✅ {o}</li>)}</ul>

        <h2>📖 الدروس</h2>
        {!enrolled && <p className="muted">سجّل في الدورة لتحديد الدروس المنجزة ومتابعة تقدمك وفتح الاختبار والشهادة.</p>}
        <ol className="lessons">
          {c.lessons.map((l, i) => {
            const isDone = done.includes(l.id)
            return <li key={l.id} className={isDone ? 'lesson done' : 'lesson'}>
              <div className="lesson-head">
                <span className="lesson-num" aria-hidden="true">{isDone ? '✓' : i + 1}</span>
                <div className="grow"><h3>{l.title}</h3><p className="muted">{l.body}</p>
                  <p className="meta">⏱ {l.duration}</p>
                  {l.attachments.length > 0 && <ul className="files" aria-label="ملفات الدرس">{l.attachments.map(f => <li key={f.name}>📎 {f.name} <small>({formatBytes(f.size)} · {f.type})</small></li>)}</ul>}
                </div>
                {enrolled && <button className={isDone ? 'btn ghost sm' : 'btn primary sm'} aria-pressed={isDone} onClick={() => p.toggleLesson(c, l.id)}>{isDone ? 'إلغاء الإتمام' : 'أنهيت الدرس ✓'}</button>}
              </div>
            </li>
          })}
        </ol>

        {isOwner && <form className="panel" onSubmit={addLesson} aria-label="إضافة درس جديد">
          <h3>➕ إضافة درس (أنت مدرس هذه الدورة)</h3>
          <label className="field"><span>عنوان الدرس *</span><input value={lessonTitle} onChange={e => setLessonTitle(e.target.value)} required placeholder="مثال: مقدمة عملية" /></label>
          <label className="field"><span>محتوى / وصف الدرس</span><textarea value={lessonBody} onChange={e => setLessonBody(e.target.value)} rows={3} placeholder="اشرح ما سيتعلمه الطالب…" /></label>
          <label className="field"><span>رفع ملفات تعليمية (PDF، شرائح، كود…) — تُحفظ بيانات الملف في العرض</span>
            <input type="file" multiple onChange={e => onFiles(e.target.files)} aria-label="اختر ملفات تعليمية للرفع" /></label>
          {files.length > 0 && <ul className="files">{files.map(f => <li key={f.name}>📎 {f.name} ({formatBytes(f.size)})</li>)}</ul>}
          <button className="btn primary" type="submit">نشر الدرس</button>
        </form>}

        <h2>⭐ التقييمات والمراجعات ({reviews.length})</h2>
        {reviews.length === 0 && <p className="muted">لا مراجعات بعد — كن أول من يقيّم.</p>}
        {reviews.map(r => <article key={r.id} className="review"><p><b>{r.author}</b> · {'⭐'.repeat(r.rating)} · <small>{r.date}</small></p><p>{r.text}</p></article>)}
        {me && enrolled && <form className="panel" onSubmit={addReview} aria-label="كتابة مراجعة">
          <h3>اكتب مراجعتك</h3>
          <label className="field"><span>تقييمك</span>
            <select value={reviewRating} onChange={e => setReviewRating(Number(e.target.value))} aria-label="عدد النجوم">
              {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{'⭐'.repeat(n)} ({n})</option>)}
            </select></label>
          <label className="field"><span>مراجعتك *</span><textarea value={reviewText} onChange={e => setReviewText(e.target.value)} required rows={2} placeholder="ما الذي أعجبك؟" /></label>
          <button className="btn primary" type="submit">نشر المراجعة</button>
        </form>}
      </div>

      <aside>
        <div className="panel quiz" aria-label="اختبار الدورة">
          <h2>🧪 اختبار الدورة</h2>
          {!enrolled ? <p className="muted">سجّل في الدورة لفتح الاختبار. النجاح من 70%، والنتيجة فورية.</p> : <>
            {attempts.length > 0 && <p className="meta">محاولاتك: {attempts.map(a => `${a.percent}%${a.passed ? ' ✓' : ''}`).join(' · ')}</p>}
            {c.quiz.map((q, qi) => <fieldset key={q.id} className="question">
              <legend>{qi + 1}. {q.text}</legend>
              {q.options.map((opt, oi) => {
                const chosen = answers[q.id] === oi
                const cls = result ? (oi === q.answer ? 'opt correct' : chosen ? 'opt wrong' : 'opt') : 'opt'
                return <label key={oi} className={cls}>
                  <input type="radio" name={q.id} checked={chosen} onChange={() => { setAnswers({ ...answers, [q.id]: oi }); setResult(null) }} /> {opt}
                  {result && oi === q.answer ? ' ✅' : result && chosen ? ' ❌' : ''}
                </label>
              })}
            </fieldset>)}
            <button className="btn primary lg full" onClick={submitQuiz}>إرسال الاختبار وعرض النتيجة</button>
            {result && <p className={result.passed ? 'result pass' : 'result fail'} role="status">
              {result.passed ? '🎉' : '💪'} نتيجتك: {result.score}/{c.quiz.length} ({result.percent}%) — {result.passed ? 'ناجح!' : 'لم تنجح بعد (النجاح من 70%). حاول مجددًا.'}
            </p>}
          </>}
        </div>

        <div className="panel cert-box">
          <h2>🏅 شهادة الإتمام</h2>
          {certReady
            ? <><p>مبروك! أكملت الدروس واجتزت الاختبار.</p><button className="btn lime lg full" onClick={issueCert}>توليد الشهادة وعرضها 🎓</button></>
            : <p className="muted">تُفتح الشهادة عند إتمام كل الدروس ({done.length}/{c.lessons.length}) واجتياز الاختبار بنسبة 70% فأكثر{attempts.some(a => a.passed) ? ' — الاختبار: ناجح ✓' : ''}.</p>}
        </div>
      </aside>
    </div>
  </section>
}

/* ---------------- Dashboard ---------------- */
function Dashboard(p: { store: Store; me: User; patch: (fn: (s: Store) => Store) => void; say: (m: string) => void; open: (id: string) => void; certificate: (id: string) => void; goHome: () => void }) {
  const { store, me } = p
  const xp = computeXP(store, me.id); const streak = computeStreak(store.activityDays[me.id] ?? [])
  const myBadges = badges(store, me.id)
  const enrolledCourses = store.courses.filter(c => (store.enrollments[me.id] ?? []).includes(c.id))
  const favCourses = store.courses.filter(c => (store.favorites[me.id] ?? []).includes(c.id))
  const certs = store.courses.filter(c => (store.certificates[me.id] ?? []).includes(c.id))
  const stats = me.role === 'teacher' ? teacherStats(store, me) : null
  const [showCreate, setShowCreate] = useState(false)

  return <section className="section">
    <h1 className="section-title">{me.role === 'teacher' ? '👩‍🏫 لوحة تحكم المدرس' : '🎒 لوحة تعلّمي'} — أهلًا {me.name}</h1>
    <div className="stat-grid" aria-label="إحصائياتك">
      <div className="stat"><b>⚡ {xp}</b><span>نقطة XP</span></div>
      <div className="stat"><b>🔥 {streak}</b><span>يوم سلسلة تعلم</span></div>
      <div className="stat"><b>{enrolledCourses.length}</b><span>دورة مسجلة</span></div>
      <div className="stat"><b>{certs.length}</b><span>شهادة</span></div>
      <div className="stat"><b>{me.plan === 'pro' ? 'Pro' : 'مجاني'}</b><span>خطة الاشتراك (تجريبية)</span></div>
    </div>
    <h2>🏆 شارات الإنجاز</h2>
    <ul className="badges">{myBadges.map(b => <li key={b.id} className={b.earned ? 'badge earned' : 'badge'} aria-label={`${b.label}: ${b.earned ? 'مكتسبة' : 'لم تُكتسب بعد'}`}><span aria-hidden="true">{b.icon}</span>{b.label}</li>)}</ul>

    {stats && <>
      <h2>📊 إحصائيات التدريس</h2>
      <div className="stat-grid">
        <div className="stat"><b>{stats.courses}</b><span>دوراتي</span></div>
        <div className="stat"><b>{stats.demoStudents.toLocaleString('ar-EG')}</b><span>طالب (بيانات تجريبية)</span></div>
        <div className="stat"><b>{stats.enrollments}</b><span>تسجيل فعلي في هذا العرض</span></div>
        <div className="stat"><b>{stats.avgCompletion}%</b><span>متوسط إتمام الطلاب</span></div>
        <div className="stat"><b>⭐ {stats.avgRating}</b><span>متوسط تقييم دوراتي</span></div>
      </div>
      <h3>👥 طلابي في هذا العرض</h3>
      {stats.studentList.length === 0 ? <p className="muted">لا طلاب مسجلين بعد في دوراتك داخل هذا العرض.</p>
        : <ul className="plain">{stats.studentList.map(s => <li key={s.id}>🎓 {s.name} — {s.email}</li>)}</ul>}
      <div className="row"><button className="btn primary lg" onClick={() => setShowCreate(v => !v)} aria-expanded={showCreate}>➕ إنشاء دورة جديدة</button></div>
      {showCreate && <CreateCourse me={me} patch={p.patch} say={p.say} done={(id) => p.open(id)} />}
      <h3>📚 دوراتي</h3>
      {store.courses.filter(c => c.instructorId === me.id).map(c => (
        <article key={c.id} className="row-card"><span aria-hidden="true">{c.emoji}</span>
          <div className="grow"><b>{c.title}</b><p className="muted">{c.lessons.length} دروس · {c.students.toLocaleString('ar-EG')} طالب تجريبي · ⭐ {c.rating.toFixed(1)}</p></div>
          <button className="btn ghost sm" onClick={() => p.open(c.id)}>إدارة / إضافة دروس</button></article>
      ))}
    </>}

    <h2>📈 دوراتي وتقدمي</h2>
    {enrolledCourses.length === 0 && <p className="empty">لم تسجل في أي دورة بعد. <button className="link" onClick={p.goHome}>تصفح الدورات</button></p>}
    {enrolledCourses.map(c => {
      const pct = progressPercent(store.progress[`${me.id}:${c.id}`]?.length ?? 0, c.lessons.length)
      const best = Math.max(0, ...(store.attempts[me.id] ?? []).filter(a => a.courseId === c.id).map(a => a.percent))
      return <article key={c.id} className="row-card"><span aria-hidden="true">{c.emoji}</span>
        <div className="grow"><b>{c.title}</b>
          <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`تقدمك في ${c.title}`}><span style={{ width: `${pct}%` }} /></div>
          <p className="muted">الإتمام {pct}% · أفضل نتيجة اختبار {best}%{isComplete(store, me.id, c) ? ' · الدروس مكتملة ✓' : ''}</p></div>
        <button className="btn primary sm" onClick={() => p.open(c.id)}>متابعة</button></article>
    })}

    {(() => {
      const cats = new Set(enrolledCourses.map(c => c.category))
      const recs = store.courses.filter(c => !(store.enrollments[me.id] ?? []).includes(c.id))
        .sort((a, b) => Number(cats.has(b.category)) - Number(cats.has(a.category)) || b.rating - a.rating).slice(0, 3)
      return recs.length > 0 && <><h2>🧭 مقترح لك تاليًا (مسار تعلم)</h2>
        {recs.map(c => <article key={c.id} className="row-card"><span aria-hidden="true">{c.emoji}</span>
          <div className="grow"><b>{c.title}</b><p className="muted">{c.category} · {c.level} · ⭐ {c.rating.toFixed(1)}{cats.has(c.category) ? ' · يكمل مسارك الحالي' : ''}</p></div>
          <button className="btn ghost sm" onClick={() => p.open(c.id)}>استكشف</button></article>)}</>
    })()}

    {favCourses.length > 0 && <><h2>❤️ المفضلة</h2>
      {favCourses.map(c => <article key={c.id} className="row-card"><span aria-hidden="true">{c.emoji}</span>
        <div className="grow"><b>{c.title}</b><p className="muted">{c.category} · {c.level} · ⭐ {c.rating.toFixed(1)}</p></div>
        <button className="btn ghost sm" onClick={() => p.open(c.id)}>عرض</button></article>)}</>}

    {certs.length > 0 && <><h2>🎓 شهاداتي</h2>
      {certs.map(c => <article key={c.id} className="row-card"><span aria-hidden="true">🏅</span>
        <div className="grow"><b>{c.title}</b><p className="muted">شهادة إتمام صادرة في هذا العرض</p></div>
        <button className="btn lime sm" onClick={() => p.certificate(c.id)}>عرض / طباعة</button></article>)}</>}
  </section>
}

function CreateCourse(p: { me: User; patch: (fn: (s: Store) => Store) => void; say: (m: string) => void; done: (id: string) => void }) {
  const [title, setTitle] = useState(''); const [subtitle, setSubtitle] = useState('')
  const [category, setCategory] = useState('برمجة'); const [level, setLevel] = useState<Course['level']>('مبتدئ')
  const [price, setPrice] = useState(0); const [lessonTitle, setLessonTitle] = useState('')
  const [files, setFiles] = useState<Attachment[]>([]); const [error, setError] = useState('')
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const err = validateCourse(title, subtitle)
    if (err) { setError(err); return }
    const id = `course-${uid()}`
    const course: Course = {
      id, title: title.trim(), subtitle: subtitle.trim(), category, level,
      instructorId: p.me.id, instructorName: p.me.name, rating: 5, students: 0, hours: 1, price,
      hue: Math.floor(Math.random() * 360), emoji: '✨', tags: [category],
      outcomes: ['مهارة عملية جديدة', 'مشروع تطبيقي', 'ثقة للخطوة التالية'],
      lessons: [{ id: uid(), title: lessonTitle.trim() || 'الدرس الأول: البداية', duration: '10 د', body: 'درس افتتاحي أضافه المدرس عند إنشاء الدورة.', attachments: files }],
      quiz: [{ id: uid(), text: 'ما أهم ما تعلمته في الدرس الأول؟', options: ['لا شيء', 'الفكرة الأساسية وتطبيقها', 'الحفظ فقط'], answer: 1 }],
    }
    p.patch(s => ({ ...s, courses: [course, ...s.courses] }))
    p.say('نُشرت دورتك الجديدة 🎉 أضف دروسًا وملفات من صفحتها.')
    p.done(id)
  }
  return <form className="panel" onSubmit={submit} aria-label="إنشاء دورة جديدة">
    <h3>إنشاء دورة جديدة</h3>
    {error && <p className="error" role="alert">{error}</p>}
    <label className="field"><span>عنوان الدورة *</span><input value={title} onChange={e => setTitle(e.target.value)} required placeholder="مثال: أساسيات Docker للمطورين" /></label>
    <label className="field"><span>وصف مختصر *</span><textarea value={subtitle} onChange={e => setSubtitle(e.target.value)} required rows={2} placeholder="ماذا سيتعلم الطالب ولماذا يهم؟" /></label>
    <div className="form-row">
      <label className="field grow"><span>التصنيف</span><select value={category} onChange={e => setCategory(e.target.value)}>{['برمجة', 'تصميم', 'بيانات', 'لغات', 'أعمال'].map(c => <option key={c}>{c}</option>)}</select></label>
      <label className="field grow"><span>المستوى</span><select value={level} onChange={e => setLevel(e.target.value as Course['level'])}>{(['مبتدئ', 'متوسط', 'متقدم'] as const).map(l => <option key={l}>{l}</option>)}</select></label>
      <label className="field grow"><span>السعر التجريبي (ج.م، 0 = مجاني)</span><input type="number" min={0} value={price} onChange={e => setPrice(Math.max(0, Number(e.target.value)))} /></label>
    </div>
    <label className="field"><span>عنوان الدرس الأول</span><input value={lessonTitle} onChange={e => setLessonTitle(e.target.value)} placeholder="الدرس الأول: البداية" /></label>
    <label className="field"><span>رفع ملفات تعليمية للدرس الأول (تُحفظ بيانات الملف في العرض)</span>
      <input type="file" multiple aria-label="اختر ملفات تعليمية" onChange={e => setFiles(e.target.files ? [...e.target.files].map(f => ({ name: f.name, size: f.size, type: f.type || 'ملف', addedAt: today() })) : [])} /></label>
    {files.length > 0 && <ul className="files">{files.map(f => <li key={f.name}>📎 {f.name} ({formatBytes(f.size)})</li>)}</ul>}
    <button className="btn primary lg" type="submit">نشر الدورة</button>
  </form>
}

/* ---------------- Pricing / Instructor / Certificate / Auth ---------------- */
function Pricing(p: { me: User | null; patch: (fn: (s: Store) => Store) => void; say: (m: string) => void; requireAuth: () => boolean }) {
  const setPlan = (plan: 'free' | 'pro') => {
    if (!p.requireAuth() || !p.me) return
    p.patch(s => ({ ...s, users: s.users.map(u => u.id === p.me!.id ? { ...u, plan } : u) }))
    p.say(plan === 'pro' ? '🎉 تمت الترقية إلى Pro — ترقية وهمية تجريبية، لم يُخصم أي مبلغ.' : 'عدت إلى الخطة المجانية.')
  }
  return <section className="section">
    <h1 className="section-title">💎 خطط الاشتراك</h1>
    <p className="muted center">⚠️ نظام اشتراك <b>تجريبي بالكامل</b>: الترقية وهمية وواضحة، ولا يوجد أي دفع حقيقي أو بطاقة ائتمان.</p>
    <div className="grid2">
      <article className="plan">
        <h2>🌱 المجانية</h2><p className="plan-price">0 ج.م</p>
        <ul className="outcomes"><li>✅ كل الدورات المجانية</li><li>✅ اختبارات وشهادات</li><li>✅ نقاط XP وشارات</li><li>✅ مفضلة ومراجعات</li></ul>
        <button className="btn ghost lg full" disabled={p.me?.plan === 'free'} onClick={() => setPlan('free')}>{p.me?.plan === 'free' ? 'خطتك الحالية' : 'الرجوع للمجانية'}</button>
      </article>
      <article className="plan pro">
        <p className="pill lime-pill">الأكثر قيمة</p>
        <h2>🚀 Pro التجريبية</h2><p className="plan-price">199 ج.م<small>/شهر (وهمي)</small></p>
        <ul className="outcomes"><li>✅ كل الدورات المدفوعة مفتوحة</li><li>✅ شهادات لكل الدورات</li><li>✅ أولوية في المزايا الجديدة</li><li>✅ بلا أي دفع حقيقي في العرض</li></ul>
        <button className="btn lime lg full" disabled={p.me?.plan === 'pro'} onClick={() => setPlan('pro')}>{p.me?.plan === 'pro' ? 'خطتك الحالية ✓' : 'رقِّ إلى Pro مجانًا (تجريبي)'}</button>
      </article>
    </div>
  </section>
}

function Instructor(p: { store: Store; id: string; open: (id: string) => void; enroll: (c: Course) => void; me: User | null; toggleFav: (id: string) => void }) {
  const teacher = p.store.users.find(u => u.id === p.id)
  const courses = p.store.courses.filter(c => c.instructorId === p.id)
  const name = teacher?.name ?? courses[0]?.instructorName ?? 'مدرس'
  const avg = courses.length ? (courses.reduce((s, c) => s + c.rating, 0) / courses.length).toFixed(1) : '—'
  return <section className="section">
    <div className="instructor-head">
      <span className="avatar xl" style={{ background: `hsl(${teacher?.avatarHue ?? 200} 80% 45%)` }} aria-hidden="true">{name[0]}</span>
      <div><p className="eyebrow dark">صفحة مدرس (بيانات تجريبية)</p><h1>{name}</h1>
        <p className="muted">مدرس على LearnHub يشارك خبرته العملية بدروس قصيرة ومشاريع تطبيقية واختبارات فورية.</p>
        <p>⭐ {avg} متوسط التقييم · 📚 {courses.length} دورة · 👥 {courses.reduce((s, c) => s + c.students, 0).toLocaleString('ar-EG')} طالب تجريبي</p></div>
    </div>
    <h2>دورات {name}</h2>
    <div className="grid">{courses.map(c => <CourseCard key={c.id} c={c} store={p.store} me={p.me} open={p.open} enroll={p.enroll} toggleFav={p.toggleFav} instructor={() => {}} />)}</div>
  </section>
}

function Certificate(p: { store: Store; me: User; courseId: string; back: () => void }) {
  const c = p.store.courses.find(x => x.id === p.courseId)
  if (!c) return <p className="empty">الدورة غير موجودة.</p>
  const best = Math.max(0, ...(p.store.attempts[p.me.id] ?? []).filter(a => a.courseId === c.id).map(a => a.percent))
  const code = `LH-${c.id.slice(0, 4).toUpperCase()}-${p.me.id.toUpperCase()}-${best}`
  return <section className="section">
    <div className="certificate" role="document" aria-label={`شهادة إتمام ${c.title}`}>
      <p className="cert-brand">🎓 LearnHub</p>
      <h1>شهادة إتمام</h1>
      <p>نشهد بأن</p><p className="cert-name">{p.me.name}</p>
      <p>قد أتمّ بنجاح دورة</p><p className="cert-course">{c.emoji} {c.title}</p>
      <p>بنتيجة اختبار {best}% · المدرس: {c.instructorName}</p>
      <p className="muted">تاريخ الإصدار: {new Date().toLocaleDateString('ar-EG')} · رقم التحقق: {code}</p>
      <p className="muted small">شهادة صادرة من بيئة عرض تجريبية ببيانات موسومة — ليست اعتمادًا رسميًا.</p>
      <div className="cert-seal" aria-hidden="true">🏅</div>
    </div>
    <div className="row center no-print">
      <button className="btn primary lg" onClick={() => window.print()}>🖨️ طباعة / حفظ PDF</button>
      <button className="btn ghost lg" onClick={p.back}>عودة للدورة</button>
    </div>
  </section>
}

function AuthModal(p: { store: Store; patch: (fn: (s: Store) => Store) => void; say: (m: string) => void; close: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('student'); const [error, setError] = useState('')
  const loginAs = (u: User) => { p.patch(s => ({ ...s, currentUserId: u.id })); p.say(`أهلًا بعودتك ${u.name} 👋`); p.close() }
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    if (mode === 'register') {
      const err = validateRegistration(name, email, password)
      if (err) { setError(err); return }
      if (p.store.users.some(u => u.email.toLowerCase() === email.trim().toLowerCase())) { setError('هذا البريد مسجل بالفعل — سجّل دخولك.'); return }
      const user: User = { id: uid(), name: name.trim(), email: email.trim(), password, role, plan: 'free', avatarHue: Math.floor(Math.random() * 360) }
      p.patch(s => ({ ...s, users: [...s.users, user], currentUserId: user.id }))
      p.say(`تم إنشاء حسابك كـ${role === 'teacher' ? 'مدرس' : 'طالب'} 🎉`); p.close()
    } else {
      const u = p.store.users.find(x => x.email.toLowerCase() === email.trim().toLowerCase() && x.password === password)
      if (!u) { setError('بيانات الدخول غير صحيحة. جرّب الحسابات التجريبية بالأسفل.'); return }
      loginAs(u)
    }
  }
  const demo = (emailAddr: string) => { const u = p.store.users.find(x => x.email === emailAddr); if (u) loginAs(u) }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') p.close() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [p])
  return <div className="overlay" role="dialog" aria-modal="true" aria-label={mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب'}>
    <div className="modal">
      <button className="close" aria-label="إغلاق" onClick={p.close}>✕</button>
      <h2>{mode === 'login' ? '👋 تسجيل الدخول' : '✨ إنشاء حساب جديد'}</h2>
      <div className="tabs" role="tablist" aria-label="نوع الدخول">
        <button role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'tab active' : 'tab'} onClick={() => setMode('login')}>دخول</button>
        <button role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'tab active' : 'tab'} onClick={() => setMode('register')}>حساب جديد</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <form onSubmit={submit}>
        {mode === 'register' && <>
          <label className="field"><span>الاسم الكامل *</span><input value={name} onChange={e => setName(e.target.value)} required autoComplete="name" placeholder="مثال: أحمد محمد" /></label>
          <fieldset className="field"><legend>أنا…</legend>
            <div className="row">
              <label className="opt inline"><input type="radio" name="role" checked={role === 'student'} onChange={() => setRole('student')} /> 🎒 طالب</label>
              <label className="opt inline"><input type="radio" name="role" checked={role === 'teacher'} onChange={() => setRole('teacher')} /> 👩‍🏫 مدرس</label>
            </div></fieldset>
        </>}
        <label className="field"><span>البريد الإلكتروني *</span><input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com" dir="ltr" /></label>
        <label className="field"><span>كلمة المرور *</span><input type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="••••••" dir="ltr" /></label>
        <button className="btn primary lg full" type="submit">{mode === 'login' ? 'دخول' : 'إنشاء الحساب'}</button>
      </form>
      <div className="demo-box">
        <p><b>حسابات تجريبية جاهزة</b> (كلمة المرور: <code dir="ltr">demo123</code>)</p>
        <div className="row">
          <button className="btn lime sm" onClick={() => demo('student@learnhub.demo')}>🎒 دخول كطالب تجريبي</button>
          <button className="btn outline-dark sm" onClick={() => demo('teacher@learnhub.demo')}>👩‍🏫 دخول كمدرس تجريبي</button>
        </div>
        <p className="muted small" dir="ltr">student@learnhub.demo · teacher@learnhub.demo</p>
      </div>
    </div>
  </div>
}
