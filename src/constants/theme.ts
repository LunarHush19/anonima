export const COLORS = {
  primary: '#6C63FF', // Soft indigo/violet
  secondary: '#9C92FF',
  
  light: {
    background: '#FFFFFF',
    surface: '#F8F9FA',
    text: '#1A1A1A',
    textMuted: '#6C757D',
    border: '#E9ECEF',
  },
  
  dark: {
    background: '#0F0F0F',
    surface: '#1A1A1A',
    text: '#FFFFFF',
    textMuted: '#A0A0A0',
    border: '#2C2C2C',
  },
  
  danger: '#FF4D4D',
  success: '#28A745',
  warning: '#FFC107',
  info: '#17A2B8',
};

export const SIZES = {
  font: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
    xxxl: 48,
  },
};

const theme = {
  colors: COLORS,
  sizes: SIZES,
};

export default theme;
