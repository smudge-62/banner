// The settings panel opened by /banner: every setting, a live preview of the
// banner, and a colour swatch beside each colour box, updated as you type.

import { atom, read, update } from 'claude-code'
import type { ElementTable, EngineInterface, RenderSurface } from 'claude-code'

import { bannerView } from './banner-view'
import type { BannerContent } from './banner-view'
import { ICON_NAMES } from './icons'
import { lastSaveError, saveSetting } from './live-settings'
import { ALIGNMENTS, BANNER_SIZES, ICON_STYLES, TEXT_SIZES, USAGE_MODES, isColor } from './settings'
import type { Settings } from './settings'

export const PANE_ID = 'banner-settings'

// What is typed in a colour box before Enter saves it, so the swatch can follow along.
const drafts = atom({ plugin: 'banner', key: 'drafts' } as const, {})

type ChoiceField = 'icon' | 'iconStyle' | 'usage' | 'textSize' | 'alignment' | 'bannerSize'
type ColorField = 'textColor' | 'iconColor' | 'backgroundColor'
type TextField = 'label' | 'customName'

const CHOICES: { field: ChoiceField; label: string; options: readonly string[] }[] = [
  { field: 'icon', label: 'Device icon', options: ['none', ...ICON_NAMES] },
  { field: 'iconStyle', label: 'Icon style', options: ICON_STYLES },
  { field: 'usage', label: 'Usage display', options: USAGE_MODES },
  { field: 'textSize', label: 'Text size', options: TEXT_SIZES },
  { field: 'alignment', label: 'Alignment', options: ALIGNMENTS },
  { field: 'bannerSize', label: 'Banner size', options: BANNER_SIZES },
]

const COLORS: { field: ColorField; label: string; empty: string }[] = [
  { field: 'textColor', label: 'Text colour', empty: 'follows your theme' },
  { field: 'iconColor', label: 'Icon colour', empty: 'set by icon style' },
  { field: 'backgroundColor', label: 'Background colour', empty: 'none' },
]

const TEXTS: { field: TextField; label: string; placeholder: string }[] = [
  { field: 'label', label: 'Label', placeholder: 'Running on' },
  { field: 'customName', label: 'Device name override', placeholder: 'the computer name' },
]

const withoutDraft = (all: Record<string, string>, field: string): Record<string, string> => {
  const rest = { ...all }
  delete rest[field]
  return rest
}

export async function settingsPane(
  $: EngineInterface,
  elements: ElementTable,
  surface: RenderSurface,
  settings: Settings,
  content: BannerContent,
) {
  const { Box, Text, Select, Input, Button } = elements
  const typed = await read($, drafts)
  const error = await lastSaveError($)

  const colorRow = ({ field, label, empty }: (typeof COLORS)[number]) => {
    const value = typed[field] ?? settings[field]
    const isEmpty = value.trim() === ''
    const isValid = !isEmpty && isColor(value.trim())

    return (
      <Box key={`row-${field}`} flexDirection="column" gap="xs">
        <Box alignItems="center" gap="sm">
          <Input
            key={field}
            label={label}
            placeholder="#4FA3FF or gold"
            value={value}
            submitLabel="save"
            onInput={next => void update($, drafts, all => ({ ...all, [field]: next }))}
            onSubmit={async next => {
              const clean = next.trim()
              if (clean === '' || isColor(clean)) {
                if (await saveSetting($, field, clean)) await update($, drafts, all => withoutDraft(all, field))
              }
            }}
          />
          {isValid ? (
            <Box key={`swatch-${field}`} width={4} height={1} backgroundColor={value.trim()} borderStyle="round" borderColor="promptBorder" />
          ) : null}
          {isValid ? null : (
            <Text dimColor>{isEmpty ? `Empty: ${empty}` : 'Not a colour yet'}</Text>
          )}
          {settings[field] ? (
            <Button
              key={`clear-${field}`}
              label="Clear"
              onPress={async () => {
                await saveSetting($, field, '')
                await update($, drafts, all => withoutDraft(all, field))
              }}
            />
          ) : null}
        </Box>
      </Box>
    )
  }

  return (
    <Box flexDirection="column" gap="md">
      {error ? (
        <Text key="save-error" color="error">
          {error}
        </Text>
      ) : null}
      <Box flexDirection="column" gap="xs">
        <Text weight="semibold">Preview</Text>
        <Box borderStyle="round" borderColor="promptBorder" paddingX="sm" paddingY="xs">
          {bannerView(elements, surface, settings, content)}
        </Box>
      </Box>

      <Box flexDirection="column" gap="sm">
        {CHOICES.map(({ field, label, options }) => (
          <Select
            key={field}
            label={label}
            value={settings[field] ?? 'none'}
            options={options.map(option => ({ value: option }))}
            onSelect={next => void saveSetting($, field, next)}
          />
        ))}
      </Box>

      <Box flexDirection="column" gap="sm">
        {TEXTS.map(({ field, label, placeholder }) => (
          <Input
            key={field}
            label={label}
            placeholder={placeholder}
            value={settings[field]}
            submitLabel="save"
            onSubmit={next => void saveSetting($, field, next.trim())}
          />
        ))}
      </Box>

      <Box flexDirection="column" gap="sm">
        {COLORS.map(colorRow)}
        <Text dimColor size="footnote">
          Type a hex code or colour name and press Enter to save. The swatch shows it as you type.
        </Text>
      </Box>
    </Box>
  )
}
