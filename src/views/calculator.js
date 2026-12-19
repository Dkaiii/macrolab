import { calculate } from '../calculator.js'
import { openModal } from '../ui.js'

const keys = ['(', ')', 'Xóa', '←', '7', '8', '9', '÷', '4', '5', '6', '×',
  '1', '2', '3', '−', '0', ',', '%', '+', '√', '^', '=']

export function calculator() {
  openModal('Máy tính bỏ túi', `<form id="calculator-form">
    <label class="field">Biểu thức<input name="expression" type="text" inputmode="none" autocomplete="off"
      maxlength="180" placeholder="Ví dụ 1,5 × 4" autofocus></label>
    <output aria-live="polite"></output>
    <div class="calculator-grid">${keys.map(key => key === '=' ?
      '<button type="submit" class="primary calculator-equals" aria-label="Tính kết quả">=</button>' :
      `<button type="button" class="outline" data-key="${key}" ${key === '←' ? 'aria-label="Xóa ký tự trước"' : ''}>${key}</button>`
    ).join('')}</div>
  </form>`)
  const form = document.querySelector('#calculator-form')
  const dialog = form.closest('dialog')
  dialog.classList.add('calculator-dialog')
  dialog.addEventListener('close', () => dialog.classList.remove('calculator-dialog'), { once: true })
  const field = form.elements.expression
  const output = form.querySelector('output')
  field.focus()
  form.addEventListener('click', event => {
    const key = event.target.closest('[data-key]')?.dataset.key
    if (!key) return
    const { selectionStart: start, selectionEnd: end } = field
    if (key === 'Xóa') field.value = ''
    else if (key === '←') field.setRangeText('', start === end ? Math.max(0, start - 1) : start, end, 'end')
    else if (field.value.length - (end - start) < field.maxLength) field.setRangeText(key, start, end, 'end')
    output.textContent = ''
    field.focus()
  })
  form.addEventListener('input', () => { output.textContent = '' })
  form.addEventListener('submit', event => {
    event.preventDefault()
    try {
      const value = calculate(field.value)
      output.textContent = new Intl.NumberFormat('vi-VN', { maximumSignificantDigits: 13, useGrouping: false }).format(value)
    } catch (error) {
      output.textContent = error.message
    }
  })
}
