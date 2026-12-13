export default function handler(req, res) {
  res.status(200).json({ ok: true, service: 'learnhub-api', demo: true, time: new Date().toISOString() })
}
