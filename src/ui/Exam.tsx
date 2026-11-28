import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CircleCheck, CircleHelp, CircleX, Clock3, Flag, Grid2X2, Timer } from 'lucide-react'
import { ExamBuilder } from './ExamBuilder.tsx'
import { tasks } from '../data/bank.ts'
import { isComplete } from '../domain/answers.ts'
import { finishExam, moveExam, saveDraft, startExam } from '../domain/session.ts'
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

function Active({ exam, commit, focusMode }: { exam: ActiveExam; commit: Commit; focusMode: boolean }) {
  const task = exam.tasks[exam.position]
  const dialog = useRef<HTMLDialogElement>(null)
  const navigator = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const missing = exam.tasks.map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => !isComplete(entry, exam.drafts[entry.id] ?? []))
  const answered = exam.tasks.length - missing.length
  async function move(index: number) {
    const state = await commit((current) => moveExam(current, exam.id, index))
    if (state?.exam?.id === exam.id) title.current?.focus()
  }

  function navigation(afterSelect?: () => void) {
    return <nav className="panel content-card exam-nav" aria-label="Задания пробника">
      {exam.tasks.map((entry, index) => {
        const filled = isComplete(entry, exam.drafts[entry.id] ?? [])
        const number = String(entry.number).padStart(2, '0')
        const status = focusMode ? filled ? 'Ответ сохранён' : 'Пусто' : filled ? 'Готово' : 'Открыть'
        return <button className="number-tile" type="button" key={entry.id} aria-current={index === exam.position ? 'step' : undefined}
          onClick={() => { afterSelect?.(); void move(index) }}>
          <strong>{number}</strong>{' '}<span>{status}</span><span className="sr-only"> · номер {entry.number} · {entry.title}</span>
        </button>
      })}
    </nav>
  }

  return <div className={focusMode ? 'active-exam focus-exam' : 'active-exam'}>
    <div className="page-intro exam-intro"><div><span className="kicker"><Timer size={18} aria-hidden="true" /> ПРОБНИК</span>
      <h1 tabIndex={-1}>{exam.title}</h1>
      <p>Заполнено {answered} из {exam.tasks.length}. <span className="exam-save-note">Ответы сохраняются автоматически.</span></p></div>
      <Countdown endsAt={exam.endsAt} />
    </div>
    <div className={focusMode ? 'focus-exam-layout' : undefined}>
    {navigation()}
    <div className={focusMode ? 'focus-exam-content' : undefined}>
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
        {focusMode && <button className="button subtle exam-mobile-picker" type="button" aria-haspopup="dialog" onClick={() => navigator.current?.showModal()}>
          <Grid2X2 size={17} aria-hidden="true" /> Все задания</button>}
        <button className="button primary" type="button" disabled={exam.position === exam.tasks.length - 1} onClick={() => void move(exam.position + 1)}>Далее <ArrowRight size={17} aria-hidden="true" /></button>
      </div>
    </article>
    <button className="button subtle finish-button" type="button" onClick={() => dialog.current?.showModal()}><Flag size={17} aria-hidden="true" /> Завершить пробник</button>
    </div>
    </div>
    {focusMode && <dialog ref={navigator} className="panel dialog exam-picker-dialog" aria-labelledby="exam-picker-title">
      <h2 id="exam-picker-title">Все задания</h2>
      {navigation(() => navigator.current?.close())}
      <button className="button subtle" type="button" onClick={() => navigator.current?.close()}>Закрыть список</button>
    </dialog>}
    <dialog ref={dialog} className="panel dialog" aria-labelledby="finish-title">
      <h2 id="finish-title">Завершить пробник?</h2>
      <p>После завершения откроются результаты. Заполнено {answered} из {exam.tasks.length} заданий.</p>
      {focusMode && missing.length > 0 && <div className="exam-missing">
        <h3>Без полного ответа</h3>
        <ul>{missing.map(({ entry, index }) => <li key={entry.id}>
          <button type="button" className="button subtle" onClick={() => { dialog.current?.close(); void move(index) }}>
            № {entry.number} · {entry.title}
          </button>
        </li>)}</ul>
      </div>}
      <div className="actions">
        <button className="button subtle" type="button" onClick={() => dialog.current?.close()}>Продолжить решение</button>
        <button className="button primary" type="button" onClick={() => {
          dialog.current?.close()
          void commit((state, now) => finishExam(state, tasks, exam.id, now))
        }}>Завершить и проверить</button>
      </div>
    </dialog>
  </div>
}

function Results({ result, review }: { result: ExamResult; review: boolean }) {
  const missed = result.entries.filter((entry) => entry.status !== 'correct')
  const correct = result.entries.filter((entry) => entry.status === 'correct')
  function entries(items: ExamResult['entries']) {
    return <ul className="result-list">
      {items.map(({ task, answer, status }) => {
        const { icon: Icon, label } = statuses[status]
        return <li className="panel content-card" key={task.id}>
          <div className="section-head"><h2>№ {task.number} · {task.title}</h2><span className={`chip ${status}`}><Icon aria-hidden="true" size={15} /> {label}</span></div>
          <dl className="result-answers">{task.fields.map((field, i) => <div key={i}>
            <dt>{field.label}</dt><dd>Твой ответ: <strong>{answer[i]?.trim() || 'Пусто'}</strong></dd><dd>Верный ответ: <strong>{field.expected}</strong></dd>
          </div>)}</dl>
          {review && status !== 'correct' && <a className="button subtle review-link" href={`#catalog/${task.number}`}>Потренировать № {task.number} <ArrowRight size={17} aria-hidden="true" /></a>}
        </li>
      })}
    </ul>
  }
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
    {review ? <>
      <section className="result-review" aria-labelledby="missed-title">
        <h2 id="missed-title">Ошибки и пропуски</h2>
        {missed.length ? entries(missed) : <p className="panel content-card">Все задания решены верно.</p>}
      </section>
      {correct.length > 0 && <section className="result-review" aria-labelledby="correct-title">
        <h2 id="correct-title">Верные ответы</h2>{entries(correct)}
      </section>}
    </> : entries(result.entries)}
  </>
}

export function Exam({ state, commit, focusMode, review, openResult }: {
  state: ProgressState; commit: Commit; focusMode: boolean; review: boolean; openResult: boolean
}) {
  const [visibleResult, setVisibleResult] = useState<string>()
  const [dismissedResult, setDismissedResult] = useState<string>()
  const builder = useRef<HTMLDivElement>(null)
  const focusBuilder = useRef(false)
  const examId = state.exam?.id
  const showResult = Boolean(state.result && !state.exam && (visibleResult === state.result.id
    || (openResult && dismissedResult !== state.result.id)
    || (state.result.expired && dismissedResult !== state.result.id)))
  useEffect(() => {
    if (examId) {
      setVisibleResult(examId)
      window.scrollTo(0, 0)
      document.querySelector<HTMLElement>('.exam-intro h1')?.focus({ preventScroll: true })
    }
    if (!examId && !showResult && focusBuilder.current) {
      focusBuilder.current = false
      builder.current?.querySelector('h1')?.focus()
    }
  }, [examId, showResult])
  if (state.exam) return <Active exam={state.exam} commit={commit} focusMode={focusMode} />
  if (state.result && showResult) {
    const resultId = state.result.id
    return <>
      <button type="button" className="button subtle result-return" onClick={() => {
        focusBuilder.current = true
        setVisibleResult(undefined)
        setDismissedResult(resultId)
        if (openResult) window.location.hash = '#exam'
      }}>Собрать новый вариант <ArrowRight size={17} aria-hidden="true" /></button>
      <Results result={state.result} review={review} />
    </>
  }
  return <div ref={builder}><ExamBuilder previous={state.result ? () => setVisibleResult(state.result?.id) : undefined}
    start={async (ids) => {
      await commit((current, now) => startExam(current, tasks, now, crypto.randomUUID?.() ?? String(now), ids))
    }} /></div>
}
