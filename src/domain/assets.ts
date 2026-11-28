export const singleHtml = import.meta.env.MODE === 'single-html'

let embeddedAssets: Record<string, string> | undefined

export function assetUrl(path: string) {
  if (!singleHtml) return import.meta.env.BASE_URL + path
  embeddedAssets ??= JSON.parse(document.getElementById('infa-assets')!.textContent!)
  return embeddedAssets?.[path]
}
