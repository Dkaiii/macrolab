import { icon, header, escape } from '../ui.js'
import { answerKeys, matches } from '../data.js'
import { current } from '../state.js'
import { rich } from '../math.js'
import { reasonField } from './review.js'
import { explanation, feynman, recallPrompt } from './recall.js'
import { relatedQuestions } from '../discovery.js'
import { pomodoro } from '../focus.js'

function annotationPanel(q, state) {
  const annotations = (state.annotations || {})[q.id] || {}
  const flagged = state.flags?.includes(q.id)
  return `<details class="personal-notes">
    <summary>Ghi chú & mẹo nhớ</summary>
    <label class="field">Ghi chú cá nhân<textarea rows="2" data-annotation="note">${escape(annotations.note || '')}</textarea></label>
    <label class="field">Mẹo nhớ<textarea rows="2" data-annotation="mnemonic">${escape(annotations.mnemonic || '')}</textarea></label>
    <button class="outline" data-action="flag" aria-pressed="${!!flagged}">${flagged ? 'Bỏ đánh dấu nghi sai đáp án' : 'Đánh dấu nghi sai đáp án'}</button>
  </details>`
}

function choices(q, attempt, instant) {
  const { selected, order, revealed } = attempt
  const keys = answerKeys(q.quick)
  const multi = keys.length > 1
  const cards = order.map(key => {
    const picked = selected.includes(key)
    const correct = keys.includes(key)
    const style = revealed ? (correct ? 'good' : picked ? 'bad' : '') : picked ? 'picked' : ''
    const label = revealed && correct ? (picked ? 'Đã chọn đúng' : 'Đáp án đúng') :
      revealed && picked ? 'Bạn đã chọn' : ''
    return `<button data-action="select" data-value="${key}" class="answer ${style}" aria-pressed="${picked}" ${revealed || attempt.pendingRecall ? 'disabled' : ''}>
      <span class="letter">${escape(key)}</span><span class="multiline">${rich(q.options[key])}</span>
      ${label ? `<span class="visually-hidden">${label}</span>` : ''}
      ${style ? icon(style === 'bad' ? 'info' : 'check') : ''}
    </button>`
  }).join('')
  return `${multi ? `<p class="hint">${icon('info')} Câu này có ${keys.length} đáp án đúng.</p>` : ''}
    <div class="answers">${cards}</div>
    ${revealed || attempt.pendingRecall || instant ? '' : `<button class="primary verify" data-action="check" ${selected.length !== keys.length ? 'disabled' : ''}>Kiểm tra ${icon('check')}</button>`}`
}

function solution(q, attempt, state, next) {
  if (!attempt.revealed) return ''
  const entry = state.review[q.id]
  const isMcq = q.type === 'mcq'
  const correct = isMcq && matches(q.quick, attempt.selected)
  const needsReview = !!entry?.needsReview
  const cloze = attempt.cloze ?? (isMcq && state.prefs.cloze)
  const related = relatedQuestions(state.bank,q)
  const feedback = correct ? 'Bạn chọn đúng rồi!' : 'Chưa đúng. Cùng xem lại cách giải nhé.'
  return `<section class="solution" aria-live="polite">
    ${isMcq ? `<div class="feedback">${icon(correct ? 'sure' : 'bulb')}<strong>${feedback}</strong></div>` : ''}
    ${isMcq && !correct ? '<p>Bạn đã chọn ' + escape(attempt.selected.join(', ')) + '.</p>' : ''}
    ${isMcq ? '<p>Đáp án đúng là <b>' + escape(answerKeys(q.quick).join(', ')) + '</b>.</p>' : ''}
    ${attempt.recallText ? `<p class="recall-comparison multiline"><b>Bạn đã nghĩ:</b> ${escape(attempt.recallText)}</p>` : ''}
    <div class="explanation-heading"><h3>${isMcq ? 'Lời giải chi tiết' : 'Lời giải từng bước'}</h3>
      <div class="row">${'speechSynthesis' in globalThis ? '<button class="outline" data-action="speak" data-value="solution">Đọc lời giải</button>' : ''}
      <button class="outline" data-action="cloze-toggle" aria-pressed="${!!cloze}">Điền khuyết</button></div></div>
    ${explanation(q, attempt, cloze)}
    ${feynman(q, state.concepts)}
    ${related.length ? `<details class="related"><summary>Câu liên quan</summary><ul>${related.map(item =>
      `<li><button class="outline" data-action="open-question" data-value="${item.id}">Câu ${item.id} · ${escape(item.question)}</button></li>`).join('')}</ul></details>` : ''}
    ${entry && (entry.inNotebook || state.session.mode === 'notebook') ? reasonField(q.id, entry.reason) : ''}
    ${isMcq ? '' : problemRatings(attempt)}
    <div class="solution-actions row">
      ${isMcq ? `<button class="outline" data-action="review" aria-pressed="${needsReview}"
        ${needsReview ? 'disabled aria-label="Đã đánh dấu ôn lại" title="Đã đánh dấu ôn lại"' : ''}>
        ${icon(needsReview ? 'check' : 'repeat')} Chưa rõ, ôn lại
      </button>` : ''}
      ${next}
    </div>
  </section>`
}

function problemRatings(attempt) {
  const ratings = [['solved','Làm được'], ['partial','Làm được một phần'], ['unsolved','Chưa làm được']]
  return `<div class="problem-ratings"><p>Bạn tự giải được đến đâu?</p><div class="row">
    ${ratings.map(([key, text]) => `<button class="outline" data-action="problem-rating" data-value="${key}"
      aria-pressed="${attempt.problemRating === key}" ${attempt.problemRating ? 'disabled' : ''}>${text}</button>`).join('')}
  </div></div>`
}

function problemWork(q, attempt, draft) {
  const quick = attempt.quickShown || attempt.revealed
  return `${attempt.order.map(key => `<p class="subquestion multiline"><b>${escape(key)}.</b> ${rich(q.options[key])}</p>`).join('')}
    <label class="field scratchpad">Ô nháp <textarea rows="4" data-scratch="${q.id}" placeholder="Viết phép tính hoặc các bước làm. Ô nháp tự lưu.">${escape(draft || '')}</textarea></label>
    ${!quick ? '<button data-action="problem-quick" class="primary verify">Xem đáp án nhanh</button>' : `
      <section class="quick-answer" tabindex="-1"><h3>Đáp án nhanh</h3><p class="multiline">${rich(q.quick)}</p></section>
      ${attempt.revealed ? '' : '<button data-action="check" class="outline verify">Xem lời giải từng bước</button>'}`}
    <button class="outline calculator-launch" data-action="calculator" aria-label="Máy tính bỏ túi">${icon('calculator')} Máy tính</button>`
}

export function practice(state) {
  const { q, attempt } = current(state)
  const { index, ids, mode } = state.session
  const star = state.stars.includes(q.id)
  const last = index === ids.length - 1
  const next = `<button class="primary" data-action="next" aria-keyshortcuts="Enter ArrowRight" title="${last ? 'Kết thúc' : 'Câu tiếp'} (Enter)">${last ? 'Kết thúc' : 'Câu tiếp'} ${icon('next')}</button>`
  const titles = { due: 'Ôn hôm nay', notebook: 'Ôn Sổ lỗi sai', paper: 'Xem lại bài giấy', problems: 'Bài tính' }
  const isMcq = q.type === 'mcq'
  return header(titles[mode] || 'Luyện từng câu', !mode) + `
    <div class="row practice-tools">
      <button class="outline" data-action="focus-mode" aria-pressed="${!!state.focusMode}">${state.focusMode ? 'Thoát tập trung' : 'Tập trung'}</button>
      <button class="outline" data-action="pomodoro" title="${pomodoro()}">Nhắc giờ nghỉ</button>
      ${'speechSynthesis' in globalThis ? '<button class="outline" data-action="speak" data-value="question">Đọc đề</button>' : ''}
    </div>
    <article class="card practice">
      <div class="hero"><span>Chương ${q.chapter}</span><h2>${escape(q.chapter_title)}</h2></div>
      <div class="body">
        <div class="meta row">
          <strong>Câu ${q.id}</strong><span class="badge">${isMcq ? 'Trắc nghiệm' : 'Bài tính'}</span>
          ${attempt.revealed ? `<div class="question-nav">
            ${index ? `<button class="square" data-action="prev" aria-label="Câu trước" title="Câu trước">${icon('prev')}</button>` : ''}
            <button class="square" data-action="jump" aria-label="Đi đến câu" title="${index + 1} trong ${ids.length}">${icon('grid')}</button>
          </div>` : ''}
          <button class="square star" aria-label="${star ? 'Bỏ gắn sao' : 'Gắn sao'}" title="Gắn sao (S)" aria-pressed="${star}" data-action="star">${icon('star')}</button>
        </div>
        <h3 class="question multiline" tabindex="-1">${rich(q.question)}</h3>
        ${q.note ? `<details class="note" ${attempt.noteOpen ? 'open' : ''}><summary>⚠ Đề có điểm cần lưu ý</summary><p class="multiline">${rich(q.note)}</p></details>` : ''}
        ${isMcq ? choices(q, attempt, state.prefs.instant) : problemWork(q, attempt, state.scratch[q.id])}
        ${attempt.pendingRecall ? recallPrompt(attempt) : ''}
        ${solution(q, attempt, state, next)}
        ${!attempt.revealed && state.review[q.id]?.inNotebook ? reasonField(q.id, state.review[q.id].reason) : ''}
        ${annotationPanel(q,state)}
      </div>
      ${attempt.revealed ? '' : `<footer>
        <button class="outline" data-action="prev" ${!index ? 'disabled' : ''}>${icon('prev')} Câu trước</button>
        <button data-action="jump" class="position" title="Chọn câu trong lượt luyện">${icon('grid')} ${index + 1} trong ${ids.length}</button>
        ${next}
      </footer>`}
    </article>`
}
