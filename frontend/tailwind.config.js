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
          foreground: 'hsl(var(--series-foreground))',
        },

        // App chrome (sidebar, top bar). Its own level so the window reads as
        // navigation + canvas rather than one flat sheet.
        sidebar: {
          DEFAULT: 'hsl(var(--sidebar))',
          border: 'hsl(var(--sidebar-border))',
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
       * Tailwind's own defaults for these are fixed light-mode values, and
       * they apply whenever a class omits the colour — which is most of the
       * time. Left alone, `border-b` paints gray-200, `divide-y` the same,
       * and `ring-offset-2` punches a white halo around focused controls, all
       * of it clearly wrong on a dark page. Pointing the defaults at tokens
       * fixes every bare usage at once.
       */
      borderColor: { DEFAULT: 'hsl(var(--border))' },
      divideColor: { DEFAULT: 'hsl(var(--border))' },
      ringColor: { DEFAULT: 'hsl(var(--ring))' },
      ringOffsetColor: { DEFAULT: 'hsl(var(--background))' },
      outlineColor: { DEFAULT: 'hsl(var(--ring))' },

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

      // Every shadow resolves through a CSS variable so `.dark` can supply a
      // deeper one with a top highlight. See the note in index.css.
      boxShadow: {
        sm: 'var(--shadow-sm)',
        DEFAULT: 'var(--shadow)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        xl: 'var(--shadow-xl)',
        '2xl': 'var(--shadow-2xl)',
        inner: 'var(--shadow-inner)',
        none: 'none',

        card: 'var(--shadow-card)',
        'card-hover': 'var(--shadow-card-hover)',
        button: 'var(--shadow-button)',
        dropdown: 'var(--shadow-lg)',
        modal: 'var(--shadow-xl)',
      },

      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        float: {
          '0%, 100%': { translate: '0 0' },
          '50%': { translate: '0 -8px' },
        },
        scaleIn: {
          from: { opacity: '0', transform: 'scale(0.97)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
      },

      animation: {
        'fade-in': 'fadeIn 150ms ease-out',
        float: 'float 6s ease-in-out infinite',
        'scale-in': 'scaleIn 150ms ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
