import { studyDay } from './scheduler.js'

export const statusLabels = { new: 'Mới', learning: 'Đang học', mastered: 'Đã nắm' }

export function chapterStats(state, chapter, today = studyDay()) {
  const counts = { new: 0, learning: 0, mastered: 0, due: 0 }
  for (const q of state.bank.questions) {
    if (q.chapter !== chapter) continue
    const entry = state.review[q.id]
    counts[entry?.status || 'new']++
    if (entry?.due && entry.due <= today) counts.due++
  }
  return counts
}

export function activity(review, now = Date.now()) {
  const days = new Set()
  for (const entry of Object.values(review)) {
    for (const day of entry.studyDays || []) days.add(day)
    if (entry.lastStudyDay) days.add(entry.lastStudyDay)
  }
  let offset = days.has(studyDay(now)) ? 0 : -1
  let streak = 0
  while (days.has(studyDay(now, offset--))) streak++
  const date = new Date(now).getDay()
  const monday = (date + 6) % 7
  const start = -77 - monday
  return { streak, cells: Array.from({ length: 84 }, (_, i) => {
    const day = studyDay(now, start + i)
    return { day, studied: days.has(day), future: start + i > 0 }
  }) }
}
