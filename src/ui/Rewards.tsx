import Markdown from 'markdown-to-jsx'
import type { ReactNode } from 'react'
import { Award, CalendarDays, Check, ChevronDown, Flag, Layers3, Medal, Mountain, Target, Trophy } from 'lucide-react'
import { tasks } from '../data/bank.ts'
import { league } from '../data/config.ts'
import { achievements, firstSolves, goalCount, leagueStats, localDay, summary } from '../domain/progress.ts'
import type { ProgressState } from '../domain/types.ts'
import { Meter } from './shared.tsx'

export function DailyGoals({ state }: { state: ProgressState }) {
  const day = localDay(Date.now())
  const solved = firstSolves(state.attempts)
  const goals = state.daily?.day === day ? state.daily.goals : []
  return <>
    {goals.length > 0 && <ul className="goal-list">{goals.map((goal) => {
      const count = goalCount(goal, day, solved)
      const earned = Boolean(state.rewards[`${day}/${goal.id}`])
      return <li key={goal.id}>
        <div className="goal-title"><span>{earned && <Check size={16} aria-hidden="true" />}{goal.title}</span>
          <span className="chip reward">+{goal.points} очк. лиги</span></div>
        <div className="row-count"><span>{earned ? 'Награда получена' : 'В процессе'}</span><span>{count}/{goal.target}</span></div>
        <Meter value={count} max={goal.target} label={goal.title} />
      </li>
    })}</ul>}
    {tasks.every((task) => solved.has(task.id)) && <p className="muted">Все доступные задания решены. Новые цели появятся, когда банк пополнится.</p>}
  </>
}

function Disclosure({ icon, title, hint, children, initiallyOpen = false }: { initiallyOpen?: boolean; icon: ReactNode; title: string; hint: ReactNode; children: ReactNode }) {
  return <details className="panel reward-card" open={initiallyOpen}>
    <summary>
      <span className="icon-box violet">{icon}</span>
      <span className="disclosure-title"><strong>{title}</strong><span className="muted">{hint}</span></span>
      <ChevronDown className="disclosure-arrow" size={20} aria-hidden="true" />
    </summary>
    <div className="disclosure-body">{children}</div>
  </details>
}

const badgeIcons = { first: Flag, variety: Layers3, hard: Mountain, daily: CalendarDays }
const formatDay = (day: string) => new Intl.DateTimeFormat('ru', { dateStyle: 'long' }).format(new Date(`${day}T12:00:00`))

export function Rewards({ state }: { state: ProgressState }) {
  const now = Date.now()
  const day = localDay(now)
  const solved = firstSolves(state.attempts)
  const stats = summary(solved, now)
  const standing = leagueStats(state, day)
  const badges = achievements(solved)

  return <>
    <div className="page-intro"><h1 tabIndex={-1}>Награды</h1>
      <p>Опыт {stats.xp} XP · Серия {stats.streak} дн.</p></div>
    <div className="rewards-sections">
      <section aria-labelledby="league-title">
        <h2 id="league-title">Лига и цели</h2>
        <div className="reward-stack">
          <Disclosure initiallyOpen title="Недельная лига" icon={<Medal size={21} aria-hidden="true" />}
            hint={`${standing.tier.name} · ${standing.points} очк.`}>
            <p>Очки за ежедневные цели идут в личный зачёт. Следующий сброс — <time dateTime={standing.resets}>{formatDay(standing.resets)}</time>.</p>
            {standing.next && <p><strong>До следующей лиги:</strong> {standing.next.points - standing.points} очк.</p>}
            <ul>{league.map((tier) => <li key={tier.name}>{tier.name} — {tier.points} очк.</li>)}</ul>
          </Disclosure>
          <Disclosure initiallyOpen title="Цели на сегодня" icon={<Target size={21} aria-hidden="true" />}
            hint={`Выполнено ${state.daily?.goals.filter((goal) => state.rewards[`${day}/${goal.id}`]).length ?? 0} из ${state.daily?.goals.length ?? 0}`}>
            <DailyGoals state={state} />
          </Disclosure>
          <Disclosure initiallyOpen title="Ранг подготовки" icon={<Trophy size={21} aria-hidden="true" />} hint={stats.rank.name}>
            {stats.next ? <>
              <p><strong>Следующий ранг:</strong> {stats.next.name}</p>
              <Meter value={stats.weight} max={stats.next.weight} label="Баллы до следующего ранга" />
              <ul><li>Осталось баллов: {stats.next.remainingWeight}</li>
                <li>Осталось номеров: {stats.next.remainingNumbers}. Нужно по {stats.next.perNumber} верных решений на номер.</li></ul>
            </> : <p>Достигнут высший ранг подготовки.</p>}
          </Disclosure>
        </div>
      </section>
      <section aria-labelledby="achievements-title">
        <div className="section-head"><h2 id="achievements-title">Достижения</h2>
          <span className="chip"><Award size={16} aria-hidden="true" /> {badges.filter((badge) => badge.day).length} из {badges.length}</span></div>
        <div className="reward-stack">{badges.map((badge) => {
          const Icon = badgeIcons[badge.id]
          return <Disclosure key={badge.id} title={badge.title} icon={<Icon size={20} aria-hidden="true" />}
            hint={badge.day ? 'Получено' : 'Ещё не получено'}>
            <Markdown className="reward-markdown" options={{ disableParsingRawHTML: true }}>{`**Условие**\n\n- ${badge.description}.`}</Markdown>
            {badge.day && <p><strong>Дата получения:</strong> <time dateTime={badge.day}>{formatDay(badge.day)}</time>.</p>}
          </Disclosure>
        })}</div>
      </section>
    </div>
  </>
}
