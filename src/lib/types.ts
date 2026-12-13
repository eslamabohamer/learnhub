export type Role = 'student' | 'teacher'
export type Plan = 'free' | 'pro'
export interface User { id: string; name: string; email: string; password: string; role: Role; plan: Plan; avatarHue: number }
export interface Lesson { id: string; title: string; duration: string; body: string; attachments: Attachment[] }
export interface Attachment { name: string; size: number; type: string; addedAt: string }
export interface Question { id: string; text: string; options: string[]; answer: number }
export interface Course {
  id: string; title: string; subtitle: string; category: string; level: 'مبتدئ'|'متوسط'|'متقدم'
  instructorId: string; instructorName: string; rating: number; students: number; hours: number
  price: number; hue: number; emoji: string; tags: string[]; lessons: Lesson[]; quiz: Question[]
  outcomes: string[]; demo?: boolean
}
export interface Review { id: string; courseId: string; author: string; rating: number; text: string; date: string }
export interface QuizAttempt { courseId: string; score: number; total: number; percent: number; passed: boolean; date: string }
export interface Store {
  users: User[]; currentUserId: string | null; courses: Course[]
  enrollments: Record<string, string[]> // userId -> courseIds
  progress: Record<string, string[]> // userId:courseId -> lessonIds
  attempts: Record<string, QuizAttempt[]> // userId
  favorites: Record<string, string[]>
  reviews: Review[]
  activityDays: Record<string, string[]> // userId -> ISO dates
  certificates: Record<string, string[]> // userId -> courseIds issued
}
