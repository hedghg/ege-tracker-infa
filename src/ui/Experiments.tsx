import { BookOpen, FlaskConical } from 'lucide-react'
import { tasks } from '../data/bank.ts'

export const experiments = {
  start: { title: 'Помощь на старте', description: 'Главная подсказывает следующий шаг и знакомит с проверкой ответов.' },
  focus: { title: 'Крупный экран пробника', description: 'Больше места для условия, закреплённый таймер и подсказки о пропусках.' },
  review: { title: 'Разбор ошибок', description: 'Ошибки и пропуски идут первыми, а из результатов можно перейти к тренировке номера.' },
}

export type Experiment = keyof typeof experiments
export type ExperimentFlags = Record<Experiment, boolean>
export const experimentKey = 'infa-track:experiments:v1'
const names = Object.keys(experiments) as Experiment[]

export function readExperiments(): ExperimentFlags {
  try {
    const saved = JSON.parse(localStorage.getItem(experimentKey) ?? '{}')
    return { start: saved?.start === true, focus: saved?.focus === true, review: saved?.review === true }
  } catch {
    return { start: false, focus: false, review: false }
  }
}

export const firstTask = tasks.find((task) => task.difficulty === 'easy') ?? tasks[0]
export const firstTaskLink = firstTask ? `#catalog/${firstTask.number}/${firstTask.id}` : '#catalog'

export function Experiments({ flags, toggle }: { flags: ExperimentFlags; toggle: (name: Experiment) => void }) {
  return <>
    <div className="page-intro"><h1 tabIndex={-1} className="icon-title"><FlaskConical size={28} aria-hidden="true" /> Тестовые функции</h1>
      <p>Включай по одной или все сразу. Переключатели сохраняются в этом браузере.</p></div>
    <fieldset className="panel content-card experiment-list">
      <legend className="sr-only">Переключатели тестовых функций</legend>
      {names.map((key) => <label className="experiment-row" key={key}>
        <input type="checkbox" checked={flags[key]} onChange={() => toggle(key)} />
        <span><strong>{experiments[key].title}</strong><small>{experiments[key].description}</small></span>
      </label>)}
    </fieldset>
  </>
}

export function StartGuide() {
  return <>
    <div className="page-intro"><h1 tabIndex={-1}>Как начать</h1></div>
    <section className="panel content-card experiment-list">
      <ol className="guide-steps">
        <li><strong>Открой первое задание.</strong> Прочитай условие и посмотри подпись у поля ответа.</li>
        <li><strong>Введи ответ и нажми «Проверить ответ».</strong> Если ошибёшься, можно попробовать ещё раз.</li>
        <li><strong>Вернись к прогрессу.</strong> Первое верное решение двигает шкалу номера. Когда захочешь потренироваться на время, открой пробник.</li>
      </ol>
      <div className="actions"><a className="button primary" href={firstTaskLink}><BookOpen size={18} aria-hidden="true" /> Решить первое задание</a>
        <a className="button subtle" href="#exam">Открыть пробник</a></div>
    </section>
  </>
}
