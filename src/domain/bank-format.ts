import { canonicalDecimal } from './answers.ts'
import type { Task } from './types.ts'

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasText(value: unknown): value is string {
  return typeof value === 'string' && Boolean(value.trim())
}

function safeUrl(value: unknown): boolean {
  if (!hasText(value)) return false
  try {
    return ['https:', 'http:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

const promptImagePattern = /\[картинка: (attachments\/(?:[\w-]+\/)*[\w.-]+\.png)\]/g

export function splitPrompt(prompt: string) {
  return prompt.split(promptImagePattern)
}

export function parseBank(input: unknown): Task[] {
  if (!Array.isArray(input)) throw new Error('Банк заданий должен быть массивом.')
  const ids = new Set<string>()
  return input.map((item: unknown, index) => {
    const invalid = (field: string): never => {
      throw new Error(`Банк заданий, запись ${index + 1}: проверьте ${field}.`)
    }
    if (!object(item)) return invalid('формат записи')
    if (!hasText(item.id) || !/^[a-z0-9][a-z0-9-]*$/.test(item.id) || ids.has(item.id)) return invalid('уникальный id')
    ids.add(item.id)
    if (typeof item.number !== 'number' || !Number.isInteger(item.number) || item.number < 1 || item.number > 27) return invalid('номер ЕГЭ')
    if (!hasText(item.title) || !hasText(item.prompt)) return invalid('заголовок и условие')
    if (splitPrompt(item.prompt).some((part, index) => index % 2 === 0 && part.includes('[картинка:'))) {
      return invalid('путь к рисунку')
    }
    if (typeof item.difficulty !== 'string' || !['easy', 'medium', 'hard'].includes(item.difficulty)) return invalid('сложность')
    if (item.demo !== undefined && typeof item.demo !== 'boolean') return invalid('признак демозадания')
    if (!Array.isArray(item.fields) || item.fields.length === 0) return invalid('поля ответа')
    for (const field of item.fields as unknown[]) {
      if (!object(field) || !hasText(field.label) || !hasText(field.expected)) return invalid('название и эталон поля')
      if (field.kind === 'number') {
        if (canonicalDecimal(field.expected) === null) return invalid('числовой эталон')
        if (field.tolerance !== undefined && (typeof field.tolerance !== 'number' || !Number.isFinite(field.tolerance) || field.tolerance < 0)) return invalid('допуск')
      } else if (field.kind === 'text') {
        if ([field.ignoreCase, field.collapseSpaces].some((value) => value !== undefined && typeof value !== 'boolean')) return invalid('настройки текста')
      } else return invalid('тип поля ответа')
    }
    if (item.source !== undefined && (!object(item.source) || !hasText(item.source.label) || !safeUrl(item.source.url))) return invalid('ссылку на источник')
    if (item.attachments !== undefined && (!Array.isArray(item.attachments) || !item.attachments.every((entry: unknown) =>
      object(entry) && hasText(entry.label) && hasText(entry.path) && /^attachments\/(?:[\w-]+\/)*[\w.-]+\.[\w-]+$/.test(entry.path)
    ))) return invalid('вложения')
    return item as unknown as Task
  })
}
