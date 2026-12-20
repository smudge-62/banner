import type { CommandRunInput, ConfigRow, SessionInfo, SessionMeasureInput, SessionRateLimit, SessionUsage } from 'claude-code'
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
  on('command.register', () => ({ value: { command: 'banner' } }))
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
  on('command.register', () => ({ value: { command: 'banner' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: 'Handheld' })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: 'On' })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /WINMAX2/ })).toBeFalsy()
  await ui.unmount()
})

test('the auto icon follows light and dark mode on desktop, and is an emoji in the terminal', { options: { icon: 'handheld' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('command.register', () => ({ value: { command: 'banner' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const desktop = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const svg = await desktop.find({ type: 'Svg' })
  expect(svg?.props.source).toContain('.i{stroke:#3A3A3A}')
  expect(svg?.props.source).toContain('@media (prefers-color-scheme: dark){.i{stroke:#D9D9D9}')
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
  on('command.register', () => ({ value: { command: 'banner' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ type: 'Svg' }))?.props.source).toContain('.i{stroke:gold}')
  await ui.unmount()
})

test('a removed icon choice shows no icon', { options: { icon: 'tablet' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('command.register', () => ({ value: { command: 'banner' } }))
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
  on('command.register', () => ({ value: { command: 'banner' } }))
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
  on('command.register', () => ({ value: { command: 'banner' } }))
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
  on('command.register', () => ({ value: { command: 'banner' } }))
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
  on('command.register', () => ({ value: { command: 'banner' } }))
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
  on('command.register', () => ({ value: { command: 'banner' } }))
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
  on('command.register', () => ({ value: { command: 'banner' } }))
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
  on('command.register', () => ({ value: { command: 'banner' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(await ui.find({ type: 'Text', text: 'WINMAX2' })).toBeTruthy()
    await ui.unmount()
  }
})

const PANE = {
  plugin: 'banner',
  component: 'Pane',
  requestId: 'banner-settings',
  props: {
    title: 'Banner settings',
    isFocused: true,
    bodyColumns: 80,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

for (const [style, stroke] of [['light', '#D9D9D9'], ['dark', '#3A3A3A']] as const) {
  test(`the ${style} icon style uses ${stroke} with no media query`, { options: { icon: 'desktop', iconStyle: style } }, async ($, on) => {
    on('env.get', () => ({ value: 'WINMAX2' }))
    on('session.info', () => ({ value: INFO }))
    on('clock.now', () => ({ value: NOW }))
    on('command.register', () => ({ value: { command: 'banner' } }))
    on('session.start', (_, e) => ({ cwd: e.cwd }))

    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

    const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
    const source = (await ui.find({ type: 'Svg' }))?.props.source ?? ''
    expect(source).toContain(`.i{stroke:${stroke}}`)
    expect(source).not.toContain('@media')
    await ui.unmount()
  })
}

test('icon colour overrides the icon style', { options: { icon: 'phone', iconStyle: 'dark', iconColor: '#FF8800' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('command.register', () => ({ value: { command: 'banner' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ type: 'Svg' }))?.props.source).toContain('.i{stroke:#FF8800}')
  await ui.unmount()
})

test('a colour setting that is not a colour is ignored', { options: { icon: 'phone', iconColor: 'not a colour!' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('command.register', () => ({ value: { command: 'banner' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ type: 'Svg' }))?.props.source).toContain('@media (prefers-color-scheme: dark)')
  await ui.unmount()
})

test('the settings panel previews the banner and shows a swatch for a saved colour', { options: { icon: 'handheld', textColor: '#4FA3FF' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('command.register', () => ({ value: { command: 'banner' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: 'Preview' })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: 'WINMAX2' })).toBeTruthy()
  expect((await ui.find({ type: 'Box', key: 'swatch-textColor' }))?.props.backgroundColor).toBe('#4FA3FF')
  expect(await ui.find({ type: 'Text', text: 'Empty: none' })).toBeTruthy()
  await ui.unmount()
})

test('typing in a colour box updates the swatch, and Enter saves it', async ($, on) => {
  const saved: { key: string; value: unknown }[] = []
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('command.register', () => ({ value: { command: 'banner' } }))
  on('config.set', (_, e) => (saved.push({ key: e.key, value: e.value }), { value: e.value }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.input({ key: 'backgroundColor', text: '#12', kind: 'change' })
  expect(await ui.find({ type: 'Text', text: 'Not a colour yet' })).toBeTruthy()
  expect(await ui.find({ type: 'Box', key: 'swatch-backgroundColor' })).toBeFalsy()

  await ui.input({ key: 'backgroundColor', text: '#123456', kind: 'change' })
  expect((await ui.find({ type: 'Box', key: 'swatch-backgroundColor' }))?.props.backgroundColor).toBe('#123456')
  expect(saved.length).toBe(0)

  await ui.input({ key: 'backgroundColor', text: '#123456' })
  expect(saved).toEqual([{ key: 'banner.backgroundColor', value: '#123456' }])
  await ui.unmount()
})

test('picking an option in the panel saves it', async ($, on) => {
  const saved: { key: string; value: unknown }[] = []
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('command.register', () => ({ value: { command: 'banner' } }))
  on('config.set', (_, e) => (saved.push({ key: e.key, value: e.value }), { value: e.value }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.select({ key: 'iconStyle', value: 'dark' })
  expect(saved).toEqual([{ key: 'banner.iconStyle', value: 'dark' }])
  await ui.unmount()
})

test('/banner opens the settings panel', async ($, on) => {
  const opened: string[] = []
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('command.register', () => ({ value: { command: 'banner' } }))
  on('ui.open', (_, e) => (opened.push(e.id), { value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.command.run({ command: 'banner', args: '', origin: { kind: 'composer' } } as unknown as CommandRunInput)
  expect(opened).toEqual(['banner-settings'])
})

const row = (key: string, value: string) => ({ key, value, label: key, kind: 'text' }) as unknown as ConfigRow

test('values saved in another chat are read when a chat starts', { options: { icon: 'none' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('command.register', () => ({ value: { command: 'banner' } }))
  on('config.list', () => ({ value: [row('banner.icon', 'phone'), row('banner.label', 'Here on'), row('theme', 'dark')] }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Svg' })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: 'Here on' })).toBeTruthy()
  await ui.unmount()
})

test('a save in the panel changes the banner straight away, without a reload', async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('command.register', () => ({ value: { command: 'banner' } }))
  on('config.set', (_, e) => ({ value: e.value }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await band.find({ type: 'Svg' })).toBeFalsy()

  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await pane.select({ key: 'icon', value: 'desktop' })
  await pane.unmount()

  expect(await band.find({ type: 'Svg' })).toBeTruthy()
  await band.unmount()
})

test('a change in the app settings menu reaches the banner', async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('command.register', () => ({ value: { command: 'banner' } }))
  on('config.set', (_, e) => ({ value: e.value }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.config.set({ key: 'banner.label', value: 'Now on' })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: 'Now on' })).toBeTruthy()
  await ui.unmount()
})

test('a refused save says why in the panel and changes nothing', async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: INFO }))
  on('clock.now', () => ({ value: NOW }))
  on('command.register', () => ({ value: { command: 'banner' } }))
  on('config.set', () => ({ deny: 'locked by a policy' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await pane.select({ key: 'icon', value: 'phone' })
  expect(await pane.find({ type: 'Text', text: "Couldn't save icon: locked by a policy" })).toBeTruthy()
  expect(await pane.find({ type: 'Svg' })).toBeFalsy()
  await pane.unmount()
})