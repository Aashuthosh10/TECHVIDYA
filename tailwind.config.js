/** @type {import('tailwindcss').Config} */
module.exports = {
  // Dark mode using class strategy (supports [data-theme="dark"] and .dark)
  darkMode: 'class',
  
  content: [
    // Django templates
    './templates/**/*.html',
    './**/templates/**/*.html',
    // Python files (for any inline HTML)
    './**/*.py',
    // Static HTML files
    './static/**/*.html',
  ],
  
  theme: {
    extend: {
      // Custom Colors - Mapped to CSS Variables
      colors: {
        // Primary Blue
        primary: {
          50: 'var(--color-primary-50)',
          100: 'var(--color-primary-100)',
          200: 'var(--color-primary-200)',
          300: 'var(--color-primary-300)',
          400: 'var(--color-primary-400)',
          500: 'var(--color-primary-500)',
          600: 'var(--color-primary-600)',
          700: 'var(--color-primary-700)',
          800: 'var(--color-primary-800)',
          900: 'var(--color-primary-900)',
        },
        // Success Green
        success: {
          50: 'var(--color-success-50)',
          100: 'var(--color-success-100)',
          200: 'var(--color-success-200)',
          300: 'var(--color-success-300)',
          400: 'var(--color-success-400)',
          500: 'var(--color-success-500)',
          600: 'var(--color-success-600)',
          700: 'var(--color-success-700)',
          800: 'var(--color-success-800)',
          900: 'var(--color-success-900)',
        },
        // Warning Amber
        warning: {
          50: 'var(--color-warning-50)',
          100: 'var(--color-warning-100)',
          200: 'var(--color-warning-200)',
          300: 'var(--color-warning-300)',
          400: 'var(--color-warning-400)',
          500: 'var(--color-warning-500)',
          600: 'var(--color-warning-600)',
          700: 'var(--color-warning-700)',
          800: 'var(--color-warning-800)',
          900: 'var(--color-warning-900)',
        },
        // Danger Red
        danger: {
          50: 'var(--color-danger-50)',
          100: 'var(--color-danger-100)',
          200: 'var(--color-danger-200)',
          300: 'var(--color-danger-300)',
          400: 'var(--color-danger-400)',
          500: 'var(--color-danger-500)',
          600: 'var(--color-danger-600)',
          700: 'var(--color-danger-700)',
          800: 'var(--color-danger-800)',
          900: 'var(--color-danger-900)',
        },
        // Neutral Grays
        gray: {
          50: 'var(--color-gray-50)',
          100: 'var(--color-gray-100)',
          200: 'var(--color-gray-200)',
          300: 'var(--color-gray-300)',
          400: 'var(--color-gray-400)',
          500: 'var(--color-gray-500)',
          600: 'var(--color-gray-600)',
          700: 'var(--color-gray-700)',
          800: 'var(--color-gray-800)',
          900: 'var(--color-gray-900)',
          950: 'var(--color-gray-950)',
        },
        // Semantic Colors
        text: {
          primary: 'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
          tertiary: 'var(--color-text-tertiary)',
          inverse: 'var(--color-text-inverse)',
        },
        bg: {
          primary: 'var(--color-bg-primary)',
          secondary: 'var(--color-bg-secondary)',
          tertiary: 'var(--color-bg-tertiary)',
          elevated: 'var(--color-bg-elevated)',
        },
        border: {
          DEFAULT: 'var(--color-border)',
          hover: 'var(--color-border-hover)',
          focus: 'var(--color-border-focus)',
        },
      },
      
      // Custom Spacing Scale - 8px Base Unit
      spacing: {
        xs: 'var(--spacing-xs)',      // 4px
        sm: 'var(--spacing-sm)',      // 8px
        md: 'var(--spacing-md)',      // 16px
        lg: 'var(--spacing-lg)',      // 24px
        xl: 'var(--spacing-xl)',      // 32px
        '2xl': 'var(--spacing-2xl)',  // 48px
        '3xl': 'var(--spacing-3xl)',  // 64px
        '4xl': 'var(--spacing-4xl)',  // 96px
      },
      
      // Custom Font Families
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Poppins', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      
      // Custom Font Sizes - Typography Scale
      fontSize: {
        display: ['var(--font-size-display)', { lineHeight: 'var(--font-line-height-display)', letterSpacing: 'var(--font-letter-spacing-display)', fontWeight: 'var(--font-weight-display)' }],
        h1: ['var(--font-size-h1)', { lineHeight: 'var(--font-line-height-h1)', letterSpacing: 'var(--font-letter-spacing-h1)', fontWeight: 'var(--font-weight-h1)' }],
        h2: ['var(--font-size-h2)', { lineHeight: 'var(--font-line-height-h2)', letterSpacing: 'var(--font-letter-spacing-h2)', fontWeight: 'var(--font-weight-h2)' }],
        h3: ['var(--font-size-h3)', { lineHeight: 'var(--font-line-height-h3)', letterSpacing: 'var(--font-letter-spacing-h3)', fontWeight: 'var(--font-weight-h3)' }],
        body: ['var(--font-size-body)', { lineHeight: 'var(--font-line-height-body)', letterSpacing: 'var(--font-letter-spacing-body)', fontWeight: 'var(--font-weight-body)' }],
        small: ['var(--font-size-small)', { lineHeight: 'var(--font-line-height-small)', letterSpacing: 'var(--font-letter-spacing-small)', fontWeight: 'var(--font-weight-small)' }],
        tiny: ['var(--font-size-tiny)', { lineHeight: 'var(--font-line-height-tiny)', letterSpacing: 'var(--font-letter-spacing-tiny)', fontWeight: 'var(--font-weight-tiny)' }],
      },
      
      // Custom Border Radius
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
        '2xl': 'var(--radius-2xl)',
        full: 'var(--radius-full)',
      },
      
      // Custom Box Shadows
      boxShadow: {
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        xl: 'var(--shadow-xl)',
        '2xl': 'var(--shadow-2xl)',
      },
      
      // Custom Animations
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'slide-down': 'slideDown 0.4s ease-out',
      },
      
      // Custom Keyframes
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideDown: {
          '0%': { transform: 'translateY(-20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      
      // Transition Timing
      transitionDuration: {
        fast: 'var(--transition-fast)',
        base: 'var(--transition-base)',
        slow: 'var(--transition-slow)',
      },
    },
  },
  
  plugins: [],
  
  // Container Settings
  container: {
    center: true,
    padding: {
      DEFAULT: '1rem',
      sm: '1.5rem',
      lg: '2rem',
      xl: '2.5rem',
      '2xl': '3rem',
    },
    screens: {
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    },
  },
}

