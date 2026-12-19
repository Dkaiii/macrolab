import { storage } from './storage.js'
import { matches } from './data.js'
import { studyDay, updateReview } from './scheduler.js'

export function shuffled(list) {
  const copy = list.slice()
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function filterQuestions(bank, config) {
  return bank.questions.filter(q => config.chapters.includes(q.chapter) &&
    (config.type === 'all' || q.type === config.type) && q.id >= config.from && q.id <= config.to)
}

export function chapterConfig(bank, chapter) {
  return { chapters: [chapter], from: bank.min, to: bank.max, type: 'mcq',
    randomQuestions: false, randomOptions: false }
}

export function createSession(bank, config) {
  const ids = filterQuestions(bank, config).map(q => q.id)
  return { config, ids: config.randomQuestions ? shuffled(ids) : ids, index: 0, attempts: {} }
}

export function recordAnswer(state, q, attempt, markForReview = false) {
  const mcq = q.type === 'mcq'
  if (!mcq && !markForReview) return
  const needsReview = markForReview || !matches(q.quick, attempt.selected)
  state.review[q.id] = updateReview(state.review[q.id], markForReview ? 'retry' : needsReview ? 'wrong' : 'correct')
  storage.write('review', state.review)
}

export function createReviewSession(bank, ids, mode, picks = {}) {
  const config = { ...chapterConfig(bank, bank.byId.get(ids[0]).chapter), type: 'all',
    chapters: [...new Set(ids.map(id => bank.byId.get(id).chapter))] }
  const attempts = {}
  if (mode === 'paper') for (const id of ids) {
    attempts[id] = { order: Object.keys(bank.byId.get(id).options), selected: picks[id], revealed: true }
  }
  return { config, ids, mode, index: 0, attempts }
}

export function loadState(bank) {
  const session = storage.read('session', null)
  const valid = session?.ids?.length && session.ids[session.index] && session.ids.every(id => bank.byId.has(id))
  const state = {
    bank, session: valid ? session : createSession(bank, chapterConfig(bank, bank.chapters[0].chapter)),
    prefs: { theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
      instant: true, recall: false, cloze: false, newPerDay: 5, goal: 0, ...storage.read('prefs', {}) },
    stars: storage.read('stars', []).filter(id => bank.byId.has(id)),
    review: storage.read('review', {}),
    scratch: storage.read('scratch', {}),
    concepts: storage.read('concepts', {}),
    annotations: storage.read('annotations', {}),
    flags: storage.read('flags', []).filter(id => bank.byId.has(id)),
    search: { query: '', chapter: '', type: '', status: '' },
    searchLimit: 32,
    paper: storage.read('paper', { from: bank.min, to: Math.min(bank.min + 39, bank.max), picks: {}, results: [] }),
    page: 'practice'
  }
  // Upgrade only answers already revealed in the previous version of this session.
  for (const [id, attempt] of Object.entries(state.session.attempts)) {
    if (!('confidence' in attempt)) continue
    if (attempt.revealed && !state.review[id]) recordAnswer(state, bank.byId.get(Number(id)), attempt,
      attempt.reflection === 'again' || attempt.confidence === 'guess')
    delete attempt.confidence
    delete attempt.reflection
  }
  for (const entry of Object.values(state.review)) {
    if (entry.due) continue
    entry.due = studyDay()
    entry.inNotebook = !!entry.needsReview
    entry.step = entry.needsReview ? -1 : 0
  }
  storage.write('review', state.review)
  return state
}

export function current(state) {
  const { ids, index, attempts, config } = state.session
  const q = state.bank.byId.get(ids[index])
  if (!attempts[q.id]) {
    const keys = Object.keys(q.options || {})
    attempts[q.id] = { order: config.randomOptions && q.type === 'mcq' ? shuffled(keys) : keys,
      selected: [], revealed: false }
  }
  return { q, attempt: attempts[q.id] }
}
