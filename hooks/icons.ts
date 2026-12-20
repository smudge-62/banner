// Device icons. Surfaces that draw SVG get simple line drawings in one colour;
// the terminal gets emoji instead.

export type IconName = 'phone' | 'desktop' | 'handheld'

export const ICON_NAMES: readonly IconName[] = ['phone', 'desktop', 'handheld']

export const EMOJI: Record<IconName, string> = {
  phone: '📱',
  desktop: '🖥️',
  handheld: '🎮',
}

// Drawn bold and plain, with the screens filled in, so they still read at text size.
// Parts with class "f" are filled; everything else is outline only.
const SHAPES: Record<IconName, string> = {
  phone: '<rect x="6.5" y="2" width="11" height="20" rx="2.6"/><rect class="f" x="9" y="4.8" width="6" height="11" rx="0.8"/>',
  desktop:
    '<rect x="2" y="3.5" width="20" height="13" rx="2"/><rect class="f" x="4.8" y="6.2" width="14.4" height="7.6" rx="0.6"/>' +
    '<path d="M12 16.5v3.5M7.5 20h9"/>',
  handheld:
    '<rect x="1.5" y="6" width="21" height="12" rx="4"/><rect class="f" x="8" y="8.8" width="8" height="6.4" rx="0.8"/>' +
    '<circle class="f" cx="4.9" cy="12" r="1.4"/><circle class="f" cx="19.1" cy="12" r="1.4"/>',
}

export const LIGHT_STROKE = '#D9D9D9'
export const DARK_STROKE = '#3A3A3A'

// Text sizes in CSS pixels, so the icon matches the line it sits on.
// A little larger than the text itself, so the drawing has room to read.
export const ICON_PX = { caption: 14, footnote: 16, body: 18, heading: 22, title: 26 } as const

// How the icon is coloured: one fixed colour, or 'auto', where the drawing follows
// the app's light or dark mode by itself (plugins are not told the theme).
export type IconPaint = { kind: 'fixed'; color: string } | { kind: 'auto' }

const paintRules = (color: string): string => `.i{stroke:${color}}.f{fill:${color};stroke:none}`

const strokeStyle = (paint: IconPaint): string =>
  paint.kind === 'fixed'
    ? `<style>${paintRules(paint.color)}</style>`
    : `<style>${paintRules(DARK_STROKE)}@media (prefers-color-scheme: dark){${paintRules(LIGHT_STROKE)}}</style>`

export const iconSvg = (name: IconName, paint: IconPaint): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${strokeStyle(paint)}` +
  `<g class="i" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">` +
  `${SHAPES[name]}</g></svg>`
