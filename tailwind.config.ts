import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        wa: {
          navy: '#091E3A',
          navyLight: '#102F59',
          tech: '#0284C7',
          techBright: '#38BDF8',
          surface: '#F8FAFC',
        },
      },
    },
  },
  plugins: [],
};

export default config;
