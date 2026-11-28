import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CircleCheck, CircleHelp, CircleX, Clock3, Flag, ListChecks, Timer } from 'lucide-react'
import { examConfig } from '../data/config.ts'
import { tasks } from '../data/bank.ts'
import { isComplete } from '../domain/answers.ts'
import { examPlan, finishExam, moveExam, saveDraft, startExam } from '../domain/session.ts'
import type { Exam as ActiveExam, ExamResult, ProgressState } from '../domain/types.ts'
import { DifficultyTag, TaskText } from './shared.tsx'
import type { Commit } from './useProgress.ts'

const statuses = {
  correct: { label: 'Верно', icon: CircleCheck },
  incorrect: { label: 'Ошибка', icon: CircleX },
  skipped: { label: 'Пропуск', icon: CircleHelp },
}

function Countdown({ endsAt }: { endsAt: number }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    const timer = window.setInterval(tick, 250)
    return () => window.clearInterval(timer)
  }, [endsAt])
  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000))
  const minutes = Math.floor(remaining / 60)
  const seconds = remaining % 60
  return <div className={`time-box ${remaining < 60 ? 'urgent' : ''}`} role="timer" aria-live="off" aria-label={`Осталось ${minutes} мин. ${seconds} сек.`}>
    <Clock3 size={21} aria-hidden="true" /><span aria-hidden="true">{String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}</span>
  </div>
}

function Active({ exam, commit }: { exam: ActiveExam; commit: Commit }) {
  const task = exam.tasks[exam.position]
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const answered = exam.tasks.filter((entry) => isComplete(entry, exam.drafts[entry.id] ?? [])).length
  async function move(index: number) {
    const state = await commit((current) => moveExam(current, exam.id, index))
    if (state?.exam?.id === exam.id) title.current?.focus()
  }

  return <>
    <div className="page-intro exam-intro"><div><span className="kicker"><Timer size={18} aria-hidden="true" /> ПРОБНИК</span>
      <h1 tabIndex={-1}>{exam.title}</h1>
      <p>Заполнено {answered} из {exam.tasks.length}. Ответы сохраняются автоматически.</p></div>
      <Countdown endsAt={exam.endsAt} />
    </div>
    <nav className="panel content-card exam-nav" aria-label="Задания пробника">
      {exam.tasks.map((entry, index) => {
        const filled = isComplete(entry, exam.drafts[entry.id] ?? [])
        const number = String(entry.number).padStart(2, '0')
        const status = filled ? 'Готово' : 'Открыть'
        return <button className="number-tile" type="button" key={entry.id} aria-current={index === exam.position ? 'step' : undefined}
          onClick={() => void move(index)}>
          <strong>{number}</strong>{' '}<span>{status}</span><span className="sr-only"> · номер {entry.number} · {entry.title}: {filled ? 'ответ заполнен' : 'нужен ответ'}</span>
        </button>
      })}
    </nav>
    <article className="panel content-card task-card exam-task" aria-labelledby="exam-task-title">
      <div className="chips"><span className="chip violet">№ {task.number}</span><DifficultyTag difficulty={task.difficulty} />
        {task.demo && <span className="chip">Демозадание</span>}</div>
      <h2 ref={title} tabIndex={-1} id="exam-task-title">{task.title}</h2>
      <TaskText task={task} />
      <div className="answer-fields" key={task.id}>
        {task.fields.map((field, index) => <label key={index}>{field.label}
          <input type="text" autoComplete="off" spellCheck={false}
            defaultValue={exam.drafts[task.id]?.[index] ?? ''}
            onChange={(event) => {
              const value = event.target.value
              void commit((state) => saveDraft(state, exam.id, task.id, index, value))
            }} />
        </label>)}
      </div>
      <div className="actions exam-actions">
        <button className="button subtle" type="button" disabled={exam.position === 0} onClick={() => void move(exam.position - 1)}><ArrowLeft size={17} aria-hidden="true" /> Назад</button>
        <button className="button primary" type="button" disabled={exam.position === exam.tasks.length - 1} onClick={() => void move(exam.position + 1)}>Далее <ArrowRight size={17} aria-hidden="true" /></button>
      </div>
    </article>
    <button className="button subtle finish-button" type="button" onClick={() => dialog.current?.showModal()}><Flag size={17} aria-hidden="true" /> Завершить пробник</button>
    <dialog ref={dialog} className="panel dialog" aria-labelledby="finish-title">
      <h2 id="finish-title">Завершить пробник?</h2>
      <p>После завершения откроются результаты. Заполнено {answered} из {exam.tasks.length} заданий.</p>
      <div className="actions">
        <button className="button subtle" type="button" onClick={() => dialog.current?.close()}>Продолжить решение</button>
        <button className="button primary" type="button" onClick={() => {
          dialog.current?.close()
          void commit((state, now) => finishExam(state, tasks, exam.id, now))
        }}>Завершить и проверить</button>
      </div>
    </dialog>
  </>
}

function Results({ result }: { result: ExamResult }) {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => { title.current?.focus() }, [result.id])
  return <>
    <div className="page-intro"><span className="kicker"><Flag size={18} aria-hidden="true" /> ПРОБНИК ЗАВЕРШЁН</span>
      <h1 ref={title} tabIndex={-1}>Результаты пробника</h1>
      <p>{result.expired ? 'Время истекло. Проверены сохранённые ответы.' : 'Ответы проверены. Верные решения учтены в общем прогрессе.'}</p>
    </div>
    <div className="result-summary" aria-label="Итоги проверки">
      {Object.entries(statuses).map(([key, { label, icon: Icon }]) =>
        <div className={`panel result-stat ${key}`} key={key}><Icon aria-hidden="true" size={22} /><strong>{result.entries.filter((entry) => entry.status === key).length}</strong> {label}</div>)}
    </div>
    <ul className="result-list">
      {result.entries.map(({ task, answer, status }) => {
        const { icon: Icon, label } = statuses[status]
        return <li className="panel content-card" key={task.id}>
          <div className="section-head"><h2>№ {task.number} · {task.title}</h2><span className={`chip ${status}`}><Icon aria-hidden="true" size={15} /> {label}</span></div>
          <dl className="result-answers">{task.fields.map((field, i) => <div key={i}>
            <dt>{field.label}</dt><dd>Твой ответ: <strong>{answer[i]?.trim() || 'Пусто'}</strong></dd><dd>Верный ответ: <strong>{field.expected}</strong></dd>
          </div>)}</dl>
        </li>
      })}
    </ul>
  </>
}

export function Exam({ state, commit }: { state: ProgressState; commit: Commit }) {
  const plan = examPlan(tasks)
  const [starting, setStarting] = useState(false)
  const [custom, setCustom] = useState(false)
  const [selected, setSelected] = useState(() => new Set(plan.map((task) => task.id)))
  const chosen = custom ? tasks.filter((task) => selected.has(task.id)) : plan
  const examId = state.exam?.id
  useEffect(() => {
    if (examId) document.querySelector<HTMLElement>('.exam-intro h1')?.focus()
  }, [examId])
  if (state.exam) return <Active exam={state.exam} commit={commit} />
  return <>
    {state.result ? <Results result={state.result} /> :
      <div className="page-intro"><span className="kicker"><Timer size={18} aria-hidden="true" /> ПРОБНИК</span>
        <h1 tabIndex={-1}>{examConfig.title}</h1>
        <p>Короткая тренировка в формате экзамена с таймером и проверкой после завершения.</p>
      </div>}
    <section className="panel content-card exam-plan" aria-labelledby="plan-title">
      <div className="section-head"><h2 id="plan-title">{state.result ? 'Новая попытка' : 'Состав варианта'}</h2></div>
      {tasks.length ? <>
        <label className="checkbox-label"><input type="checkbox" checked={custom} onChange={(event) => setCustom(event.target.checked)} /> Выбрать задания самостоятельно</label>
        {custom && <fieldset className="plan-picker">
          <legend>Задания для мини-пробника</legend>
          {tasks.map((task) => <label key={task.id} className="checkbox-label"><input type="checkbox"
            checked={selected.has(task.id)} onChange={(event) => {
              const checked = event.target.checked
              setSelected((previous) => {
                const next = new Set(previous)
                if (checked) next.add(task.id)
                else next.delete(task.id)
                return next
              })
            }} /> № {task.number} · {task.title}</label>)}
        </fieldset>}
        <div className="plan-details"><span><ListChecks size={19} aria-hidden="true" /> Заданий: {chosen.length}</span>
          <span><Clock3 size={19} aria-hidden="true" /> {examConfig.minutes} минут</span></div>
        <ol className="plan-list">{chosen.map((task) => <li key={task.id}><span>№ {task.number} · {task.title}</span><DifficultyTag difficulty={task.difficulty} /></li>)}</ol>
        <button className="button primary" type="button" disabled={starting || !chosen.length} onClick={async () => {
          setStarting(true)
          await commit((current, now) => startExam(current, tasks, now, crypto.randomUUID?.() ?? String(now), custom ? [...selected] : undefined))
          setStarting(false)
        }}>Начать мини-пробник <ArrowRight size={18} aria-hidden="true" /></button>
      </> : <p>Для пробника пока нет заданий.</p>}
    </section>
  </>
}
