import type { PetConfig } from '../../../shared/petState'

export type Palette = 'black' | 'white' | 'sky'
export type ThemeMode = 'auto' | 'day' | 'night'

export const PALETTE_META: Array<{ id: Palette; label: string; hint: string }> = [
  { id: 'white', label: '白', hint: '中性浅色' },
  { id: 'black', label: '黑', hint: '小钠原色' },
  { id: 'sky', label: '天蓝', hint: '清爽蓝调' }
]

const PALETTE_ACCENT: Record<Palette, string> = {
  black: '#ffd54a',
  white: '#3b6ef6',
  sky: '#38a3ff'
}

const media =
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null

let lastConfig: PetConfig | null = null

export function systemPrefersDark(): boolean {
  return media ? media.matches : true
}

export function resolveTheme(cfg: Pick<PetConfig, 'theme' | 'themeMode'>): 'day' | 'night' {
  const mode = cfg.themeMode ?? 'auto'
  if (mode === 'day') return 'day'
  if (mode === 'night') return 'night'
  return systemPrefersDark() ? 'night' : 'day'
}

/** 把外观配置写到 <html> 上：data-theme / data-palette / --accent */
export function applyAppTheme(cfg: PetConfig): void {
  lastConfig = cfg
  const root = document.documentElement
  const theme = resolveTheme(cfg)
  const palette: Palette = cfg.palette ?? 'black'
  root.dataset.theme = theme
  root.dataset.palette = palette
  root.dataset.m3 = 'on'
  const accent =
    palette === 'black' ? cfg.accent || PALETTE_ACCENT.black : PALETTE_ACCENT[palette]
  root.style.setProperty('--accent', accent)
}

/** 系统深浅色变化时，跟随模式需要重新应用 */
export function watchSystemTheme(cb?: () => void): () => void {
  if (typeof window !== 'undefined') {
    ;(window as unknown as Record<string, unknown>).__androidThemeRefresh = (): void => {
      if (lastConfig) applyAppTheme(lastConfig)
      cb?.()
    }
  }
  if (!media) return () => undefined
  const handler = (): void => {
    if (lastConfig) applyAppTheme(lastConfig)
    cb?.()
  }
  media.addEventListener('change', handler)
  return () => media.removeEventListener('change', handler)
}
