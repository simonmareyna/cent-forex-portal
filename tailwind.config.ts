import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg:      '#070c18',
        card:    '#0f1623',
        hover:   '#161f30',
        border:  '#1c2a3d',
        green:   '#10b981',
        red:     '#ef4444',
        yellow:  '#f59e0b',
        t1:      '#f0f6ff',
        t2:      '#8fa3bd',
        t3:      '#4a6079',
      },
      fontFamily: {
        mono: ['"SF Mono"', '"Courier New"', 'monospace'],
      },
    },
  },
  plugins: [],
}
export default config
