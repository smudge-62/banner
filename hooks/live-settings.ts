// Keeps Banner's settings live. The app hands a mod its settings once, when it loads,
// and a save from the settings panel does not reload it, so the banner kept drawing
// with the old values. Here the current values are read when a chat starts and kept
// up to date as they are saved.

import { atom, read, update } from 'claude-code'
import type { ConfigValue, EngineInterface, PluginOptions } from 'claude-code'

import type { SavedSettings } from '../types'
import { readSettings } from './settings'
import type { Settings } from './settings'

const PREFIX = 'banner.'

const saved = atom({ plugin: 'banner', key: 'saved' } as const, {})
const saveError = atom({ plugin: 'banner', key: 'saveError' } as const, null)

const asText = (value: ConfigValue): string | null => (typeof value === 'string' ? value : null)

// Reads every Banner row from the settings, so a change made in another chat counts too.
export async function loadSaved($: EngineInterface) {
  const rows = await $.config.list().catch(() => [])
  const found: SavedSettings = {}
  for (const row of rows) {
    const text = asText(row.value)
    if (row.key.startsWith(PREFIX) && text !== null) found[row.key.slice(PREFIX.length)] = text
  }
  await update($, saved, () => found)
}

// Records a value the person changed elsewhere, such as the app's own settings menu.
export async function remember($: EngineInterface, key: string, value: ConfigValue) {
  const text = asText(value)
  if (!key.startsWith(PREFIX) || text === null) return
  await update($, saved, all => ({ ...all, [key.slice(PREFIX.length)]: text }))
}

export async function currentSettings($: EngineInterface, options: PluginOptions): Promise<Settings> {
  return readSettings({ ...options, ...(await read($, saved)) })
}

// Saves one setting and updates the banner at once. If the app refuses, the panel says why.
export async function saveSetting($: EngineInterface, field: string, value: string) {
  const result = await $.config
    .set({ key: `${PREFIX}${field}`, value })
    .catch((error: unknown) => ({ deny: error instanceof Error ? error.message : String(error) }))

  if (result.deny !== undefined) {
    await update($, saveError, () => `Couldn't save ${field}: ${result.deny}`)
    return false
  }

  await update($, saved, all => ({ ...all, [field]: value }))
  await update($, saveError, () => null)
  return true
}

export async function lastSaveError($: EngineInterface) {
  return read($, saveError)
}
