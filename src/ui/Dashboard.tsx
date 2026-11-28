import { ArrowDownRight, ArrowRight, ArrowUpRight, BookOpen, Check, Medal, Target, Timer, Trophy } from 'lucide-react'
import { tasks } from '../data/bank.ts'
import { difficulties, topics } from '../data/config.ts'
import { achievements, firstSolves, goalCount, leagueStats, localDay, sectionProgress, summary } from '../domain/progress.ts'
import type { ProgressState } from '../domain/types.ts'
import { difficultyOrder, Meter } from './shared.tsx'

export function Dashboard({ state }: { state: ProgressState }) {
  const solved = firstSolves(state.attempts)
  const stats = summary(solved, Date.now())
  const result = state.result
  const correct = result?.entries.filter((entry) => entry.status === 'correct').length ?? 0
  const estimate = result?.entries.length ? Math.round(correct * 100 / result.entries.length) : null
  const sections = topics.map((name, index) => ({ name, number: index + 1, progress: sectionProgress(tasks, solved, index + 1) }))
    .filter(({ progress }) => progress.pool)
  return <>
    <section className="hero score-hero" aria-labelledby="score-title">
      <div className="hero-content">
        <h1 id="score-title" tabIndex={-1}>Твой результат на ЕГЭ</h1>
        <p className="score-value">{estimate === null ? 'Пока без оценки' : `~${estimate} баллов`}</p>
        {estimate === null ? <div className="meter" aria-hidden="true" /> : <Meter value={estimate} max={100} label="Ориентир по мини-пробнику" />}
        <p>{result ? `Верно ${correct} из ${result.entries.length} в последнем пробнике. Шкала 0–100 показывает долю верных ответов. Официальные баллы ЕГЭ рассчитываются отдельно.` : 'Пройди мини-пробник, чтобы получить первый ориентир по шкале 0–100.'}</p>
        <div className="actions">
          <a className="button hero-primary" href="#exam"><Timer size={18} aria-hidden="true" />{state.exam ? 'Продолжить пробник' : 'Мини-пробник'}</a>
          <a className="button hero-secondary" href="#catalog"><BookOpen size={18} aria-hidden="true" /> К заданиям</a>
        </div>
      </div>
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

export function Rewards({ state }: { state: ProgressState }) {
  const now = Date.now()
  const day = localDay(now)
  const solved = firstSolves(state.attempts)
  const stats = summary(solved, now)
  const personalLeague = leagueStats(state, day)
  const badges = achievements(solved)
  return <>
    <div className="page-intro">
      <h1 tabIndex={-1}>Достижения и лига</h1>
      <p>Опыт {stats.xp} XP · Серия {stats.streak} дн. · Задач решено {solved.size}</p>
    </div>
    <div className="rewards-grid">
        <section className="panel rank-card content-card">
          <div className="rank-title">
            <span className="icon-box violet"><Trophy size={23} aria-hidden="true" /></span>
            <div><div className="kicker">РАНГ ПОДГОТОВКИ</div><h2>{stats.rank.name}</h2></div>
          </div>
          {stats.next ? <>
            <div className="row-count"><span>До ранга «{stats.next.name}»</span><span>{Math.min(stats.weight, stats.next.weight)} / {stats.next.weight} балл.</span></div>
            <Meter value={stats.weight} max={stats.next.weight} label="Баллы до следующего ранга" />
            <ul className="rank-conditions">
              <li><ArrowDownRight size={15} aria-hidden="true" />{stats.next.remainingWeight ? `Ещё баллов: ${stats.next.remainingWeight}` : 'Цель по баллам достигнута'}</li>
              <li><ArrowDownRight size={15} aria-hidden="true" />{stats.next.remainingNumbers ? `Ещё номеров: ${stats.next.remainingNumbers} (по ${stats.next.perNumber} задач. в каждом)` : 'Цель по разным номерам достигнута'}</li>
            </ul>
          </> : <p>Достигнут высший ранг подготовки.</p>}
        </section>
        <section className="panel content-card">
          <div className="section-head"><h2 className="icon-title"><Target size={22} aria-hidden="true" /> Цели на сегодня</h2></div>
          {state.daily && (state.daily.goals.length ? <ul className="goal-list">
            {state.daily.goals.map((goal) => {
              const count = goalCount(goal, day, solved)
              const earned = Boolean(state.rewards[`${day}/${goal.id}`])
              return <li key={goal.id}>
                <div className="goal-title"><span>{earned && <Check size={16} aria-hidden="true" />}{goal.title}</span><span className="chip reward">+{goal.points}</span></div>
                <div className="row-count"><span>{earned ? 'Награда получена' : 'Очки лиги'}</span><span>{count}/{goal.target}</span></div>
                <Meter value={count} max={goal.target} label={goal.title} />
              </li>
            })}
          </ul> : null)}
          {tasks.every((task) => solved.has(task.id)) && <p className="muted">Доступные задачи закончились. Новые цели появятся, когда банк пополнится.</p>}
        </section>
        <section className="panel content-card">
          <div className="section-head"><h2 className="icon-title"><Medal size={22} aria-hidden="true" /> Недельная лига</h2></div>
          <div className="row-count"><strong>{personalLeague.tier.name}</strong><span>{personalLeague.points} очк.</span></div>
          {personalLeague.next && <p>До лиги «{personalLeague.next.name}» ещё {personalLeague.next.points - personalLeague.points} очк.</p>}
          <p className="muted">Личный зачёт. Сброс очков {new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long' }).format(new Date(`${personalLeague.resets}T12:00:00`))}.</p>
        </section>
        <section className="panel content-card">
          <div className="section-head"><h2 className="icon-title"><Trophy size={22} aria-hidden="true" /> Достижения</h2></div>
          <ul className="badges">{badges.map((badge) => <li key={badge.title}>
            <span className="badge-name">{badge.title} <span className={`chip ${badge.earned ? 'success' : ''}`}>{badge.earned ? 'Получено' : 'Закрыто'}</span></span>
            <span className="muted">{badge.description}</span>
          </li>)}</ul>
        </section>
    </div>
  </>
}
