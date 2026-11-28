import { ArrowDownRight, ArrowRight, ArrowUpRight, BookOpen, Check, CircleCheck, Flame, Layers3, Medal, Target, Timer, Trophy, Zap } from 'lucide-react'
import { tasks } from '../data/bank.ts'
import { difficulties, topics } from '../data/config.ts'
import { achievements, firstSolves, goalCount, leagueStats, localDay, sectionProgress, summary } from '../domain/progress.ts'
import type { ProgressState } from '../domain/types.ts'
import { difficultyOrder, Meter } from './shared.tsx'

export function Dashboard({ state }: { state: ProgressState }) {
  const now = Date.now()
  const day = localDay(now)
  const solved = firstSolves(state.attempts)
  const stats = summary(solved, now)
  const personalLeague = leagueStats(state, day)
  const badges = achievements(solved)
  const sections = topics.map((name, index) => ({ name, number: index + 1, progress: sectionProgress(tasks, solved, index + 1) }))
    .filter(({ progress }) => progress.pool)
  const metrics = [
    { label: 'Решено задач', value: solved.size, unit: `/ ${tasks.length} в банке`, icon: CircleCheck, tone: 'violet' },
    { label: 'Номера в работе', value: stats.numbers, unit: `/ ${sections.length} доступны`, icon: Layers3, tone: 'rose' },
    { label: 'Опыт', value: stats.xp, unit: 'XP', icon: Zap, tone: 'orange' },
    { label: 'Серия практики', value: stats.streak, unit: 'дн. подряд', icon: Flame, tone: 'peach' },
  ]

  return <>
    <section className="hero">
      <div className="hero-content">
        <div className="hero-label"><span /> ЕГЭ ПО ИНФОРМАТИКЕ</div>
        <h1 tabIndex={-1}>Твой трек<br />по <em>информатике</em></h1>
        <p>Решай задачи по номерам, проходи пробники и следи за своим прогрессом.</p>
        <div className="actions">
          <a className="button hero-primary" href="#catalog"><BookOpen size={18} aria-hidden="true" /> К заданиям <ArrowRight size={17} aria-hidden="true" /></a>
          <a className="button hero-secondary" href="#exam"><Timer size={18} aria-hidden="true" />{state.exam ? 'Продолжить пробник' : 'Мини-пробник'}</a>
        </div>
      </div>
    </section>

    <section className="metrics" aria-label="Общая статистика">
      {metrics.map(({ label, value, unit, icon: Icon, tone }) => <article className="metric panel" key={label}>
        <span className={`icon-box ${tone}`}><Icon size={20} aria-hidden="true" /></span>
        <div>
          <div className="metric-title">{label}</div>
          <div className="metric-value"><strong>{value}</strong> <span>{unit}</span></div>
        </div>
      </article>)}
    </section>
    <div className="dashboard-grid">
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
      <aside className="dashboard-side" aria-label="Ранг, цели и награды">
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
      </aside>
    </div>
  </>
}
