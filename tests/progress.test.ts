import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import test from 'node:test'
import { checkAnswer } from '../src/domain/answers.ts'
import { parseBank, splitPrompt } from '../src/domain/bank-format.ts'
import { achievements, firstSolves, leagueStats, localDay, sectionProgress, summary } from '../src/domain/progress.ts'
import { emptyState, finishExam, fullExamPlan, moveExam, reconcile, saveDraft, startExam, submitPractice } from '../src/domain/session.ts'
import { decodeState } from '../src/domain/storage.ts'
import { textScale } from '../src/domain/text-settings.ts'
import type { Task } from '../src/domain/types.ts'

const bank = parseBank(JSON.parse(readFileSync(new URL('../src/data/tasks.json', import.meta.url), 'utf8')))
const at = new Date(2026, 10, 28, 11).getTime()
const getTask = (id: string) => bank.find((task) => task.id === id)!
const correct = (task: Task) => task.fields.map((field) => field.expected)

test('проверка чисел, текста и нескольких полей', () => {
  const task = getTask('demo-17-a')
  assert.equal(checkAnswer(task, [' +005,00 ', '38']), true)
  assert.equal(checkAnswer(task, ['5', '']), false)
  assert.equal(checkAnswer(task, ['5']), false)
  assert.equal(checkAnswer(task, ['0x5', '38']), false)
  assert.equal(checkAnswer(getTask('demo-14-b'), [' a ']), true)
  assert.equal(checkAnswer(getTask('demo-02-a'), ['0110']), false)
  const long: Task = { ...task, fields: [{ label: 'Число', kind: 'number', expected: '9007199254740993' }] }
  assert.equal(checkAnswer(long, ['9007199254740992']), false)
  const tolerant: Task = { ...task, fields: [{ label: 'Число', kind: 'number', expected: '10.5', tolerance: 0.05 }] }
  assert.equal(checkAnswer(tolerant, ['10,48']), true)
  assert.equal(checkAnswer(tolerant, ['10,4']), false)
})

test('импорт отклоняет дубли ID и проверяет формат источника и вложения', () => {
  for (const entry of bank) {
    for (const attachment of entry.attachments ?? []) {
      assert.equal(statSync(new URL(`../public/${attachment.path}`, import.meta.url)).isFile(), true)
    }
    for (const path of splitPrompt(entry.prompt).filter((_, index) => index % 2 === 1)) {
      assert.equal(statSync(new URL(`../public/${path}`, import.meta.url)).isFile(), true)
    }
  }
  const task = getTask('demo-01-a')
  assert.throws(() => parseBank([task, task]), /id/)
  assert.throws(() => parseBank([{ ...task, source: { label: 'Ссылка', url: 'javascript:bad' } }]), /источник/)
  assert.throws(() => parseBank([{ ...task, attachments: [{ label: 'Файл', path: 'attachments/../secret.txt' }] }]), /вложения/)
  assert.throws(() => parseBank([{ ...task, prompt: '[картинка: https://example.org/remote.png]' }]), /рисунку/)
})

test('новый банк покрывает все номера и использует актуальные номера для импортированных тем', () => {
  for (let number = 1; number <= 27; number++) {
    assert.ok(bank.filter((task) => task.number === number).length >= 15, `№ ${number}`)
  }
  const imported = bank.filter((task) => task.id.startsWith('kege-'))
  assert.equal(imported.length, 368)
  assert.ok(imported.filter((task) => task.id.startsWith('kege-10-')).every((task) => task.number === 13))
  assert.ok(imported.filter((task) => task.id.startsWith('kege-13-')).every((task) => task.number === 23))
  const code = getTask('kege-04-10001')
  assert.equal(checkAnswer(code, ['100']), true)
  assert.equal(checkAnswer(code, ['0100']), false)
})

test('иллюстрированные задания № 1 сохраняют все рисунки и буквенные ответы', () => {
  const graphs = bank.filter((task) => task.id.startsWith('kege-01-'))
  assert.equal(graphs.length, 203)
  const images = graphs.map((task) => splitPrompt(task.prompt).filter((_, index) => index % 2 === 1))
  assert.ok(images.every((paths) => paths.length > 0))
  assert.equal(new Set(images.flat()).size, 219)
  const task = getTask('kege-01-30005')
  assert.equal(splitPrompt(task.prompt).length, 5)
  assert.equal(checkAnswer(task, ['едажвгби']), true)
})

test('ранг требует баллы и разные номера, повтор не даёт опыт', () => {
  let state = reconcile(emptyState(), bank, at)
  const submit = (id: string) => {
    const task = getTask(id)
    state = submitPractice(state, task, correct(task), at)
  }
  for (const id of ['demo-01-a', 'demo-01-b', 'demo-02-b', 'demo-01-b']) submit(id)
  let solved = firstSolves(state.attempts)
  assert.equal(summary(solved, at).rank.name, 'Новичок')
  assert.equal(summary(solved, at).next?.remainingNumbers, 1)
  assert.equal(summary(solved, at).next?.remainingWeight, 0)
  assert.equal(sectionProgress(bank, solved, 1).count, 2)
  assert.equal(sectionProgress(bank, solved, 1).weight, 3)
  assert.equal(summary(solved, at).xp, 50)
  submit('demo-05-a')
  solved = firstSolves(state.attempts)
  assert.equal(summary(solved, at).rank.name, 'Бронза')
  assert.equal(summary(solved, at).streak, 1)
})

test('после перезагрузки пробник хранит вариант, позицию и срок, а на дедлайне засчитывается один раз', () => {
  const task = getTask('demo-01-a')
  let state = reconcile(emptyState(), bank, at)
  state = submitPractice(state, task, correct(task), at)
  state = startExam(state, bank, at, 'first')
  const deadline = state.exam!.endsAt
  state = saveDraft(state, 'first', task.id, 0, '9')
  state = saveDraft(state, 'first', 'demo-02-a', 0, '110')
  state = saveDraft(state, 'first', 'demo-05-a', 0, '999')
  state = saveDraft(state, 'first', 'demo-17-a', 0, '5')
  state = moveExam(state, 'first', 2)
  state = reconcile(decodeState(JSON.stringify(state)), [], deadline - 1)
  assert.equal(state.exam?.endsAt, deadline)
  assert.equal(state.exam?.position, 2)
  assert.deepEqual(state.exam?.drafts[task.id], ['9'])
  assert.equal(state.result, null)
  state = reconcile(state, bank, deadline + 5)
  assert.equal(state.exam, null)
  assert.equal(state.result?.expired, true)
  assert.deepEqual(state.result?.entries.map((entry) => entry.status), [
    'correct', 'correct', 'incorrect', 'skipped', 'skipped', 'incorrect',
  ])
  assert.equal(firstSolves(state.attempts).size, 2)
  assert.equal(state.attempts.length, 5)
  assert.equal(reconcile(state, bank, deadline + 6), state)
  assert.equal(finishExam(state, bank, 'first', deadline + 6), state)
})

test('награды и серия используют локальные даты, а в понедельник лига сбрасывается', () => {
  const sunday = new Date(2026, 10, 29, 22).getTime()
  const monday = new Date(2026, 10, 30, 8).getTime()
  let state = reconcile(emptyState(), bank, sunday)
  for (const id of ['demo-01-a', 'demo-02-a', 'demo-01-a']) {
    const task = getTask(id)
    state = submitPractice(state, task, correct(task), sunday)
  }
  const reloaded = reconcile(decodeState(JSON.stringify(state)), bank, monday)
  assert.equal(leagueStats(reloaded, localDay(sunday)).points, 25)
  assert.equal(leagueStats(reloaded, localDay(monday)).points, 0)
  assert.equal(summary(firstSolves(reloaded.attempts), monday).streak, 1)
  const task = getTask('demo-05-a')
  const solved = firstSolves(submitPractice(reloaded, task, correct(task), monday).attempts)
  assert.equal(summary(solved, monday).streak, 2)
})

test('истечение за полночь закрывает пробник по сохранённому сроку', () => {
  const beforeMidnight = new Date(2026, 10, 29, 23, 20).getTime()
  const nextDay = new Date(2026, 10, 30, 8).getTime()
  let state = reconcile(emptyState(), bank, beforeMidnight)
  state = startExam(state, bank, beforeMidnight, 'late')
  state = saveDraft(state, 'late', 'demo-01-a', 0, '9')
  state = reconcile(state, bank, nextDay)
  assert.equal(state.attempts[0].day, localDay(beforeMidnight))
  assert.equal(leagueStats(state, localDay(beforeMidnight)).points, 15)
  assert.equal(leagueStats(state, localDay(nextDay)).points, 0)
})

test('свой вариант сохраняет выбранные задачи, в том числе задачи одного номера', () => {
  const ids = ['demo-01-b', 'demo-01-a', 'demo-01-b', 'unknown']
  const state = reconcile(emptyState(), bank, at)
  assert.equal(startExam(state, bank, at, 'empty', []).exam, null)
  const exam = startExam(state, bank, at, 'custom', ids)
  const restored = reconcile(decodeState(JSON.stringify(exam)), [], at + 1000)
  assert.deepEqual(restored.exam?.tasks.map((task) => task.id), ['demo-01-a', 'demo-01-b'])
})

test('полный пробник подбирает один вариант каждого номера и сохраняет состав и срок', () => {
  const plan = fullExamPlan(bank, () => 0)
  assert.deepEqual(plan.map((task) => task.number), Array.from({ length: 27 }, (_, index) => index + 1))
  assert.notDeepEqual(fullExamPlan(bank, () => 0.99).map((task) => task.id), plan.map((task) => task.id))
  assert.deepEqual(fullExamPlan(bank.filter((task) => task.number !== 27)), [])
  const ids = plan.map((task) => task.id)
  const state = emptyState()
  assert.equal(startExam(state, bank, at, 'partial', ids.slice(1), 'full'), state)
  const alternate = bank.find((task) => task.number === 2 && task.id !== ids[1])!
  assert.equal(startExam(state, bank, at, 'duplicate-number', [...ids.slice(1), alternate.id], 'full'), state)
  const started = startExam(state, bank, at, 'full', ids, 'full')
  const restored = reconcile(decodeState(JSON.stringify(started)), [], at + 1000)
  assert.equal(restored.exam?.title, 'Полный пробник')
  assert.equal(restored.exam?.endsAt, at + 235 * 60_000)
  assert.deepEqual(restored.exam?.tasks.map((task) => task.id), ids)
})

test('даты достижений соответствуют первой подходящей попытке', () => {
  const tomorrow = new Date(2026, 10, 29, 11).getTime()
  let state = reconcile(emptyState(), bank, at)
  for (const [id, time] of [['demo-01-a', at], ['demo-02-a', at], ['demo-05-b', tomorrow]] as const) {
    const task = getTask(id)
    state = submitPractice(state, task, correct(task), time)
  }
  assert.deepEqual(achievements(firstSolves(state.attempts)).map(({ day }) => day),
    [localDay(at), localDay(tomorrow), localDay(tomorrow), localDay(at)])
})

test('авторский набор 2026 покрывает все номера и сохраняет старые задачи', () => {
  const author = bank.filter((task) => task.id.startsWith('author26-'))
  assert.deepEqual(author.map((task) => task.number), Array.from({ length: 27 }, (_, index) => index + 1))
  assert.ok(author.every((task) => task.demo))
  assert.equal(author.flatMap((task) => task.attachments ?? []).length, 10)
  assert.equal(author.find((task) => task.number === 12)?.fields[0].kind, 'text')
  assert.equal(author.find((task) => task.number === 27)?.fields.length, 4)
  assert.ok(bank.some((task) => task.id === 'demo-17-a'))
})

test('масштаб текста учитывает прежние настройки и пределы нового регулятора', () => {
  assert.equal(textScale({ text: 'small', contrast: false }), 87.5)
  assert.equal(textScale({ text: 'large', contrast: false }), 112.5)
  assert.equal(textScale({ text: 'large', contrast: false, scale: 106 }), 105)
  assert.equal(textScale({ text: 'normal', contrast: false, scale: 160 }), 150)
})
