import { Accessibility, Contrast, Eye, Moon, Sun, Type, X } from 'lucide-react'
import type { ProgressState } from '../domain/types.ts'

export type Settings = ProgressState['settings']

export function SettingsControls({ settings, update }: { settings: Settings; update: (patch: Partial<Settings>) => void }) {
  const sizes = ['normal', 'large', 'larger'] as const
  const labels = { normal: 'Обычный', large: 'Крупный', larger: 'Очень крупный' }
  const dark = settings.theme === 'dark'
  const ThemeIcon = dark ? Moon : Sun
  return <div className="access-controls">
    <button type="button" className="access-control" onClick={() => update({ text: sizes[(sizes.indexOf(settings.text) + 1) % sizes.length] })}>
      <Type size={20} aria-hidden="true" /><span>Размер текста<small>{labels[settings.text]}</small></span>
    </button>
    <button type="button" className="access-control" aria-pressed={settings.contrast} onClick={() => update({ contrast: !settings.contrast })}>
      <Contrast size={20} aria-hidden="true" /><span>Контрастность<small>{settings.contrast ? 'Повышенная' : 'Обычная'}</small></span>
    </button>
    <button type="button" className="access-control" aria-pressed={Boolean(settings.colorSafe)} onClick={() => update({ colorSafe: !settings.colorSafe })}>
      <Eye size={20} aria-hidden="true" /><span>Дальтонизм<small>{settings.colorSafe ? 'Особая палитра' : 'Обычная палитра'}</small></span>
    </button>
    <button type="button" className="access-control" aria-pressed={dark} onClick={() => update({ theme: dark ? 'light' : 'dark' })}>
      <ThemeIcon size={20} aria-hidden="true" /><span>Тёмная тема<small>{dark ? 'Включена' : 'Выключена'}</small></span>
    </button>
  </div>
}

export function AccessibilityDock({ settings, update }: { settings: Settings; update: (patch: Partial<Settings>) => void }) {
  return <aside className="access-dock" aria-label="Быстрые настройки доступности">
    <button type="button" className="access-launcher" aria-label={settings.accessHidden ? 'Показать панель доступности' : 'Свернуть панель доступности'}
      aria-expanded={!settings.accessHidden} aria-controls="access-panel" onClick={() => update({ accessHidden: !settings.accessHidden })}>
      {settings.accessHidden ? <Accessibility size={22} aria-hidden="true" /> : <X size={20} aria-hidden="true" />}
    </button>
    <section id="access-panel" className="panel access-panel" hidden={settings.accessHidden}>
      <h2><Accessibility size={18} aria-hidden="true" /> Доступность</h2>
      <SettingsControls settings={settings} update={update} />
    </section>
  </aside>
}
