import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// public/icon.svg から、ホーム画面用などのアイコン画像を作る（npm run icons）
export default defineConfig({
  preset: {
    ...minimal2023Preset,
    // iPhoneのホーム画面用アイコンは、背景を緑で塗りつぶす
    // 元の画像に背景があるので、余白は小さめにする
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: '#1f7a4d' } },
    maskable: { ...minimal2023Preset.maskable, padding: 0.1, resizeOptions: { background: '#1f7a4d' } },
  },
  images: ['public/icon.svg'],
})
