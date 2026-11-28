import { Compiler } from './Compiler.tsx'
import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, BookOpen, Check, ListFilter, Search, X } from 'lucide-react'
import { tasks } from '../data/bank.ts'
import { difficulties, topics } from '../data/config.ts'
import { isComplete } from '../domain/answers.ts'
import { firstSolves } from '../domain/progress.ts'
import { submitPractice } from '../domain/session.ts'
import type { Attempt, Difficulty, Task } from '../domain/types.ts'
import { DifficultyTag, difficultyOrder, TaskText } from './shared.tsx'
import type { Commit } from './useProgress.ts'

function PracticeCard({ task, done, last, commit }: { task: Task; done: boolean; last?: Attempt; commit: Commit }) {
  const id = useId()
  const [answer, setAnswer] = useState<string[]>(() => task.fields.map(() => ''))
  const [showAnswer, setShowAnswer] = useState(false)
  const [feedback, setFeedback] = useState<{ message: string; tone: string }>()
  const [invalid, setInvalid] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    if (!isComplete(task, answer)) {
      setInvalid(true)
      setFeedback({ message: 'Заполни все поля ответа.', tone: 'incorrect' })
      return
    }
    setInvalid(false)
    setBusy(true)
    let alreadySolved = false
    const next = await commit((state, now) => {
      alreadySolved = state.attempts.some((entry) => entry.taskId === task.id && entry.correct)
      return submitPractice(state, task, answer, now)
    })
    const correct = next?.attempts.at(-1)?.correct
    setFeedback(next ? correct ? {
      message: alreadySolved ? 'Верно! Задача уже учтена в прогрессе.' : `Верно! +${difficulties[task.difficulty].xp} XP. Прогресс обновлён.`,
      tone: 'correct',
    } : { message: 'Пока неверно. Можно попробовать ещё раз.', tone: 'incorrect' }
      : { message: 'Попытку не удалось сохранить.', tone: 'incorrect' })
    setBusy(false)
  }

  return <article id={`task-${task.id}`} className="panel content-card task-card" aria-labelledby={`${id}-title`}>
    <div className="chips"><span className="chip violet">№ {task.number}</span><DifficultyTag difficulty={task.difficulty} />
      {task.demo && <span className="chip">Демозадание</span>}
      {done && <span className="chip success"><Check size={14} aria-hidden="true" /> Решено</span>}
    </div>
    <h3 id={`${id}-title`} tabIndex={-1}>{task.title}</h3>
    <TaskText task={task} />
    <form onSubmit={submit} noValidate aria-label={`Ответ на задание «${task.title}»`}>
      <div className="answer-fields">
        {task.fields.map((field, index) => <label key={index}>{field.label}
          <input type="text" autoComplete="off" spellCheck={false}
            value={answer[index]} aria-invalid={invalid && !answer[index].trim()} required
            aria-describedby={`${id}-feedback`}
            onChange={(event) => {
              const value = event.target.value
              setAnswer((previous) => previous.map((text, i) => i === index ? value : text))
            }} />
        </label>)}
      </div>
      <div className="actions">
        <button type="submit" className="button primary" disabled={busy}>Проверить ответ <ArrowRight size={17} aria-hidden="true" /></button>
        <button type="button" className="button subtle" aria-expanded={showAnswer} aria-controls={`${id}-expected`}
          onClick={() => setShowAnswer((visible) => !visible)}>{showAnswer ? 'Скрыть ответ' : 'Показать ответ'}</button>
      </div>
      <div className="practice-answer" id={`${id}-expected`} hidden={!showAnswer}>
        {showAnswer && <dl className="result-answers">
          {task.fields.map((field, index) => <div key={index}>
            <dt>{task.fields.length === 1 ? 'Верный ответ' : field.label}</dt>
            <dd><strong>{field.expected}</strong></dd>
          </div>)}
        </dl>}
      </div>
      <p className={`feedback ${feedback?.tone ?? ''}`} role="status" id={`${id}-feedback`}>{feedback?.message}</p>
      {!feedback && last && <p className="muted last-attempt">Последняя попытка: {last.correct ? 'верно' : 'неверно'}</p>}
    </form>
  </article>
}

export function Catalog({ number, taskId, attempts, commit }: { number?: number; taskId?: string; attempts: Attempt[]; commit: Commit }) {
  const [showCompiler, setShowCompiler] = useState(false)
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all')
  const [status, setStatus] = useState<'all' | 'solved' | 'unsolved'>('all')
  const [expanded, setExpanded] = useState<{ filter: string; limit: number }>()
  useEffect(() => {
    if (!taskId) return
    const frame = requestAnimationFrame(() => {
      document.getElementById(`task-${taskId}`)?.querySelector('h3')?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [taskId])
  const solved = firstSolves(attempts)
  const last = new Map(attempts.map((attempt) => [attempt.taskId, attempt]))
  const visible = tasks.filter((task) => (number === undefined || task.number === number)
    && (difficulty === 'all' || task.difficulty === difficulty)
    && (status === 'all' || (status === 'solved') === solved.has(task.id)))
  const filter = `${number ?? 'all'}/${difficulty}/${status}`
  const pageSize = 20
  const linkedIndex = taskId ? visible.findIndex((task) => task.id === taskId) : -1
  const limit = Math.max(expanded?.filter === filter ? expanded.limit : pageSize, linkedIndex + 1)
  const bankHasNumber = tasks.some((task) => number === undefined || task.number === number)
  const setNumber = (value: string) => { window.location.hash = value === 'all' ? '#catalog' : `#catalog/${value}` }
  const reset = () => { setStatus('all'); setDifficulty('all'); setNumber('all') }

  return <>
    <div className="page-intro"><span className="kicker"><BookOpen size={18} aria-hidden="true" /> КАТАЛОГ</span>
      <h1 tabIndex={-1}>Тренировка по номерам</h1>
      <p>Выбери номер ЕГЭ и проверь решение.</p>
    </div>
    <details className="inline-compiler" onToggle={(event) => { if (event.currentTarget.open) setShowCompiler(true) }}>
      <summary>Открыть песочницу Python</summary>
      {showCompiler && <Compiler embedded />}
    </details>
    <section className="panel content-card catalog-panel" aria-label="Номера ЕГЭ">
      <div className="section-head"><h2>Номера ЕГЭ</h2><span className="muted">Решено / в банке</span></div>
      <div className="number-grid">
        {topics.map((topic, index) => {
          const n = index + 1
          const bucket = tasks.filter((task) => task.number === n)
          const done = bucket.filter((task) => solved.has(task.id)).length
          const display = String(n).padStart(2, '0')
          return <a key={n} href={`#catalog/${n}`} aria-current={number === n ? 'true' : undefined}
            className={`number-tile ${!bucket.length ? 'no-tasks' : ''}`}>
            <strong>{display}</strong>{' '}<span>{done}/{bucket.length}</span><span className="sr-only"> · {topic}. Решено {done} из {bucket.length}.</span>
          </a>
        })}
      </div>
    </section>

    <section className="catalog-list" aria-labelledby="tasks-title">
      <div className="section-head">
        <h2 id="tasks-title">{number ? `№ ${number} · ${topics[number - 1]}` : 'Все задания'}</h2>
        <span className="muted" role="status">Найдено задач: {visible.length}</span>
      </div>
      <div className="filters panel content-card" aria-label="Фильтры каталога">
        <ListFilter size={21} aria-hidden="true" />
        <label>Номер <select value={number ?? 'all'} onChange={(event) => setNumber(event.target.value)}>
          <option value="all">Все номера</option>{topics.map((topic, index) => <option key={topic} value={index + 1}>№ {index + 1} · {topic}</option>)}
        </select></label>
        <label>Сложность <select value={difficulty} onChange={(event) => setDifficulty(event.target.value as typeof difficulty)}>
          <option value="all">Любая</option>{difficultyOrder.map((key) => <option key={key} value={key}>{difficulties[key].label}</option>)}
        </select></label>
        <label>Статус <select value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
          <option value="all">Все</option><option value="solved">Решённые</option><option value="unsolved">Нерешённые</option>
        </select></label>
        {(number || difficulty !== 'all' || status !== 'all') && <button type="button" className="button subtle" onClick={reset}><X size={16} aria-hidden="true" /> Сбросить</button>}
      </div>
      {visible.length ? <div className="tasks">{visible.slice(0, limit).map((task) => <PracticeCard key={task.id} task={task} done={solved.has(task.id)} last={last.get(task.id)} commit={commit} />)}</div> :
        <div className="panel empty"><Search size={26} aria-hidden="true" /><h3>{bankHasNumber ? 'Задания не найдены' : 'Для этого номера пока нет задач'}</h3>
          <p>{bankHasNumber ? 'Попробуй изменить сложность или статус.' : 'Выбери другой номер или открой весь каталог.'}</p>
          <button className="button subtle" type="button" onClick={reset}>Показать все задачи</button></div>}
      {limit < visible.length && <div className="actions">
        <button className="button subtle" type="button" onClick={() => {
          setExpanded({ filter, limit: limit + pageSize })
          requestAnimationFrame(() => document.getElementById(`task-${visible[limit].id}`)?.querySelector('h3')?.focus())
        }}>Показать ещё {Math.min(pageSize, visible.length - limit)}</button>
      </div>}
    </section>
  </>
}
