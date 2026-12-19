import { escape, icon, openModal } from '../ui.js'
import { searchBank } from '../discovery.js'
import { statusLabels } from '../journey.js'
import { rich } from '../math.js'

export function searchResults(state) {
  const results = searchBank(state, state.search)
  return `<p role="status">${results.length ? `${results.length} câu phù hợp` : 'Chưa tìm thấy câu phù hợp.'}</p>
    <div class="search-list">${results.slice(0, state.searchLimit).map(q => `<button class="star-item card" data-action="open-question" data-value="${q.id}">
      <strong>Câu ${q.id} · Chương ${q.chapter} · ${statusLabels[state.review[q.id]?.status || 'new']}</strong>
      ${escape(q.question)}</button>`).join('')}</div>
    ${results.length > state.searchLimit ? '<button class="outline" data-action="search-more">Xem thêm</button>' : ''}`
}

export function searchView(state) {
  const opt = (name, value, label) => `<option value="${value}" ${state.search[name] === String(value) ? 'selected' : ''}>${escape(label)}</option>`
  return `<header><h1>Tìm câu hỏi</h1></header>
  <form id="search-form" class="card tool-panel">
    <label class="field">Từ khóa<input name="query" type="search" placeholder="Ví dụ: chỉ số giá, số nhân" value="${escape(state.search.query)}"></label>
    <div class="search-filters">
      <label class="field">Chương<select name="chapter">${opt('chapter','','Mọi chương')}${state.bank.chapters.map(c => opt('chapter',c.chapter,c.title)).join('')}</select></label>
      <label class="field">Loại câu<select name="type">${opt('type','','Mọi loại')}${opt('type','mcq','Trắc nghiệm')}${opt('type','problem','Bài tính')}</select></label>
      <label class="field">Trạng thái<select name="status">${opt('status','','Mọi trạng thái')}
        ${Object.entries({...statusLabels, star:'Đã gắn sao', note:'Có ghi chú', due:'Cần ôn hôm nay'}).map(([k,v]) => opt('status',k,v)).join('')}</select></label>
    </div>
    <button class="primary" type="submit">${icon('search')} Tìm câu</button>
  </form><div id="search-results">${searchResults(state)}</div>`
}

export function flagsView(state) {
  const questions = state.bank.questions.filter(q => state.flags.includes(q.id))
  return `<header><h1>Cần xem lại đáp án</h1></header><section class="card tool-panel">
    ${questions.length ? `<button class="primary" data-action="flags-export">Xuất danh sách</button>
      <div class="flag-list">${questions.map(q => `<div><button class="outline" data-action="open-question" data-value="${q.id}">Câu ${q.id}</button>
      <p>${escape(q.question)}</p></div>`).join('')}</div>` : '<p>Chưa có câu nào được đánh dấu để đối chiếu với giảng viên.</p>'}
  </section>`
}

export function about(state) {
  return `<header><h1>Giới thiệu và dữ liệu</h1></header>
    <section class="card tool-panel"><h2>MacroLab</h2>
      <p>Tiến độ, ghi chú và tùy chỉnh chỉ nằm trong trình duyệt của bạn. MacroLab không yêu cầu đăng nhập. Bạn có thể xuất tệp JSON để chuyển sang thiết bị khác.</p>
      <p>Sau khi tải đủ dữ liệu lần đầu, bạn có thể tiếp tục học ngoại tuyến. Dùng mục cài đặt ứng dụng trong trình duyệt nếu thiết bị hỗ trợ.</p>
      <div class="row data-actions">
        <button class="primary" data-action="backup-export">Xuất tiến độ</button>
        <label class="file-action">Nhập tiến độ <input type="file" id="backup-file" accept=".json,application/json"></label>
        <button class="outline" data-action="reset-request">Đặt lại</button>
      </div><p role="status" id="backup-status">${escape(state.backupMessage || '')}</p>
    </section>
    <section class="card tool-panel"><h2>Chữ và bố cục</h2>
      <label class="field">Cỡ chữ<select id="text-size">${[['normal','Vừa'],['large','Lớn'],['extra','Rất lớn']].map(([key,name]) =>
        `<option value="${key}" ${state.prefs.textSize === key ? 'selected' : ''}>${name}</option>`).join('')}</select></label>
    </section>`
}

let sheets
export async function formulas(chapters, selected) {
  openModal('Công thức & khái niệm', `<label class="field">Chương<select id="formula-chapter">${chapters.map(c =>
    `<option value="${c.chapter}" ${c.chapter === selected ? 'selected' : ''}>${escape(c.title)}</option>`).join('')}</select></label>
    <div id="formula-content" aria-live="polite">Đang mở bảng công thức…</div>`)
  const select = document.querySelector('#formula-chapter')
  const content = document.querySelector('#formula-content')
  function render() {
    const items = sheets?.[select.value] || []
    content.innerHTML = items.length ? `<dl class="formula-list">${items.map(([name, detail]) =>
      `<div><dt>${escape(name)}</dt><dd class="multiline">${rich(detail)}</dd></div>`).join('')}</dl>` : 'Chưa có mục nào cho chương này.'
  }
  try {
    if (!sheets) {
      const response = await fetch('./data/cheatsheet.json')
      if (!response.ok) throw Error()
      sheets = await response.json()
    }
    select.onchange = render
    render()
    document.addEventListener('mathready', render, { once:true })
  } catch {
    content.textContent = 'Chưa tải được bảng công thức. Hãy thử mở lại.'
  }
}
