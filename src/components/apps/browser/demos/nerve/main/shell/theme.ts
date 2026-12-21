"use client"
/** The colour someone picks, and every shade worked out from it. Kept in memory only. */
import { useMain, edit } from '../store'

export type ThemeMode = 'light' | 'dark' | 'system'
export const DEFAULT_PRIMARY = '#0077B6'
const DARK_SURFACE = '#171B24'
const LIGHT_SURFACE = '#FFFFFF'

export const PRIMARY_PRESETS: { id: string; label: string; hex: string }[] = [
  { id: 'blue',   label: 'Brand blue', hex: DEFAULT_PRIMARY },
  { id: 'teal',   label: 'Teal',       hex: '#0F766E' },
  { id: 'green',  label: 'Green',      hex: '#15803D' },
  { id: 'violet', label: 'Violet',     hex: '#6D28D9' },
  { id: 'rose',   label: 'Rose',       hex: '#BE123C' },
  { id: 'orange', label: 'Orange',     hex: '#C2410C' },
  { id: 'amber',  label: 'Amber',      hex: '#D97706' },
  { id: 'slate',  label: 'Slate',      hex: '#334155' },
]

type RGB = [number, number, number]

export function isHex(v: string): boolean {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.trim())
}

function hexToRgb(hex: string): RGB {
  let h = hex.trim().replace('#', '')
  if (h.length === 3) h = h.split('').map(c => c + c).join('')
  const n = parseInt(h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToHex([r, g, b]: RGB): string {
  return '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase()
}

function mix(a: string, b: string, t: number): string {
  const x = hexToRgb(a), y = hexToRgb(b)
  return rgbToHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t])
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(v => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string): number {
  const la = luminance(a), lb = luminance(b)
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

export interface PrimaryPalette {
  primary: string
  dark: string
  soft: string
  softBorder: string
  text: string
  onPrimary: string
  onPrimaryMuted: string
}

export function derivePalette(hex: string, darkMode = false): PrimaryPalette {
  const primary = rgbToHex(hexToRgb(hex))
  const whiteReads = contrast(primary, '#FFFFFF') >= 3
  const onPrimary = whiteReads ? '#FFFFFF' : '#111827'
  const onPrimaryMuted = whiteReads ? 'rgba(255,255,255,0.8)' : 'rgba(17,24,39,0.72)'
  const dark = darkMode
    ? mix(primary, '#FFFFFF', 0.12)
    : mix(primary, '#000000', whiteReads ? 0.2 : 0.12)
  const surface = darkMode ? DARK_SURFACE : LIGHT_SURFACE
  const towards = darkMode ? '#FFFFFF' : '#000000'
  let text = primary
  for (let i = 0; i < 24 && contrast(text, surface) < 4.5; i++) text = mix(text, towards, 0.08)
  return {
    primary,
    dark,
    soft: mix(primary, surface, darkMode ? 0.82 : 0.9),
    softBorder: mix(primary, surface, darkMode ? 0.6 : 0.7),
    text,
    onPrimary,
    onPrimaryMuted,
  }
}

function deriveRamp(hex: string, darkMode = false): Record<number, string> {
  const base = rgbToHex(hexToRgb(hex))
  if (darkMode) {
    return {
      50:  mix(base, DARK_SURFACE, 0.86),
      100: mix(base, DARK_SURFACE, 0.74),
      200: mix(base, DARK_SURFACE, 0.56),
      300: mix(base, DARK_SURFACE, 0.34),
      400: mix(base, DARK_SURFACE, 0.14),
      500: base,
      600: mix(base, '#FFFFFF', 0.12),
      700: mix(base, '#FFFFFF', 0.30),
      800: mix(base, '#FFFFFF', 0.48),
      900: mix(base, '#FFFFFF', 0.66),
    }
  }
  return {
    50:  mix(base, LIGHT_SURFACE, 0.94),
    100: mix(base, LIGHT_SURFACE, 0.86),
    200: mix(base, LIGHT_SURFACE, 0.72),
    300: mix(base, LIGHT_SURFACE, 0.52),
    400: mix(base, LIGHT_SURFACE, 0.26),
    500: mix(base, LIGHT_SURFACE, 0.10),
    600: base,
    700: mix(base, '#000000', 0.18),
    800: mix(base, '#000000', 0.34),
    900: mix(base, '#000000', 0.50),
  }
}

/** What the demo's outermost element is painted with. */
export function paint(hex: string, dark: boolean): Record<string, string> {
  const p = derivePalette(hex, dark)
  const own = hex.toUpperCase() !== DEFAULT_PRIMARY
  const ramp = deriveRamp(hex, dark)
  return {
    '--nerve-primary': p.primary, '--nerve-primary-dark': p.dark, '--nerve-primary-soft': p.soft, '--nerve-primary-soft-border': p.softBorder, '--nerve-primary-text': p.text,
    '--nerve-primary-ink': derivePalette(hex).text, '--nerve-on-primary': p.onPrimary, '--nerve-on-primary-muted': p.onPrimaryMuted,
    // The stock blue keeps the hand-picked steps from the stylesheet
    ...(own || dark ? Object.fromEntries(Object.entries(ramp).map(([step, v]) => [`--bp-${step}`, v])) : {}),
    ...(own ? { '--c-primary': ramp[600], '--c-primary-foreground': p.onPrimary, '--c-brand': ramp[500], '--c-brand-light': ramp[50], '--c-brand-dark': ramp[700], '--c-accent': ramp[50], '--c-accent-foreground': ramp[700], '--c-ring': ramp[500] } : {}),
  }
}

const systemDark = () => typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
export function useLook() {
  const primary = useMain(s => (s.data.kept.primary as string | undefined) ?? DEFAULT_PRIMARY)
  const mode = useMain(s => (s.data.kept.mode as ThemeMode | undefined) ?? 'light')
  const resolved: 'light' | 'dark' = mode === 'system' ? (systemDark() ? 'dark' : 'light') : mode
  return {
    primary, mode, resolved,
    setMode: (m: ThemeMode) => edit(d => ({ ...d, kept: { ...d.kept, mode: m } })),
    setPrimary: (hex: string) => edit(d => ({ ...d, kept: { ...d.kept, primary: hex.toUpperCase() } })),
  }
}
