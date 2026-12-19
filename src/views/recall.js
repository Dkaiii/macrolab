import { escape } from '../ui.js'
import { rich } from '../math.js'
import { clozeParts, conceptFor } from '../recall.js'

export function recallPrompt(attempt) {
  return `<section class="solution recall-prompt" tabindex="-1" aria-labelledby="recall-heading">
    <h3 id="recall-heading">Che lời giải, nhớ lại trước</h3>
    <label class="field">Vì sao bạn chọn đáp án này?
      <textarea rows="2" data-recall placeholder="Viết một dòng hoặc thử nói thầm.">${escape(attempt.recallText || '')}</textarea>
    </label>
    <div class="solution-actions row">
      <button class="outline" data-action="recall-reveal">Bỏ qua</button>
      <button class="primary" data-action="recall-reveal">Mở lời giải</button>
    </div>
  </section>`
}

export function explanation(q, attempt, useCloze) {
  if (!useCloze) return `<p class="multiline">${rich(q.explanation)}</p>`
  return `<p class="cloze-instruction">Thử nhớ phần bị che rồi bấm từng chỗ để kiểm tra.</p>
    <p class="multiline cloze-text">${clozeParts(q.explanation).map(({text, hidden}, index) =>
      hidden && !attempt.clozeOpen?.includes(index) ?
        `<button class="cloze-gap" data-action="cloze-open" data-value="${index}" aria-label="Mở chỗ trống ${(index + 1) / 2}">···</button>` :
        hidden ? `<span data-cloze-revealed="${index}" tabindex="-1">${rich(text)}</span>` : rich(text)).join('')}</p>`
}

export function feynman(q, notes) {
  const { key, label } = conceptFor(q)
  return `<details class="feynman">
    <summary>Giải thích lại bằng lời mình</summary>
    <label class="field"><span>${escape(label)}</span>
      <textarea rows="3" data-feynman="${escape(key)}" placeholder="Thử giải thích cho một người mới học và tự nêu một ví dụ.">${escape(notes?.[key] || '')}</textarea>
    </label>
  </details>`
}
