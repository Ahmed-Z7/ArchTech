const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./pages/**/*.tsx', './components/**/*.tsx'],
  theme: {
    screens: { sm: '640px', md: '900px', lg: '1180px', xl: '1500px' },
    colors: {
      transparent: 'transparent', current: 'currentColor',
      ground: v('ground'), sheet: v('sheet'), raise: v('raise'), ink: v('ink'), muted: v('muted'), line: v('line'),
      holo: v('holo'), trace: v('trace'), redline: v('redline'), ok: v('ok'), onaccent: v('onaccent'),
    },
    borderRadius: { none: '0', DEFAULT: '2px', full: '999px' },
    fontSize: {
      xs: ['0.8125rem', '1.15rem'], sm: ['0.9rem', '1.35rem'], base: ['1rem', '1.6rem'], lg: ['1.2rem', '1.7rem'],
      xl: ['1.5rem', '1.85rem'], '2xl': ['2rem', '2.25rem'], '3xl': ['clamp(2.3rem, 4.4vw, 3.6rem)', '1.04'], '4xl': ['clamp(2.8rem, 6.4vw, 5.6rem)', '0.98'],
    },
    extend: { fontFamily: { sans: ['"Archivo Variable"', 'system-ui', 'sans-serif'] }, transitionTimingFunction: { set: 'cubic-bezier(.2,.8,.2,1)' } },
  },
};
