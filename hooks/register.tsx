import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

const device = atom({ plugin: 'device-band', key: 'device' } as const, null)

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

export const register: Register = (on, options) => {
  const label = typeof options.label === 'string' ? options.label.trim() : 'Running on'
  const customName = text(options.customName)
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

    return result
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const shown = await read($, device)

    if (e.props.hasSurvey || shown === null) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box
        width="100%"
        justifyContent={JUSTIFY[alignment]}
        paddingY={PADDING[bannerSize]}
        paddingX={backgroundColor ? 'sm' : 0}
        backgroundColor={backgroundColor}
      >
        <Text size={textSize} color={textColor}>
          {label ? <Text dimColor={!textColor}>{label} </Text> : null}
          <Text weight="semibold">{shown}</Text>
        </Text>
      </Box>
    )
  })
}
