import { Accessibility, Contrast, Eye, Minus, Moon, Plus, Sun, Type, X } from 'lucide-react'
import { clampTextScale, textScale, TEXT_SCALE } from '../domain/text-settings.ts'
import type { ProgressState } from '../domain/types.ts'

export type Settings = ProgressState['settings']

export function SettingsControls({ settings, update, expanded = false }: {
  settings: Settings; update: (patch: Partial<Settings>) => void; expanded?: boolean
}) {
  const dark = settings.theme === 'dark'
  const ThemeIcon = dark ? Moon : Sun
  const scale = textScale(settings)
  const showScale = new Intl.NumberFormat('ru', { maximumFractionDigits: 1 }).format(scale) + '%'
  const resize = (next: number) => update({ scale: clampTextScale(next) })
  return <div className="access-controls">
    <div className={`access-control text-size-control ${expanded ? 'text-size-expanded' : ''}`}>
      <div className="text-scale-title"><Type size={20} aria-hidden="true" /><strong>Размер текста</strong></div>
      <div className="text-scale-stepper">
        <button type="button" aria-label="Уменьшить текст" disabled={scale <= TEXT_SCALE.min} onClick={() => resize(scale - 5)}>
          <Minus size={15} aria-hidden="true" /></button>
        <output aria-label="Текущий масштаб">{showScale}</output>
        <button type="button" aria-label="Увеличить текст" disabled={scale >= TEXT_SCALE.max} onClick={() => resize(scale + 5)}>
          <Plus size={15} aria-hidden="true" /></button>
      </div>
      {expanded && <>
        <label>Точный масштаб
          <input type="range" min={TEXT_SCALE.min} max={TEXT_SCALE.max} step={TEXT_SCALE.step}
            value={scale} aria-valuetext={showScale} onChange={(event) => resize(event.target.valueAsNumber)} />
        </label>
        <label>Шрифт
          <select value={settings.font ?? 'manrope'} onChange={(event) => update({ font: event.target.value as Settings['font'] })}>
            <option value="manrope">Manrope</option>
            <option value="system">Системный</option>
            <option value="mono">Моноширинный</option>
          </select>
        </label>
        <p className="font-sample">Пример текста задания. 0123456789</p>
        <button type="button" className="button subtle" onClick={() => update({ scale: TEXT_SCALE.default, font: 'manrope' })}>Сбросить шрифт и масштаб</button>
      </>}
    </div>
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

export function AccessibilityDock({ settings, update, duringExam, openSettings }: {
  settings: Settings; update: (patch: Partial<Settings>) => void; duringExam: boolean; openSettings: () => void
}) {
  return <aside className={duringExam ? 'access-dock exam-access-dock' : 'access-dock'} aria-label="Быстрые настройки доступности">
    <button type="button" className="access-launcher" aria-label={settings.accessHidden ? 'Показать панель доступности' : 'Свернуть панель доступности'}
      aria-expanded={!settings.accessHidden} aria-controls="access-panel" onClick={() => update({ accessHidden: !settings.accessHidden })}>
      {settings.accessHidden ? <Accessibility size={22} aria-hidden="true" /> : <X size={20} aria-hidden="true" />}
    </button>
    <section id="access-panel" className="panel access-panel" hidden={settings.accessHidden}>
      <h2><Accessibility size={18} aria-hidden="true" /> Доступность</h2>
      <SettingsControls settings={settings} update={update} />
      <button type="button" className="access-more" onClick={openSettings}>Шрифт и масштаб</button>
    </section>
  </aside>
}
