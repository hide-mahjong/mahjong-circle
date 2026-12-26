import { afterEach, expect, it, vi } from 'vitest'
import { saveFile } from './saveFile'

function stubShare(share: () => Promise<void>) {
  vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) })
  vi.stubGlobal('navigator', { canShare: () => true, share })
}

afterEach(() => vi.unstubAllGlobals())

it('共有メニューで保存すると true を返す', async () => {
  stubShare(async () => {})
  expect(await saveFile('a.json', '{}', 'application/json')).toBe(true)
})

it('共有メニューを閉じて中止すると false を返す', async () => {
  stubShare(async () => {
    throw new DOMException('canceled', 'AbortError')
  })
  expect(await saveFile('a.json', '{}', 'application/json')).toBe(false)
})
