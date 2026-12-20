export type DeviceLabel = string | null

export type UsageWindow = { percent: number; resetsAt?: string }

export type UsageReading = { fiveHour: UsageWindow | null; weekly: UsageWindow | null }

// Colour boxes in the settings panel: what is typed before Enter saves it.
export type ColorDrafts = Record<string, string>

// Setting values read when the chat started or saved since, by field name.
export type SavedSettings = Record<string, string>

// Why the last save from the settings panel failed, or null.
export type SaveError = string | null

declare module 'claude-code' {
  interface PluginState {
    banner: {
      device: DeviceLabel
      usage: UsageReading
      drafts: ColorDrafts
      saved: SavedSettings
      saveError: SaveError
    }
  }
}
