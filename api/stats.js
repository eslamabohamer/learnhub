export default function handler(req, res) {
  res.status(200).json({
    demo: true,
    notice: 'Aggregated demo statistics only.',
    courses: 6, lessons: 24, quizQuestions: 19, demoStudents: 16365, averageRating: 4.73,
    plans: [
      { id: 'free', name: 'Free', priceEGP: 0 },
      { id: 'pro', name: 'Pro (demo upgrade, no real payment)', priceEGP: 199 },
    ],
  })
}
