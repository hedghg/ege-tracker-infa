import { Accessibility, Contrast, Eye, Moon, Sun, Type, X } from 'lucide-react'
import type { ProgressState } from '../domain/types.ts'

export type Settings = ProgressState['settings']

export function SettingsControls({ settings, update }: { settings: Settings; update: (patch: Partial<Settings>) => void }) {
  const dark = settings.theme === 'dark'
  const ThemeIcon = dark ? Moon : Sun
  return <div className="access-controls">
    <label className="access-control text-size-control">
      <Type size={20} aria-hidden="true" /> Размер текста
      <select value={settings.text} onChange={(event) => update({ text: event.target.value as Settings['text'] })}>
        <option value="small">Мелкий</option>
        <option value="normal">Обычный</option>
        <option value="large">Крупный</option>
        <option value="larger">Очень крупный</option>
      </select>
    </label>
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

export function AccessibilityDock({ settings, update, duringExam }: {
  settings: Settings; update: (patch: Partial<Settings>) => void; duringExam: boolean
}) {
  return <aside className={duringExam ? 'access-dock exam-access-dock' : 'access-dock'} aria-label="Быстрые настройки доступности">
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
