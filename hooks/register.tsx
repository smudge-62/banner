import { atom, read, update } from 'claude-code'
import type { Register, SessionRateLimit } from 'claude-code'

import type { UsageReading } from '../types'

const device = atom({ plugin: 'banner', key: 'device' } as const, null)
const usage = atom({ plugin: 'banner', key: 'usage' } as const, { fiveHour: null, weekly: null })

type TextSize = 'caption' | 'footnote' | 'body' | 'heading' | 'title'

const SIZES: readonly TextSize[] = ['caption', 'footnote', 'body', 'heading', 'title']

const JUSTIFY = {
  left: 'flex-start',
  center: 'center',
  right: 'flex-end',
} as const

// Emoji draw on every surface, the terminal included. There is no tablet emoji,
// so tablet uses the closest match.
const ICONS = {
  none: '',
  phone: '📱',
  tablet: '📲',
  desktop: '🖥️',
  handheld: '🎮',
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

const percent = (limits: readonly SessionRateLimit[], kind: string): number | null =>
  limits.find(limit => limit.kind === kind)?.percentUsed ?? null

const toReading = (limits: readonly SessionRateLimit[]): UsageReading => ({
  fiveHour: percent(limits, 'five_hour'),
  weekly: percent(limits, 'seven_day'),
})

export const register: Register = (on, options) => {
  const label = typeof options.label === 'string' ? options.label.trim() : 'Running on'
  const customName = text(options.customName)
  const icon = ICONS[pick(options.icon, ['none', 'phone', 'tablet', 'desktop', 'handheld'] as const, 'none')]
  const usageMode = pick(options.usage, ['off', '5-hour', 'weekly'] as const, 'off')
  const textSize = pick(options.textSize, SIZES, 'footnote')
  const alignment = pick(options.alignment, ['left', 'center', 'right'] as const, 'left')
  const bannerSize = pick(options.bannerSize, ['compact', 'normal', 'large'] as const, 'compact')
  const textColor = text(options.textColor) || undefined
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
      const now = await $.session.usage().catch(() => null)
      if (now) {
        await update($, usage, () => toReading(now.rateLimits))
      }
    }

    return result
  })

  // The usage figures come with each reply from Claude, so refresh them as they move.
  on('session.measure', async ($, e, next) => {
    if (usageMode !== 'off' && e.changed.includes('rateLimits')) {
      await update($, usage, () => toReading(e.rateLimits))
    }

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const shown = await read($, device)

    if (e.props.hasSurvey || shown === null) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)

    let usageText: string | null = null
    if (usageMode !== 'off') {
      const reading = await read($, usage)
      const value = usageMode === '5-hour' ? reading.fiveHour : reading.weekly
      if (value !== null) {
        usageText = `${usageMode === '5-hour' ? '5-hour' : 'Weekly'} usage ${Math.round(value)}%`
      }
    }

    const deviceText = (
      <Text key="device" size={textSize} color={textColor}>
        {label ? <Text dimColor={!textColor}>{label} </Text> : null}
        {icon ? <Text>{icon} </Text> : null}
        <Text weight="semibold">{shown}</Text>
      </Text>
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
        justifyContent={sideBySide ? 'space-between' : JUSTIFY[alignment]}
        gap="md"
        paddingY={PADDING[bannerSize]}
        paddingX={backgroundColor ? 'sm' : 0}
        backgroundColor={backgroundColor}
      >
        {alignment === 'right' ? usageNode : deviceText}
        {alignment === 'right' ? deviceText : usageNode}
      </Box>
    )
  })
}
