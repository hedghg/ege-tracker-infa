import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Activity, BookOpen, ChartNoAxesColumnIncreasing, CodeXml, Download, Menu, SlidersHorizontal, Timer, Trophy, UserRound, X } from 'lucide-react'
import '@fontsource-variable/manrope'
import { AccessibilityDock, SettingsControls, type Settings } from './ui/Accessibility.tsx'
import { Catalog } from './ui/Catalog.tsx'
import { Compiler } from './ui/Compiler.tsx'
import { Install } from './ui/Install.tsx'
import { ProfilePage } from './ui/Profiles.tsx'
import { browserSettingsKey, readBrowserSettings, type BrowserSettings } from './domain/storage.ts'
import { textScale } from './domain/text-settings.ts'
import { readProfiles, writeProfiles, type Profiles } from './domain/profiles.ts'
import { Dashboard } from './ui/Dashboard.tsx'
import { Rewards } from './ui/Rewards.tsx'
import { StartGuide } from './ui/StartGuide.tsx'
import { Exam } from './ui/Exam.tsx'
import { useProgress } from './ui/useProgress.ts'
import './styles.css'

const navigation = [
  { route: 'progress', title: 'Прогресс', icon: ChartNoAxesColumnIncreasing },
  { route: 'catalog', title: 'Каталог', icon: BookOpen },
  { route: 'exam', title: 'Пробник', icon: Timer },
  { route: 'rewards', title: 'Достижения и лига', icon: Trophy },
  { route: 'python', title: 'Песочница Python', icon: CodeXml },
  { route: 'profile', title: 'Профили', icon: UserRound },
  { route: 'guide', title: 'Как начать', icon: BookOpen },
  { route: 'install', title: 'Установить приложение', icon: Download },
] as const

function App({ profiles, change, browserSettings, updateBrowser }: {
  profiles: Profiles
  change: (next: Profiles) => boolean
  browserSettings: BrowserSettings
  updateBrowser: (patch: Partial<BrowserSettings>) => void
}) {
  const [hash, setHash] = useState(() => window.location.hash)
  const { state, commit, error } = useProgress(profiles.active)
  const main = useRef<HTMLElement>(null)
  const drawer = useRef<HTMLDialogElement>(null)
  const settings = useRef<HTMLDialogElement>(null)
  const [pendingSettings, setPendingSettings] = useState<Partial<Settings>>({})
  const shownSettings = { ...state.settings, ...pendingSettings, ...browserSettings }
  const [rawRoute, rawNumber, taskId] = hash.slice(1).split('/')
  const route = navigation.find((item) => item.route === rawRoute)?.route ?? 'progress'
  const number = /^(?:[1-9]|1\d|2[0-7])$/.test(rawNumber ?? '') ? Number(rawNumber) : undefined
  const solvingExam = route === 'exam' && state.exam !== null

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

  const { font, contrast, colorSafe, theme } = shownSettings
  const scale = textScale(shownSettings)
  useEffect(() => {
    const root = document.documentElement
    root.style.fontSize = `${scale}%`
    root.dataset.font = font ?? 'manrope'
    root.dataset.contrast = String(contrast)
    root.dataset.colorSafe = String(Boolean(colorSafe))
    root.dataset.theme = theme ?? 'light'
  }, [scale, font, contrast, colorSafe, theme])

  const settingRequest = useRef(0)
  async function updateSettings({ theme, accessHidden, ...patch }: Partial<Settings>) {
    if (theme !== undefined || accessHidden !== undefined) updateBrowser({ theme, accessHidden })
    if (!Object.keys(patch).length) return
    const request = ++settingRequest.current
    setPendingSettings((previous) => ({ ...previous, ...patch }))
    await commit((saved) => ({ ...saved, settings: { ...saved.settings, ...patch } }))
    if (request === settingRequest.current) setPendingSettings({})
  }

  function openSettings() {
    drawer.current?.close()
    settings.current?.showModal()
  }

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
          {navigation.slice(0, 4).map(({ route: target, title, icon: Icon }) => <a href={`#${target}`} key={target} aria-current={route === target ? 'page' : undefined}>
            <Icon size={17} aria-hidden="true" />{target === 'rewards' ? 'Награды' : title}
          </a>)}
        </nav>
        <button className="settings-button menu-button" type="button" aria-haspopup="dialog" aria-label="Меню"
          onClick={() => drawer.current?.showModal()}><Menu size={20} aria-hidden="true" /> <span>Меню</span></button>
      </div>
    </header>
    <dialog className="drawer" ref={drawer} aria-labelledby="drawer-title" onClick={(event) => {
      const menu = event.currentTarget
      if (event.target !== menu) return
      const { left, right, top, bottom } = menu.getBoundingClientRect()
      const { clientX: x, clientY: y } = event
      if (x < left || x >= right || y < top || y >= bottom) menu.close()
    }}>
      <div className="section-head"><h2 id="drawer-title">Меню</h2>
        <button className="close-button" type="button" aria-label="Закрыть меню" onClick={() => drawer.current?.close()}><X size={24} aria-hidden="true" /></button></div>
      <nav aria-label="Меню сайта">
        {navigation.map(({ route: target, title, icon: Icon }) => <a href={`#${target}`} key={target}
          aria-current={route === target ? 'page' : undefined} onClick={() => drawer.current?.close()}>
          <Icon size={19} aria-hidden="true" />{title}
        </a>)}
        <button type="button" onClick={openSettings}><SlidersHorizontal size={19} aria-hidden="true" /> Настройки доступности</button>
      </nav>
    </dialog>
    <div className="sr-only" role="status" aria-atomic="true">
      {state.result && !state.exam && (state.result.expired ? 'Время истекло. Пробник завершён, сохранённые ответы проверены.' : 'Пробник завершён. Результаты готовы.')}
    </div>
    {!solvingExam && <AccessibilityDock settings={shownSettings} update={updateSettings} openSettings={openSettings} duringExam={false} />}
    <main className="wrap main" ref={main} id="main-content" tabIndex={-1}>
      {error && <p className="banner-error" role="alert">{error}</p>}
      {route === 'catalog' ? <Catalog key={taskId ?? 'catalog'} number={number} taskId={taskId} attempts={state.attempts} commit={commit} />
        : route === 'exam' ? <Exam state={state} commit={commit} openResult={rawNumber === 'result'} />
        : route === 'rewards' ? <Rewards state={state} />
        : route === 'python' ? <Compiler />
        : route === 'profile' ? <ProfilePage profiles={profiles} change={change} />
        : route === 'install' ? <Install />
        : route === 'guide' ? <StartGuide />
        : <Dashboard state={state} />}
    </main>
    {solvingExam && <AccessibilityDock settings={shownSettings} update={updateSettings} openSettings={openSettings} duringExam />}
    <footer className="site-footer"><div className="wrap"><strong>Инфа.Трек</strong><span>Прогресс хранится в этом браузере</span></div></footer>
    <dialog className="panel dialog" ref={settings} aria-labelledby="settings-title">
      <div className="section-head"><h2 id="settings-title">Настройки доступности</h2>
        <button className="close-button" type="button" aria-label="Закрыть настройки" onClick={() => settings.current?.close()}><X size={22} aria-hidden="true" /></button></div>
      {error && <p className="banner-error" role="alert">{error}</p>}
      <SettingsControls settings={shownSettings} update={updateSettings} expanded />
    </dialog>
  </>
}

function Root() {
  const [profiles, setProfiles] = useState(() => readProfiles(localStorage))
  const [browserSettings, setBrowserSettings] = useState(() => readBrowserSettings(localStorage, profiles.active))
  const browserRef = useRef(browserSettings)

  function saveBrowserSettings(next: BrowserSettings) {
    browserRef.current = next
    try { localStorage.setItem(browserSettingsKey, JSON.stringify(next)) } catch { /* Keep settings for this session. */ }
    setBrowserSettings(next)
  }

  return <App key={profiles.active} profiles={profiles} browserSettings={browserSettings}
    updateBrowser={({ theme, accessHidden }) => saveBrowserSettings({
      theme: theme ?? browserRef.current.theme,
      accessHidden: accessHidden ?? browserRef.current.accessHidden,
    })} change={(next) => {
    try {
      if (localStorage.getItem(browserSettingsKey) === null) saveBrowserSettings(browserRef.current)
      writeProfiles(localStorage, next)
      setProfiles(next)
      return true
    } catch {
      return false
    }
  }} />
}

createRoot(document.getElementById('root')!).render(<Root />)
