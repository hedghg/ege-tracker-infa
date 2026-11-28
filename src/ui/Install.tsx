import { useEffect, useState } from 'react'
import { androidApp } from '../domain/android.ts'
import { singleHtml } from '../domain/assets.ts'

type InstallPrompt = Event & { prompt: () => Promise<unknown> }
let pending: InstallPrompt | null = null
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  pending = event as InstallPrompt
  window.dispatchEvent(new Event('infa-install-ready'))
})
window.addEventListener('appinstalled', () => {
  pending = null
  window.dispatchEvent(new Event('infa-install-ready'))
})

export function Install() {
  const [ready, setReady] = useState(() => pending !== null)
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches)
  useEffect(() => {
    const update = () => setReady(pending !== null)
    const onInstalled = () => setInstalled(true)
    window.addEventListener('infa-install-ready', update)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('infa-install-ready', update)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (androidApp) return <div className="page-intro">
    <h1 tabIndex={-1}>Инфа.Трек на Android</h1>
    <p>Задания, вложения и песочница Python уже внутри приложения. Прогресс сохраняется в этом приложении.</p>
  </div>

  if (singleHtml) return <div className="page-intro">
    <h1 tabIndex={-1}>Автономный Инфа.Трек</h1>
    <p>Открой этот HTML-файл в браузере. Задания, вложения и песочница Python доступны без интернета.</p>
  </div>

  return <>
    <div className="page-intro"><h1 tabIndex={-1}>Установить Инфа.Трек</h1>
      <p>Приложение можно открыть с главного экрана. После первой загрузки задания и прогресс доступны без сети.</p>
    </div>
    <section className="panel content-card install-card">
      {installed ? <p>Инфа.Трек уже открыт как приложение.</p> : <>
        {ready && <button type="button" className="button primary" onClick={async () => {
          const prompt = pending
          pending = null
          setReady(false)
          await prompt?.prompt()
        }}>Установить приложение</button>}
        <ul>
          <li><strong>Android</strong> — в меню Chrome выбери «Установить приложение» или «Добавить на главный экран».</li>
          <li><strong>iPhone и iPad</strong> — открой сайт в Safari, нажми «Поделиться» и выбери «На экран Домой».</li>
        </ul>
      </>}
    </section>
  </>
}
