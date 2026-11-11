import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate', // 每次你重新部署，用户会自动更新
      manifest: {
        name: '普照',
        short_name: '普照',
        description: '普照论坛离线版',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        display: 'standalone', // 隐藏浏览器地址栏，像真 App 一样
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' }
        ]
      },
      workbox: {
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,png,svg,ico}'], // 缓存网页骨架
        runtimeCaching: [
          {
            // 核心：专门拦截你写死的那个原站 API 地址！(注意换成你实际用的接口域名)
            // 只要用户联网看过这个帖子，它就会被缓存到本地
            urlPattern: /^https:\/\/www\.dadaozjzhitojian\.cloud\/.*/i, 
            handler: 'NetworkFirst', // 优先走网络拿最新，没网了再拿缓存
            options: {
              cacheName: 'forum-api-cache',
              expiration: {
                maxEntries: 5000, // 最多缓存 5000 个请求，防止撑爆手机
                maxAgeSeconds: 60 * 60 * 24 * 30 // 缓存保留 30 天
              },
              cacheableResponse: {
                statuses: [0, 200] // 只要状态码是 200 的成功请求都缓存
              }
            }
          }
        ]
      }
    })
  ],
  build: {
    outDir: 'dist'
  },
  server: {
    proxy: {
      '/api': {
        target: 'https://www.dadaozjzhitojian.cloud',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '/sina/ff/safe_api.php')
      }
    }
  },
  define: {
    'import.meta.env.VITE_API_BASE': JSON.stringify(process.env.VITE_API_BASE || '/api')
  }
})