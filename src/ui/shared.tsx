import { Narrator } from './Narrator.tsx'
import { Download } from 'lucide-react'
import { androidBridge } from '../domain/android.ts'
import { difficulties } from '../data/config.ts'
import type { Difficulty, Task } from '../domain/types.ts'

export const difficultyOrder: Difficulty[] = ['easy', 'medium', 'hard']

export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const current = Math.min(value, max)
  return <div className="meter" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={current}>
    <span style={{ width: `${max ? (current / max) * 100 : 0}%` }} />
  </div>
}

export function DifficultyTag({ difficulty }: { difficulty: Difficulty }) {
  return <span className={`chip difficulty ${difficulty}`}>{difficulties[difficulty].label}</span>
}

export function TaskText({ task }: { task: Task }) {
  return <>
    <p className="task-prompt">{task.prompt}</p>
    <Narrator key={task.id} text={`Задание ${task.number}. ${task.title}. ${task.prompt}`} />
    {Boolean(task.attachments?.length) && <ul className="attachments">
      {task.attachments?.map(({ label, path }) => <li key={path}>
        <a href={import.meta.env.BASE_URL + path} download onClick={androidBridge && ((event) => {
          event.preventDefault()
          androidBridge?.saveAttachment(path)
        })}><Download size={16} aria-hidden="true" />{label}</a>
      </li>)}
    </ul>}
    {task.source && <p className="task-source">Источник <a href={task.source.url} target="_blank" rel="noreferrer">{task.source.label}</a></p>}
  </>
}
