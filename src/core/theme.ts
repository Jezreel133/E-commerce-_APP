export const AppColors = {
  // Brand color
  primary: '#D80016', // Premium Dark Red
  primaryHover: '#B20012',

  // Light Mode (User Storefront)
  bgLight: '#F9F9FB',
  cardLight: '#FFFFFF',
  textLight: '#1C1C1E',
  textLightSecondary: '#8E8E93',

  // Dark Mode (Admin Side)
  bgDark: '#121214', // Slate Black
  cardDark: '#1C1C1E',
  textDark: '#FFFFFF',
  textDarkSecondary: '#AEAEB2',

  // Grays / Borders
  borderLight: '#E5E5EA',
  borderDark: '#2C2C2E',
  warning: '#FF9500',
  error: '#FF3B30',
  success: '#34C759',
  shadowColor: 'rgba(0, 0, 0, 0.05)',
};

export const AppTypography = {
  fontFamily: 'System',
  sizes: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 18,
    xl: 22,
    xxl: 28,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
};

export const AppStyles = {
  shadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  card: {
    borderRadius: 12,
    padding: 16,
  },
};
