export type DeviceLabel = string | null

export type UsageReading = { fiveHour: number | null; weekly: number | null }

declare module 'claude-code' {
  interface PluginState {
    banner: { device: DeviceLabel; usage: UsageReading }
  }
}
