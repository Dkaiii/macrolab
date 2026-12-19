import { loadBank, answerKeys } from './data.js'
import { loadState, chapterConfig, createSession, createReviewSession, current, recordAnswer } from './state.js'
import { storage } from './storage.js'
import { sidebar, openModal } from './ui.js'
import { home, starred } from './views/home.js'
import { practice } from './views/practice.js'
import { settings, jump, shortcuts, finish } from './views/dialogs.js'
import { notebook, notebookIds } from './views/review.js'
import { paperView } from './views/paper.js'
import { reviewPlan, updateReview } from './scheduler.js'
import { paperQuestions, parsePaper, comparePaper } from './paper.js'
import { flashcards, flashIds } from './views/flashcards.js'
import { calculator } from './views/calculator.js'
import { journey } from './views/journey.js'
import { about, flagsView, formulas, searchResults, searchView } from './views/tools.js'
import { backupData, downloadJSON, progressKeys, validateBackup } from './backup.js'
import { pomodoro, speakVietnamese, startPomodoro, stopPomodoro } from './focus.js'

const views = { home, stars: starred, practice, notebook, paper: paperView, flashcards,
  journey, about, flags: flagsView, search: searchView }

const app = document.querySelector('#app')
const modal = document.querySelector('#modal')
let state

function draw({ top = false, reveal = false, focus = '' } = {}) {
  const { page, prefs } = state
  const oldFocus = document.activeElement
  const openFeynman = app.querySelector('.feynman[open]')
  const openNotes = app.querySelector('.personal-notes[open]')
  const restore = oldFocus.matches('button:focus-visible')
  const scroll = app.querySelector('aside')?.scrollTop || 0
  document.documentElement.dataset.theme = prefs.theme
  document.documentElement.dataset.textSize = prefs.textSize || 'normal'
  document.body.classList.toggle('focus-mode', page === 'practice' && !!state.focusMode)
  const content = views[page](state)
  storage.write('prefs', prefs)
  storage.write('session', state.session)
  app.innerHTML = sidebar(state) + '<main id="main-content" tabindex="-1">' + (storage.available ? '' :
    '<p role="alert">Trình duyệt đang chặn lưu dữ liệu. Tiến độ có thể mất khi tải lại.</p>') + content + '</main>' +
    '<button class="outline formula-launch" data-action="formulas" aria-label="Công thức & khái niệm" title="Công thức & khái niệm">ƒx</button>'
  app.querySelector('aside').scrollTop = scroll
  if (!top && openFeynman && app.querySelector('.feynman')) app.querySelector('.feynman').open = true
  if (!top && openNotes && app.querySelector('.personal-notes')) app.querySelector('.personal-notes').open = true
  const note = app.querySelector('.note')
  if (note) {
    const { attempt } = current(state)
    note.ontoggle = () => {
      if (!note.isConnected) return
      attempt.noteOpen = note.open
      storage.write('session', state.session)
    }
  }
  if (focus) {
    app.querySelector(focus)?.focus()
  } else if (top) {
    window.scrollTo(0, 0)
    ;(app.querySelector('.question') || app.querySelector('main')).focus({ preventScroll: true })
  } else if (reveal) {
    const solution = app.querySelector('.solution')
    solution.tabIndex = -1
    solution.focus({ preventScroll: true })
    if (solution.getBoundingClientRect().bottom > innerHeight - 90) {
      solution.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'nearest' })
    }
  } else if (restore) {
    const { action, value } = oldFocus.dataset
    const target = [...app.querySelectorAll('button')].find(b => b.dataset.action === action && b.dataset.value === value)
    target?.focus({ preventScroll: true })
  }
}

function start(config) {
  modal.close()
  if (config) state.session = createSession(state.bank, config)
  state.page = 'practice'
  const { q, attempt } = current(state)
  if (state.prefs.instant && q.type === 'mcq' && !attempt.revealed && !attempt.pendingRecall &&
      attempt.selected.length === answerKeys(q.quick).length) {
    return handle('check')
  }
  draw({ top: true })
}

function startReview(ids, mode) {
  if (!ids.length) return
  if (!state.session.mode) storage.write('regular-session', state.session)
  state.session = createReviewSession(state.bank, ids, mode, state.paper.picks)
  start()
}

function savePaper() {
  storage.write('paper', state.paper)
}

function revealAnswer(q, attempt) {
  attempt.pendingRecall = false
  attempt.revealed = true
  recordAnswer(state, q, attempt)
  draw({ reveal: true })
}

function moveFlash(index) {
  if (index < 0 || index > state.flash.ids.length) return
  state.flash.index = index
  state.flash.back = false
  draw({ focus: '.flash-card, .empty button' })
}

function saveOutcome(id, outcome) {
  state.review[id] = updateReview(state.review[id], outcome)
  storage.write('review', state.review)
}

function displayBackupMessage(message) {
  state.backupMessage = message
  const status = document.querySelector('#backup-status')
  if (status) status.textContent = message
}

function completeDataChange(values, message) {
  modal.close()
  if (!storage.replace(values)) return displayBackupMessage('Trình duyệt không lưu được thay đổi. Hãy kiểm tra dung lượng hoặc quyền lưu.')
  state = loadState(state.bank)
  state.page = 'about'
  state.backupMessage = message
  draw({ top: true })
}

function handle(action, value, button) {
  const { session, prefs, stars, bank } = state
  const { q, attempt } = current(state)
  switch (action) {
    case 'close': return modal.close()
    case 'keys': return shortcuts()
    case 'calculator': return calculator()
    case 'formulas': return formulas(bank.chapters, q.chapter)
    case 'focus-mode':
      state.focusMode = !state.focusMode
      return draw({ focus: '[data-action="focus-mode"]' })
    case 'pomodoro':
      return openModal('Nhắc giờ học và nghỉ', `<p>${pomodoro() || 'Chọn thời lượng để đặt lời nhắc.'}</p>
        <div class="row data-actions">
          <button class="primary" data-action="pomodoro-start" data-value="study">Học 25 phút</button>
          <button class="outline" data-action="pomodoro-start" data-value="break">Nghỉ 5 phút</button>
          <button class="outline" data-action="pomodoro-stop">Tắt nhắc giờ</button></div>`)
    case 'pomodoro-start':
      modal.close()
      startPomodoro(value, message => { document.querySelector('#app-announcement').textContent = message })
      document.querySelector('#app-announcement').textContent = pomodoro()
      return
    case 'pomodoro-stop':
      stopPomodoro()
      document.querySelector('#app-announcement').textContent = ''
      return modal.close()
    case 'speak':
      return speakVietnamese(value === 'solution' ? q.explanation : [q.question, ...Object.values(q.options || {})].join('. '))
    case 'backup-export':
      return downloadJSON('macrolab-tien-do.json', backupData())
    case 'flags-export':
      return downloadJSON('macrolab-can-xem-lai.json', bank.questions.filter(item => state.flags.includes(item.id))
        .map(item => ({ id: item.id, chapter: item.chapter, question: item.question, options: item.options,
          answer: item.quick, explanation: item.explanation, note: state.annotations[item.id]?.note || '' })))
    case 'reset-request':
      return openModal('Đặt lại tiến độ?', '<p>Thao tác này xóa tiến độ, ghi chú và tùy chỉnh trong trình duyệt này. Bạn có thể xuất bản sao trước.</p><button class="outline full" data-action="reset-confirm">Tiếp tục xác nhận</button>')
    case 'reset-confirm':
      modal.close()
      return openModal('Xác nhận xóa tiến độ', '<form id="reset-form"><label class="field">Gõ XÓA để xác nhận<input name="confirm" required pattern="XÓA" autocomplete="off"></label><button type="submit" class="primary">Xóa tiến độ</button></form>')
    case 'settings': return settings(state, start)
    case 'jump': return jump(state)
    case 'restart': return start(session.config)
    case 'theme':
      prefs.theme = value || (prefs.theme === 'dark' ? 'light' : 'dark')
      break
    case 'practice':
      if (session.mode && button?.closest('nav')) {
        state.session = storage.read('regular-session', null) || createSession(bank, chapterConfig(bank, bank.chapters[0].chapter))
      }
      // Fall through to the page navigation shared by the study views.
    case 'home': case 'stars': case 'notebook': case 'paper': case 'journey': case 'about': case 'flags': case 'search':
      modal.close()
      if (action !== 'practice') state.focusMode = false
      state.page = action
      return draw({ top: true })
    case 'chapter': return start(chapterConfig(bank, Number(value)))
    case 'journey-start': {
      const items = bank.questions.filter(item => item.chapter === Number(value))
      const plan = reviewPlan(state)
      const due = new Set(plan.due.map(item => item.id))
      const relevant = items.filter(item => due.has(item.id) || state.review[item.id]?.status === 'learning')
      return startReview((relevant.length ? relevant : items).map(item => item.id), 'journey')
    }
    case 'search-more':
      state.searchLimit += 32
      document.querySelector('#search-results').innerHTML = searchResults(state)
      document.querySelectorAll('.search-list button')[state.searchLimit - 32]?.focus()
      return
    case 'open-question': return startReview([Number(value)], 'related')
    case 'flag':
      state.flags = state.flags.includes(q.id) ? state.flags.filter(id => id !== q.id) : [...state.flags, q.id]
      storage.write('flags', state.flags)
      return draw({ focus: '[data-action="flag"]' })
    case 'problems': return startReview(bank.questions.filter(item => item.type === 'problem').map(item => item.id), 'problems')
    case 'flashcards':
      state.flash ??= { ids: [], index: 0, back: false, rated: [] }
      state.flash.ids = [...new Set([...state.flash.ids, ...flashIds(state)])]
      state.page = 'flashcards'
      return draw({ top: true })
    case 'flash-start':
      state.flash = { ids: flashIds(state), index: 0, back: false, rated: [] }
      return draw({ focus: '.flash-card' })
    case 'flash-flip':
      state.flash.back = !state.flash.back
      return draw({ focus: '.flash-card' })
    case 'flash-prev': return moveFlash(state.flash.index - 1)
    case 'flash-next': return moveFlash(state.flash.index + 1)
    case 'flash-rate': {
      const { ids, index, rated } = state.flash
      if (!state.flash.back || rated.includes(ids[index])) return
      saveOutcome(ids[index], 'flash-' + value)
      rated.push(ids[index])
      return moveFlash(index + 1)
    }
    case 'due-start': return startReview(reviewPlan(state).batch.map(q => q.id), 'due')
    case 'notebook-start': return startReview(notebookIds(state), 'notebook')
    case 'notebook-one': return startReview([Number(value)], 'notebook')
    case 'paper-study': return startReview(state.paper.results.filter(row => !row.matched).map(row => row.id), 'paper')
    case 'paper-pick': {
      const row = button.closest('[data-paper-id]')
      const id = Number(row.dataset.paperId)
      const limit = answerKeys(bank.byId.get(id).quick).length
      const picks = state.paper.picks[id] || []
      state.paper.picks[id] = picks.includes(value) ? picks.filter(key => key !== value) : [...picks, value].slice(-limit)
      for (const option of row.querySelectorAll('button')) {
        option.setAttribute('aria-pressed', state.paper.picks[id].includes(option.dataset.value))
      }
      state.paper.results = []
      document.querySelector('#paper-results')?.remove()
      document.querySelector('#paper-message').textContent = ''
      return savePaper()
    }
    case 'paper-check': {
      const { paper } = state
      const questions = paperQuestions(bank, paper.from, paper.to)
      const incomplete = questions.find(item => paper.picks[item.id]?.length !== answerKeys(item.quick).length)
      if (incomplete) {
        document.querySelector('#paper-message').textContent = 'Hãy chọn đủ đáp án cho câu ' + incomplete.id + '.'
        document.querySelector(`[data-paper-id="${incomplete.id}"]`).focus()
        return
      }
      if (!paper.results.length) {
        paper.results = comparePaper(questions, paper.picks)
        for (const row of paper.results) {
          if (!row.matched) state.review[row.id] = updateReview(state.review[row.id], 'paper-miss')
        }
        storage.write('review', state.review)
        savePaper()
        draw()
      }
      document.querySelector('#paper-results').focus()
      return
    }
    case 'starred': {
      const id = Number(value)
      if (session.ids.includes(id)) return handle('goto', session.ids.indexOf(id))
      const target = bank.byId.get(id)
      const config = { ...chapterConfig(bank, target.chapter), type: target.type }
      state.session = createSession(bank, config)
      return handle('goto', state.session.ids.indexOf(id))
    }
    case 'star':
      state.stars = stars.includes(q.id) ? stars.filter(id => id !== q.id) : [...stars, q.id]
      storage.write('stars', state.stars)
      break
    case 'select': {
      if (attempt.revealed || attempt.pendingRecall || q.type !== 'mcq' || !attempt.order.includes(value)) return
      const count = answerKeys(q.quick).length
      if (attempt.selected.includes(value)) attempt.selected = attempt.selected.filter(key => key !== value)
      else attempt.selected = [...attempt.selected, value].slice(-count)
      if (prefs.instant && attempt.selected.length === count) return handle('check')
      break
    }
    case 'problem-quick':
      attempt.quickShown = true
      return draw({ focus: '.quick-answer' })
    case 'check':
      if (attempt.revealed || attempt.pendingRecall) return
      if (q.type === 'mcq') {
        if (attempt.selected.length !== answerKeys(q.quick).length) return
        if (prefs.recall) {
          attempt.pendingRecall = true
          return draw({ focus: '.recall-prompt' })
        }
      } else if (!attempt.quickShown) return
      return revealAnswer(q, attempt)
    case 'recall-reveal':
      if (attempt.pendingRecall) return revealAnswer(q, attempt)
      return
    case 'cloze-toggle':
      attempt.cloze = !(attempt.cloze ?? (q.type === 'mcq' && prefs.cloze))
      attempt.clozeOpen = []
      break
    case 'cloze-open':
      attempt.clozeOpen ??= []
      attempt.clozeOpen.push(Number(value))
      return draw({ focus: `[data-cloze-revealed="${value}"]` })
    case 'problem-rating':
      if (q.type !== 'problem' || !attempt.revealed || attempt.problemRating) return
      attempt.problemRating = value
      saveOutcome(q.id, value === 'solved' ? 'correct' : value === 'partial' ? 'partial' : 'unsolved')
      return draw({ focus: '[data-action="next"]' })
    case 'review':
      if (!attempt.revealed || state.review[q.id]?.needsReview) return
      recordAnswer(state, q, attempt, true)
      draw()
      app.querySelector('[data-action="next"]').focus({ preventScroll: true })
      return
    case 'next':
      if (session.index === session.ids.length - 1) {
        const destinations = { paper: ['paper', 'Về trang đối chiếu'], notebook: ['notebook', 'Về Sổ lỗi sai'],
          due: ['home', 'Về trang chủ'], problems: ['home', 'Về trang chủ'],
          related: ['search', 'Về tìm câu hỏi'], journey: ['journey', 'Về Hành trình học'] }
        if (!session.mode) return finish()
        const [destination, label] = destinations[session.mode]
        return openModal('Đã đến cuối lượt ôn', `<button class="primary full" data-action="${destination}">${label}</button>`)
      }
      return handle('goto', session.index + 1)
    case 'prev':
      if (!session.index) return
      return handle('goto', session.index - 1)
    case 'goto':
      modal.close()
      session.index = Number(value)
      state.page = 'practice'
      return draw({ top: true })
  }
  draw()
}

document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]')
  if (button) handle(button.dataset.action, button.dataset.value, button)
})

document.addEventListener('input', event => {
  const input = event.target
  if (input.matches('[data-reason]')) {
    state.review[input.dataset.reason].reason = input.value
    storage.write('review', state.review)
  } else if (input.matches('[data-scratch]')) {
    state.scratch[input.dataset.scratch] = input.value
    storage.write('scratch', state.scratch)
  } else if (input.matches('[data-feynman]')) {
    state.concepts[input.dataset.feynman] = input.value
    storage.write('concepts', state.concepts)
  } else if (input.matches('[data-annotation]')) {
    const { q } = current(state)
    state.annotations[q.id] ??= {}
    state.annotations[q.id][input.dataset.annotation] = input.value
    storage.write('annotations', state.annotations)
  } else if (input.matches('[data-recall]')) {
    current(state).attempt.recallText = input.value
    storage.write('session', state.session)
  } else if (input.matches('#paper-paste textarea')) {
    state.paper.sequence = input.value
    savePaper()
  }
})

document.addEventListener('change', async event => {
  const input = event.target
  if (input.id === 'text-size') {
    state.prefs.textSize = input.value
    document.documentElement.dataset.textSize = input.value
    storage.write('prefs', state.prefs)
  } else if (input.id === 'backup-file' && input.files[0]) {
    try {
      if (input.files[0].size > 5_000_000) throw Error()
      const values = validateBackup(JSON.parse(await input.files[0].text()), state.bank)
      if (state.page !== 'about' || !input.isConnected) return
      openModal('Nhập tiến độ từ bản sao?', '<p>Dữ liệu trong tệp sẽ thay thế tiến độ hiện tại.</p><button class="primary full" id="apply-backup">Nhập tiến độ</button>')
      document.querySelector('#apply-backup').onclick = () => completeDataChange(values, 'Đã nhập tiến độ.')
    } catch {
      displayBackupMessage('Tệp không phải bản sao MacroLab hợp lệ cho bộ câu hỏi này.')
    } finally {
      input.value = ''
    }
  }
})

document.addEventListener('submit', event => {
  const form = event.target
  if (!['review-settings', 'paper-range', 'paper-paste', 'search-form', 'reset-form'].includes(form.id)) return
  event.preventDefault()
  const fields = form.elements
  if (form.id === 'reset-form') {
    if (fields.confirm.value === 'XÓA') completeDataChange(Object.fromEntries(progressKeys.map(key => [key, null])), 'Đã đặt lại tiến độ.')
    return
  }
  if (form.id === 'search-form') {
    state.search = Object.fromEntries(new FormData(form))
    state.searchLimit = 32
    document.querySelector('#search-results').innerHTML = searchResults(state)
    return
  }
  if (form.id === 'review-settings') {
    state.prefs.newPerDay = fields.newPerDay.valueAsNumber
    state.prefs.goal = fields.goal.valueAsNumber
  } else if (form.id === 'paper-range') {
    const from = fields.from.valueAsNumber
    const to = fields.to.valueAsNumber
    if (from > to) {
      form.querySelector('[role=status]').textContent = 'Số câu bắt đầu phải nhỏ hơn hoặc bằng số cuối.'
      return
    }
    if (from !== state.paper.from || to !== state.paper.to) {
      state.paper = { from, to, picks: {}, results: [] }
      savePaper()
    }
  } else {
    const parsed = parsePaper(fields.sequence.value, paperQuestions(state.bank, state.paper.from, state.paper.to))
    if (parsed.error) {
      form.querySelector('[role=status]').textContent = parsed.error
      return
    }
    state.paper.picks = parsed.picks
    state.paper.results = []
    savePaper()
  }
  draw()
  if (form.id === 'paper-paste') document.querySelector('#paste-message').textContent = 'Đã điền đáp án vào lưới.'
})

document.addEventListener('keydown', event => {
  if (!state || modal.open || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
  if (event.target.matches('input, textarea, select, [contenteditable]')) return
  const key = event.key.toLowerCase()
  if (key === '?') return shortcuts()
  if (state.page === 'flashcards' && key === ' ' && app.querySelector('.flash-card')) {
    event.preventDefault()
    return handle('flash-flip')
  }
  if (state.page !== 'practice') return
  if (key === 'escape' && state.focusMode) return handle('focus-mode')
  if (key === 'enter' && event.target.matches('button:focus-visible, summary')) return
  if (key === 'n') {
    const note = app.querySelector('.personal-notes')
    if (note) {
      note.open = !note.open
      if (note.open) note.querySelector('textarea').focus()
    }
    return
  }
  const actions = { s: 'star', enter: 'next', arrowright: 'next', arrowleft: 'prev' }
  if (actions[key]) {
    event.preventDefault()
    handle(actions[key])
  } else if (/^[1-4a-d]$/.test(key)) {
    handle('select', current(state).attempt.order[Number(key) - 1] || key.toUpperCase())
  }
})

document.addEventListener('mathready', () => draw())

async function init() {
  try {
    state = loadState(await loadBank())
  } catch {
    app.innerHTML = '<main class="notice"><h1>Chưa mở được bộ câu hỏi</h1><p>Kiểm tra tệp data/dap_an_kinh_te_vi_mo.json rồi thử lại nhé.</p><button class="primary" id="retry">Thử lại</button></main>'
    document.querySelector('#retry').onclick = init
    return
  }
  draw()
}

init()
