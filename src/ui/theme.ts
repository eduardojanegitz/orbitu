/** Cookie deste aparelho, lido pelo servidor antes da primeira pintura. A conta guarda uma cópia. */
export const THEME_COOKIE = 'theme'
export const THEME_PREFERENCES = ['auto', 'day', 'night'] as const
export type ThemePreference = (typeof THEME_PREFERENCES)[number]
export type Theme = Exclude<ThemePreference, 'auto'>

export const parseThemePreference = (value: string | undefined): ThemePreference =>
  THEME_PREFERENCES.find((preference) => preference === value) ?? 'auto'

export const resolveTheme = (preference: ThemePreference, systemIsDark: boolean): Theme =>
  preference === 'auto' ? (systemIsDark ? 'night' : 'day') : preference

/** Roda antes da primeira pintura, para o tema automático não piscar. */
export const AUTO_THEME_SCRIPT = `document.documentElement.dataset.theme=matchMedia('(prefers-color-scheme:dark)').matches?'night':'day'`

export function applyTheme(preference: ThemePreference) {
  const dark = matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.dataset.theme = resolveTheme(preference, dark)
}
