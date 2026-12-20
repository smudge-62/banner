import { atom, read, update } from 'claude-code'
import type { ElementConstructor, Register, SessionRateLimit, SvgProps } from 'claude-code'

import type { UsageReading, UsageWindow } from '../types'
import { EMOJI, ICON_NAMES, ICON_PX, iconSvg } from './icons'

const EMPTY: UsageReading = { fiveHour: null, weekly: null }

const device = atom({ plugin: 'banner', key: 'device' } as const, null)
const usage = atom({ plugin: 'banner', key: 'usage' } as const, EMPTY)

// Usage is account-wide, so the last reading is shared with every window through the store.
const STORE_KEY = 'usage'

type TextSize = 'caption' | 'footnote' | 'body' | 'heading' | 'title'

const SIZES: readonly TextSize[] = ['caption', 'footnote', 'body', 'heading', 'title']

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

// Settings arrive as loose values; anything unexpected falls back to the default.
const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback

const toWindow = (limits: readonly SessionRateLimit[], kind: string): UsageWindow | null => {
  const limit = limits.find(item => item.kind === kind)
  return limit ? { percent: limit.percentUsed, resetsAt: limit.resetsAt } : null
}

const toReading = (limits: readonly SessionRateLimit[]): UsageReading => ({
  fiveHour: toWindow(limits, 'five_hour'),
  weekly: toWindow(limits, 'seven_day'),
})

// A stored or older value may not have today's shape; anything else counts as no reading.
const asWindow = (value: unknown): UsageWindow | null =>
  typeof value === 'object' && value !== null && typeof (value as UsageWindow).percent === 'number'
    ? (value as UsageWindow)
    : null

const asReading = (value: unknown): UsageReading => {
  const raw = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}
  return { fiveHour: asWindow(raw.fiveHour), weekly: asWindow(raw.weekly) }
}

const hasReading = (reading: UsageReading): boolean => reading.fiveHour !== null || reading.weekly !== null

export const register: Register = (on, options) => {
  const label = typeof options.label === 'string' ? options.label.trim() : 'Running on'
  const customName = text(options.customName)
  const icon = ICON_NAMES.find(name => name === options.icon) ?? null
  const usageMode = pick(options.usage, ['off', '5-hour', 'weekly'] as const, 'off')
  const textSize = pick(options.textSize, SIZES, 'footnote')
  const alignment = pick(options.alignment, ['left', 'center', 'right'] as const, 'left')
  const bannerSize = pick(options.bannerSize, ['compact', 'normal', 'large'] as const, 'compact')
  const textColor = text(options.textColor) || undefined
  const iconColor = text(options.iconColor) || textColor || '#D9D9D9'
  const backgroundColor = text(options.backgroundColor) || undefined

  on('session.start', async ($, e, next) => {
    const result = await next(e)
    const info = await $.session.info()

    let name = customName || (await $.env.get('COMPUTERNAME')) || (await $.env.get('HOSTNAME'))

    if (!name) {
      const run = await $.process.run(['hostname']).catch(() => null)
      name = run && run.exitCode === 0 ? run.stdout.trim() : undefined
    }

    // A hosted (cloud) session runs on a server, not one of the person's machines.
    const shown = info.isHosted ? `Cloud (${name || 'server'})` : name || 'Unknown device'
    await update($, device, () => shown)

    if (usageMode !== 'off') {
      const live = await $.session.usage().catch(() => null)
      const fromLive = live ? toReading(live.rateLimits) : EMPTY
      const reading = hasReading(fromLive) ? fromLive : asReading(await $.store.get(STORE_KEY).catch(() => undefined))
      await update($, usage, () => reading)
    }

    return result
  })

  // Every reply carries the latest usage. Take it each time rather than only when the
  // app flags a change: a later window can start with the figure already unchanged.
  on('session.measure', async ($, e, next) => {
    if (usageMode !== 'off' && e.rateLimits.length > 0) {
      const reading = toReading(e.rateLimits)
      await update($, usage, () => reading)
      await $.store.set(STORE_KEY, reading).catch(() => undefined)
    }

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const shown = await read($, device)

    if (e.props.hasSurvey || shown === null) {
      return next(e)
    }

    const elements = $.ui.resolve(e)
    const { Box, Text } = elements
    // The terminal answers Svg with an empty box, so it gets emoji by name, not by lookup.
    const Svg = e.surface === 'terminal' ? undefined : (elements as { Svg?: ElementConstructor<SvgProps> }).Svg

    let usageText: string | null = null
    if (usageMode !== 'off') {
      const reading = asReading(await read($, usage))
      const window = usageMode === '5-hour' ? reading.fiveHour : reading.weekly
      const isExpired = window?.resetsAt !== undefined && Date.parse(window.resetsAt) <= (await $.clock.now())
      if (window && !isExpired) {
        usageText = `${usageMode === '5-hour' ? '5-hour' : 'Weekly'} usage ${Math.round(window.percent)}%`
      }
    }

    let iconNode = null
    if (icon && Svg) {
      const px = ICON_PX[textSize]
      iconNode = <Svg key="icon" source={iconSvg(icon, iconColor)} alt={`${icon} icon`} width={px} height={px} />
    } else if (icon) {
      iconNode = <Text key="icon" size={textSize}>{EMOJI[icon]}</Text>
    }

    const deviceNode = (
      <Box key="device" alignItems="center" gap="xs">
        {label ? (
          <Text size={textSize} color={textColor} dimColor={!textColor}>
            {label}
          </Text>
        ) : null}
        {iconNode}
        <Text size={textSize} color={textColor} weight="semibold">
          {shown}
        </Text>
      </Box>
    )

    const usageNode = usageText ? (
      <Text key="usage" size={textSize} color={textColor} dimColor={!textColor} tabular>
        {usageText}
      </Text>
    ) : null

    // With usage shown, the device name keeps its side and usage takes the other.
    const sideBySide = usageNode !== null && alignment !== 'center'

    return (
      <Box
        width="100%"
        alignItems="center"
        justifyContent={sideBySide ? 'space-between' : JUSTIFY[alignment]}
        gap="md"
        paddingY={PADDING[bannerSize]}
        paddingX={backgroundColor ? 'sm' : 0}
        backgroundColor={backgroundColor}
      >
        {alignment === 'right' ? usageNode : deviceNode}
        {alignment === 'right' ? deviceNode : usageNode}
      </Box>
    )
  })
}
