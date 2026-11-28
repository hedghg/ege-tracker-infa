import type { ProgressState } from './types.ts'

export const TEXT_SCALE = { min: 80, max: 150, step: 2.5, default: 100 } as const

const legacyScales = { small: 87.5, normal: 100, large: 112.5, larger: 125 }

export function clampTextScale(scale: number) {
  const rounded = Math.round(scale / TEXT_SCALE.step) * TEXT_SCALE.step
  return Math.min(TEXT_SCALE.max, Math.max(TEXT_SCALE.min, rounded))
}

export function textScale({ scale, text }: ProgressState['settings']) {
  return typeof scale === 'number' && Number.isFinite(scale)
    ? clampTextScale(scale)
    : legacyScales[text] ?? TEXT_SCALE.default
}
