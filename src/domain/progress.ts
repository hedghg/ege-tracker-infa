import { dailyConfig, difficulties, league, progressConfig, topics } from '../data/config.ts'
import type { Attempt, Difficulty, Goal, ProgressState, Task } from './types.ts'

export function localDay(time: number) {
  const date = new Date(time)
  const twoDigits = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`
}

function dateForDay(day: string) {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date, 12)
}

function shiftDay(day: string, offset: number) {
  const date = dateForDay(day)
  date.setDate(date.getDate() + offset)
  return localDay(date.getTime())
}

export function weekForDay(day: string) {
  return shiftDay(day, -((dateForDay(day).getDay() + 6) % 7))
}

export function firstSolves(attempts: Attempt[]) {
  const solved = new Map<string, Attempt>()
  for (const attempt of attempts) {
    if (attempt.correct && !solved.has(attempt.taskId)) solved.set(attempt.taskId, attempt)
  }
  return solved
}

export function sectionProgress(bank: Task[], solved: Map<string, Attempt>, number: number) {
  const pool = bank.filter((task) => task.number === number)
  const done = pool.filter((task) => solved.has(task.id))
  const goal = Math.min(progressConfig.goalsByNumber[number] ?? progressConfig.defaultGoal,
    pool.reduce((sum, task) => sum + difficulties[task.difficulty].weight, 0))
  const weight = done.reduce((sum, task) => sum + difficulties[task.difficulty].weight, 0)
  const byDifficulty = (difficulty: Difficulty) => ({
    count: done.filter((task) => task.difficulty === difficulty).length,
    total: pool.filter((task) => task.difficulty === difficulty).length,
  })
  return { pool: pool.length, count: done.length, goal, weight, byDifficulty }
}

export function summary(solved: Map<string, Attempt>, time: number) {
  const entries = [...solved.values()]
  const weight = entries.reduce((sum, task) => sum + difficulties[task.difficulty].weight, 0)
  const xp = entries.reduce((sum, task) => sum + difficulties[task.difficulty].xp, 0)
  const days = new Set(entries.map(({ day }) => day))
  const counts = new Map<number, number>()
  for (const task of entries) counts.set(task.number, (counts.get(task.number) ?? 0) + 1)
  const covered = (minimum: number) => [...counts.values()].filter((count) => count >= minimum).length
  const rank = progressConfig.ranks.findLastIndex((r) => weight >= r.weight && covered(r.perNumber) >= r.numbers)
  const next = progressConfig.ranks[rank + 1]
  const today = localDay(time)
  let day = days.has(today) ? today : shiftDay(today, -1)
  let streak = 0
  while (days.has(day)) {
    streak += 1
    day = shiftDay(day, -1)
  }
  return {
    xp, weight, streak, numbers: counts.size,
    rank: progressConfig.ranks[rank],
    next: next ? {
      ...next,
      remainingWeight: Math.max(0, next.weight - weight),
      remainingNumbers: Math.max(0, next.numbers - covered(next.perNumber)),
    } : undefined,
  }
}

export function chooseGoals(bank: Task[], solved: Map<string, Attempt>): Goal[] {
  const available = bank.filter((task) => !solved.has(task.id))
  if (!available.length) return []
  const goals: Goal[] = [{
    id: 'practice',
    title: available.length === 1 ? 'Реши последнюю доступную задачу' : 'Реши любые две новые задачи',
    taskIds: available.map((task) => task.id),
    target: Math.min(dailyConfig.practiceCount, available.length),
    points: dailyConfig.practicePoints,
  }]
  // Favor a number the student has not solved before.
  const covered = new Set([...solved.values()].map((attempt) => attempt.number))
  const focus = available.find((task) => !covered.has(task.number)) ?? available[0]
  if (available.length > 1) goals.push({
    id: 'focus',
    title: `Реши задачу № ${focus.number}`,
    taskIds: available.filter((task) => task.number === focus.number).map((task) => task.id),
    target: 1,
    points: dailyConfig.focusPoints,
  })
  return goals
}

export function goalCount(goal: Goal, day: string, solved: Map<string, Attempt>) {
  return Math.min(goal.target, goal.taskIds.filter((id) => solved.get(id)?.day === day).length)
}

export function leagueStats(state: ProgressState, day: string) {
  const week = weekForDay(day)
  const points = Object.values(state.rewards).reduce((total, reward) =>
    reward.week === week ? total + reward.points : total, 0)
  const position = league.findLastIndex((rank) => points >= rank.points)
  return { points, tier: league[position], next: league[position + 1], resets: shiftDay(week, 7) }
}

export function achievements(solved: Map<string, Attempt>) {
  const entries = [...solved.values()]
  const daily = new Map<string, Set<number>>()
  for (const { day, number } of entries) {
    if (!daily.has(day)) daily.set(day, new Set())
    daily.get(day)?.add(number)
  }
  return [
    { title: 'Первый шаг', description: 'Первое верное решение', earned: entries.length > 0 },
    { title: 'Три направления', description: 'Верные решения по трём номерам', earned: new Set(entries.map((a) => a.number)).size >= 3 },
    { title: 'Выше сложность', description: 'Первое верное решение сложной задачи', earned: entries.some((a) => a.difficulty === 'hard') },
    { title: 'Продуктивный день', description: 'Два разных номера за один день', earned: [...daily.values()].some((numbers) => numbers.size >= 2) },
  ]
}

export function topicName(number: number) {
  return topics[number - 1]
}
