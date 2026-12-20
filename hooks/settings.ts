// Reads Banner's settings into one plain object, with every value checked.
// Settings arrive as loose values; anything unexpected falls back to the default.

import type { PluginOptions } from 'claude-code'

import { ICON_NAMES } from './icons'
import type { IconName } from './icons'

export const TEXT_SIZES = ['caption', 'footnote', 'body', 'heading', 'title'] as const
export const ICON_STYLES = ['auto', 'light', 'dark'] as const
export const USAGE_MODES = ['off', '5-hour', 'weekly'] as const
export const ALIGNMENTS = ['left', 'center', 'right'] as const
export const BANNER_SIZES = ['compact', 'normal', 'large'] as const

export type TextSize = (typeof TEXT_SIZES)[number]
export type IconStyle = (typeof ICON_STYLES)[number]

export type Settings = {
  label: string
  customName: string
  icon: IconName | null
  iconStyle: IconStyle
  iconColor: string
  usage: (typeof USAGE_MODES)[number]
  textSize: TextSize
  alignment: (typeof ALIGNMENTS)[number]
  textColor: string
  backgroundColor: string
  bannerSize: (typeof BANNER_SIZES)[number]
}

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback

// A hex code (#abc, #aabbcc, #aabbccdd) or a plain colour name such as gold.
export const isColor = (value: string): boolean =>
  /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value) || /^[a-z]{3,20}$/i.test(value)

// A colour that fails the check is ignored, so a typo never breaks the banner.
const color = (value: unknown): string => {
  const raw = text(value)
  return raw && isColor(raw) ? raw : ''
}

export const readSettings = (options: PluginOptions): Settings => ({
  label: typeof options.label === 'string' ? options.label.trim() : 'Running on',
  customName: text(options.customName),
  icon: ICON_NAMES.find(name => name === options.icon) ?? null,
  iconStyle: pick(options.iconStyle, ICON_STYLES, 'auto'),
  iconColor: color(options.iconColor),
  usage: pick(options.usage, USAGE_MODES, 'off'),
  textSize: pick(options.textSize, TEXT_SIZES, 'footnote'),
  alignment: pick(options.alignment, ALIGNMENTS, 'left'),
  textColor: color(options.textColor),
  backgroundColor: color(options.backgroundColor),
  bannerSize: pick(options.bannerSize, BANNER_SIZES, 'compact'),
})
