import { answerKeys, matches } from './data.js'

export function paperQuestions(bank, from, to) {
  return bank.questions.filter(q => q.type === 'mcq' && q.id >= from && q.id <= to)
    .sort((a, b) => a.id - b.id)
}

export function parsePaper(text, questions) {
  const input = text.trim().toUpperCase()
  const tokens = /\s/.test(input) || questions.length === 1 ? input.split(/\s+/) : [...input]
  if (tokens.length !== questions.length) return { error: 'Chuỗi cần có một đáp án cho mỗi dòng trong lưới.' }
  const picks = {}
  for (const [i, q] of questions.entries()) {
    const letters = [...tokens[i]]
    if (letters.length !== answerKeys(q.quick).length ||
      new Set(letters).size !== letters.length || !letters.every(key => q.options[key])) {
      return { error: 'Kiểm tra lại số lượng hoặc chữ cái đã nhập cho câu ' + q.id + '.' }
    }
    picks[q.id] = letters
  }
  return { picks }
}

export function comparePaper(questions, picks) {
  return questions.map(q => ({ id: q.id, matched: matches(q.quick, picks[q.id]) }))
}
