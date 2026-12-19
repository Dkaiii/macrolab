export function calculate(source) {
  if (source.length > 180) throw new Error('Phép tính quá dài.')
  const expression = source.replace(/\s+/g, '').replaceAll(',', '.')
    .replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-').replace(/sqrt/gi, '√')
  const tokens = expression.match(/(?:\d+(?:\.\d*)?|\.\d+)|[-+*/^%√()]/g) || []
  const bad = () => new Error('Hãy kiểm tra lại biểu thức.')
  if (tokens.join('') !== expression) throw bad()
  let index = 0

  function take(token) {
    if (tokens[index] !== token) return false
    index++
    return true
  }

  function factor() {
    if (take('+')) return factor()
    if (take('-')) return -factor()

    let value
    if (take('√')) {
      value = Math.sqrt(atom())
    } else {
      value = atom()
    }
    while (take('%')) value /= 100
    if (take('^')) value **= factor()
    return value
  }

  function atom() {
    if (take('(')) {
      const result = sum()
      if (!take(')')) throw bad()
      return result
    }
    const token = tokens[index++]
    if (!/^(?:\d|\.)/.test(token || '')) throw bad()
    return Number(token)
  }

  function product() {
    let value = factor()
    for (;;) {
      if (take('*')) value *= factor()
      else if (take('/')) value /= factor()
      else return value
    }
  }

  function sum() {
    let value = product()
    for (;;) {
      if (take('+')) value += product()
      else if (take('-')) value -= product()
      else return value
    }
  }

  const value = sum()
  if (index !== tokens.length) throw bad()
  if (!Number.isFinite(value)) throw new Error('Phép tính không có kết quả hữu hạn.')
  return value
}
