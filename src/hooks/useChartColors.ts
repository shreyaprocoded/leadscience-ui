import { useTheme } from '../app/providers/ThemeProvider'

/** Hex values mirror the tokens in index.css (SVG attributes cannot read CSS variables reliably). Same as the dashboard chart. */
const PALETTE = {
  light: { bar: '#14532d', line: '#2b86d9', axis: '#6b6a63', grid: '#e6e4dd', surface: '#ffffff', fg: '#1c1c1a', series: ['#14532d', '#2b86d9', '#8a5a00', '#6b6a63', '#4f8f6b', '#9bb8d9'] },
  dark: { bar: '#1f7a45', line: '#4a9be8', axis: '#9d9c93', grid: '#2f2e2a', surface: '#1b1b19', fg: '#ecebe6', series: ['#1f7a45', '#4a9be8', '#e9c46a', '#9d9c93', '#5fae84', '#8fb3dc'] },
}
export function useChartColors() {
  return PALETTE[useTheme().resolved]
}
