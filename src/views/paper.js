import { answerKeys } from '../data.js'
import { paperQuestions } from '../paper.js'
import { escape, icon } from '../ui.js'

export function paperView({ bank, paper }) {
  const questions = paperQuestions(bank, paper.from, paper.to)
  const missed = paper.results.filter(row => !row.matched)
  return `<header><h1>Đối chiếu bài giấy</h1></header>
  <section class="card paper-panel">
    <form id="paper-range">
      <div class="range">
        <label class="field">Từ câu<input name="from" type="number" required min="${bank.min}" max="${bank.max}" value="${paper.from}"></label>
        <label class="field">Đến câu<input name="to" type="number" required min="${bank.min}" max="${bank.max}" value="${paper.to}"></label>
      </div>
      <button class="outline" type="submit">Áp dụng khoảng câu</button>
      <p id="range-message" role="status"></p>
    </form>
    <p>Chỉ hiện câu trắc nghiệm có trong khoảng đã chọn.</p>
  </section>
  ${questions.length ? `<section class="card paper-panel">
    <form id="paper-paste">
      <label class="field">Dán đáp án<textarea rows="2" name="sequence" placeholder="ABCD hoặc A B BC D">${escape(paper.sequence || '')}</textarea></label>
      <p>Nhập theo thứ tự trong lưới. Với câu nhiều đáp án, dùng khoảng trắng giữa các câu, ví dụ <b>A B BC D</b>.</p>
      <button class="outline" type="submit">Điền vào lưới</button>
      <p role="status" id="paste-message"></p>
    </form>
    <div class="paper-grid">${questions.map(q => `<div class="paper-row" role="group" tabindex="-1" aria-labelledby="paper-id-${q.id}" data-paper-id="${q.id}">
      <span id="paper-id-${q.id}">Câu ${q.id}${answerKeys(q.quick).length > 1 ? ' · chọn ' + answerKeys(q.quick).length : ''}</span>
      <div class="paper-options">${Object.keys(q.options).map(key =>
        `<button class="outline" data-action="paper-pick" data-value="${key}" aria-pressed="${!!paper.picks[q.id]?.includes(key)}">${key}</button>`).join('')}</div>
    </div>`).join('')}</div>
    <button class="primary" data-action="paper-check">Đối chiếu ${icon('check')}</button>
    <p id="paper-message" role="status"></p>
  </section>` : '<section class="card empty"><p>Khoảng này không có câu trắc nghiệm. Hãy chọn khoảng khác.</p></section>'}
  ${paper.results.length ? `<section class="card paper-panel" id="paper-results" tabindex="-1">
    <h2>Kết quả đối chiếu</h2>
    <div class="paper-results">${paper.results.map(({id,matched}) => `<span class="${matched ? 'matched' : 'missed'}">
      <b>Câu ${id}</b>${matched ? 'Khớp' : 'Chưa khớp'}</span>`).join('')}</div>
    <h3>Các câu cần xem lại</h3>
    ${missed.length ? `<p>${missed.map(row => row.id).join(', ')}</p>
      <button class="primary" data-action="paper-study">Học các câu này ngay ${icon('next')}</button>` :
      '<p>Chưa có câu nào cần xem lại trong lượt đối chiếu này.</p>'}
  </section>` : ''}`
}
