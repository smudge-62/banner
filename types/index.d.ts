export type DeviceLabel = string | null

declare module 'claude-code' {
  interface PluginState {
    'device-band': { device: DeviceLabel }
  }
}
