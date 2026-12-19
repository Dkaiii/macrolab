import { openModal, escape, icon } from '../ui.js'
import { filterQuestions } from '../state.js'

export function settings(state, start) {
  const { bank, session, prefs } = state
  const { config } = session
  const checked = value => value ? 'checked' : ''
  const chapters = bank.chapters.map(c => `<label><input name="chapter" type="checkbox" value="${c.chapter}" ${checked(config.chapters.includes(c.chapter))}>${c.chapter}. ${escape(c.title)}</label>`).join('')
  openModal('Tùy chỉnh lượt luyện', `
    <form id="config">
      <details class="filter"><summary>Chương học <span id="summary"></span></summary>
        <label><input id="all" type="checkbox">Tất cả các chương</label>${chapters}</details>
      <label class="field">Loại câu
        <select name="type"><option value="mcq">Trắc nghiệm</option><option value="problem">Bài tính</option><option value="all">Cả hai loại</option></select>
      </label>
      <div class="range">${['from','to'].map((name,i) => `<label class="field">${i ? 'Đến' : 'Từ'} câu
        <input required type="number" inputmode="numeric" min="${bank.min}" max="${bank.max}" name="${name}" value="${config[name]}"></label>`).join('')}</div>
      <label><input name="randomQuestions" type="checkbox" ${checked(config.randomQuestions)}>Xáo thứ tự câu</label>
      <label><input name="randomOptions" type="checkbox" ${checked(config.randomOptions)}>Xáo phương án</label>
      <label class="field">Cách kiểm tra
        <select name="mode"><option value="instant">Chấm ngay khi chọn</option><option value="manual">Chọn rồi bấm Kiểm tra</option></select>
      </label>
      <details class="filter recall-settings" ${prefs.recall || prefs.cloze ? 'open' : ''}>
        <summary>Nhớ chủ động</summary>
        <label><input name="recall" type="checkbox" ${checked(prefs.recall)}>Che lời giải, nhớ lại trước</label>
        <label><input name="cloze" type="checkbox" ${checked(prefs.cloze)}>Mở lời giải ở dạng điền khuyết</label>
      </details>
      <p id="result" role="status"></p>
      <button class="primary" type="submit"></button>
    </form>`)
  const form = document.querySelector('#config')
  const fields = form.elements
  fields.type.value = config.type
  fields.mode.value = prefs.instant ? 'instant' : 'manual'
  const boxes = [...form.querySelectorAll('[name=chapter]')]
  const submit = form.querySelector('button')
  let next, restart
  function update(event) {
    if (event?.target === fields.all) boxes.forEach(box => { box.checked = fields.all.checked })
    const chapters = boxes.filter(box => box.checked).map(box => Number(box.value))
    fields.all.checked = chapters.length === boxes.length
    fields.all.indeterminate = chapters.length > 0 && chapters.length < boxes.length
    form.querySelector('#summary').textContent = fields.all.checked ? 'Tất cả' : chapters.join(', ') || 'Chọn chương'
    next = { chapters, from: fields.from.valueAsNumber, to: fields.to.valueAsNumber, type: fields.type.value,
      randomQuestions: fields.randomQuestions.checked, randomOptions: fields.randomOptions.checked }
    const count = filterQuestions(bank, next).length
    restart = JSON.stringify(next) !== JSON.stringify(config)
    const problem = !chapters.length ? 'Chọn ít nhất một chương nhé.' :
      next.from > next.to ? 'Số câu bắt đầu phải nhỏ hơn hoặc bằng số cuối.' :
      !count ? 'Không có câu phù hợp. Thử đổi chương hoặc khoảng câu nhé.' : ''
    form.querySelector('#result').textContent = problem || (count + ' câu phù hợp.')
    submit.disabled = !!problem
    submit.textContent = restart ? 'Bắt đầu lượt mới' : 'Áp dụng'
  }
  form.oninput = update
  update()
  form.onsubmit = e => {
    e.preventDefault()
    if (submit.disabled) return
    prefs.instant = fields.mode.value === 'instant'
    prefs.recall = fields.recall.checked
    prefs.cloze = fields.cloze.checked
    start(restart ? next : null)
  }
}

export function jump({ session }) {
  openModal('Đi đến câu', `<div class="numbers">${session.ids.map((id,i) => `<button class="${session.index === i ? 'primary' : 'outline'}" data-action="goto" data-value="${i}">${id}</button>`).join('')}</div>`)
  document.querySelector('.numbers .primary').scrollIntoView({ block: 'center' })
}

export function shortcuts() {
  const keys = [['1–4','Chọn theo vị trí thẻ'],['A–D','Chọn theo chữ cái gốc'],['Enter / →','Câu tiếp'],['←','Câu trước'],['S','Gắn hoặc bỏ sao'],['N','Mở ghi chú cá nhân'],['Space','Lật thẻ ghi nhớ'],['Esc','Thoát chế độ tập trung hoặc đóng hộp thoại'],['?','Xem phím tắt']]
  openModal('Phím tắt', keys.map(([key,text]) => `<p class="key"><kbd>${key}</kbd>${text}</p>`).join('') +
    `<button class="primary full" data-action="close">Đã rõ ${icon('check')}</button>`)
}

export function finish() {
  openModal('Đã đến cuối lượt luyện', `<p>Bạn có thể xem lại từng câu hoặc bắt đầu một lượt mới.</p>
    <button class="primary full" data-action="restart">${icon('repeat')} Luyện lại từ đầu</button>
    <button class="outline full" data-action="home">Về trang chủ</button>`)
}
