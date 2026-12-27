import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  // May's worker starts on demand. Optimize its runtime before the first
  // question so a cold dev server won't reload the page during inference.
  optimizeDeps: { include: ['onnxruntime-web/wasm'] },
  worker: { format: 'es' },
  build: { target: 'chrome120' },
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
})
