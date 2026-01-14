// Professional Modern Theme with Gradients
export const Colors = {
  // Primary gradients - Purple to Blue
  primary: '#6366f1', // Indigo
  primaryDark: '#4f46e5',
  primaryLight: '#818cf8',
  
  // Accent/Secondary - Teal/Cyan
  secondary: '#06b6d4', // Cyan
  secondaryDark: '#0891b2',
  secondaryLight: '#22d3ee',
  
  // Status colors
  success: '#10b981', // Green
  successLight: '#34d399',
  warning: '#f59e0b', // Amber
  warningLight: '#fbbf24',
  danger: '#ef4444', // Red
  dangerLight: '#f87171',
  
  // Neutral colors
  background: '#f8fafc', // Very light gray
  surface: '#ffffff',
  surfaceDark: '#f1f5f9',
  
  // Text colors
  text: '#1e293b', // Dark slate
  textSecondary: '#64748b', // Slate
  textLight: '#94a3b8',
  
  // Border
  border: '#e2e8f0',
  borderDark: '#cbd5e1',
};

// Gradient definitions (as tuples for LinearGradient)
export const Gradients = {
  primary: ['#6366f1', '#8b5cf6'] as const, // Indigo to Purple
  secondary: ['#06b6d4', '#3b82f6'] as const, // Cyan to Blue
  success: ['#10b981', '#059669'] as const, // Green gradient
  danger: ['#ef4444', '#dc2626'] as const, // Red gradient
  warm: ['#f59e0b', '#f97316'] as const, // Amber to Orange
};

// Shadow system (elevation-based)
export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 12,
  },
};

// Typography scale
export const Typography = {
  h1: {
    fontSize: 32,
    fontWeight: '700' as const,
    lineHeight: 40,
    letterSpacing: -0.5,
  },
  h2: {
    fontSize: 28,
    fontWeight: '700' as const,
    lineHeight: 36,
    letterSpacing: -0.3,
  },
  h3: {
    fontSize: 24,
    fontWeight: '600' as const,
    lineHeight: 32,
  },
  h4: {
    fontSize: 20,
    fontWeight: '600' as const,
    lineHeight: 28,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 24,
  },
  bodyBold: {
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 24,
  },
  small: {
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
  },
  caption: {
    fontSize: 12,
    fontWeight: '400' as const,
    lineHeight: 16,
  },
};

// Spacing system (4px base)
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

// Border radius
export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

// Common component styles
export const Layout = {
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    ...Shadows.md,
  },
  cardSmall: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    ...Shadows.sm,
  },
  button: {
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    ...Shadows.sm,
  },
  input: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surface,
  },
};
