import { examConfig, fullExamConfig } from '../data/config.ts'
import { checkAnswer, isComplete } from './answers.ts'
import { chooseGoals, firstSolves, goalCount, localDay, weekForDay } from './progress.ts'
import type { Attempt, ExamResult, ProgressState, Task } from './types.ts'

export function emptyState(): ProgressState {
  return {
    version: 1, attempts: [], exam: null, result: null, daily: null, rewards: {},
    settings: { text: 'normal', contrast: false },
  }
}

export function examPlan(bank: Task[]) {
  const selected = examConfig.taskIds.flatMap((id) => bank.filter((task) => task.id === id))
  return [...new Map(selected.map((task) => [task.number, task])).values()]
}

export function fullExamPlan(bank: Task[], random = Math.random): Task[] {
  const groups = fullExamConfig.numbers.map((number) => bank.filter((task) => task.number === number))
  if (groups.some((group) => !group.length)) return []
  return groups.map((group) => group[Math.floor(random() * group.length)])
}

export function customExamPlan(bank: Task[], counts: Partial<Record<number, number>>, random = Math.random): Task[] {
  const selected: Task[] = []
  for (const number of fullExamConfig.numbers) {
    const count = counts[number] ?? 0
    if (!Number.isInteger(count) || count <= 0) continue
    const group = bank.filter((task) => task.number === number)
    const limit = Math.min(count, group.length)
    for (let index = 0; index < limit; index++) {
      const [task] = group.splice(Math.floor(random() * group.length), 1)
      selected.push(task)
    }
  }
  return selected
}

function attemptFor(task: Task, answer: string[], at: number, mode: Attempt['mode']): Attempt {
  return {
    taskId: task.id, number: task.number, difficulty: task.difficulty,
    answer, correct: checkAnswer(task, answer), at, day: localDay(at), mode,
  }
}

function rewardDaily(state: ProgressState) {
  const daily = state.daily
  if (!daily) return state
  const solved = firstSolves(state.attempts)
  const missing = daily.goals.filter((goal) => !state.rewards[`${daily.day}/${goal.id}`]
    && goalCount(goal, daily.day, solved) === goal.target)
  if (!missing.length) return state
  const week = weekForDay(daily.day)
  const rewards = { ...state.rewards }
  for (const goal of missing) rewards[`${daily.day}/${goal.id}`] = { week, points: goal.points }
  return { ...state, rewards }
}

function forDay(state: ProgressState, bank: Task[], at: number) {
  const day = localDay(at)
  return state.daily?.day === day ? state : {
    ...state, daily: { day, goals: chooseGoals(bank, firstSolves(state.attempts)) },
  }
}

function gradeExam(state: ProgressState, bank: Task[], now: number): ProgressState {
  const exam = state.exam
  if (!exam) return state
  const expired = now >= exam.endsAt
  const at = expired ? exam.endsAt : now
  const attempts: Attempt[] = []
  const entries = exam.tasks.map((task): ExamResult['entries'][number] => {
    const answer = exam.drafts[task.id] ?? []
    if (!answer.some((value) => value.trim())) return { task, answer, status: 'skipped' }
    const attempt = attemptFor(task, answer, at, 'exam')
    attempts.push(attempt)
    return { task, answer, status: attempt.correct ? 'correct' : 'incorrect' }
  })
  const result = { id: exam.id, title: exam.title, finishedAt: at, expired, entries }
  const prepared = forDay(state, bank, at)
  return rewardDaily({ ...prepared, exam: null, result, attempts: [...state.attempts, ...attempts] })
}

export function reconcile(state: ProgressState, bank: Task[], now: number) {
  const current = state.exam && now >= state.exam.endsAt ? gradeExam(state, bank, now) : state
  return forDay(current, bank, now)
}

export function submitPractice(state: ProgressState, task: Task, answer: string[], at: number) {
  if (!isComplete(task, answer)) return state
  return rewardDaily({ ...state, attempts: [...state.attempts, attemptFor(task, answer, at, 'practice')] })
}

export function startExam(state: ProgressState, bank: Task[], at: number, id: string, selectedIds?: string[], format: 'mini' | 'full' = 'mini') {
  const ids = selectedIds && new Set(selectedIds)
  const tasks = ids ? bank.filter((task) => ids.has(task.id)) : examPlan(bank)
  if (state.exam || !tasks.length) return state
  if (format === 'full') {
    const numbers = new Set(tasks.map((task) => task.number))
    if (tasks.length !== fullExamConfig.numbers.length || !fullExamConfig.numbers.every((number) => numbers.has(number))) return state
    tasks.sort((left, right) => left.number - right.number)
  }
  const { title, minutes } = format === 'full' ? fullExamConfig : examConfig
  return {
    ...state,
    exam: { id, title, tasks, endsAt: at + minutes * 60_000, drafts: {}, position: 0 },
  }
}

export function saveDraft(state: ProgressState, examId: string, taskId: string, field: number, value: string) {
  const exam = state.exam
  if (!exam || exam.id !== examId) return state
  const task = exam.tasks.find((entry) => entry.id === taskId)
  if (!task?.fields[field]) return state
  const answer = task.fields.map((_, index) => index === field ? value : exam.drafts[taskId]?.[index] ?? '')
  return { ...state, exam: { ...exam, drafts: { ...exam.drafts, [taskId]: answer } } }
}

export function moveExam(state: ProgressState, examId: string, position: number) {
  const exam = state.exam
  if (!exam || exam.id !== examId || !exam.tasks[position]) return state
  return { ...state, exam: { ...exam, position } }
}

export function finishExam(state: ProgressState, bank: Task[], examId: string, now: number) {
  return state.exam?.id === examId ? gradeExam(state, bank, now) : state
}
