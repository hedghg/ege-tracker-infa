import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Activity, BookOpen, ChartNoAxesColumnIncreasing, SlidersHorizontal, Timer, X } from 'lucide-react'
import '@fontsource-variable/manrope'
import { Catalog } from './ui/Catalog.tsx'
import { Dashboard } from './ui/Dashboard.tsx'
import { Exam } from './ui/Exam.tsx'
import { useProgress } from './ui/useProgress.ts'
import './styles.css'

const navigation = [
  { route: 'progress', title: 'Прогресс', icon: ChartNoAxesColumnIncreasing },
  { route: 'catalog', title: 'Каталог', icon: BookOpen },
  { route: 'exam', title: 'Пробник', icon: Timer },
] as const

function App() {
  const [hash, setHash] = useState(() => window.location.hash)
  const { state, commit, error } = useProgress()
  const main = useRef<HTMLElement>(null)
  const settings = useRef<HTMLDialogElement>(null)
  const [settingsDraft, setSettingsDraft] = useState<typeof state.settings>()
  const shownSettings = settingsDraft ?? state.settings
  const [rawRoute, rawNumber] = hash.slice(1).split('/')
  const route = rawRoute === 'catalog' || rawRoute === 'exam' ? rawRoute : 'progress'
  const number = /^(?:[1-9]|1\d|2[0-7])$/.test(rawNumber ?? '') ? Number(rawNumber) : undefined

  useEffect(() => {
    const onHash = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const priorRoute = useRef(route)
  useEffect(() => {
    if (priorRoute.current !== route) {
      window.scrollTo(0, 0)
      main.current?.querySelector('h1')?.focus({ preventScroll: true })
    }
    priorRoute.current = route
    document.title = `${navigation.find((item) => item.route === route)?.title} · Инфа.Трек`
  }, [route])

  useEffect(() => {
    document.documentElement.dataset.text = state.settings.text
    document.documentElement.dataset.contrast = String(state.settings.contrast)
  }, [state.settings])

  return <>
    <a className="skip-link" href="#main-content" onClick={(event) => {
      event.preventDefault()
      main.current?.focus()
    }}>К основному содержанию</a>
    <header className="site-header">
      <div className="wrap header-inner">
        <a className="brand" href="#progress" aria-label="Инфа.Трек, главная">
          <span className="brand-mark"><Activity size={22} aria-hidden="true" strokeWidth={2.4} /></span>
          <span>Инфа<span className="brand-dot">.</span>Трек</span>
        </a>
        <nav aria-label="Основная навигация" className="site-nav">
          {navigation.map(({ route: target, title, icon: Icon }) => <a href={`#${target}`} key={target} aria-current={route === target ? 'page' : undefined}>
            <Icon size={17} aria-hidden="true" />{title}
          </a>)}
        </nav>
        <button className="settings-button" type="button" aria-haspopup="dialog" aria-label="Настройки доступности"
          onClick={() => {
            setSettingsDraft(state.settings)
            settings.current?.showModal()
          }}><SlidersHorizontal size={18} aria-hidden="true" /><span>Настройки</span></button>
      </div>
    </header>
    <div className="sr-only" role="status" aria-atomic="true">
      {state.result && !state.exam && (state.result.expired ? 'Время истекло. Пробник завершён, сохранённые ответы проверены.' : 'Пробник завершён. Результаты готовы.')}
    </div>
    <main className="wrap main" ref={main} id="main-content" tabIndex={-1}>
      {error && <p className="banner-error" role="alert">{error}</p>}
      {route === 'catalog' ? <Catalog number={number} attempts={state.attempts} commit={commit} />
        : route === 'exam' ? <Exam state={state} commit={commit} />
        : <Dashboard state={state} />}
    </main>
    <footer className="site-footer"><div className="wrap"><strong>Инфа.Трек</strong><span>Прогресс хранится в этом браузере</span></div></footer>
    <dialog className="panel dialog" ref={settings} aria-labelledby="settings-title" onClose={() => setSettingsDraft(undefined)}>
      <div className="section-head"><h2 id="settings-title">Настройки доступности</h2>
        <button className="close-button" type="button" aria-label="Закрыть настройки" onClick={() => settings.current?.close()}><X size={22} aria-hidden="true" /></button></div>
      {error && <p className="banner-error" role="alert">{error}</p>}
      <label className="settings-label">Размер текста
        <select value={shownSettings.text} onChange={(event) => {
          const text = event.target.value as typeof state.settings.text
          setSettingsDraft((previous) => ({ ...(previous ?? state.settings), text }))
          void commit((saved) => ({ ...saved, settings: { ...saved.settings, text } }))
        }}>
          <option value="normal">Обычный</option><option value="large">Крупный</option><option value="larger">Очень крупный</option>
        </select>
      </label>
      <label className="checkbox-label"><input type="checkbox" checked={shownSettings.contrast} onChange={(event) => {
        const contrast = event.target.checked
        setSettingsDraft((previous) => ({ ...(previous ?? state.settings), contrast }))
        void commit((saved) => ({ ...saved, settings: { ...saved.settings, contrast } }))
      }} /> Повышенная контрастность</label>
    </dialog>
  </>
}

createRoot(document.getElementById('root')!).render(<App />)
