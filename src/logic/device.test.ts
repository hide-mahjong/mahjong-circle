import { describe, expect, it } from 'vitest'
import { installGuideFor } from './device'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1'
const ANDROID = 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36'

describe('installGuideFor（ホーム画面への追加の案内）', () => {
  it('スマホのブラウザで開いたときは、端末に合った案内を出す', () => {
    expect(installGuideFor({ userAgent: IPHONE, standalone: false, touch: true })).toBe('ios')
    expect(installGuideFor({ userAgent: ANDROID, standalone: false, touch: true })).toBe('android')
  })

  it('LINEの中で開いたときは、ブラウザで開き直す案内を出す', () => {
    expect(installGuideFor({ userAgent: `${IPHONE} Line/15.0.0`, standalone: false, touch: true })).toBe('line')
    expect(installGuideFor({ userAgent: `${ANDROID} Line/15.0.0/IAB`, standalone: false, touch: true })).toBe('line')
  })

  it('ホーム画面のアイコンから開いたときと、PCでは出さない', () => {
    expect(installGuideFor({ userAgent: IPHONE, standalone: true, touch: true })).toBeNull()
    expect(installGuideFor({ userAgent: 'Windows NT 10.0', standalone: false, touch: false })).toBeNull()
  })
})
