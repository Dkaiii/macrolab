const topics = /(?<!\p{L})(tổng sản phẩm quốc nội|tổng thu nhập quốc dân|(?:GDP|GNP)(?: danh nghĩa| thực(?: tế)?)?|CPI|chỉ số giá tiêu dùng|lạm phát|giảm phát|thất nghiệp(?: tự nhiên)?|sản lượng tiềm năng|chi phí cơ hội|lợi thế so sánh|chính sách tài khóa|chính sách tiền tệ|cán cân thương mại|tỷ giá(?: hối đoái)?|tỉ giá(?: hối đoái)?|tổng cung|tổng cầu|số nhân(?: tiền| chi tiêu)?|cung tiền|lãi suất(?: thực| danh nghĩa)?|cầu tiền|IS[–-]LM|đường Phillips|Solow|tiết kiệm|đầu tư|tăng trưởng)(?!\p{L})/giu
const mathOrNumber = /\\\(.+?\\\)|\\\[[\s\S]+?\\\]|\$\$[\s\S]+?\$\$|\$(?!\d)[^$\n]+?\$|[A-Za-zλ]\^[(\d]+[\d/+),]*|(?<![\p{L}\d])\d+(?:[.,]\d+)*\s*%|(?<![\p{L}\d])\d+(?:[.,]\d+)*/gu

export function conceptFor(q) {
  const match = q.question.match(topics)?.[0] || q.explanation.match(topics)?.[0]
  return match ? { key: match.toLocaleLowerCase('vi'), label: match } :
    { key: 'question-' + q.id, label: 'Khái niệm trong câu ' + q.id }
}

export function clozeParts(text) {
  const math = [...text.matchAll(mathOrNumber)]
  const matches = [...math, ...[...text.matchAll(topics)].filter(topic =>
    !math.some(token => topic.index < token.index + token[0].length && topic.index + topic[0].length > token.index))]
  const candidates = matches.length ? matches : [...text.matchAll(/\p{L}{5,}/gu)]
  const distinct = candidates.filter((match, index) => candidates.findIndex(other =>
    other[0].toLocaleLowerCase('vi') === match[0].toLocaleLowerCase('vi')) === index)
  const hidden = distinct.slice(0, 4).sort((a, b) => a.index - b.index)
  const parts = []
  let end = 0
  for (const match of hidden) {
    parts.push({ text: text.slice(end, match.index) }, { text: match[0], hidden: true })
    end = match.index + match[0].length
  }
  parts.push({ text: text.slice(end) })
  return parts
}

export function shortExplanation(text) {
  const paragraph = text.split('\n').find(line => line.trim())?.trim() || ''
  if (paragraph.length <= 290) return paragraph
  const boundary = paragraph.slice(0, 290).lastIndexOf(' ')
  return paragraph.slice(0, boundary > 0 ? boundary : 290) + '…'
}
