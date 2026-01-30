/**
 * Animation Design Tokens
 *
 * All animation and transition values in the design system.
 *
 * @usage import { animations, durations, easings } from '@/design-system/tokens'
 */

/**
 * Animation durations
 */
export const durations = {
  instant: '0ms',
  fast: '150ms',
  normal: '200ms',
  moderate: '300ms',
  slow: '400ms',
  slower: '600ms',
  slowest: '800ms',
} as const;

/**
 * Easing curves
 */
export const easings = {
  linear: 'linear',
  ease: 'ease',
  easeIn: 'ease-in',
  easeOut: 'ease-out',
  easeInOut: 'ease-in-out',

  // Custom curves
  bounceOut: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  smoothOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
  smoothIn: 'cubic-bezier(0.7, 0, 0.84, 0)',
  sharp: 'cubic-bezier(0.4, 0, 0.6, 1)',
} as const;

/**
 * Transition presets
 */
export const transitions = {
  colors: `color ${durations.normal} ${easings.easeInOut}, background-color ${durations.normal} ${easings.easeInOut}, border-color ${durations.normal} ${easings.easeInOut}`,
  opacity: `opacity ${durations.normal} ${easings.easeInOut}`,
  transform: `transform ${durations.normal} ${easings.smoothOut}`,
  all: `all ${durations.normal} ${easings.easeInOut}`,
  shadow: `box-shadow ${durations.normal} ${easings.easeInOut}`,

  // Component-specific
  button: `all ${durations.fast} ${easings.easeInOut}`,
  modal: `opacity ${durations.moderate} ${easings.smoothOut}, transform ${durations.moderate} ${easings.smoothOut}`,
  dropdown: `opacity ${durations.fast} ${easings.smoothOut}, transform ${durations.fast} ${easings.smoothOut}`,
  tooltip: `opacity ${durations.fast} ${easings.easeOut}`,
} as const;

/**
 * Keyframe animations
 */
export const keyframes = {
  fadeIn: {
    from: { opacity: '0' },
    to: { opacity: '1' },
  },
  fadeOut: {
    from: { opacity: '1' },
    to: { opacity: '0' },
  },
  slideInUp: {
    from: {
      opacity: '0',
      transform: 'translateY(20px)',
    },
    to: {
      opacity: '1',
      transform: 'translateY(0)',
    },
  },
  slideInDown: {
    from: {
      opacity: '0',
      transform: 'translateY(-20px)',
    },
    to: {
      opacity: '1',
      transform: 'translateY(0)',
    },
  },
  slideInLeft: {
    from: {
      opacity: '0',
      transform: 'translateX(-20px)',
    },
    to: {
      opacity: '1',
      transform: 'translateX(0)',
    },
  },
  slideInRight: {
    from: {
      opacity: '0',
      transform: 'translateX(20px)',
    },
    to: {
      opacity: '1',
      transform: 'translateX(0)',
    },
  },
  scaleIn: {
    from: {
      opacity: '0',
      transform: 'scale(0.95)',
    },
    to: {
      opacity: '1',
      transform: 'scale(1)',
    },
  },
  scaleOut: {
    from: {
      opacity: '1',
      transform: 'scale(1)',
    },
    to: {
      opacity: '0',
      transform: 'scale(0.95)',
    },
  },
  shimmer: {
    '0%': {
      backgroundPosition: '-200% 0',
    },
    '100%': {
      backgroundPosition: '200% 0',
    },
  },
  pulse: {
    '0%, 100%': {
      opacity: '1',
    },
    '50%': {
      opacity: '0.7',
    },
  },
  spin: {
    from: {
      transform: 'rotate(0deg)',
    },
    to: {
      transform: 'rotate(360deg)',
    },
  },
} as const;

/**
 * Animation presets
 */
export const animations = {
  fadeIn: `fadeIn ${durations.normal} ${easings.easeOut}`,
  fadeOut: `fadeOut ${durations.normal} ${easings.easeIn}`,
  slideInUp: `slideInUp ${durations.moderate} ${easings.smoothOut}`,
  slideInDown: `slideInDown ${durations.moderate} ${easings.smoothOut}`,
  slideInLeft: `slideInLeft ${durations.moderate} ${easings.smoothOut}`,
  slideInRight: `slideInRight ${durations.moderate} ${easings.smoothOut}`,
  scaleIn: `scaleIn ${durations.normal} ${easings.smoothOut}`,
  scaleOut: `scaleOut ${durations.normal} ${easings.smoothIn}`,
  shimmer: `shimmer 2s ${easings.linear} infinite`,
  pulse: `pulse 2s ${easings.easeInOut} infinite`,
  spin: `spin 1s ${easings.linear} infinite`,
} as const;

export type Duration = keyof typeof durations;
export type Easing = keyof typeof easings;
export type Transition = keyof typeof transitions;
export type Animation = keyof typeof animations;
