// Platform-aware shortcut label: ⌘K on Apple platforms, Ctrl+K elsewhere.
const PLATFORM =
  typeof navigator === 'undefined'
    ? ''
    : // userAgentData is Chromium-only; fall back to the legacy platform string.
      ((navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
        navigator.platform ??
        '')

export const IS_APPLE = /mac|iphone|ipad|ipod/i.test(PLATFORM)
export const SHORTCUT_LABEL = IS_APPLE ? '⌘K' : 'Ctrl+K'
