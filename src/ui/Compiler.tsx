import { useEffect, useRef, useState } from 'react'
import { CornerDownLeft, Play, Square, Terminal } from 'lucide-react'
import type { PythonCommand, PythonEvent } from './python.worker.ts'

const example = 'print("Программа запущена")\nn = int(input("Введи число: "))\nprint("Квадрат:", n ** 2)'

export function Compiler({ embedded = false }: { embedded?: boolean }) {
  const [code, setCode] = useState(example)
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const worker = useRef<Worker | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const consoleLog = useRef<HTMLPreElement>(null)
  const inputField = useRef<HTMLInputElement>(null)
  const runButton = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)

  function dispose() {
    worker.current?.terminate()
    worker.current = null
    window.clearTimeout(timer.current)
  }

  useEffect(() => dispose, [])
  useEffect(() => {
    if (consoleLog.current) consoleLog.current.scrollTop = consoleLog.current.scrollHeight
  }, [output])
  useEffect(() => {
    if (waiting) inputField.current?.focus()
    else if (!busy && restoreFocus.current) {
      restoreFocus.current = false
      runButton.current?.focus()
    }
  }, [waiting, busy])

  function finish(message: string, error?: string) {
    dispose()
    if (error) setOutput((previous) => `${previous}${previous ? '\n' : ''}${error}`)
    setStatus(message)
    setWaiting(false)
    setBusy(false)
  }

  function watch() {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => finish('Программа остановлена по тайм-ауту.'), 8000)
  }

  function run() {
    if (worker.current) return
    setOutput('')
    setInput('')
    setBusy(true)
    setStatus('Программа выполняется…')
    restoreFocus.current = true
    try {
      const job = new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' })
      worker.current = job
      job.onmessage = ({ data }: MessageEvent<PythonEvent>) => {
        if (data.type === 'output') setOutput((previous) => previous + data.text)
        if (data.type === 'input') {
          window.clearTimeout(timer.current)
          setWaiting(true)
          setStatus('Программа ждёт ввода.')
        }
        if (data.type === 'done') finish(data.error ? 'Программа завершилась с ошибкой.' : 'Программа выполнена.', data.error)
      }
      job.onerror = () => finish('Не удалось запустить Python.')
      watch()
      job.postMessage({ type: 'run', code } satisfies PythonCommand)
    } catch {
      finish('Не удалось запустить Python.')
    }
  }

  return <>
    {!embedded && <div className="page-intro"><h1 tabIndex={-1}>Песочница Python</h1>
      <p>Запускай код в браузере и отвечай на запросы программы прямо в консоли.</p></div>}
    <section className="panel content-card compiler" aria-label="Редактор Python">
      <label>Код Python<textarea spellCheck={false} autoCapitalize="off" autoComplete="off" rows={8}
        maxLength={20_000} value={code} onChange={(event) => setCode(event.target.value)} /></label>
      <div className="actions">
        <button ref={runButton} type="button" className="button primary" disabled={busy || !code.trim()} onClick={run}><Play size={17} aria-hidden="true" /> Запустить</button>
        {busy && <button type="button" className="button subtle" onClick={() => finish('Программа остановлена.')}><Square size={16} aria-hidden="true" /> Остановить</button>}
      </div>
      <div className="compiler-output">
        <h2 className="icon-title"><Terminal size={20} aria-hidden="true" /> Консоль</h2>
        <pre ref={consoleLog} tabIndex={0} aria-label="Вывод консоли"><span role="log" aria-live="polite">{output}</span></pre>
        <p className="muted" role="status">{status || 'Вывод появится после запуска.'}</p>
        {waiting && <form className="console-input" onSubmit={(event) => {
          event.preventDefault()
          if (!worker.current || !waiting) return
          worker.current.postMessage({ type: 'input', value: input } satisfies PythonCommand)
          setInput('')
          setWaiting(false)
          setStatus('Программа выполняется…')
          watch()
        }}>
          <label>Ввод в консоль<input ref={inputField} type="text" value={input} onChange={(event) => setInput(event.target.value)}
            autoComplete="off" maxLength={2000} /></label>
          <button type="submit" className="button primary"><CornerDownLeft size={17} aria-hidden="true" /> Отправить</button>
        </form>}
      </div>
    </section>
  </>
}
