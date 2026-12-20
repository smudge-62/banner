export type DeviceLabel = string | null

export type UsageWindow = { percent: number; resetsAt?: string }

export type UsageReading = { fiveHour: UsageWindow | null; weekly: UsageWindow | null }

declare module 'claude-code' {
  interface PluginState {
    banner: { device: DeviceLabel; usage: UsageReading }
  }
}
