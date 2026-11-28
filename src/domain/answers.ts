import type { AnswerField, Task } from './types.ts'

export function canonicalDecimal(value: string) {
  const text = value.trim().replace('−', '-').replace(',', '.')
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return null
  const [whole, fraction = ''] = text.replace(/^[+-]/, '').split('.')
  const digits = whole.replace(/^0+/, '') || '0'
  const decimals = fraction.replace(/0+$/, '')
  const magnitude = decimals ? `${digits}.${decimals}` : digits
  return text.startsWith('-') && magnitude !== '0' ? `-${magnitude}` : magnitude
}

function matches(field: AnswerField, value: string) {
  if (!value.trim()) return false
  if (field.kind === 'number') {
    const actual = canonicalDecimal(value)
    const expected = canonicalDecimal(field.expected)
    if (actual === null) return false
    if (!field.tolerance || actual === expected) return actual === expected
    return Math.abs(Number(actual) - Number(expected)) <= field.tolerance
  }
  const normalize = (input: string) => {
    let text = input.normalize('NFC').trim()
    if (field.collapseSpaces) text = text.replace(/\s+/g, ' ')
    if (field.ignoreCase) text = text.toLocaleLowerCase('ru')
    return text
  }
  return normalize(value) === normalize(field.expected)
}

export const isComplete = (task: Task, answer: string[]) =>
  task.fields.every((_, i) => Boolean(answer[i]?.trim()))

export function checkAnswer(task: Task, answer: string[]) {
  return answer.length === task.fields.length
    && task.fields.every((field, index) => matches(field, answer[index]))
}
