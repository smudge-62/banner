import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'device-band',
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

test('the band shows the computer name, on every surface', async ($, on) => {
  on('env.get', (_, e) => ({ value: e.name === 'COMPUTERNAME' ? 'WINMAX2' : undefined }))
  on('session.info', () => ({ value: { isHosted: false } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /WINMAX2/ }))?.text).toContain('Running on')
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

test('styling settings that are out of range fall back safely', { options: { textSize: 'huge', alignment: 'center', bannerSize: 'large', textColor: '#4FA3FF' } }, async ($, on) => {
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
