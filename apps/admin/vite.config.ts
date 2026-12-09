import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { spaDocumentBypass, WEB_API_PROXY_PREFIXES } from './vite.api-prefixes'

const proxy = Object.fromEntries(
  WEB_API_PROXY_PREFIXES.map((prefix) => [
    prefix,
    {
      target: 'http://localhost:4201',
      changeOrigin: true,
      bypass(request: { method?: string; headers: { accept?: string } }) {
        return spaDocumentBypass(request.method, request.headers.accept)
      },
    },
  ]),
)

export default defineConfig({
  plugins: [vue()],
  envDir: '../..',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        additionalData: (source: string, filename: string) =>
          filename.replaceAll('\\\\', '/').includes('/src/assets/scss/')
            ? source
            : `@use "@/assets/scss/index.scss" as *;\n${source}`,
      },
    },
  },
  server: {
    port: 5383,
    proxy,
  },
  preview: {
    port: 5383,
  },
})
