import { useEffect, useRef, useState } from 'react'
import { Play, Square } from 'lucide-react'

export function Compiler({ embedded = false }: { embedded?: boolean }) {
  const [code, setCode] = useState('print(sum(range(1, 11)))')
  const [stdin, setStdin] = useState('')
  const [output, setOutput] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const worker = useRef<Worker | null>(null)
  const timer = useRef<number | undefined>(undefined)

  function dispose() {
    worker.current?.terminate()
    worker.current = null
    window.clearTimeout(timer.current)
  }

  useEffect(() => dispose, [])

  function run() {
    if (worker.current) return
    setOutput('')
    setBusy(true)
    setStatus('Программа выполняется…')
    try {
      const job = new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' })
      worker.current = job
      const finish = (message: string, text = '') => {
        dispose()
        setOutput(text)
        setStatus(message)
        setBusy(false)
      }
      job.onmessage = ({ data }: MessageEvent<{ error: string; output: string }>) =>
        finish(data.error ? 'Программа завершилась с ошибкой.' : 'Программа выполнена.',
          [data.output, data.error].filter(Boolean).join('\n'))
      job.onerror = () => finish('Не удалось запустить Python.')
      timer.current = window.setTimeout(() => finish('Программа остановлена по тайм-ауту.'), 8000)
      job.postMessage({ code, stdin })
    } catch {
      dispose()
      setBusy(false)
      setStatus('Не удалось запустить Python.')
    }
  }

  return <>
    {!embedded && <div className="page-intro"><h1 tabIndex={-1}>Песочница Python</h1>
      <p>Запускай небольшие программы прямо в браузере.</p></div>}
    <section className="panel content-card compiler" aria-label="Редактор Python">
      <label>Код Python<textarea spellCheck={false} autoCapitalize="off" autoComplete="off" rows={8}
        maxLength={20_000} value={code} onChange={(event) => setCode(event.target.value)} /></label>
      <label>Входные данные для input(), по одному значению на строку
        <textarea rows={3} maxLength={10_000} value={stdin} onChange={(event) => setStdin(event.target.value)} /></label>
      <div className="actions">
        <button type="button" className="button primary" disabled={busy || !code.trim()} onClick={run}><Play size={17} aria-hidden="true" /> Запустить</button>
        {busy && <button type="button" className="button subtle" onClick={() => {
          dispose()
          setBusy(false)
          setStatus('Программа остановлена.')
        }}><Square size={16} aria-hidden="true" /> Остановить</button>}
      </div>
      <div className="compiler-output"><h2>Вывод</h2><p className="muted" role="status">{status}</p>
        {output && <pre tabIndex={0}>{output}</pre>}</div>
    </section>
  </>
}
