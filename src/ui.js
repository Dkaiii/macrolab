const paths = {
  home: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  star: 'm12 2 3.1 6.4 7 1-5 5 1.2 7L12 18l-6.3 3.4 1.2-7-5-5 7-1z',
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  moon: 'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z',
  keyboard: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15h8',
  sliders: 'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  next: 'M4 12h16m-7-7 7 7-7 7', prev: 'M20 12H4m7 7-7-7 7-7',
  check: 'm5 12 5 5L20 6', close: 'm6 6 12 12M6 18 18 6',
  sure: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 12l3 3 5-6',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  cards: 'M8 6h12a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 17H3V3h14v1m-7 7h8m-8 4h6',
  calculator: 'M6 2h12a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM8 6h8m-8 5h1m3 0h1m3 0h.1M8 15h1m3 0h1m3 0h.1M8 19h1m3 0h1m3 0h.1',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.1',
  bulb: 'M9 18c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9H9m1 3h4',
  repeat: 'M3 4v6h6m-6 0a9 9 0 1 1 2 8',
  search: 'M21 21l-5-5m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
  arrow: 'm9 6 6 6-6 6'
}

export function icon(name) {
  return `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}

export function escape(text) {
  return String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

const names = ['Giới thiệu','Đo lường kinh tế','Chính sách tài khóa','Tiền tệ','Mô hình IS-LM','Nền kinh tế mở','Tổng cung và cầu','Lạm phát & thất nghiệp','Tăng trưởng kinh tế']

export function sidebar({ page, bank, session, prefs }) {
  const links = [['home','home','Trang chủ','Trang chủ'],['practice','book','Luyện từng câu','Luyện câu'],
    ['notebook','repeat','Sổ lỗi sai','Sổ lỗi sai'],['paper','grid','Đối chiếu bài giấy','Đối chiếu'],
    ['flashcards','cards','Thẻ ghi nhớ',''],['stars','star','Đã gắn sao',''],['search','search','Tìm câu hỏi','']]
  const dark = prefs.theme === 'dark'
  return `<aside>
    <button class="brand" data-action="home"><img width="38" height="38" alt="" src="assets/logo.svg">MacroLab</button>
    <nav>${links.map(([key, svg, name, short]) => `<button data-action="${key}" class="${short ? '' : 'desktop-only'}" aria-label="${name}" ${key === page ? 'aria-current="page"' : ''}>${icon(svg)}<span class="desktop-only">${name}</span><span class="mobile">${short}</span></button>`).join('')}
      <button class="mobile" data-action="theme">${icon(dark ? 'sun':'moon')}${dark ? 'Sáng':'Tối'}</button>
    </nav>
    <section class="chapters"><h2>Chương học</h2>
    ${bank.chapters.map(({chapter, title}) => `<button title="${escape(title)}" data-action="chapter" data-value="${chapter}" class="${page === 'practice' && session.config.chapters.includes(chapter) ? 'active' : ''}">
      <span>${chapter}</span>${escape(names[chapter-1] || title)}</button>`).join('')}</section>
    <div class="side-foot">
      <button data-action="keys">${icon('keyboard')} Phím tắt <kbd>?</kbd></button>
      <div class="switch">${['light','dark'].map((theme,i) => `<button data-action="theme" data-value="${theme}" aria-pressed="${prefs.theme===theme}">${icon(i?'moon':'sun')}${i?'Tối':'Sáng'}</button>`).join('')}</div>
    </div></aside>`
}

export function header(title, canConfigure = true) {
  return `<header><h1>${title}</h1><div class="row">
    <button class="mobile square" data-action="keys" aria-label="Phím tắt">${icon('keyboard')}</button>
    ${canConfigure ? `<button class="outline" data-action="settings">${icon('sliders')} Tùy chỉnh</button>` : ''}</div></header>`
}

export function openModal(title, html) {
  const modal = document.querySelector('#modal')
  modal.innerHTML = `<header><h2 id="dialog-title">${title}</h2><button data-action="close" class="square" aria-label="Đóng">${icon('close')}</button></header>${html}`
  modal.showModal()
  modal.scrollTop = 0
}
