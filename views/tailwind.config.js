/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./public/**/*.{html,js}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)', surf: 'var(--surf)', surf2: 'var(--surf2)',
        accent: 'var(--accent)', cyan: 'var(--cyan)', crimson: 'var(--red)',
        tx: 'var(--tx)', tx2: 'var(--tx2)', tx3: 'var(--tx3)', line: 'var(--line)'
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif']
      }
    }
  }
};
