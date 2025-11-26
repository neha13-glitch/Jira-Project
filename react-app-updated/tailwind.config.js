// tailwind.config.js
import { defineConfig } from 'tailwindcss';

export default defineConfig({
  
content: [
    './src/**/*.{js,ts,jsx,tsx}', 
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],

  theme: {
    extend: {
      colors: {
        navy : '#131849',
        secondary: '#9333EA',
        primary: '#F59E0B',
        muted: '#6B7280',
        background: '#F3F4F6',
        surface: '#FFFFFF',
        error: '#DC2626',
        success: '#16A34A',
      },
    },
  },
  plugins: [],
});
