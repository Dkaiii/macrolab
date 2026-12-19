import { answerKeys } from '../data.js'
import { rich } from '../math.js'
import { shortExplanation } from '../recall.js'
import { escape, icon } from '../ui.js'
import { notebookIds } from './review.js'

export function flashIds(state) {
  return [...new Set([...state.stars, ...notebookIds(state)])].sort((a, b) =>
    (state.review[a]?.due || '').localeCompare(state.review[b]?.due || '') || a - b)
}

export function flashcards(state) {
  const deck = state.flash
  const q = state.bank.byId.get(deck?.ids[deck.index])
  const title = '<header><h1>Thẻ ghi nhớ</h1></header>'
  if (!q) {
    const hasCards = flashIds(state).length > 0
    return title + `<section class="card empty">${icon('cards')}<h2>${hasCards ? 'Đã xem hết lượt thẻ' : 'Chưa có thẻ ghi nhớ'}</h2>
      <p>${hasCards ? 'Bạn có thể mở một lượt thẻ mới khi muốn ôn tiếp.' : 'Thẻ sẽ xuất hiện khi bạn gắn sao một câu hoặc khi câu đó vào Sổ lỗi sai.'}</p>
      <button class="primary" data-action="${hasCards ? 'flash-start' : 'practice'}">${hasCards ? 'Ôn lại bộ thẻ' : 'Luyện từng câu'}</button></section>`
  }
  const back = q.type === 'mcq' ?
    answerKeys(q.quick).map(key => `${escape(key)}. ${rich(q.options[key])}`).join('<br>') : rich(q.quick)
  return title + `<section class="flash-area">
    <button class="card flash-card" data-action="flash-flip" aria-keyshortcuts="Space">
      <span class="flash-label">${deck.back ? 'Mặt sau' : 'Mặt trước'} · Câu ${q.id}</span>
      ${deck.back ? `<span class="flash-main multiline">${back}</span>
      <span class="multiline">${rich(shortExplanation(q.explanation))}</span>` :
      `<span class="flash-main multiline">${rich(q.question)}</span>
      ${q.options ? `<span class="flash-options">${Object.entries(q.options).map(([key, text]) =>
        `<span class="multiline">${escape(key)}. ${rich(text)}</span>`).join('')}</span>` : ''}`}
      <span class="flash-flip-hint">${icon('repeat')} Lật thẻ <kbd>Space</kbd></span>
    </button>
    ${deck.back && !deck.rated.includes(q.id) ? `<div class="flash-ratings" aria-label="Mức độ ghi nhớ" role="group">
      <button class="outline" data-action="flash-rate" data-value="forgot">Quên</button>
      <button class="outline" data-action="flash-rate" data-value="fuzzy">Mơ hồ</button>
      <button class="primary" data-action="flash-rate" data-value="remember">Nhớ</button>
    </div>` : ''}
    <div class="flash-nav row">
      <button class="outline" data-action="flash-prev" ${deck.index ? '' : 'disabled'}>${icon('prev')} Thẻ trước</button>
      <span>${deck.index + 1} / ${deck.ids.length} thẻ</span>
      <button class="outline" data-action="flash-next">Thẻ tiếp ${icon('next')}</button>
    </div>
  </section>`
}
