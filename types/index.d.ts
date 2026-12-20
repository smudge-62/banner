export type DeviceLabel = string | null

export type UsageWindow = { percent: number; resetsAt?: string }

export type UsageReading = { fiveHour: UsageWindow | null; weekly: UsageWindow | null }

// Colour boxes in the settings panel: what is typed before Enter saves it.
export type ColorDrafts = Record<string, string>

declare module 'claude-code' {
  interface PluginState {
    banner: { device: DeviceLabel; usage: UsageReading; drafts: ColorDrafts }
  }
}
