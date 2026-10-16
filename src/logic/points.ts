import type { Day, Hanchan, PlayerScore, Rounding, RuleSettings, TobiRecord } from '../db/types'
import { sum } from './rules'

/**
 * 素点を千点単位に丸める。
 * マイナスの場合は 0 から遠ざかる方向に丸める（−2600 → −3000）
 */
export function roundScore(score: number, rounding: Rounding): number {
  const abs = Math.abs(score)
  const remainder = abs % 1000
  const roundUp = rounding === 'shisha-gonyu' ? remainder >= 500 : remainder >= 600
  const rounded = abs - remainder + (roundUp ? 1000 : 0)
  return score < 0 && rounded !== 0 ? -rounded : rounded
}

/**
 * 着順の高い順に並べる。
 * 同点のときは、元の並びで前にいる人を上位とする（並べ替えは安定なので順番が保たれる）
 */
export function rankOrder(results: PlayerScore[]): PlayerScore[] {
  return [...results].sort((a, b) => b.score - a.score)
}

export interface HanchanResult {
  memberId: number
  score: number
  /** 着順（1から） */
  rank: number
  point: number
}

/** 1回戦分のポイントを計算する（結果は着順の順） */
export function calcHanchan(
  hanchan: { results: PlayerScore[]; tobi: TobiRecord[] },
  rule: RuleSettings,
): HanchanResult[] {
  const ordered = rankOrder(hanchan.results)

  // 2着以下：丸めた素点から返し点を引いて1000で割り、ウマを加える
  const points = ordered.map((r, i) =>
    i === 0 ? 0 : (roundScore(r.score, rule.rounding) - rule.returnPoints) / 1000 + rule.uma[i],
  )
  // トップ：他の全員の合計 × −1（オカと供託は結果的にトップに入る）
  points[0] = -sum(points.slice(1))

  const results = ordered.map((r, i) => ({ memberId: r.memberId, score: r.score, rank: i + 1, point: points[i] }))

  if (rule.tobiEnabled) {
    const find = (memberId: number) => results.find((r) => r.memberId === memberId)
    for (const t of hanchan.tobi) {
      const victim = find(t.memberId)
      const receiver = rule.tobiReceiver === 'top' ? results[0] : t.byMemberId !== null ? find(t.byMemberId) : undefined
      if (!victim || !receiver) continue
      victim.point -= rule.tobiPrize
      receiver.point += rule.tobiPrize
    }
  }

  return results
}

export interface DayTotal {
  memberId: number
  /** その日のポイント合計 */
  total: number
  chips: number
  /** その日の収支（G） ＝ トータル × レート ＋ チップ枚数 × チップ1枚の額 */
  money: number
}

/** 1日分の参加者ごとの合計を計算する（参加者の順） */
export function calcDayTotals(day: Day, hanchans: Hanchan[]): DayTotal[] {
  const totals = new Map<number, number>(day.memberIds.map((id) => [id, 0]))
  for (const h of hanchans) {
    for (const r of calcHanchan(h, day.rule)) {
      totals.set(r.memberId, (totals.get(r.memberId) ?? 0) + r.point)
    }
  }
  return day.memberIds.map((memberId) => {
    const total = totals.get(memberId) ?? 0
    const chips = day.chips[memberId] ?? 0
    return { memberId, total, chips, money: total * day.rule.rate + chips * day.rule.chipValue }
  })
}

/** ポイントの表示用（+52、−20 など） */
export function formatPoint(point: number): string {
  const text = Number.isInteger(point) ? String(Math.abs(point)) : Math.abs(point).toFixed(1)
  return point > 0 ? `+${text}` : point < 0 ? `-${text}` : '0'
}

/** Gの表示用（+5,200G など） */
export function formatMoney(money: number): string {
  const text = Math.abs(money).toLocaleString()
  return `${money > 0 ? '+' : money < 0 ? '-' : ''}${text}G`
}
