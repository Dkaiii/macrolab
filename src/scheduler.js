export const intervals = [1, 3, 7, 14, 30]
export const batchSize = 12
const dayMs = 86_400_000

export function studyDay(time = Date.now(), offset = 0) {
  const date = new Date(time)
  date.setDate(date.getDate() + offset)
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-')
}

export function updateReview(entry = {}, outcome, now = Date.now()) {
  const today = studyDay(now)
  const next = { ...entry }
  if (outcome !== 'paper-miss') {
    next.firstStudyDay ||= today
    next.lastStudyDay = today
    next.studyDays = [...new Set([...(next.studyDays || []), entry.lastStudyDay, today].filter(Boolean))]
      .filter(day => day >= studyDay(now, -370))
  }
  if (['wrong','paper-miss','unsolved'].includes(outcome)) next.mistakes = (next.mistakes || 0) + 1
  if (outcome === 'flash-fuzzy' || outcome === 'flash-forgot') {
    const step = outcome === 'flash-forgot' ? -1 : Math.max(-1, (next.step ?? 0) - 1)
    return { ...next, status: next.status || 'learning', step, due: studyDay(now, 1) }
  }
  if (outcome !== 'correct' && outcome !== 'flash-remember') {
    const step = outcome === 'partial' ? Math.max(-1, (next.step ?? 0) - 1) : -1
    return { ...next, status: 'learning', reflection: 'again', needsReview: true,
      inNotebook: true, firstReviewCorrectAt: null, step, due: studyDay(now, 1) }
  }

  if (next.inNotebook && outcome === 'correct') {
    if (next.firstReviewCorrectAt == null) next.firstReviewCorrectAt = now
    else if (now - next.firstReviewCorrectAt >= dayMs) next.inNotebook = false
  }
  // Repeating a question ahead of schedule does not lengthen its interval.
  if (!next.due || next.due <= today || next.step < 0 || outcome === 'flash-remember') {
    const step = next.step ?? -1
    // Multiple self-ratings on the same day must not repeatedly stretch an interval.
    const advance = outcome !== 'flash-remember' || next.lastFlashDay !== today
    next.step = Math.min(Math.max(0, step + Number(advance)), intervals.length - 1)
    if (outcome === 'flash-remember') next.lastFlashDay = today
    next.due = studyDay(now, intervals[next.step])
  }
  if (outcome === 'flash-remember') return { ...next, status: next.status || 'learning' }
  const status = entry.status && entry.status !== 'new' ? 'mastered' : 'learning'
  return { ...next, status, reflection: 'understood', needsReview: false }
}

export function reviewPlan(state, today = studyDay()) {
  const mcq = state.bank.questions.filter(q => q.type === 'mcq')
  const due = state.bank.questions.filter(q => state.review[q.id]?.due && state.review[q.id].due <= today)
    .sort((a, b) => state.review[a.id].due.localeCompare(state.review[b.id].due))
  const entries = Object.values(state.review)
  const introduced = entries.filter(entry => entry.firstStudyDay === today).length
  const studied = entries.filter(entry => entry.lastStudyDay === today).length
  const fresh = mcq.filter(q => !state.review[q.id]).slice(0, Math.max(0, state.prefs.newPerDay - introduced))
  return { due, fresh, studied, batch: [...due, ...fresh].slice(0, batchSize) }
}
