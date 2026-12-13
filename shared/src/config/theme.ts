export type RarityTier = 'common' | 'special' | 'rare' | 'epic' | 'legendary';

export interface RarityStyle {
  id: RarityTier;
  labelFa: string;
  labelEn: string;
  color: string;
  borderColor: string;
  badgeBg: string;
  glow: string;
}

export const RARITY_STYLES: Record<RarityTier, RarityStyle> = {
  common: {
    id: 'common',
    labelFa: 'عادی',
    labelEn: 'Common',
    color: '#64748B',
    borderColor: 'rgba(100, 116, 139, 0.7)',
    badgeBg: 'rgba(100, 116, 139, 0.22)',
    glow: '0 0 12px rgba(100, 116, 139, 0.25)',
  },
  special: {
    id: 'special',
    labelFa: 'خاص',
    labelEn: 'Special',
    color: '#10B981',
    borderColor: 'rgba(16, 185, 129, 0.75)',
    badgeBg: 'rgba(16, 185, 129, 0.22)',
    glow: '0 0 14px rgba(16, 185, 129, 0.3)',
  },
  rare: {
    id: 'rare',
    labelFa: 'کمیاب',
    labelEn: 'Rare',
    color: '#3B82F6',
    borderColor: 'rgba(59, 130, 246, 0.8)',
    badgeBg: 'rgba(59, 130, 246, 0.22)',
    glow: '0 0 16px rgba(59, 130, 246, 0.35)',
  },
  epic: {
    id: 'epic',
    labelFa: 'حماسی',
    labelEn: 'Epic',
    color: '#8B5CF6',
    borderColor: 'rgba(139, 92, 246, 0.85)',
    badgeBg: 'rgba(139, 92, 246, 0.24)',
    glow: '0 0 18px rgba(139, 92, 246, 0.4)',
  },
  legendary: {
    id: 'legendary',
    labelFa: 'افسانه‌ای',
    labelEn: 'Legendary',
    color: '#EAB308',
    borderColor: 'rgba(234, 179, 8, 0.9)',
    badgeBg: 'rgba(234, 179, 8, 0.24)',
    glow: '0 0 22px rgba(234, 179, 8, 0.45)',
  },
};

export const DESIGN_TOKENS = {
  layout: {
    mobileMaxWidthPx: 430,
    bottomNavHeightPx: 68,
    headerHeightPx: 60,
    direction: 'rtl' as const,
    fontFamily: "'Vazirmatn', system-ui, -apple-system, sans-serif",
  },
  colors: {
    bgPrimary: '#0A0E1A',
    cardSurfaceStart: '#131A2C',
    cardSurfaceEnd: '#1A233A',
    glassBorder: 'rgba(255, 255, 255, 0.08)',
    goldStart: '#F6CF5D',
    goldEnd: '#D9A226',
    goldTextDark: '#1A1304',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    successOnline: '#22C55E',
    danger: '#EF4444',
    tableOuterVelvet: '#0E4434',
    tableOuterEdge: '#06241B',
    tableInnerNavy: '#122142',
    tableDoubleGoldBorder: '#D9B44A',
  },
} as const;
