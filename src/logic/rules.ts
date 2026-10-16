import type { PlayerCount, Rule, RuleSettings } from '../db/types'

export const SEAT_WINDS = ['東', '南', '西', '北']

export const ROUNDING_LABELS = {
  'shisha-gonyu': '四捨五入',
  'gosha-rokunyu': '五捨六入',
} as const

export function defaultRuleSettings(players: PlayerCount): RuleSettings {
  if (players === 4) {
    return {
      players: 4,
      startPoints: 25000,
      returnPoints: 30000,
      uma: [20, 10, -10, -20],
      rounding: 'shisha-gonyu',
      tobiEnabled: true,
      tobiPrize: 10,
      tobiReceiver: 'tobashita',
      zeroIsTobi: false,
    }
  }
  return {
    players: 3,
    startPoints: 35000,
    returnPoints: 40000,
    uma: [20, 0, -20],
    rounding: 'shisha-gonyu',
    tobiEnabled: false,
    tobiPrize: 10,
    tobiReceiver: 'tobashita',
    zeroIsTobi: false,
  }
}

/** ルールから、対局に記録する中身だけを取り出す */
export function toSettings(rule: Rule): RuleSettings {
  return {
    players: rule.players,
    startPoints: rule.startPoints,
    returnPoints: rule.returnPoints,
    uma: [...rule.uma],
    rounding: rule.rounding,
    tobiEnabled: rule.tobiEnabled,
    tobiPrize: rule.tobiPrize,
    tobiReceiver: rule.tobiReceiver,
    zeroIsTobi: rule.zeroIsTobi,
  }
}

/** オカ ＝ (返し点 − 持ち点) × 人数 ÷ 1000 */
export function calcOka(rule: RuleSettings): number {
  return ((rule.returnPoints - rule.startPoints) * rule.players) / 1000
}

export function sum(values: number[]): number {
  return values.reduce((a, b) => a + b, 0)
}

/**
 * 「10-20」のようなウマの簡易入力を、着順ごとの値に展開する（4人打ち用）
 * 例：10-20 → [20, 10, -10, -20]
 */
export function parseUmaShorthand(text: string): number[] | null {
  const m = toHalfWidth(text).match(/^\s*(\d+)\s*-\s*(\d+)\s*$/)
  if (!m) return null
  const small = Number(m[1])
  const large = Number(m[2])
  return [large, small, -small, -large]
}

/** 素点の合計の正しい値 ＝ 持ち点 × 人数 − 供託本数 × 1000 */
export function expectedTotal(rule: RuleSettings, kyotaku: number): number {
  return rule.startPoints * rule.players - kyotaku * 1000
}

export function isTobi(score: number, rule: RuleSettings): boolean {
  return score < 0 || (rule.zeroIsTobi && score === 0)
}

/** 全角の数字・マイナス記号を半角にする */
export function toHalfWidth(text: string): string {
  return text
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[ー－−‐]/g, '-')
}

/** 整数として読めれば数値、読めなければ null */
export function parseInteger(text: string): number | null {
  const t = toHalfWidth(text).trim()
  return /^-?\d+$/.test(t) ? Number(t) : null
}
