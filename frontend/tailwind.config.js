/**
 * Tailwind config.
 *
 * Two rules hold this together:
 *  - Colours are only ever CSS variables, so `.dark` swaps the whole app and
 *    no component ever needs a `dark:` variant.
 *  - Every radius derives from `--radius`. Change that one value in
 *    `src/styles/index.css` and the entire app re-rounds consistently.
 *
 * Anything Tailwind already ships (spacing, font sizes, z-index) is left
 * alone on purpose — re-declaring the defaults just hides where values live.
 */

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: { '2xl': '1400px' },
    },

    // Declared (not extended) so `xs:` sorts before `sm:` and keeps its
    // lower precedence — extending would append it after 2xl.
    screens: {
      xs: '475px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    },

    extend: {
      fontFamily: {
        sans: ['var(--font-body)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },

      colors: {
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',

        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
          hover: 'hsl(var(--primary-hover))',
          active: 'hsl(var(--primary-active))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
          hover: 'hsl(var(--secondary-hover))',
          active: 'hsl(var(--secondary-active))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
          hover: 'hsl(var(--destructive-hover))',
          active: 'hsl(var(--destructive-active))',
        },
        success: {
          DEFAULT: 'hsl(var(--success))',
          foreground: 'hsl(var(--success-foreground))',
          hover: 'hsl(var(--success-hover))',
          active: 'hsl(var(--success-active))',
        },
        warning: {
          DEFAULT: 'hsl(var(--warning))',
          foreground: 'hsl(var(--warning-foreground))',
          hover: 'hsl(var(--warning-hover))',
          active: 'hsl(var(--warning-active))',
        },
        error: {
          DEFAULT: 'hsl(var(--error))',
          foreground: 'hsl(var(--error-foreground))',
          hover: 'hsl(var(--error-hover))',
          active: 'hsl(var(--error-active))',
        },
        info: {
          DEFAULT: 'hsl(var(--info))',
          foreground: 'hsl(var(--info-foreground))',
          hover: 'hsl(var(--info-hover))',
          active: 'hsl(var(--info-active))',
        },

        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
          hover: 'hsl(var(--card-hover))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        modal: {
          DEFAULT: 'hsl(var(--modal))',
          foreground: 'hsl(var(--modal-foreground))',
          overlay: 'hsl(var(--modal-overlay))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        // Neutral hover/active surface. See the note in index.css.
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
          hover: 'hsl(var(--accent-hover))',
        },
        // Amber highlight, for tinted chips and emphasis.
        brand: {
          DEFAULT: 'hsl(var(--brand))',
          foreground: 'hsl(var(--brand-foreground))',
        },

        border: {
          DEFAULT: 'hsl(var(--border))',
          strong: 'hsl(var(--border-strong))',
          subtle: 'hsl(var(--border-subtle))',
        },
        divider: 'hsl(var(--divider))',

        input: {
          DEFAULT: 'hsl(var(--input))',
          background: 'hsl(var(--input-background))',
          foreground: 'hsl(var(--input-foreground))',
          border: 'hsl(var(--input-border))',
          focus: 'hsl(var(--input-focus))',
          disabled: 'hsl(var(--input-disabled))',
          error: 'hsl(var(--input-error))',
        },

        // Categorical series for account colours and charts.
        series: {
          1: 'hsl(var(--series-1))',
          2: 'hsl(var(--series-2))',
          3: 'hsl(var(--series-3))',
          4: 'hsl(var(--series-4))',
          5: 'hsl(var(--series-5))',
          6: 'hsl(var(--series-6))',
        },

        // Fixed-dark auth panel; intentionally identical in light and dark.
        panel: {
          DEFAULT: 'hsl(var(--panel))',
          foreground: 'hsl(var(--panel-foreground))',
          muted: 'hsl(var(--panel-muted))',
          border: 'hsl(var(--panel-border))',
        },

        ring: 'hsl(var(--ring))',
        overlay: 'hsl(var(--overlay))',
      },

      /**
       * One ramp, derived from --radius (6px). The semantic aliases exist so
       * component code can say what it is rather than how round it is, but
       * they resolve to the same values as the generic scale — a `rounded-lg`
       * card and a `rounded-card` card are pixel-identical.
       */
      borderRadius: {
        none: '0',
        sm: 'calc(var(--radius) - 2px)',
        DEFAULT: 'var(--radius)',
        md: 'var(--radius)',
        lg: 'var(--radius)',
        xl: 'calc(var(--radius) + 2px)',
        '2xl': 'calc(var(--radius) + 6px)',
        '3xl': 'calc(var(--radius) + 10px)',
        full: '9999px',

        button: 'var(--radius)',
        input: 'var(--radius)',
        card: 'var(--radius)',
        modal: 'calc(var(--radius) + 2px)',
      },

      boxShadow: {
        sm: '0 1px 2px 0 rgb(0 0 0 / 0.06)',
        DEFAULT: '0 1px 3px 0 rgb(0 0 0 / 0.08), 0 1px 2px -1px rgb(0 0 0 / 0.06)',
        md: '0 4px 8px -2px rgb(0 0 0 / 0.08), 0 2px 4px -2px rgb(0 0 0 / 0.05)',
        lg: '0 12px 20px -6px rgb(0 0 0 / 0.10), 0 4px 8px -4px rgb(0 0 0 / 0.06)',
        xl: '0 20px 32px -10px rgb(0 0 0 / 0.14)',
        '2xl': '0 28px 48px -14px rgb(0 0 0 / 0.18)',
        inner: 'inset 0 1px 2px 0 rgb(0 0 0 / 0.06)',
        none: 'none',

        card: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        'card-hover': '0 4px 8px -2px rgb(0 0 0 / 0.08), 0 2px 4px -2px rgb(0 0 0 / 0.05)',
        button: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        dropdown: '0 12px 20px -6px rgb(0 0 0 / 0.10), 0 4px 8px -4px rgb(0 0 0 / 0.06)',
        modal: '0 20px 32px -10px rgb(0 0 0 / 0.14)',
      },

      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        scaleIn: {
          from: { opacity: '0', transform: 'scale(0.97)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },

      animation: {
        'fade-in': 'fadeIn 150ms ease-out',
        'scale-in': 'scaleIn 150ms ease-out',
        shimmer: 'shimmer 2s linear infinite',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
