let end = 0
let phase = ''
let timer
let notify
let spokenText

function tick() {
  if (!end) return
  if (Date.now() < end) return
  end = 0
  clearTimeout(timer)
  notify(phase === 'study' ? 'Đã học 25 phút. Bạn có thể nghỉ 5 phút.' : 'Đã nghỉ 5 phút. Tiếp tục khi bạn thấy sẵn sàng.')
}

export function pomodoro() {
  if (!end) return ''
  const type = phase === 'study' ? 'Lượt học' : 'Lượt nghỉ'
  return type + ' đến ' + new Date(end).toLocaleTimeString('vi-VN', { hour:'2-digit', minute:'2-digit' })
}

export function startPomodoro(type, onEnd) {
  clearTimeout(timer)
  phase = type
  notify = onEnd
  end = Date.now() + (type === 'study' ? 25 : 5) * 60_000
  timer = setTimeout(tick, end - Date.now())
}

export function stopPomodoro() {
  clearTimeout(timer)
  end = 0
}

export function speakVietnamese(text) {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return
  if (speechSynthesis.speaking && spokenText === text) {
    speechSynthesis.cancel()
    spokenText = ''
    return
  }
  speechSynthesis.cancel()
  spokenText = text
  const speech = new SpeechSynthesisUtterance(text)
  speech.lang = 'vi-VN'
  const voice = speechSynthesis.getVoices().find(item => /^vi(?:-|$)/i.test(item.lang))
  if (voice) speech.voice = voice
  speechSynthesis.speak(speech)
}
