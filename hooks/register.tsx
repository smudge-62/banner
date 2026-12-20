import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'

import type { UsageReading, UsageWindow } from '../types'
import { bannerView } from './banner-view'
import { currentSettings, loadSaved, remember } from './live-settings'
import type { Settings } from './settings'
import { PANE_ID, settingsPane } from './settings-pane'

const EMPTY: UsageReading = { fiveHour: null, weekly: null }

const device = atom({ plugin: 'banner', key: 'device' } as const, null)
const usage = atom({ plugin: 'banner', key: 'usage' } as const, EMPTY)

// Usage is account-wide, so the last reading is shared with every window through the store.
const STORE_KEY = 'usage'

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

const usageText = async ($: EngineInterface, settings: Settings): Promise<string | null> => {
  if (settings.usage === 'off') return null
  const reading = asReading(await read($, usage))
  const window = settings.usage === '5-hour' ? reading.fiveHour : reading.weekly
  const isExpired = window?.resetsAt !== undefined && Date.parse(window.resetsAt) <= (await $.clock.now())
  if (!window || isExpired) return null
  return `${settings.usage === '5-hour' ? '5-hour' : 'Weekly'} usage ${Math.round(window.percent)}%`
}

export const register: Register = (on, options) => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    const info = await $.session.info()

    await loadSaved($)
    const settings = await currentSettings($, options)

    // A failure here must not stop the banner from showing.
    await $.command.register({ name: 'banner', description: "Open Banner's settings" }).catch(() => undefined)

    let name = settings.customName || (await $.env.get('COMPUTERNAME')) || (await $.env.get('HOSTNAME'))

    if (!name) {
      const run = await $.process.run(['hostname']).catch(() => null)
      name = run && run.exitCode === 0 ? run.stdout.trim() : undefined
    }

    // A hosted (cloud) session runs on a server, not one of the person's machines.
    const shown = info.isHosted ? `Cloud (${name || 'server'})` : name || 'Unknown device'
    await update($, device, () => shown)

    // Read usage even while it is switched off, so turning it on shows a figure straight away.
    const live = await $.session.usage().catch(() => null)
    const fromLive = live ? toReading(live.rateLimits) : EMPTY
    const reading = hasReading(fromLive) ? fromLive : asReading(await $.store.get(STORE_KEY).catch(() => undefined))
    await update($, usage, () => reading)

    return result
  })

  // A change made in the app's own settings menu reaches the banner without a restart.
  on('config.set', async ($, e, next) => {
    const result = await next(e)
    if (result.deny === undefined) await remember($, e.key, result.value)
    return result
  })

  on('command.run', { command: 'banner' }, async $ => {
    await $.ui.open({ id: PANE_ID, title: 'Banner settings' })
    return { text: 'Banner settings opened.' }
  })

  // Every reply carries the latest usage. Take it each time rather than only when the
  // app flags a change: a later window can start with the figure already unchanged.
  on('session.measure', async ($, e, next) => {
    if (e.rateLimits.length > 0) {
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

    const settings = await currentSettings($, options)

    return bannerView($.ui.resolve(e), e.surface, settings, {
      device: shown,
      usageText: await usageText($, settings),
    })
  })

  on('ui.render', { component: 'Pane', requestId: PANE_ID }, async ($, e) => {
    const shown = (await read($, device)) ?? 'This computer'
    const settings = await currentSettings($, options)
    const sample = settings.usage === 'off' ? null : `${settings.usage === '5-hour' ? '5-hour' : 'Weekly'} usage 42%`

    return settingsPane($, $.ui.resolve(e), e.surface, settings, {
      device: shown,
      usageText: (await usageText($, settings)) ?? sample,
    })
  })
}
