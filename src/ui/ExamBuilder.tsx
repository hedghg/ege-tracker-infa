import { useRef, useState } from 'react'
import { ArrowRight, BookOpen, Clock3, Minus, Plus, RefreshCw, SlidersHorizontal } from 'lucide-react'
import { tasks } from '../data/bank.ts'
import { examConfig, fullExamConfig, topics } from '../data/config.ts'
import { customExamPlan, examPlan, fullExamPlan } from '../domain/session.ts'
import type { Task } from '../domain/types.ts'

const standard = examPlan(tasks)
const numberCounts = topics.map((_, index) => tasks.filter((task) => task.number === index + 1).length)
const availableNumbers = fullExamConfig.numbers.filter((number) => numberCounts[number - 1] > 0)
const missingNumbers = fullExamConfig.numbers.filter((number) => numberCounts[number - 1] === 0)
const fullDuration = `${Math.floor(fullExamConfig.minutes / 60)} ч ${fullExamConfig.minutes % 60} мин`

export function ExamBuilder({ start, previous }: { start: (ids?: string[], format?: 'mini' | 'full') => Promise<void>; previous?: () => void }) {
  const [mode, setMode] = useState<'standard' | 'custom' | 'full'>('standard')
  const [full, setFull] = useState<Task[]>()
  const [counts, setCounts] = useState<Partial<Record<number, number>>>({})
  const summary = useRef<HTMLHeadingElement>(null)
  const [starting, setStarting] = useState(false)
  const selected = Object.values(counts).reduce<number>((total, count) => total + (count ?? 0), 0)
  const total = mode === 'custom' ? selected : mode === 'full' ? full?.length ?? 0 : standard.length

  function adjust(number: number, change: number) {
    setCounts((current) => ({
      ...current,
      [number]: Math.max(0, Math.min(numberCounts[number - 1], (current[number] ?? 0) + change)),
    }))
  }

  async function startVariant() {
    setStarting(true)
    try {
      const plan = mode === 'custom' ? customExamPlan(tasks, counts) : full
      await start(mode === 'standard' ? undefined : plan?.map((task) => task.id), mode === 'full' ? 'full' : 'mini')
    } finally {
      setStarting(false)
    }
  }

  return <>
    <div className="page-intro">
      <span className="kicker"><BookOpen size={18} aria-hidden="true" /> ТРЕНИРОВКА С ТАЙМЕРОМ</span>
      <h1 tabIndex={-1}>Конструктор пробника</h1>
    </div>
    <div className="builder-layout">
      <section className="panel content-card builder-bank" aria-labelledby="builder-bank-title">
        <h2 id="builder-bank-title">Как собрать вариант</h2>
        <fieldset className="builder-modes">
          <legend className="sr-only">Режим сборки</legend>
          <label><input type="radio" name="exam-mode" checked={mode === 'standard'} onChange={() => setMode('standard')} />
            <span><strong>Готовый</strong><small>Стандартный набор</small></span></label>
          <label><input type="radio" name="exam-mode" checked={mode === 'custom'} onChange={() => setMode('custom')} />
            <span><strong>Свой вариант</strong><small>Подбор по номерам</small></span></label>
          <label><input type="radio" name="exam-mode" checked={mode === 'full'} onChange={() => {
            if (!full) setFull(fullExamPlan(tasks))
            setMode('full')
          }} />
            <span><strong>Полный пробник</strong><small>Все {fullExamConfig.numbers.length} номеров</small></span></label>
        </fieldset>
        {mode === 'standard' && <p className="muted">Номера в варианте: {standard.map((task) => task.number).join(', ')}.</p>}
        {mode === 'full' && (missingNumbers.length > 0
          ? <p className="muted">Для полного пробника нужны задания № {missingNumbers.join(', ')}.</p>
          : <button type="button" className="button subtle" onClick={() => setFull(fullExamPlan(tasks))}>
            <RefreshCw size={17} aria-hidden="true" /> Пересобрать вариант
          </button>)}
        {mode === 'custom' && <>
          <p className="muted">Укажи количество для каждого номера. Задания будут выбраны случайно при старте.</p>
          <div className="builder-counts">
            {availableNumbers.map((number) => {
              const count = counts[number] ?? 0
              return <div className="builder-count" key={number} role="group" aria-label={`№ ${number} · ${topics[number - 1]}`}>
                <strong>№ {number}</strong>
                <button type="button" className="button subtle" aria-label={`Убрать одно задание № ${number}`} disabled={count === 0}
                  onClick={() => adjust(number, -1)}><Minus size={18} aria-hidden="true" /></button>
                <output aria-label={`Добавлено заданий № ${number}`}>{count}</output>
                <button type="button" className="button subtle" aria-label={`Добавить одно задание № ${number}`} disabled={count >= numberCounts[number - 1]}
                  onClick={() => adjust(number, 1)}><Plus size={18} aria-hidden="true" /></button>
              </div>
            })}
          </div>
          <button type="button" className="button subtle builder-jump" onClick={() => summary.current?.focus()}>К составу · {total}</button>
        </>}
      </section>
      <section className="panel content-card builder-summary" aria-labelledby="builder-summary-title">
        <div className="section-head"><h2 className="icon-title" id="builder-summary-title" ref={summary} tabIndex={-1}><SlidersHorizontal size={19} aria-hidden="true" /> Состав варианта</h2></div>
        <div className="plan-details"><span role="status">Заданий: {total}</span><span><Clock3 size={17} aria-hidden="true" /> {mode === 'full' ? fullDuration : `${examConfig.minutes} минут`}</span></div>
        <div className="actions">
          <button type="button" className="button primary" disabled={!total || starting} onClick={startVariant}>
            {mode === 'full' ? 'Начать полный пробник' : 'Начать мини-пробник'} <ArrowRight size={17} aria-hidden="true" />
          </button>
          {mode === 'custom' && total > 0 && <button type="button" className="button subtle" onClick={() => setCounts({})}>Очистить</button>}
        </div>
        {previous && <button type="button" className="button subtle result-return" onClick={previous}>Последний результат</button>}
      </section>
    </div>
  </>
}
