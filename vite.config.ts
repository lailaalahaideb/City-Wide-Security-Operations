import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Increase warning limit since we have ML libraries
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // Manual chunk splitting for better caching and smaller initial load
        manualChunks: {
          // React core - rarely changes, cache forever
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          // Charting library - load separately
          'recharts': ['recharts'],
          // Radix UI components - shared across pages
          'radix-ui': [
            '@radix-ui/react-dialog',
            '@radix-ui/react-dropdown-menu',
            '@radix-ui/react-tabs',
            '@radix-ui/react-tooltip',
            '@radix-ui/react-scroll-area',
            '@radix-ui/react-select',
            '@radix-ui/react-popover',
            '@radix-ui/react-progress',
          ],
          // PDF export - only loaded when user exports
          'pdf-export': ['jspdf', 'jspdf-autotable'],
          // ML/AI - only loaded when ML is enabled
          'ml-runtime': ['@huggingface/transformers'],
          // Utilities
          'utils': ['date-fns', 'clsx', 'tailwind-merge', 'class-variance-authority'],
        },
      },
    },
  },
  // Optimize dependencies
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom'],
    // Exclude heavy ML libraries from pre-bundling
    exclude: ['@huggingface/transformers'],
  },
}));
