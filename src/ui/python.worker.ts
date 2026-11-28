import 'skulpt/dist/skulpt.min.js'
import 'skulpt/dist/skulpt-stdlib.js'

export type PythonCommand = { type: 'run'; code: string } | { type: 'input'; value: string }
export type PythonEvent =
  | { type: 'output'; text: string }
  | { type: 'input' }
  | { type: 'done'; error?: string }

interface Skulpt {
  python3: object
  execStart: Date
  builtinFiles: { files: Record<string, string> }
  configure(options: {
    output: (text: string) => void
    read: (path: string) => string
    inputfun: (prompt: string) => Promise<string>
    inputfunTakesPrompt: boolean
    __future__: object
    execLimit: number
    yieldLimit: number
    killableWhile: boolean
    killableFor: boolean
  }): void
  misceval: { asyncToPromise: (run: () => unknown) => Promise<unknown> }
  importMainWithBody(name: string, dump: boolean, code: string, canSuspend: boolean): unknown
}

const python = (self as unknown as { Sk: Skulpt }).Sk
const modules = /^(?:src\/(?:lib|builtin)\/)?(?:sys|math|random|itertools|functools|collections|operator|re|heapq|bisect|string|abc|copy|types|_collections|_functools)(?:\/__init__)?\.(?:py|js)$/
const send = (event: PythonEvent) => self.postMessage(event)
let resumeInput: ((value: string) => void) | undefined

async function run(code: string) {
  const limit = 20_000
  let written = 0
  let buffer = ''
  let messageTimer: ReturnType<typeof setTimeout> | undefined

  function flush() {
    clearTimeout(messageTimer)
    messageTimer = undefined
    if (buffer) send({ type: 'output', text: buffer })
    buffer = ''
  }

  function append(text: string) {
    buffer += text.slice(0, Math.max(0, limit - written))
    written += text.length
    messageTimer ??= setTimeout(flush, 24)
    if (written > limit) throw new Error('Достигнут лимит вывода.')
  }

  let error: string | undefined
  try {
    python.configure({
      output: append,
      read(path) {
        const content = modules.test(path) ? python.builtinFiles.files[path] : undefined
        if (content === undefined) throw new Error(`Модуль или файл недоступен: ${path}`)
        return content
      },
      async inputfun(prompt) {
        if (prompt) append(prompt)
        flush()
        const waitStarted = Date.now()
        const value = await new Promise<string>((resolve) => {
          resumeInput = resolve
          send({ type: 'input' })
        })
        python.execStart = new Date(python.execStart.getTime() + Date.now() - waitStarted)
        append(value + '\n')
        return value
      },
      inputfunTakesPrompt: true,
      __future__: python.python3,
      execLimit: 2500,
      yieldLimit: 30,
      killableWhile: true,
      killableFor: true,
    })
    await python.misceval.asyncToPromise(() => python.importMainWithBody('<тренировка>', false, code, true))
  } catch (cause) {
    error = String(cause)
  } finally {
    flush()
    send({ type: 'done', error })
  }
}

self.onmessage = ({ data }: MessageEvent<PythonCommand>) => {
  if (data.type === 'run') {
    void run(data.code)
  } else {
    const resolve = resumeInput
    resumeInput = undefined
    resolve?.(data.value)
  }
}
