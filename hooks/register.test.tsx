import { expect, test } from 'claude-code/testing'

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

const LIMITS = [
  { kind: 'five_hour', percentUsed: 23.5 },
  { kind: 'seven_day', percentUsed: 61 },
]

test('the banner shows the computer name, on every surface', async ($, on) => {
  on('env.get', (_, e) => ({ value: e.name === 'COMPUTERNAME' ? 'WINMAX2' : undefined }))
  on('session.info', () => ({ value: { isHosted: false } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /WINMAX2/ }))?.text).toContain('Running on')
    expect(await ui.find({ type: 'Text', text: /usage/ })).toBeFalsy()
    await ui.unmount()
  }
})

test('a custom name and label replace the defaults', { options: { customName: 'Handheld', label: 'On' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: { isHosted: false } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const row = await ui.find({ type: 'Text', text: /Handheld/ })
  expect(row?.text).toContain('On')
  expect(row?.text).not.toContain('WINMAX2')
  await ui.unmount()
})

test('the chosen device icon sits next to the name', { options: { icon: 'handheld' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: { isHosted: false } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /WINMAX2/ }))?.text).toContain('🎮 WINMAX2')
    await ui.unmount()
  }
})

test('a cloud session says so', async ($, on) => {
  on('env.get', () => ({ value: undefined }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: 'runner-7\n', stderr: '' } }))
  on('session.info', () => ({ value: { isHosted: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /Cloud \(runner-7\)/ })).toBeTruthy()
  await ui.unmount()
})

test('weekly usage shows beside the device name', { options: { usage: 'weekly' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: { isHosted: false } }))
  on('session.usage', () => ({ value: { rateLimits: LIMITS } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /usage/ }))?.text).toBe('Weekly usage 61%')
    expect(await ui.find({ type: 'Text', text: /WINMAX2/ })).toBeTruthy()
    await ui.unmount()
  }
})

test('5-hour usage is rounded, on the right-aligned banner too', { options: { usage: '5-hour', alignment: 'right' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: { isHosted: false } }))
  on('session.usage', () => ({ value: { rateLimits: LIMITS } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /usage/ }))?.text).toBe('5-hour usage 24%')
  await ui.unmount()
})

test('usage waits quietly until there is a reading', { options: { usage: 'weekly' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: { isHosted: false } }))
  on('session.usage', () => ({ value: { rateLimits: [] } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /WINMAX2/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /usage/ })).toBeFalsy()
  await ui.unmount()
})

test('out-of-range styling settings fall back safely', { options: { textSize: 'huge', alignment: 'center', bannerSize: 'large', textColor: '#4FA3FF', usage: 'monthly' } }, async ($, on) => {
  on('env.get', () => ({ value: 'WINMAX2' }))
  on('session.info', () => ({ value: { isHosted: false } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(await ui.find({ type: 'Text', text: /WINMAX2/ })).toBeTruthy()
    await ui.unmount()
  }
})
