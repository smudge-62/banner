// Draws the banner row itself. Used above the prompt and as the live preview
// at the top of the settings panel.

import type { ElementConstructor, ElementTable, RenderSurface, SvgProps } from 'claude-code'

import { DARK_STROKE, EMOJI, ICON_PX, LIGHT_STROKE, iconSvg } from './icons'
import type { IconPaint } from './icons'
import type { Settings } from './settings'

const JUSTIFY = {
  left: 'flex-start',
  center: 'center',
  right: 'flex-end',
} as const

const PADDING = {
  compact: 0,
  normal: 'sm',
  large: 'md',
} as const

// Icon colour wins, then an explicit light or dark style, then the text colour;
// with none of those, the icon follows the app's own light or dark mode.
export const iconPaint = (settings: Settings): IconPaint => {
  if (settings.iconColor) return { kind: 'fixed', color: settings.iconColor }
  if (settings.iconStyle === 'light') return { kind: 'fixed', color: LIGHT_STROKE }
  if (settings.iconStyle === 'dark') return { kind: 'fixed', color: DARK_STROKE }
  if (settings.textColor) return { kind: 'fixed', color: settings.textColor }
  return { kind: 'auto' }
}

export type BannerContent = {
  device: string
  usageText: string | null
}

export const bannerView = (
  elements: ElementTable,
  surface: RenderSurface,
  settings: Settings,
  content: BannerContent,
) => {
  const { Box, Text } = elements
  // The terminal answers Svg with an empty box, so it gets emoji by name, not by lookup.
  const Svg = surface === 'terminal' ? undefined : (elements as { Svg?: ElementConstructor<SvgProps> }).Svg
  const textColor = settings.textColor || undefined
  const size = settings.textSize

  let iconNode = null
  if (settings.icon && Svg) {
    const px = ICON_PX[size]
    iconNode = (
      <Svg key="icon" source={iconSvg(settings.icon, iconPaint(settings))} alt={`${settings.icon} icon`} width={px} height={px} />
    )
  } else if (settings.icon) {
    iconNode = <Text key="icon" size={size}>{EMOJI[settings.icon]}</Text>
  }

  const deviceNode = (
    <Box key="device" alignItems="center" gap="xs">
      {settings.label ? (
        <Text size={size} color={textColor} dimColor={!textColor}>
          {settings.label}
        </Text>
      ) : null}
      {iconNode}
      <Text size={size} color={textColor} weight="semibold">
        {content.device}
      </Text>
    </Box>
  )

  const usageNode = content.usageText ? (
    <Text key="usage" size={size} color={textColor} dimColor={!textColor} tabular>
      {content.usageText}
    </Text>
  ) : null

  // With usage shown, the device name keeps its side and usage takes the other.
  const sideBySide = usageNode !== null && settings.alignment !== 'center'
  const isRight = settings.alignment === 'right'

  return (
    <Box
      width="100%"
      alignItems="center"
      justifyContent={sideBySide ? 'space-between' : JUSTIFY[settings.alignment]}
      gap="md"
      paddingY={PADDING[settings.bannerSize]}
      paddingX={settings.backgroundColor ? 'sm' : 0}
      backgroundColor={settings.backgroundColor || undefined}
    >
      {isRight ? usageNode : deviceNode}
      {isRight ? deviceNode : usageNode}
    </Box>
  )
}
