import { escape } from './ui.js'

// Source formulas are mostly plain Unicode. Only typeset explicit math and
// exponent/subscript tokens. A dollar before a price is not a math delimiter.
const expression = /\\\((.+?)\\\)|\\\[([\s\S]+?)\\\]|\$\$([\s\S]+?)\$\$|\$(?!\d)([^$\n]+?)\$|(\([KLλ/]+\)|[A-Za-zλ](?:\*)?|\d+(?:,\d+)?)([_^])(\{[^}]+\}|\([\d/+]+\)|\d+(?:[,/]\d+)?|[a-zA-Z])/gu
let pending

export function rich(value) {
  const text = String(value)
  let output = '', start = 0
  for (const match of text.matchAll(expression)) {
    if (!window.katex) {
      pending ??= import('../assets/katex/katex.min.js')
        .then(() => document.dispatchEvent(new Event('mathready'))).catch(() => {})
      break
    }
    const [token, inline, block, display, dollars, base, op, power] = match
    const tex = inline || block || display || dollars ||
      base.replace(',', '{,}') + op + '{' + power.replace(',', '{,}').replace('−','-') + '}'
    output += escape(text.slice(start, match.index))
    try {
      output += window.katex.renderToString(tex, { throwOnError: true, trust: false, maxExpand: 500 })
    } catch {
      output += escape(token)
    }
    start = match.index + token.length
  }
  return output + escape(text.slice(start))
}
