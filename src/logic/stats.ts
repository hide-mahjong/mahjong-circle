import type { Day, Hanchan, PlayerCount } from '../db/types'
import { calcHanchan } from './points'

export interface MemberStats {
  memberId: number
  /** 参加日数 */
  days: number
  /** 半荘回数 */
  games: number
  /** ポイントの合計 */
  points: number
  /** 着順ごとの回数（[0] が1位） */
  rankCounts: number[]
  /** 平均順位（半荘0回なら null） */
  avgRank: number | null
  /** トップ率・ラス率（0〜1。半荘0回なら null） */
  topRate: number | null
  lastRate: number | null
  /** チップ枚数の合計 */
  chips: number
}

export interface StatsFilter {
  players: PlayerCount
  /** 年（例：2026）。null なら通算 */
  year: number | null
}

export function filterDays(days: Day[], filter: StatsFilter): Day[] {
  return days.filter(
    (d) => d.players === filter.players && (filter.year === null || d.date.startsWith(`${filter.year}-`)),
  )
}

/** 個人成績を集計する（対象期間に一度も出ていない人は含めない） */
export function calcStats(days: Day[], hanchans: Hanchan[], filter: StatsFilter): MemberStats[] {
  const targetDays = filterDays(days, filter)
  const stats = new Map<number, MemberStats>()
  const get = (memberId: number) => {
    let s = stats.get(memberId)
    if (!s) {
      s = {
        memberId,
        days: 0,
        games: 0,
        points: 0,
        rankCounts: Array(filter.players).fill(0),
        avgRank: null,
        topRate: null,
        lastRate: null,
        chips: 0,
      }
      stats.set(memberId, s)
    }
    return s
  }

  for (const day of targetDays) {
    for (const memberId of day.memberIds) {
      const s = get(memberId)
      s.days += 1
      // 途中でチップなしのルールに変えた日は、入力済みの枚数を数えない
      if (day.rule.chipValue > 0) s.chips += day.chips[memberId] ?? 0
    }
    for (const h of hanchans.filter((h) => h.dayId === day.id)) {
      for (const r of calcHanchan(h, day.rule)) {
        const s = get(r.memberId)
        s.games += 1
        s.points += r.point
        s.rankCounts[r.rank - 1] += 1
      }
    }
  }

  for (const s of stats.values()) {
    if (s.games === 0) continue
    s.avgRank = s.rankCounts.reduce((acc, count, i) => acc + count * (i + 1), 0) / s.games
    s.topRate = s.rankCounts[0] / s.games
    s.lastRate = s.rankCounts[filter.players - 1] / s.games
  }

  return [...stats.values()]
}

/** 対局日がある年の一覧（新しい順） */
export function yearsOf(days: Day[]): number[] {
  return [...new Set(days.map((d) => Number(d.date.slice(0, 4))))].sort((a, b) => b - a)
}
