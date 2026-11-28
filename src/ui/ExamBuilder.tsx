import { useRef, useState } from 'react'
import { ArrowRight, BookOpen, Clock3, Plus, RefreshCw, SlidersHorizontal, X } from 'lucide-react'
import { tasks } from '../data/bank.ts'
import { difficulties, examConfig, fullExamConfig, topics } from '../data/config.ts'
import { examPlan, fullExamPlan } from '../domain/session.ts'
import type { Difficulty, Task } from '../domain/types.ts'
import { DifficultyTag, difficultyOrder } from './shared.tsx'

const standard = examPlan(tasks)
const taskNumbers = [...new Set(tasks.map((task) => task.number))].sort((a, b) => a - b)
const fullDuration = `${Math.floor(fullExamConfig.minutes / 60)} ч ${fullExamConfig.minutes % 60} мин`

export function ExamBuilder({ start, previous }: { start: (ids?: string[], format?: 'mini' | 'full') => Promise<void>; previous?: () => void }) {
  const [mode, setMode] = useState<'standard' | 'custom' | 'full'>('standard')
  const [full, setFull] = useState<Task[]>()
  const [number, setNumber] = useState('all')
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all')
  const [ids, setIds] = useState(() => new Set<string>())
  const summary = useRef<HTMLHeadingElement>(null)
  const [starting, setStarting] = useState(false)
  const chosen = mode === 'standard' ? standard : mode === 'full' ? full ?? [] : tasks.filter((task) => ids.has(task.id))
  const visible = tasks.filter((task) => (number === 'all' || task.number === Number(number))
    && (difficulty === 'all' || task.difficulty === difficulty))
  const addVisible = visible.some((task) => !ids.has(task.id))

  function toggle(id: string) {
    setIds((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function taskRow(task: Task) {
    return <label className="builder-task" key={task.id}>
      <input type="checkbox" checked={ids.has(task.id)} onChange={() => toggle(task.id)} />
      <span>{task.title}</span><DifficultyTag difficulty={task.difficulty} />
    </label>
  }

  return <>
    <div className="page-intro">
      <span className="kicker"><BookOpen size={18} aria-hidden="true" /> ТРЕНИРОВКА С ТАЙМЕРОМ</span>
      <h1 tabIndex={-1}>Конструктор пробника</h1>
      <p>Выбери готовый мини-пробник, собери свой вариант или пройди полный пробник.</p>
    </div>
    <div className="builder-layout">
      <section className="panel content-card builder-bank" aria-labelledby="builder-bank-title">
        <h2 id="builder-bank-title">Как собрать вариант</h2>
        <fieldset className="builder-modes">
          <legend className="sr-only">Режим сборки</legend>
          <label><input type="radio" name="exam-mode" checked={mode === 'standard'} onChange={() => setMode('standard')} />
            <span><strong>Готовый</strong><small>Стандартный набор</small></span></label>
          <label><input type="radio" name="exam-mode" checked={mode === 'custom'} onChange={() => setMode('custom')} />
            <span><strong>Свой вариант</strong><small>Выбор из банка</small></span></label>
          <label><input type="radio" name="exam-mode" checked={mode === 'full'} onChange={() => {
            if (!full) setFull(fullExamPlan(tasks))
            setMode('full')
          }} />
            <span><strong>Полный пробник</strong><small>Все {fullExamConfig.numbers.length} номеров</small></span></label>
        </fieldset>
        {mode === 'standard' ? <p className="muted">Задания готового варианта перечислены в составе. Для подбора отдельных заданий выбери «Свой вариант».</p> : mode === 'full' ?
          <>
            <p className="muted">По одному случайному заданию каждого номера ЕГЭ. Состав фиксируется при запуске.</p>
            {chosen.length > 0 && <div className="builder-tools">
              <button type="button" className="button subtle" onClick={() => setFull(fullExamPlan(tasks))}>
                <RefreshCw size={17} aria-hidden="true" /> Пересобрать вариант
              </button>
              <button type="button" className="button subtle builder-jump" onClick={() => summary.current?.focus()}>К составу · {chosen.length}</button>
            </div>}
          </> :
          <>
            <div className="builder-filters">
              <label>Номер и тема<select value={number} onChange={(event) => setNumber(event.target.value)}>
                <option value="all">Все номера</option>
                {taskNumbers.map((n) => <option key={n} value={n}>№ {n} · {topics[n - 1]}</option>)}
              </select></label>
              <label>Сложность<select value={difficulty} onChange={(event) => setDifficulty(event.target.value as typeof difficulty)}>
                <option value="all">Любая</option>
                {difficultyOrder.map((key) => <option key={key} value={key}>{difficulties[key].label}</option>)}
              </select></label>
            </div>
            <div className="builder-tools">
              <span className="muted" role="status">Заданий по фильтрам: {visible.length}</span>
              <button type="button" className="button subtle" disabled={!addVisible}
                onClick={() => setIds((previous) => new Set([...previous, ...visible.map((task) => task.id)]))}>
                <Plus size={17} aria-hidden="true" /> Добавить все найденные
              </button>
              <button type="button" className="button subtle builder-jump" onClick={() => summary.current?.focus()}>К составу · {chosen.length}</button>
            </div>
            {taskNumbers.map((n) => {
              const group = visible.filter((task) => task.number === n)
              return group.length > 0 && <fieldset className="builder-group" key={n}>
                <legend>№ {n} · {topics[n - 1]}</legend>
                {group.map(taskRow)}
              </fieldset>
            })}
            {!visible.length && <p className="empty">По этим фильтрам заданий нет.</p>}
          </>}
      </section>
      <section className="panel content-card builder-summary" aria-labelledby="builder-summary-title">
        <div className="section-head"><h2 className="icon-title" id="builder-summary-title" ref={summary} tabIndex={-1}><SlidersHorizontal size={19} aria-hidden="true" /> Состав варианта</h2></div>
        <div className="plan-details"><span role="status">Заданий: {chosen.length}</span><span><Clock3 size={17} aria-hidden="true" /> {mode === 'full' ? fullDuration : `${examConfig.minutes} минут`}</span></div>
        {chosen.length ? <ul className={`plan-list${mode === 'full' ? ' full-plan-list' : ''}`}
          tabIndex={mode === 'full' ? 0 : undefined} aria-label={mode === 'full' ? 'Задания полного пробника' : undefined}>{chosen.map((task) => <li key={task.id}>
          <span>№ {task.number} · {task.title}</span>
          {mode === 'custom' ? <button type="button" className="task-remove" aria-label={`Убрать «${task.title}»`} onClick={() => toggle(task.id)}><X size={17} aria-hidden="true" /></button> :
            <DifficultyTag difficulty={task.difficulty} />}
        </li>)}</ul> : <p className="builder-empty muted">{mode === 'custom' ? 'Добавь хотя бы одно задание из банка.' :
          mode === 'full' ? 'В банке не хватает заданий для полного варианта.' : 'Готовый вариант пока пуст.'}</p>}
        <div className="actions">
          <button type="button" className="button primary" disabled={!chosen.length || starting} onClick={async () => {
            setStarting(true)
            try { await start(mode === 'standard' ? undefined : chosen.map((task) => task.id), mode === 'full' ? 'full' : 'mini') }
            finally { setStarting(false) }
          }}>{mode === 'full' ? 'Начать полный пробник' : 'Начать мини-пробник'} <ArrowRight size={17} aria-hidden="true" /></button>
          {mode === 'custom' && chosen.length > 0 && <button type="button" className="button subtle" onClick={() => setIds(new Set())}>Очистить</button>}
        </div>
        {previous && <button type="button" className="button subtle result-return" onClick={previous}>Последний результат</button>}
      </section>
    </div>
  </>
}
