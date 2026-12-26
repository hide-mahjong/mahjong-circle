import type { Hanchan, RuleSettings, TobiRecord } from '../db/types'
import { expectedTotal, isTobi, sum } from './rules'

/**
 * 成績表のルールを変えたときに、回戦のトビの記録を新しいルールに合わせる。
 * 飛ばした人がすでに記録されていれば引き継ぎ、分からなければ null（未選択）にする。
 * トビ賞なしのルールでは計算に使わないので、元に戻せるように記録をそのまま残す
 */
export function adjustTobi(hanchan: Hanchan, rule: RuleSettings): TobiRecord[] {
  if (!rule.tobiEnabled) return hanchan.tobi
  return hanchan.results
    .filter((r) => isTobi(r.score, rule))
    .map((r) => hanchan.tobi.find((t) => t.memberId === r.memberId) ?? { memberId: r.memberId, byMemberId: null })
}

/** 飛ばした人を選ぶ必要があるのに、まだ選ばれていない回戦か */
export function needsTobiChoice(hanchan: Hanchan, rule: RuleSettings): boolean {
  return (
    rule.tobiEnabled && rule.tobiReceiver === 'tobashita' && adjustTobi(hanchan, rule).some((t) => t.byMemberId === null)
  )
}

/** ルールを変えることで、素点の合計が合わなくなる回戦の番号（1から） */
export function newlyMismatched(hanchans: Hanchan[], before: RuleSettings, after: RuleSettings): number[] {
  const matches = (h: Hanchan, rule: RuleSettings) => sum(h.results.map((r) => r.score)) === expectedTotal(rule, h.kyotaku)
  return hanchans.flatMap((h, i) => (matches(h, before) && !matches(h, after) ? [i + 1] : []))
}
