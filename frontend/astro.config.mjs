import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwind from '@astrojs/tailwind';

export default defineConfig({
  integrations: [
    react(),
    tailwind({
      applyBaseStyles: false,
    }),
  ],
  output: 'static',
  server: {
    host: '0.0.0.0',
    port: 4321,
    // Add your dev/tunnel hostnames here if running behind a proxy
    // allowedHosts: ['your-tunnel.example.com'],
  },
});
