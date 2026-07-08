import { defineConfig, type UserConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// Vitest options live on the same object; typed via a local interface so the
// file compiles without pulling vitest's Vite types into the plugin array.
interface VitestConfig extends UserConfig {
  test?: {
    environment: string;
    globals: boolean;
    setupFiles: string[];
    include: string[];
    css: boolean;
  };
}

const config: VitestConfig = {
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // Consume the shared package from source so Vite tree-shakes named exports.
      '@automationhub/shared': fileURLToPath(
        new URL('../../packages/shared/src/index.ts', import.meta.url),
      ),
    },
  },
  server: { port: 5173, strictPort: true },
  build: {
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion'],
          query: ['@tanstack/react-query'],
          charts: ['recharts'],
          builder: ['@xyflow/react', '@dagrejs/dagre'],
          realtime: ['socket.io-client'],
          forms: ['react-hook-form', '@hookform/resolvers', 'zod'],
          icons: ['lucide-react'],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
};

export default defineConfig(config);
