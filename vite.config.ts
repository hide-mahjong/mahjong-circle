import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }

export default defineConfig(({ command, isPreview }) => ({
  // GitHub Pages では https://<ユーザー名>.github.io/mahjong-circle/ で公開するので、
  // 開発用サーバー以外（公開用ファイルの作成・その確認）では /mahjong-circle/ を基準にする
  base: command === 'serve' && !isPreview ? '/' : '/mahjong-circle/',
  // 設定タブに表示するバージョン
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    VitePWA({
      // 新しい版を公開したら、次に開いたときに自動で入れ替える
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'icon.svg'],
      manifest: {
        name: 'サークル戦集計',
        short_name: 'サークル戦',
        description: '麻雀サークルの対局結果を記録・集計するアプリ',
        lang: 'ja',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#1f7a4d',
        background_color: '#f2f5f3',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // オフラインでも開けるように、画面に必要なファイルをすべて端末に保存する
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
      },
    }),
  ],
  server: {
    // 同じWi-Fiの iPhone からも開けるようにする
    host: true,
  },
}))
