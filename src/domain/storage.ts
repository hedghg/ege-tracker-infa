import { emptyState } from './session.ts'
import type { ProgressState } from './types.ts'

export const storageKey = 'infa-track:v1'

export function decodeState(raw: string | null): ProgressState {
  if (raw === null) return emptyState()
  const value = JSON.parse(raw) as ProgressState | null
  if (value?.version !== 1 || !Array.isArray(value.attempts) || !value.settings || !value.rewards) {
    throw new Error('Формат сохранения не поддерживается.')
  }
  return value
}

export function readState(storage: Storage, key = storageKey) {
  return decodeState(storage.getItem(key))
}

export function writeState(storage: Storage, state: ProgressState, key = storageKey) {
  storage.setItem(key, JSON.stringify(state))
}

export const browserSettingsKey = 'infa-track:browser-settings:v1'
export type BrowserSettings = Required<Pick<ProgressState['settings'], 'theme' | 'accessHidden'>>

export function readBrowserSettings(storage: Storage, profile: string): BrowserSettings {
  try {
    const raw = storage.getItem(browserSettingsKey)
    const previous = raw !== null ? JSON.parse(raw) : readState(storage, profile === 'guest' ? storageKey : `${storageKey}:${profile}`).settings
    return { theme: previous?.theme === 'dark' ? 'dark' : 'light', accessHidden: previous?.accessHidden === true }
  } catch {
    return { theme: 'light', accessHidden: false }
  }
}
