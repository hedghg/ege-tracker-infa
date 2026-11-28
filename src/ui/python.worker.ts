import 'skulpt/dist/skulpt.min.js'
import 'skulpt/dist/skulpt-stdlib.js'

interface Skulpt {
  python3: object
  builtinFiles: { files: Record<string, string> }
  configure(options: {
    output: (text: string) => void
    read: (path: string) => string
    inputfun: (prompt: string) => string
    __future__: object
    execLimit: number
    killableWhile: boolean
    killableFor: boolean
  }): void
  misceval: { asyncToPromise: (run: () => unknown) => Promise<unknown> }
  importMainWithBody(name: string, dump: boolean, code: string, canSuspend: boolean): unknown
}

const python = (self as unknown as { Sk: Skulpt }).Sk
const modules = /^(?:src\/(?:lib|builtin)\/)?(?:sys|math|random|itertools|functools|collections|operator|re|heapq|bisect|string|abc|copy|types|_collections|_functools)(?:\/__init__)?\.(?:py|js)$/

self.onmessage = async ({ data }: MessageEvent<{ code: string; stdin: string }>) => {
  const input = data.stdin ? data.stdin.split(/\r?\n/) : []
  let output = ''
  const append = (text: string) => {
    output += text
    if (output.length > 20_000) {
      output = output.slice(0, 20_000)
      throw new Error('Достигнут лимит вывода.')
    }
  }
  try {
    python.configure({
      output: append,
      read(path) {
        const content = modules.test(path) ? python.builtinFiles.files[path] : undefined
        if (content === undefined) throw new Error(`Модуль или файл недоступен: ${path}`)
        return content
      },
      inputfun(prompt) {
        if (prompt) append(prompt)
        const line = input.shift()
        if (line === undefined) throw new Error('Не хватает строк во входных данных.')
        return line
      },
      __future__: python.python3,
      execLimit: 2500,
      killableWhile: true,
      killableFor: true,
    })
    await python.misceval.asyncToPromise(() => python.importMainWithBody('<тренировка>', false, data.code, true))
    self.postMessage({ output, error: '' })
  } catch (error) {
    self.postMessage({ output, error: String(error) })
  }
}
