export type Difficulty = 'easy' | 'medium' | 'hard'

export type AnswerField = { label: string; expected: string } & (
  | { kind: 'number'; tolerance?: number }
  | { kind: 'text'; ignoreCase?: boolean; collapseSpaces?: boolean }
)

export interface Task {
  id: string
  number: number
  title: string
  difficulty: Difficulty
  prompt: string
  fields: AnswerField[]
  demo?: boolean
  source?: { label: string; url: string }
  attachments?: { label: string; path: string }[]
}

export interface Attempt {
  taskId: string
  number: number
  difficulty: Difficulty
  answer: string[]
  correct: boolean
  at: number
  day: string
  mode: 'practice' | 'exam'
}

export interface Exam {
  id: string
  title: string
  tasks: Task[]
  endsAt: number
  drafts: Record<string, string[]>
  position: number
}

export interface ExamResult {
  id: string
  title: string
  finishedAt: number
  expired: boolean
  entries: { task: Task; answer: string[]; status: 'correct' | 'incorrect' | 'skipped' }[]
}

export interface Goal {
  id: string
  title: string
  taskIds: string[]
  target: number
  points: number
}

export interface ProgressState {
  version: 1
  attempts: Attempt[]
  exam: Exam | null
  result: ExamResult | null
  daily: { day: string; goals: Goal[] } | null
  rewards: Record<string, { week: string; points: number }>
  settings: { text: 'small' | 'normal' | 'large' | 'larger'; scale?: number; font?: 'manrope' | 'system' | 'mono'; contrast: boolean; colorSafe?: boolean; theme?: 'light' | 'dark'; accessHidden?: boolean }
}
