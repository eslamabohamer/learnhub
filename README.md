# LearnHub — Interactive Learning Platform 🎓

A full-featured learning platform demo built with **React + TypeScript + Vite** and **Node.js serverless APIs** on Vercel. Students discover courses, track progress lesson by lesson, take quizzes with instant results, and earn printable certificates. Teachers create courses and lessons, attach learning files, and follow their students from an analytics dashboard.

> **Live demo:** https://learnhub-nu-six.vercel.app
>
> ⚠️ **Demo data notice:** every person, course, student count, and review in this project is fictional and clearly labelled as demo data. The subscription upgrade is a **fake/demo upgrade** — there is no real payment, no card form, and no money moves. User data created in the demo is stored only in your browser (`localStorage`).

## The problem

Course platforms often split learning across disconnected tools: videos in one place, quizzes in another, certificates by email, and no visible sense of momentum. LearnHub brings the whole loop — discover → enroll → learn → quiz → certify → keep the streak — into one fast, playful, accessible Arabic RTL interface, with a teacher side that can publish and measure without leaving the app.

## Features

### Core
- **Accounts & roles** — register as a student 🎒 or a teacher 👩‍🏫, sign in/out, validated forms, ready-made demo accounts (below).
- **Course catalog** — 6 seeded demo courses (programming, data, design, languages), each with 4 lessons, learning outcomes, tags, ratings, and a quiz.
- **Teacher course creation** — title, description, category, level, demo price, first lesson, and file attachments.
- **Lesson creation & file upload** — teachers add lessons to their own courses and attach learning files (PDF, slides, code…); file name, size, and type are stored and shown to students in the demo.
- **Enrollment & progress tracking** — enroll in a course, mark lessons complete, and watch per-course completion percentages everywhere (cards, course page, dashboard, "continue learning" banner).
- **Quizzes with instant results** — multiple-choice questions, immediate score, per-question correct/wrong highlighting, pass mark 70%, unlimited retries, attempt history.
- **Certificates** — unlocked only after completing all lessons **and** passing the quiz; generated certificate with learner name, course, score, date, verification code, and print / save-as-PDF stylesheet.
- **Teacher dashboard** — my courses, student list, enrollments, average completion, average rating, demo student totals.
- **Demo subscriptions** — Free vs Pro plans; paid courses are gated behind Pro, and upgrading is an explicitly fake, clearly-labelled demo action (no real payment).
- **Persistence** — registrations, enrollments, progress, quiz attempts, favorites, reviews, certificates, activity days, and plan all survive reloads via `localStorage`.
- **Serverless API** — `GET /api/health`, `GET /api/courses?category=&level=&q=`, `GET /api/stats` (demo data, labelled as such).

### Extra features (added after comparing Udemy, Coursera, Teachable & Skillshare)
1. **Discovery: search + filters + sorting** — full-text search over titles/skills/instructors, category and level filters, sort by popularity, rating, students, or price.
2. **Ratings & reviews** — enrolled students publish star reviews that appear instantly on the course page.
3. **Gamification** — XP points (lessons, quizzes, certificates, reviews), a daily learning **streak** 🔥, and unlockable achievement **badges**.
4. **Favorites** — heart any course and find it again in your dashboard.
5. **Instructor profile pages** — bio, average rating, course list, and demo student totals per teacher.
6. **"Recommended next" learning path** — dashboard suggestions that continue the categories you already study.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| 🎒 Student | `student@learnhub.demo` | `demo123` |
| 👩‍🏫 Teacher | `teacher@learnhub.demo` | `demo123` |

One-click demo sign-in buttons are also available in the login dialog.

## Tech stack

- **Frontend:** React 19, TypeScript, Vite 6 — custom RTL Arabic UI ("cosmic classroom": deep-ink hero, lime/violet/coral accents, chunky shadows, orbiting cards), fully responsive.
- **Backend:** Node.js serverless functions in `api/` (Vercel Functions).
- **State:** typed store persisted to `localStorage`; pure business logic isolated in `src/lib/logic.ts`.
- **Accessibility & SEO:** skip link, labelled forms, ARIA progress bars/dialog/tabs, visible focus, WCAG-AA-oriented contrast, `prefers-reduced-motion` support, meta description + Open Graph tags, semantic landmarks.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
```

## Tests

```bash
npm test           # Vitest unit tests (roles, progress, quiz grading, certificate gating,
                   # teacher stats, filtering, XP/streak/badges, validation, subscriptions)
npm run build      # TypeScript + production build
npm run verify     # static checks: SEO, accessibility hooks, feature wiring, API handlers, dist
```

## Project structure

```
api/               Node.js serverless endpoints (health, courses, stats)
src/App.tsx        Views: home, course, dashboards, pricing, instructor, certificate, auth
src/lib/types.ts   Domain types
src/lib/seed.ts    Fictional demo catalog & accounts (labelled)
src/lib/logic.ts   Pure logic: progress, grading, XP, streaks, filtering, teacher stats
src/lib/logic.test.ts  Vitest suite
scripts/verify.mjs Static verification script
```

## Roadmap

- Real backend (database + auth + object storage for uploaded files) replacing `localStorage`
- Video lessons with resume playback and captions
- Discussion threads per lesson and teacher Q&A
- Real payments (e.g. Stripe) behind the existing plan model
- Email notifications for streaks, new lessons, and certificates
- Course completion analytics charts for teachers

## Author

Built as a portfolio project by **eslamabohamer** (Full-Stack: React / TypeScript / Node.js).
