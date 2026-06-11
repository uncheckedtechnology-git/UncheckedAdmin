// src/config/theme.js
// ALL visual variables live here.
// Import defaultTheme in any new screen going forward.
// Usage: import { defaultTheme as t } from '../../config/theme';

export const defaultTheme = {
  // ── Brand Colors ────────────────────────────────────────────────────────
  primary:        '#1A1A2E',   // dark navy — headers, dark backgrounds
  secondary:      '#16213E',   // slightly lighter navy
  accent:         '#E91E8C',   // canonical brand pink — ALL screens use this
  accentDark:     '#C4156E',   // pressed / active state
  accentLight:    '#FFF0F8',   // pink tint backgrounds
  accentBorder:   '#FFCCE8',   // pink borders / outlines

  // ── Neutral Colors ───────────────────────────────────────────────────────
  background:     '#F7F8FA',   // screen background
  surface:        '#FFFFFF',   // cards, modals
  surfaceAlt:     '#FAFAFA',   // input backgrounds
  textPrimary:    '#1A1A2E',
  textSecondary:  '#666666',
  textLight:      '#999999',
  textMuted:      '#BBBBBB',
  border:         '#E0E0E0',
  borderLight:    '#EFEFEF',
  overlay:        'rgba(0,0,0,0.5)',

  // ── Semantic Colors ──────────────────────────────────────────────────────
  success:        '#4CAF50',
  successLight:   '#E8F5E9',
  warning:        '#FF9800',
  warningLight:   '#FFF3CD',
  error:          '#F44336',
  errorLight:     '#FFEBEE',

  // ── Typography ───────────────────────────────────────────────────────────
  fontFamily:     'System',
  fontSizeXS:     11,
  fontSizeSM:     13,
  fontSizeMD:     15,
  fontSizeLG:     17,
  fontSizeXL:     20,
  fontSizeXXL:    24,
  fontSizeHero:   32,

  // ── Spacing ──────────────────────────────────────────────────────────────
  spacingXS:      4,
  spacingSM:      8,
  spacingMD:      16,
  spacingLG:      24,
  spacingXL:      32,

  // ── Shape ────────────────────────────────────────────────────────────────
  borderRadiusSM: 8,
  borderRadiusMD: 12,
  borderRadiusLG: 16,
  borderRadiusXL: 24,
  borderRadiusFull: 999,

  // ── Shadows ──────────────────────────────────────────────────────────────
  shadowSM: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  shadowMD: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  shadowLG: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 6,
  },
};