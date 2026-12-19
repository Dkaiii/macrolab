import { batchSize, reviewPlan } from '../scheduler.js'
import { escape, icon } from '../ui.js'

export function todayCard(state) {
  const { due, fresh, studied, batch } = reviewPlan(state)
  const { newPerDay, goal } = state.prefs
  return `<section class="card today">
    <div class="today-heading"><span class="today-icon">${icon('repeat')}</span><h2>Hôm nay nên ôn: ${due.length} câu</h2></div>
    ${due.length > batchSize ? `<p>Bắt đầu với ${batchSize} câu. Những câu còn lại có thể để cho lượt sau.</p>` :
      !due.length ? '<p>Hôm nay không còn câu nào đến hạn.</p>' : ''}
    ${fresh.length ? `<p>Có thêm ${fresh.length} câu mới để học hôm nay.</p>` : ''}
    ${goal ? `<div class="daily-goal"><label for="goal-progress">Mục tiêu hôm nay · ${studied} / ${goal} câu đã học</label>
      <progress id="goal-progress" max="${goal}" value="${Math.min(goal, studied)}"></progress></div>` : ''}
    <div class="today-actions row"><button class="primary" data-action="due-start" ${batch.length ? '' : 'disabled'}>Bắt đầu ${icon('next')}</button>
    <details><summary>Tùy chọn ôn tập</summary>
      <form id="review-settings">
        <label class="field">Số câu mới mỗi ngày<input name="newPerDay" type="number" required min="0" max="850" value="${newPerDay}"></label>
        <label class="field">Mục tiêu số câu mỗi ngày (0 để tắt)<input name="goal" type="number" required min="0" max="850" value="${goal}"></label>
        <button class="outline" type="submit">Lưu tùy chọn</button>
      </form>
    </details></div>
  </section>`
}

export function notebookIds(state) {
  return state.bank.questions.filter(q => state.review[q.id]?.inNotebook).map(q => q.id)
}

export function reasonField(id, text) {
  return `<label class="reason field">Mình sai vì...<textarea rows="2" data-reason="${id}" placeholder="Ví dụ: Mình nhầm GDP danh nghĩa với GDP thực.">${escape(text || '')}</textarea></label>`
}

export function notebook(state) {
  const ids = notebookIds(state)
  return `<header><h1>Sổ lỗi sai</h1></header>
    ${ids.length ? `<div class="notebook-intro"><p>Một câu rời sổ sau hai lần ôn đúng cách nhau ít nhất một ngày.</p>
    <button class="primary" data-action="notebook-start">Ôn sổ lỗi sai ${icon('next')}</button></div>
    <div class="notebook-list">${ids.map(id => {
      const q = state.bank.byId.get(id)
      return `<article class="card notebook-entry">
        <h2>Câu ${id} <span>· Chương ${q.chapter}</span></h2>
        <p class="multiline">${escape(q.question)}</p>
        ${reasonField(id, state.review[id].reason)}
        <button class="outline" data-action="notebook-one" data-value="${id}">${q.type === 'mcq' ? 'Ôn câu này' : 'Xem lại bài tính'}</button>
      </article>`
    }).join('')}</div>` : `<section class="card empty">${icon('book')}<h2>Sổ lỗi sai đang trống</h2>
      <p>Câu trả lời sai hoặc được đánh dấu ôn lại sẽ xuất hiện ở đây.</p>
      <button class="primary" data-action="practice">Luyện từng câu</button></section>`}`
}
