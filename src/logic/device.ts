export type InstallGuide = 'line' | 'android' | 'ios'

/**
 * ホーム画面への追加の案内を出すか、出すならどの端末向けかを決める。
 * ホーム画面のアイコンから開いているときと、PCでは出さない（null）
 */
export function installGuideFor(env: { userAgent: string; standalone: boolean; touch: boolean }): InstallGuide | null {
  if (env.standalone || !env.touch) return null
  if (/\bLine\//i.test(env.userAgent)) return 'line'
  return /Android/i.test(env.userAgent) ? 'android' : 'ios'
}

export function currentInstallGuide(): InstallGuide | null {
  return installGuideFor({
    userAgent: navigator.userAgent,
    standalone:
      window.matchMedia('(display-mode: standalone)').matches ||
      // iPhoneのSafariだけにある項目
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
    touch: window.matchMedia('(pointer: coarse)').matches,
  })
}

/**
 * 容量不足のときなどに、この端末のデータを自動で消さないようブラウザに頼む。
 * 認めるかどうかはブラウザが決めるので、断られてもそのまま使える
 */
export async function requestPersistentStorage(): Promise<void> {
  try {
    if (!(await navigator.storage?.persisted?.())) await navigator.storage?.persist?.()
  } catch {
    // 対応していない端末でも動作に影響はない
  }
}
