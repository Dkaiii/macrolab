import { header, icon, escape } from '../ui.js'
import { todayCard } from './review.js'
import { statusBar } from './journey.js'
import { chapterStats } from '../journey.js'

export function home(state) {
  const { bank, session } = state
  const hour = new Date().getHours()
  const period = hour < 11 ? 'sáng' : hour < 14 ? 'trưa' : hour < 18 ? 'chiều' : 'tối'
  return header('Chào buổi ' + period + '!', false) + `
    ${todayCard(state)}
    <section class="hero card"><span>MacroLab</span><h2>Kinh tế vĩ mô</h2>
      <button class="primary" data-action="practice">Tiếp tục câu ${session.ids[session.index]} ${icon('next')}</button></section>
    <div class="row learning-shortcuts">
      <button class="outline" data-action="flashcards">${icon('cards')} Thẻ ghi nhớ</button>
      <button class="outline" data-action="problems">${icon('calculator')} Bài tính</button>
      <button class="outline" data-action="journey">Hành trình học</button>
      <button class="outline" data-action="search">${icon('search')} Tìm câu hỏi</button>
      <button class="outline" data-action="flags">Cần xem lại đáp án</button>
      <button class="outline" data-action="about">Giới thiệu và dữ liệu</button>
      <button class="mobile outline" data-action="stars">${icon('star')} Đã gắn sao</button>
    </div>
    <h2 class="section-title">Chọn chương để luyện</h2>
    <div class="collection">${bank.chapters.map(({chapter, title}) => `
      <button class="card" data-action="chapter" data-value="${chapter}">
        <strong>Chương ${chapter}</strong>${escape(title)}
        ${statusBar(chapterStats(state, chapter))}
        <small>${bank.questions.filter(q => q.chapter === chapter && q.type === 'mcq').length} câu trắc nghiệm ${icon('next')}</small>
      </button>`).join('')}</div>`
}

export function starred({ stars, bank }) {
  return header('Đã gắn sao') + (stars.length ? stars.map(id => `
    <button class="star-item card" data-action="starred" data-value="${id}"><strong>${icon('star')} Câu ${id}</strong>${escape(bank.byId.get(id).question)}</button>`).join('') :
    `<section class="card empty">${icon('star')}<h2>Chưa có câu nào được gắn sao</h2><p>Bấm ngôi sao trên câu hỏi để tìm lại ở đây.</p><button data-action="practice" class="primary">Luyện từng câu</button></section>`)
}
