import { escape } from '../ui.js'
import { activity, chapterStats, statusLabels } from '../journey.js'
import { conceptFor } from '../recall.js'

export function statusBar(counts) {
  return `<span class="status-bar" role="img" aria-label="${Object.entries(statusLabels).map(([key, label]) => label + ' ' + counts[key]).join(', ')}">
    ${Object.keys(statusLabels).filter(key => counts[key]).map(key => `<span class="status-${key}" style="flex:${counts[key]}"></span>`).join('')}
  </span>`
}

export function journey(state) {
  const chapters = state.bank.chapters.map(chapter => ({ ...chapter, counts: chapterStats(state, chapter.chapter) }))
  const suggestion = [...chapters].sort((a, b) =>
    (b.counts.due * 2 + b.counts.learning) - (a.counts.due * 2 + a.counts.learning))[0]
  const { streak, cells } = activity(state.review)
  const tricky = state.bank.questions.filter(q => state.review[q.id]?.mistakes >= 2)
    .sort((a, b) => state.review[b.id].mistakes - state.review[a.id].mistakes)
  return `<header><h1>Hành trình học</h1></header>
  <section class="card tool-panel">
    <h2>Lịch học 12 tuần</h2>
    <p>${streak ? `Bạn đã học ${streak} ngày liên tiếp.` : 'Mỗi ngày học một chút cũng đủ. Mai học tiếp nhé.'}</p>
    <div class="heatmap" role="list" aria-label="Ngày đã học trong 12 tuần">${cells.map(({day, studied, future}) =>
      `<span role="listitem" class="${studied ? 'studied' : future ? 'future' : ''}" aria-label="${day} ${studied ? 'đã học' : future ? 'sắp tới' : 'chưa học'}" title="${day} · ${studied ? 'Đã học' : future ? 'Sắp tới' : 'Chưa học'}"></span>`).join('')}</div>
  </section>
  <section class="card tool-panel"><h2>Nên học gì tiếp?</h2>
    <p>${escape(suggestion.title)} · ${suggestion.counts.due ? suggestion.counts.due + ' câu đến hạn' :
      suggestion.counts.learning ? suggestion.counts.learning + ' câu đang học' : 'Bắt đầu từ các câu cơ bản'}</p>
    <button class="primary" data-action="journey-start" data-value="${suggestion.chapter}">Luyện chương ${suggestion.chapter}</button>
  </section>
  <section class="card tool-panel"><h2>Tiến trình theo chương</h2>
    <div class="chapter-progress">${chapters.map(({chapter,title,counts}) => `<div>
      <h3>Chương ${chapter} · ${escape(title)}</h3>${statusBar(counts)}
      <div class="status-legend">${Object.entries(statusLabels).map(([key,label]) =>
        `<span><i aria-hidden="true" class="status-${key}"></i>${label} ${counts[key]}</span>`).join('')}</div>
    </div>`).join('')}</div>
  </section>
  <section class="card tool-panel"><h2>Khái niệm hay nhầm</h2>
    ${tricky.length ? `<ul class="tricky-list">${tricky.map(q => `<li>
      <button class="outline" data-action="open-question" data-value="${q.id}">Câu ${q.id} · ${escape(conceptFor(q).label)}</button>
      ${state.review[q.id].reason ? `<p class="multiline">${escape(state.review[q.id].reason)}</p>` : ''}</li>`).join('')}</ul>` :
      '<p>Các câu bạn gặp khó nhiều lần sẽ hiện ở đây.</p>'}
  </section>`
}
