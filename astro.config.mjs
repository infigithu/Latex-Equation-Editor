// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  site: 'https://latexequationeditor.com',
  vite: {
    plugins: [tailwindcss()]
  },

  // Inline the (small) stylesheets so first paint doesn't wait on CSS round trips.
  build: { inlineStylesheets: 'always' },

  integrations: [react()]
});