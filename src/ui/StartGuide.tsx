import { BookOpen } from 'lucide-react'
import { tasks } from '../data/bank.ts'

const firstTask = tasks.find((task) => task.difficulty === 'easy') ?? tasks[0]
export const firstTaskLink = firstTask ? `#catalog/${firstTask.number}/${firstTask.id}` : '#catalog'

export function StartGuide() {
  return <>
    <div className="page-intro"><h1 tabIndex={-1}>Как начать</h1></div>
    <section className="panel content-card guide-card">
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
