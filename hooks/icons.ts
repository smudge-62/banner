// Device icons. Surfaces that draw SVG get simple line drawings in one colour,
// so they sit well on dark and light themes; the terminal gets emoji instead.

export type IconName = 'phone' | 'desktop' | 'handheld'

export const ICON_NAMES: readonly IconName[] = ['phone', 'desktop', 'handheld']

export const EMOJI: Record<IconName, string> = {
  phone: '📱',
  desktop: '🖥️',
  handheld: '🎮',
}

const SHAPES: Record<IconName, string> = {
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.2h2"/>',
  desktop: '<rect x="2.5" y="3.5" width="19" height="12.5" rx="1.6"/><path d="M12 16v4M8 20h8"/>',
  handheld:
    '<rect x="1.5" y="6" width="21" height="12" rx="3.5"/><rect x="7.5" y="8.5" width="9" height="7" rx="0.8"/>' +
    '<path d="M3.6 12h2.4M4.8 10.8v2.4"/><path d="M18.9 10.9h.01M18.9 13.4h.01" stroke-width="2.4"/>',
}

// Text sizes in CSS pixels, so the icon matches the line it sits on.
export const ICON_PX = { caption: 12, footnote: 13, body: 15, heading: 18, title: 22 } as const

// Drawn as an image, the SVG cannot inherit the text colour, so the colour is baked in.
export const iconSvg = (name: IconName, color: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" ` +
  `stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${SHAPES[name]}</svg>`
