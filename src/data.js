export function answerKeys(value) {
  return [...new Set(value.toUpperCase().split(',').map(v => v.trim()))]
}

export function matches(quick, selected) {
  const keys = answerKeys(quick)
  const picked = new Set(selected.map(v => v.toUpperCase().trim()))
  return keys.length === picked.size && keys.every(key => picked.has(key))
}

function normalize(q) {
  // The source merged the second column into the first column on this row.
  if (q.id === 512 && !q.options?.D) {
    const a = q.options?.A?.split(' C. ')
    const b = q.options?.B?.split(' D. ')
    if (a?.length === 2 && b?.length === 2) {
      return { ...q, options: { A: a[0], B: b[0], C: a[1], D: b[1] } }
    }
  }
  return q
}

export function parseBank(raw) {
  const chapters = raw.chapters
  const questions = raw.questions.map(normalize)
  const ids = new Set()
  if (!questions.length || !chapters.length || raw.total_questions !== questions.length) throw Error('Số câu chưa khớp.')
  for (const q of questions) {
    if (ids.has(q.id) || !Number.isInteger(q.id) || !chapters.some(c => c.chapter === q.chapter) ||
        ![q.question, q.quick, q.explanation].every(x => typeof x === 'string' && x.trim()) ||
        !['mcq', 'problem'].includes(q.type)) throw Error('Dữ liệu câu hỏi chưa đầy đủ.')
    if (q.type === 'mcq' && (!answerKeys(q.quick).every(key => q.options?.[key]?.trim()) ||
      !Object.values(q.options).every(v => v.trim()))) throw Error('Thiếu phương án ở câu ' + q.id)
    ids.add(q.id)
  }
  return { chapters, questions, byId: new Map(questions.map(q => [q.id, q])),
    min: Math.min(...ids), max: Math.max(...ids) }
}

export async function loadBank() {
  const response = await fetch('./data/dap_an_kinh_te_vi_mo.json')
  if (!response.ok) throw Error('Không thể tải bộ câu hỏi.')
  return parseBank(await response.json())
}
