import { describe, expect, it } from 'vitest'
import type { Day, Hanchan } from '../db/types'
import { defaultRuleSettings } from './rules'
import { calcStats, yearsOf } from './stats'

const rule4 = { ...defaultRuleSettings(4), tobiEnabled: false, chipValue: 100 }
const A = 1
const B = 2
const C = 3
const D = 4
const E = 5

function day(id: number, date: string, memberIds: number[], chips: Record<number, number> = {}): Day {
  return { id, date, players: 4, ruleId: 1, ruleName: 'テスト', rule: rule4, memberIds, chips, createdAt: id }
}

function hanchan(dayId: number, scores: [number, number][]): Hanchan {
  return {
    dayId,
    results: scores.map(([memberId, score]) => ({ memberId, score })),
    kyotaku: 0,
    tobi: [],
    createdAt: 0,
  }
}

// A 1着(+52) B 2着(+9) C 3着(−20) D 4着(−41)
const exampleScores = (first: number, second: number, third: number, fourth: number): [number, number][] => [
  [first, 42000],
  [second, 28700],
  [third, 20000],
  [fourth, 9300],
]

const days = [
  day(1, '2025-12-20', [A, B, C, D], { [A]: 3, [B]: -1, [C]: -1, [D]: -1 }),
  day(2, '2026-01-10', [A, B, C, D, E], { [A]: -2, [E]: 2 }),
]
const hanchans = [
  hanchan(1, exampleScores(A, B, C, D)),
  hanchan(2, exampleScores(E, B, C, A)),
  hanchan(2, exampleScores(B, A, C, D)),
]

describe('calcStats（個人成績）', () => {
  it('通算', () => {
    const stats = calcStats(days, hanchans, { players: 4, year: null })
    const a = stats.find((s) => s.memberId === A)!
    expect(a.days).toBe(2)
    expect(a.games).toBe(3)
    expect(a.points).toBe(52 - 41 + 9)
    expect(a.rankCounts).toEqual([1, 1, 0, 1])
    expect(a.avgRank).toBeCloseTo(7 / 3)
    expect(a.topRate).toBeCloseTo(1 / 3)
    expect(a.lastRate).toBeCloseTo(1 / 3)
    expect(a.chips).toBe(1)
  })

  it('年別：2026年だけを集計する', () => {
    const stats = calcStats(days, hanchans, { players: 4, year: 2026 })
    const a = stats.find((s) => s.memberId === A)!
    expect(a.days).toBe(1)
    expect(a.games).toBe(2)
    expect(a.points).toBe(-41 + 9)
    expect(a.chips).toBe(-2)
    // D は2026年の対局日に参加者として入っているが、半荘は打っていない
    const d = stats.find((s) => s.memberId === D)!
    expect(d.days).toBe(1)
    expect(d.games).toBe(1)
  })

  it('参加したが1回も打っていない人は、平均順位などが null', () => {
    const onlyDay = [day(3, '2026-02-01', [A, B, C, D, E])]
    const stats = calcStats(onlyDay, [hanchan(3, exampleScores(A, B, C, D))], { players: 4, year: null })
    const e = stats.find((s) => s.memberId === E)!
    expect(e.days).toBe(1)
    expect(e.games).toBe(0)
    expect(e.avgRank).toBeNull()
  })

  it('3人打ちの対局日は4人打ちの集計に入らない', () => {
    const three: Day = { ...day(4, '2026-03-01', [A, B, C]), players: 3, rule: defaultRuleSettings(3) }
    const stats = calcStats([three], [], { players: 4, year: null })
    expect(stats).toEqual([])
  })

  it('全員のポイントの合計は0', () => {
    const stats = calcStats(days, hanchans, { players: 4, year: null })
    expect(stats.reduce((acc, s) => acc + s.points, 0)).toBe(0)
  })
})

describe('yearsOf', () => {
  it('新しい順に重複なく並ぶ', () => {
    expect(yearsOf(days)).toEqual([2026, 2025])
  })
})
