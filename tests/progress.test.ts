import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import test from 'node:test'
import { checkAnswer } from '../src/domain/answers.ts'
import { parseBank, splitPrompt } from '../src/domain/bank-format.ts'
import { achievements, firstSolves, leagueStats, localDay, sectionProgress, summary } from '../src/domain/progress.ts'
import { customExamPlan, emptyState, finishExam, fullExamPlan, moveExam, reconcile, saveDraft, startExam, submitPractice } from '../src/domain/session.ts'
import { decodeState } from '../src/domain/storage.ts'
import { textScale } from '../src/domain/text-settings.ts'
import type { Task } from '../src/domain/types.ts'

const bank = parseBank(JSON.parse(readFileSync(new URL('../src/data/tasks.json', import.meta.url), 'utf8')))
  .toSorted((left, right) => left.number - right.number)
const at = new Date(2026, 10, 28, 11).getTime()
const getTask = (id: string) => bank.find((task) => task.id === id)!
const correct = (task: Task) => task.fields.map((field) => field.expected)

test('проверка чисел, текста и нескольких полей', () => {
  const task: Task = { ...getTask('kege-13-10001'), fields: [
    { label: 'Первое число', kind: 'number', expected: '5' },
    { label: 'Второе число', kind: 'number', expected: '38' },
  ] }
  assert.equal(checkAnswer(task, [' +005,00 ', '38']), true)
  assert.equal(checkAnswer(task, ['5', '']), false)
  assert.equal(checkAnswer(task, ['5']), false)
  assert.equal(checkAnswer(task, ['0x5', '38']), false)
  assert.equal(checkAnswer(getTask('kege-01-30005'), [' едажвгби ']), true)
  assert.equal(checkAnswer(getTask('kege-04-10001'), ['0100']), false)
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
  const task = getTask('kege-01-10001')
  assert.throws(() => parseBank([task, task]), /id/)
  assert.throws(() => parseBank([{ ...task, source: { label: 'Ссылка', url: 'javascript:bad' } }]), /источник/)
  assert.throws(() => parseBank([{ ...task, attachments: [{ label: 'Файл', path: 'attachments/../secret.txt' }] }]), /вложения/)
  assert.throws(() => parseBank([{ ...task, prompt: '[картинка: https://example.org/remote.png]' }]), /рисунку/)
})

test('авторские задания дополняют импортированные до 15 на каждый номер', () => {
  const imported = bank.filter((task) => task.id.startsWith('kege-'))
  assert.equal(imported.length, 2220)
  assert.ok(imported.every((task) => task.source))
  for (let number = 1; number <= 27; number++) {
    const importedCount = imported.filter((task) => task.number === number).length
    assert.equal(bank.filter((task) => task.number === number).length, Math.max(15, importedCount), `№ ${number}`)
  }
  assert.ok(bank.filter((task) => task.id.startsWith('kege-10-')).every((task) => task.number === 13))
  assert.ok(bank.filter((task) => task.id.startsWith('kege-13-')).every((task) => task.number === 23))
  const code = getTask('kege-04-10001')
  assert.equal(checkAnswer(code, ['100']), true)
  assert.equal(checkAnswer(code, ['0100']), false)
  assert.match(getTask('kege-02-10002').prompt, /1 │ 0 │ 0 │ 1 │ 0/)
  assert.equal(checkAnswer(getTask('kege-02-10002'), ['zywx']), true)
  assert.match(getTask('kege-12-10004').prompt, /q2, 1 → 0, L, q3/)
  assert.equal(checkAnswer(getTask('kege-12-10004'), ['3049']), true)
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
  for (const id of ['kege-01-10001', 'kege-01-10002', 'kege-04-10002', 'kege-01-10002']) submit(id)
  let solved = firstSolves(state.attempts)
  assert.equal(summary(solved, at).rank.name, 'Новичок')
  assert.equal(summary(solved, at).next?.remainingNumbers, 1)
  assert.equal(summary(solved, at).next?.remainingWeight, 0)
  assert.equal(sectionProgress(bank, solved, 1).count, 2)
  assert.equal(sectionProgress(bank, solved, 1).weight, 4)
  assert.equal(summary(solved, at).xp, 60)
  submit('kege-05-10001')
  solved = firstSolves(state.attempts)
  assert.equal(summary(solved, at).rank.name, 'Бронза')
  assert.equal(summary(solved, at).streak, 1)
})

test('после перезагрузки пробник хранит вариант, позицию и срок, а на дедлайне засчитывается один раз', () => {
  const task = getTask('kege-01-10001')
  let state = reconcile(emptyState(), bank, at)
  state = submitPractice(state, task, correct(task), at)
  state = startExam(state, bank, at, 'first')
  const deadline = state.exam!.endsAt
  state = saveDraft(state, 'first', task.id, 0, '9')
  state = saveDraft(state, 'first', 'kege-04-10001', 0, '100')
  state = saveDraft(state, 'first', 'kege-05-10001', 0, '999')
  state = saveDraft(state, 'first', 'kege-13-10001', 0, '5')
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
  for (const id of ['kege-01-10001', 'kege-04-10001', 'kege-01-10001']) {
    const task = getTask(id)
    state = submitPractice(state, task, correct(task), sunday)
  }
  const reloaded = reconcile(decodeState(JSON.stringify(state)), bank, monday)
  assert.equal(leagueStats(reloaded, localDay(sunday)).points, 25)
  assert.equal(leagueStats(reloaded, localDay(monday)).points, 0)
  assert.equal(summary(firstSolves(reloaded.attempts), monday).streak, 1)
  const task = getTask('kege-05-10001')
  const solved = firstSolves(submitPractice(reloaded, task, correct(task), monday).attempts)
  assert.equal(summary(solved, monday).streak, 2)
})

test('истечение за полночь закрывает пробник по сохранённому сроку', () => {
  const beforeMidnight = new Date(2026, 10, 29, 23, 20).getTime()
  const nextDay = new Date(2026, 10, 30, 8).getTime()
  let state = reconcile(emptyState(), bank, beforeMidnight)
  state = startExam(state, bank, beforeMidnight, 'late')
  state = saveDraft(state, 'late', 'kege-01-10001', 0, '9')
  state = reconcile(state, bank, nextDay)
  assert.equal(state.attempts[0].day, localDay(beforeMidnight))
  assert.equal(leagueStats(state, localDay(beforeMidnight)).points, 15)
  assert.equal(leagueStats(state, localDay(nextDay)).points, 0)
})

test('свой вариант сохраняет выбранные задачи, в том числе задачи одного номера', () => {
  const ids = ['kege-01-10002', 'kege-01-10001', 'kege-01-10002', 'unknown']
  const state = reconcile(emptyState(), bank, at)
  assert.equal(startExam(state, bank, at, 'empty', []).exam, null)
  const exam = startExam(state, bank, at, 'custom', ids)
  const restored = reconcile(decodeState(JSON.stringify(exam)), [], at + 1000)
  assert.deepEqual(restored.exam?.tasks.map((task) => task.id), ['kege-01-10001', 'kege-01-10002'])
})

test('полный пробник подбирает один вариант каждого номера и сохраняет состав и срок', () => {
  const plan = fullExamPlan(bank, () => 0)
  const alternate = bank.find((task) => task.number === 2 && task.id !== plan[1].id)!
  assert.deepEqual(plan.map((task) => task.number), Array.from({ length: 27 }, (_, index) => index + 1))
  assert.notDeepEqual(fullExamPlan(bank, () => 0.99).map((task) => task.id), plan.map((task) => task.id))
  assert.deepEqual(fullExamPlan(bank.filter((task) => task.number !== 27)), [])
  const ids = plan.map((task) => task.id)
  const state = emptyState()
  assert.equal(startExam(state, bank, at, 'partial', ids.slice(1), 'full'), state)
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
  for (const [id, time] of [['kege-01-10001', at], ['kege-04-10001', at], ['kege-05-10002', tomorrow]] as const) {
    const task = getTask(id)
    const entry: Task = time === tomorrow ? { ...task, difficulty: 'hard' } : task
    state = submitPractice(state, entry, correct(entry), time)
  }
  assert.deepEqual(achievements(firstSolves(state.attempts)).map(({ day }) => day),
    [localDay(at), localDay(tomorrow), localDay(tomorrow), localDay(at)])
})

test('подбор по счётчикам учитывает количество и не повторяет задания', () => {
  const plan = customExamPlan(bank, { 1: 2, 4: 1 }, () => 0)
  assert.deepEqual(plan.map((task) => task.number), [1, 1, 4])
  assert.equal(new Set(plan.map((task) => task.id)).size, plan.length)
  assert.equal(customExamPlan(bank, { 4: 1000 }, () => 0).length, bank.filter((task) => task.number === 4).length)
})

test('масштаб текста учитывает прежние настройки и пределы нового регулятора', () => {
  assert.equal(textScale({ text: 'small', contrast: false }), 87.5)
  assert.equal(textScale({ text: 'large', contrast: false }), 112.5)
  assert.equal(textScale({ text: 'large', contrast: false, scale: 106 }), 105)
  assert.equal(textScale({ text: 'normal', contrast: false, scale: 160 }), 150)
})
