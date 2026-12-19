import { studyDay } from './scheduler.js'

export function normalize(text) {
  return text.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
}

export function searchBank(state, filters) {
  const tokens = normalize(filters.query.trim()).split(/\s+/).filter(Boolean)
  return state.bank.questions.filter(q => {
    if (filters.chapter && q.chapter !== Number(filters.chapter)) return false
    if (filters.type && q.type !== filters.type) return false
    const entry = state.review[q.id]
    switch (filters.status) {
      case 'star': if (!state.stars.includes(q.id)) return false; break
      case 'note': if (!state.annotations[q.id]?.note?.trim()) return false; break
      case 'due': if (!entry?.due || entry.due > studyDay()) return false; break
      default: if (filters.status && (entry?.status || 'new') !== filters.status) return false
    }
    const source = normalize([q.id, q.question, ...Object.values(q.options || {}), q.explanation].join(' '))
    return tokens.every(token => source.includes(token))
  })
}

const common = new Set('trong theo cau kinh nhung bao sau tren tong neu cua voi khi cho thi hoi nao nay dong dang san quy dieu'.split(' '))
function keywords(text) {
  return new Set(normalize(text).match(/\b[a-z]{3,}\b/g)?.filter(word => !common.has(word)) || [])
}

export function relatedQuestions(bank, question) {
  const terms = keywords(question.question + ' ' + question.explanation.slice(0, 200))
  return bank.questions.filter(q => q.chapter === question.chapter && q.id !== question.id)
    .map(q => ({ q, hits: [...keywords(q.question)].filter(term => terms.has(term)).length }))
    .filter(item => item.hits >= 2)
    .sort((a, b) => b.hits - a.hits || Math.abs(a.q.id - question.id) - Math.abs(b.q.id - question.id))
    .slice(0, 3).map(item => item.q)
}
