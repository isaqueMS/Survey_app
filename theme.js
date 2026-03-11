// styles/theme.js
export const theme = {
  colors: {
    primary: '#007AFF', // Blue (iOS Style)
    secondary: '#FF9500', // Orange
    danger: '#FF3B30', // Red
    success: '#34C759', // Green
    background: '#F2F2F7', // Light Gray Background
    card: '#FFFFFF', // White Cards
    text: '#000000', // Black Text
    secondaryText: '#8E8E93', // Gray Text
    border: '#C6C6C8', // Subtle Border
    white: '#FFFFFF',
  },
  spacing: {
    tiny: 4,
    small: 8,
    medium: 16,
    large: 24,
    xlarge: 32,
  },
  borderRadius: {
    small: 8,
    medium: 12,
    large: 20,
    round: 50,
  },
  shadows: {
    light: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 3,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 12,
      elevation: 6,
    },
  },
};