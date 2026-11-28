import { ArrowRight, ArrowUpRight, BookOpen, Target, Timer } from 'lucide-react'
import { tasks } from '../data/bank.ts'
import { difficulties, topics } from '../data/config.ts'
import { firstSolves, sectionProgress } from '../domain/progress.ts'
import type { ProgressState } from '../domain/types.ts'
import { firstTaskLink } from './Experiments.tsx'
import { DailyGoals } from './Rewards.tsx'
import { difficultyOrder, Meter } from './shared.tsx'

export function Dashboard({ state, guided }: { state: ProgressState; guided: boolean }) {
  const solved = firstSolves(state.attempts)
  const result = state.result
  const correct = result?.entries.filter((entry) => entry.status === 'correct').length ?? 0
  const estimate = result?.entries.length ? Math.round(correct * 100 / result.entries.length) : null
  const nextStep = state.exam ? { href: '#exam', label: 'Продолжить пробник' }
    : result?.entries.some((entry) => entry.status !== 'correct') ? { href: '#exam/result', label: 'Посмотреть ошибки' }
    : !state.attempts.length ? { href: firstTaskLink, label: 'Решить первое задание' }
    : result ? { href: '#exam', label: 'Новый пробник' }
    : { href: '#catalog', label: 'Продолжить тренировку' }
  const sections = topics.map((name, index) => ({ name, number: index + 1, progress: sectionProgress(tasks, solved, index + 1) }))
    .filter(({ progress }) => progress.pool)
  return <>
    <section className="hero score-hero" aria-labelledby="score-title">
      <div className="hero-content">
        <h1 id="score-title" tabIndex={-1}>Твой результат на ЕГЭ</h1>
        <p className="score-value">{estimate === null ? 'Пока без оценки' : `~${estimate} баллов`}</p>
        {estimate === null ? <div className="meter" aria-hidden="true" /> : <Meter value={estimate} max={100} label="Ориентир по мини-пробнику" />}
        <p>{result ? `Верно ${correct} из ${result.entries.length} в последнем пробнике. Шкала 0–100 показывает долю верных ответов. Официальные баллы ЕГЭ рассчитываются отдельно.` : 'Пройди мини-пробник, чтобы получить первый ориентир по шкале 0–100.'}</p>
        {guided ? <>
          <div className="actions">
            <a className="button hero-primary" href={nextStep.href}>{nextStep.label}<ArrowRight size={18} aria-hidden="true" /></a>
            <a className="button hero-secondary" href="#guide">Как начать</a>
            {!state.exam && nextStep.href !== '#exam' && <a className="button hero-secondary" href="#exam">Мини-пробник</a>}
          </div>
          {!state.attempts.length && !state.exam && <p className="start-steps">Открой задание → введи ответ → посмотри проверку.</p>}
        </> : <div className="actions">
          <a className="button hero-primary" href="#exam"><Timer size={18} aria-hidden="true" />{state.exam ? 'Продолжить пробник' : 'Мини-пробник'}</a>
          <a className="button hero-secondary" href="#catalog"><BookOpen size={18} aria-hidden="true" /> К заданиям</a>
        </div>}
      </div>
    </section>
    <section className="panel content-card home-goals" aria-labelledby="home-goals-title">
      <div className="section-head"><h2 className="icon-title" id="home-goals-title"><Target size={21} aria-hidden="true" /> Цели на сегодня</h2>
        <a className="text-link" href="#rewards">Награды <ArrowUpRight size={16} aria-hidden="true" /></a>
      </div>
      <DailyGoals state={state} />
    </section>
      <section className="panel content-card progress-card" aria-labelledby="progress-title">
        <div className="section-head">
          <div><h2 id="progress-title">Прогресс по номерам</h2><p>Шкалы учитывают сложность задач</p></div>
          <a className="text-link" href="#catalog">Весь каталог <ArrowUpRight aria-hidden="true" size={16} /></a>
        </div>
        {sections.length ? <ul className="progress-list">
          {sections.map(({ number, name, progress }) =>
            <li className="progress-row" key={number}>
              <a className="topic-link" href={`#catalog/${number}`}>
                <span className="number-box">{String(number).padStart(2, '0')}</span>
                <span className="topic-title">{name}</span>
                <ArrowRight className="topic-arrow" size={16} aria-hidden="true" />
              </a>
              <div className="row-detail">
                <div className="row-count"><span>Решено {progress.count} из {progress.pool}</span><span>{progress.weight} / {progress.goal} балл. цели</span></div>
                <Meter value={progress.weight} max={progress.goal} label={`Номер ${number}, баллы к цели`} />
                <div className="difficulty-counts">{difficultyOrder.map((difficulty) => {
                  const counts = progress.byDifficulty(difficulty)
                  return <span key={difficulty} className={difficulty}>{difficulties[difficulty].label} {counts.count}/{counts.total}</span>
                })}</div>
              </div>
            </li>)}
        </ul> : <p className="empty">В банке пока нет задач.</p>}
      </section>
  </>
}
