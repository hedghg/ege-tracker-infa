import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const root = fileURLToPath(new URL('../', import.meta.url))
const publicDir = resolve(root, 'public')
const mime = {
  '.png': 'image/png',
  '.txt': 'text/plain;charset=utf-8',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}

async function dataUrl(path) {
  const type = mime[extname(path)]
  if (!type) throw new Error(`Unsupported standalone asset type: ${path}`)
  const bytes = await readFile(resolve(publicDir, path))
  return `data:${type};base64,${bytes.toString('base64')}`
}

async function readAttachments(directory = 'attachments') {
  const entries = await readdir(resolve(publicDir, directory), { withFileTypes: true })
  const assets = await Promise.all(entries.map(async (entry) => {
    const path = `${directory}/${entry.name}`
    return entry.isDirectory() ? readAttachments(path) : [[path, await dataUrl(path)]]
  }))
  return assets.flat()
}

const [{ output }, attachments, icon, ...licenses] = await Promise.all([
  build({
    root,
    mode: 'single-html',
    resolve: { alias: { './python.worker.ts?worker': './python.worker.ts?worker&inline' } },
    build: {
      write: false,
      modulePreload: false,
      assetsInlineLimit: () => true,
      cssCodeSplit: false,
      rollupOptions: { output: { inlineDynamicImports: true } },
    },
  }),
  readAttachments(),
  dataUrl('icon-192.png'),
  readFile(resolve(publicDir, 'manrope-license.txt'), 'utf8'),
  readFile(resolve(publicDir, 'skulpt-license.txt'), 'utf8'),
])

const entry = output.find((file) => file.type === 'chunk' && file.isEntry)
const css = output.find((file) => file.fileName.endsWith('.css'))
const page = output.find((file) => file.fileName === 'index.html')
if (!entry || !css || typeof css.source !== 'string' || !page || typeof page.source !== 'string' ||
    output.length !== 3 || entry.imports.length || entry.dynamicImports.length || entry.referencedFiles.length) {
  throw new Error('Standalone build produced unexpected external assets.')
}

const scriptTag = `<script type="module" crossorigin src="./${entry.fileName}"></script>`
const styleTag = `<link rel="stylesheet" crossorigin href="./${css.fileName}">`
if (!page.source.includes(scriptTag) || !page.source.includes(styleTag)) {
  throw new Error('Standalone script or stylesheet is missing from the built page.')
}

const assets = JSON.stringify(Object.fromEntries(attachments)).replaceAll('<', '\\u003c')
const notices = licenses.join('\n\n').replaceAll('-->', '--&gt;')
const html = page.source
  .replaceAll('href="./icon-192.png"', () => `href="${icon}"`)
  .replace(scriptTag, '')
  .replace(styleTag, () => `<style>\n${css.source}\n</style>`)
  .replace('</body>', () => `  <script type="application/json" id="infa-assets">${assets}</script>
  <script type="module">\n${entry.code.replace(/<\/script/gi, '<\\/script')}\n</script>
  <!--\n${notices}\n-->
  </body>`)

const directory = resolve(root, 'dist')
await mkdir(directory, { recursive: true })
const file = resolve(directory, 'infa-track.html')
await writeFile(file, html)
console.log(`Standalone HTML: ${file}`)
