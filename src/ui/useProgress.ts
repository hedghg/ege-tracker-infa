import { useCallback, useEffect, useState } from 'react'
import { tasks } from '../data/bank.ts'
import { emptyState, reconcile } from '../domain/session.ts'
import { readState, storageKey, writeState } from '../domain/storage.ts'
import type { ProgressState } from '../domain/types.ts'

export type Change = (state: ProgressState, now: number) => ProgressState
export type Commit = (change?: Change) => Promise<ProgressState | undefined>

export function useProgress(profile: string) {
  const key = profile === 'guest' ? storageKey : `${storageKey}:${profile}`
  const [state, setState] = useState(emptyState)
  const [error, setError] = useState('')
  const commit = useCallback<Commit>(async (change) => {
    const update = () => {
      const before = readState(localStorage, key)
      const now = Date.now()
      const fresh = reconcile(before, tasks, now)
      const after = change?.(fresh, now) ?? fresh
      if (after !== before) writeState(localStorage, after, key)
      setState(after)
      setError('')
      return after
    }
    try {
      return navigator.locks ? await navigator.locks.request(key, update) : update()
    } catch {
      setError('Не удалось прочитать или сохранить данные. Проверьте доступ к хранилищу сайта в браузере.')
    }
  }, [key])

  useEffect(() => {
    const sync = () => { void commit() }
    const onStorage = (event: StorageEvent) => { if (event.key === key || event.key === null) sync() }
    sync()
    window.addEventListener('focus', sync)
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', sync)
    const interval = window.setInterval(sync, 30_000)
    return () => {
      window.removeEventListener('focus', sync)
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', sync)
      window.clearInterval(interval)
    }
  }, [commit, key])

  useEffect(() => {
    if (!state.exam) return
    const timeout = window.setTimeout(() => { void commit() }, Math.max(0, state.exam.endsAt - Date.now()))
    return () => window.clearTimeout(timeout)
  }, [commit, state.exam?.endsAt])

  return { state, commit, error }
}
