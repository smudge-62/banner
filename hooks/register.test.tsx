import type { SessionInfo, SessionMeasureInput, SessionRateLimit, SessionUsage } from 'claude-code'
import { expect, test } from 'claude-code/testing'

// Stand-ins for what the engine answers; only the fields Banner reads matter.
const INFO = { isHosted: false, transcriptPath: '/transcript.jsonl' } as unknown as SessionInfo

const NOW = Date.parse('2026-12-20T12:00:00Z')

const usageOf = (rateLimits: SessionRateLimit[]): SessionUsage =>
  ({ startedAt: '2026-12-20T11:00:00Z', context: { window: 200000 }, rateLimits }) as unknown as SessionUsage

const BAND = {
  plugin: 'banner',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

const SURFACES = ['terminal', 'desktop'] as const

const LIMITS: SessionRateLimit[] = [
  { kind: 'five_hour', percentUsed: 23.5, resetsAt: '2999-01-01T00:00:00Z' },
  { kind: 'seven_day', percentUsed: 61, resetsAt: '2999-01-01T00:00:00Z' },
]

// A reply whose usage figures arrive without the app flagging them as changed.
const MEASURE = {
  context: { window: 200000 },
  rateLimits: LIMITS,
  changed: ['context'],
} as unknown as SessionMeasureInput

test('the banner shows the computer name, on every surface', async ($, on) => {
  on('env.get', (_, e) => ({ value: e.name === 'COMPUTERNAME' ? 'WINMAX2' : undefined }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(await ui.find({ type: 'Text', text: 'WINMAX2' })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: 'Running on' })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /usage/ })).toBeFalsy()
    await ui.unmount()
  }
})

test('a custom name and label replace the defaults', { options: { customName: 'Handheld', label: 'On' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: 'Handheld' })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: 'On' })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /WINMAX2/ })).toBeFalsy()
  await ui.unmount()
})

test('the icon is a light line drawing on desktop and an emoji in the terminal', { options: { icon: 'handheld' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const desktop = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const svg = await desktop.find({ type: 'Svg' })
  expect(svg?.props.source).toContain('stroke="#D9D9D9"')
  expect(await desktop.find({ type: 'Text', text: /🎮/ })).toBeFalsy()
  await desktop.unmount()

  const terminal = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await terminal.find({ type: 'Svg' })).toBeFalsy()
  expect(await terminal.find({ type: 'Text', text: /🎮/ })).toBeTruthy()
  await terminal.unmount()
})

test('the icon takes the icon colour, else the text colour', { options: { icon: 'phone', textColor: 'gold' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ type: 'Svg' }))?.props.source).toContain('stroke="gold"')
  await ui.unmount()
})

test('a removed icon choice shows no icon', { options: { icon: 'tablet' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Svg' })).toBeFalsy()
  expect(await ui.find({ type: 'Text', text: 'WINMAX2' })).toBeTruthy()
  await ui.unmount()
})

test('a cloud session says so', async ($, on) => {
  on('env.get', () => ({ value: undefined }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: 'runner-7\n', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }))
  on('session.info', () => ({ value: { ...INFO, isHosted: true } }))
  on('clock.now', () => ({ value: NOW }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: 'Cloud (runner-7)' })).toBeTruthy()
  await ui.unmount()
})

test('weekly usage shows beside the device name', { options: { usage: 'weekly' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('session.usage', () => ({ value: usageOf(LIMITS) }))
  on('clock.now', () => ({ value: NOW }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /usage/ }))?.text).toBe('Weekly usage 61%')
    await ui.unmount()
  }
})

test('5-hour usage is rounded, on the right-aligned banner too', { options: { usage: '5-hour', alignment: 'right' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('session.usage', () => ({ value: usageOf(LIMITS) }))
  on('clock.now', () => ({ value: NOW }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /usage/ }))?.text).toBe('5-hour usage 24%')
  await ui.unmount()
})

test('a reply updates usage even when the app does not flag it as changed', { options: { usage: 'weekly' } }, async ($, on) => {
  const saved: unknown[] = []
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('session.usage', () => ({ value: usageOf([]) }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', (_, e) => (saved.push(e.value), { value: undefined }))
  on('session.measure', () => ({ changed: ['context'] }))
  on('clock.now', () => ({ value: NOW }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.session.measure(MEASURE)

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /usage/ }))?.text).toBe('Weekly usage 61%')
  expect(saved.length).toBe(1)
  await ui.unmount()
})

test('a new window shows the last reading another window saved', { options: { usage: 'weekly' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('session.usage', () => ({ value: usageOf([]) }))
  on('store.get', () => ({ value: { fiveHour: null, weekly: { percent: 42, resetsAt: '2999-01-01T00:00:00Z' } } }))
  on('clock.now', () => ({ value: NOW }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /usage/ }))?.text).toBe('Weekly usage 42%')
  await ui.unmount()
})

test('a saved reading past its reset time is not shown', { options: { usage: 'weekly' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('session.usage', () => ({ value: usageOf([]) }))
  on('store.get', () => ({ value: { fiveHour: null, weekly: { percent: 42, resetsAt: '2000-01-01T00:00:00Z' } } }))
  on('clock.now', () => ({ value: NOW }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /usage/ })).toBeFalsy()
  await ui.unmount()
})

test('out-of-range settings fall back safely', { options: { textSize: 'huge', alignment: 'center', bannerSize: 'large', textColor: '#4FA3FF', usage: 'monthly' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(await ui.find({ type: 'Text', text: 'WINMAX2' })).toBeTruthy()
    await ui.unmount()
  }
})
