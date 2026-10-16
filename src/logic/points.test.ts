import { describe, expect, it } from 'vitest'
import type { Day, Hanchan, RuleSettings } from '../db/types'
import { calcDayTotals, calcHanchan, formatMoney, formatPoint, roundScore } from './points'
import { defaultRuleSettings } from './rules'

const rule4: RuleSettings = { ...defaultRuleSettings(4), tobiEnabled: false }
const A = 1
const B = 2
const C = 3
const D = 4

/** 結果をメンバーID → ポイントの形にする */
function pointsOf(results: ReturnType<typeof calcHanchan>) {
  return Object.fromEntries(results.map((r) => [r.memberId, r.point]))
}

describe('roundScore（丸め）', () => {
  it('四捨五入：百の位が5以上で切り上げ', () => {
    expect(roundScore(28500, 'shisha-gonyu')).toBe(29000)
    expect(roundScore(28400, 'shisha-gonyu')).toBe(28000)
  })

  it('五捨六入：百の位が6以上で切り上げ', () => {
    expect(roundScore(28500, 'gosha-rokunyu')).toBe(28000)
    expect(roundScore(28600, 'gosha-rokunyu')).toBe(29000)
  })

  it('マイナスは0から遠ざかる方向に丸める', () => {
    expect(roundScore(-1500, 'shisha-gonyu')).toBe(-2000)
    expect(roundScore(-2600, 'shisha-gonyu')).toBe(-3000)
    expect(roundScore(-1500, 'gosha-rokunyu')).toBe(-1000)
    expect(roundScore(-1600, 'gosha-rokunyu')).toBe(-2000)
  })

  it('−400 を丸めると 0 になる（−0 にならない）', () => {
    expect(Object.is(roundScore(-400, 'shisha-gonyu'), 0)).toBe(true)
  })
})

describe('calcHanchan（1回戦のポイント）', () => {
  it('仕様書の計算例：+52 / +9 / −20 / −41', () => {
    const results = calcHanchan(
      {
        results: [
          { memberId: A, score: 42000 },
          { memberId: B, score: 28700 },
          { memberId: C, score: 20000 },
          { memberId: D, score: 9300 },
        ],
        tobi: [],
      },
      rule4,
    )
    expect(pointsOf(results)).toEqual({ [A]: 52, [B]: 9, [C]: -20, [D]: -41 })
    expect(results.map((r) => r.rank)).toEqual([1, 2, 3, 4])
  })

  it('入力の順番に関係なく、素点の高い順に着順が決まる', () => {
    const results = calcHanchan(
      {
        results: [
          { memberId: D, score: 9300 },
          { memberId: B, score: 28700 },
          { memberId: A, score: 42000 },
          { memberId: C, score: 20000 },
        ],
        tobi: [],
      },
      rule4,
    )
    expect(pointsOf(results)).toEqual({ [A]: 52, [B]: 9, [C]: -20, [D]: -41 })
  })

  it('マイナス点：−2600 → −33 にウマを加える', () => {
    const results = calcHanchan(
      {
        results: [
          { memberId: A, score: 50600 },
          { memberId: B, score: 31000 },
          { memberId: C, score: 21000 },
          { memberId: D, score: -2600 },
        ],
        tobi: [],
      },
      rule4,
    )
    expect(pointsOf(results)[D]).toBe(-33 - 20)
  })

  it('同点のときは、並びで前の人（上家）が上位', () => {
    const results = calcHanchan(
      {
        results: [
          { memberId: C, score: 25000 },
          { memberId: B, score: 25000 },
          { memberId: A, score: 40000 },
          { memberId: D, score: 10000 },
        ],
        tobi: [],
      },
      rule4,
    )
    expect(results.map((r) => r.memberId)).toEqual([A, C, B, D])
    expect(pointsOf(results)[C]).toBe(-5 + 10)
    expect(pointsOf(results)[B]).toBe(-5 - 10)
  })

  it('トビ賞：飛んだ人から引いて、飛ばした人に加える', () => {
    const rule = { ...rule4, tobiEnabled: true, tobiPrize: 10, tobiReceiver: 'tobashita' as const }
    const results = calcHanchan(
      {
        results: [
          { memberId: A, score: 52000 },
          { memberId: B, score: 30700 },
          { memberId: C, score: 18000 },
          { memberId: D, score: -700 },
        ],
        tobi: [{ memberId: D, byMemberId: B }],
      },
      rule,
    )
    const p = pointsOf(results)
    // トビ賞前：B +11、C −22、D −51、A +62
    expect(p).toEqual({ [A]: 62, [B]: 21, [C]: -22, [D]: -61 })
    expect(p[A] + p[B] + p[C] + p[D]).toBe(0)
  })

  it('トビ賞：受取人がトップのルール', () => {
    const rule = { ...rule4, tobiEnabled: true, tobiPrize: 10, tobiReceiver: 'top' as const }
    const results = calcHanchan(
      {
        results: [
          { memberId: A, score: 52000 },
          { memberId: B, score: 30700 },
          { memberId: C, score: 18000 },
          { memberId: D, score: -700 },
        ],
        tobi: [{ memberId: D, byMemberId: null }],
      },
      rule,
    )
    expect(pointsOf(results)).toEqual({ [A]: 72, [B]: 11, [C]: -22, [D]: -61 })
  })

  it('2人が飛んだ場合は1人ずつ適用する', () => {
    const rule = { ...rule4, tobiEnabled: true, tobiPrize: 10, tobiReceiver: 'tobashita' as const }
    const results = calcHanchan(
      {
        results: [
          { memberId: A, score: 75000 },
          { memberId: B, score: 27000 },
          { memberId: C, score: -1000 },
          { memberId: D, score: -1000 },
        ],
        tobi: [
          { memberId: C, byMemberId: A },
          { memberId: D, byMemberId: A },
        ],
      },
      rule,
    )
    const p = pointsOf(results)
    // トビ賞前：B +7、C −41、D −51、A +85
    expect(p).toEqual({ [A]: 105, [B]: 7, [C]: -51, [D]: -61 })
  })

  it('0点ちょうどをトビとしないルールでは、トビ情報があっても0点は対象外（入力側で弾く）', () => {
    // 計算は記録されたトビ情報どおりに行う。0点をトビにするかは入力画面で判定する
    const rule = { ...rule4, tobiEnabled: true }
    const results = calcHanchan(
      {
        results: [
          { memberId: A, score: 50000 },
          { memberId: B, score: 30000 },
          { memberId: C, score: 20000 },
          { memberId: D, score: 0 },
        ],
        tobi: [],
      },
      rule,
    )
    expect(pointsOf(results)[D]).toBe(-30 - 20)
  })

  it('3人打ち（35000点持ち40000点返し、ウマ+20/0/−20）', () => {
    const rule3 = defaultRuleSettings(3)
    const results = calcHanchan(
      {
        results: [
          { memberId: A, score: 55000 },
          { memberId: B, score: 31400 },
          { memberId: C, score: 18600 },
        ],
        tobi: [],
      },
      rule3,
    )
    // B：31000 → −9 + 0 = −9、C：19000 → −21 − 20 = −41、A：+50
    expect(pointsOf(results)).toEqual({ [A]: 50, [B]: -9, [C]: -41 })
  })
})

describe('calcDayTotals（1日の合計と収支）', () => {
  it('仕様書の例：テンゴ・チップ100G、トータル+80・チップ+12 → +5200G', () => {
    const rule = { ...rule4, rate: 50, chipValue: 100 }
    const day: Day = {
      id: 1,
      date: '2026-10-16',
      players: 4,
      ruleId: 1,
      ruleName: 'テスト',
      rule,
      memberIds: [A, B, C, D],
      chips: { [A]: 12, [B]: -4, [C]: -4, [D]: -4 },
      createdAt: 0,
    }
    // A：1回戦 +52（トップ）、2回戦 +28（2着：48000 → +18 + ウマ10）で合計 +80
    const hanchans: Hanchan[] = [
      {
        dayId: 1,
        results: [
          { memberId: A, score: 42000 },
          { memberId: B, score: 28700 },
          { memberId: C, score: 20000 },
          { memberId: D, score: 9300 },
        ],
        kyotaku: 0,
        tobi: [],
        createdAt: 1,
      },
      {
        dayId: 1,
        results: [
          { memberId: B, score: 52000 },
          { memberId: A, score: 48000 },
          { memberId: C, score: 1000 },
          { memberId: D, score: -1000 },
        ],
        kyotaku: 0,
        tobi: [],
        createdAt: 2,
      },
    ]
    const totals = calcDayTotals(day, hanchans)
    const a = totals.find((t) => t.memberId === A)!
    expect(a.total).toBe(80)
    expect(a.money).toBe(80 * 50 + 12 * 100)
    expect(sumOf(totals.map((t) => t.total))).toBe(0)
  })

  it('抜け番の人は、打った回戦だけが合計される', () => {
    const E = 5
    const day: Day = {
      id: 1,
      date: '2026-10-16',
      players: 4,
      ruleId: 1,
      ruleName: 'テスト',
      rule: rule4,
      memberIds: [A, B, C, D, E],
      chips: {},
      createdAt: 0,
    }
    const hanchans: Hanchan[] = [
      {
        dayId: 1,
        results: [
          { memberId: A, score: 42000 },
          { memberId: B, score: 28700 },
          { memberId: C, score: 20000 },
          { memberId: D, score: 9300 },
        ],
        kyotaku: 0,
        tobi: [],
        createdAt: 1,
      },
      {
        dayId: 1,
        results: [
          { memberId: E, score: 42000 },
          { memberId: B, score: 28700 },
          { memberId: C, score: 20000 },
          { memberId: D, score: 9300 },
        ],
        kyotaku: 0,
        tobi: [],
        createdAt: 2,
      },
    ]
    const totals = Object.fromEntries(calcDayTotals(day, hanchans).map((t) => [t.memberId, t.total]))
    expect(totals).toEqual({ [A]: 52, [B]: 18, [C]: -40, [D]: -82, [E]: 52 })
  })
})

describe('表示用の書式', () => {
  it('ポイント', () => {
    expect(formatPoint(52)).toBe('+52')
    expect(formatPoint(-20)).toBe('-20')
    expect(formatPoint(0)).toBe('0')
  })

  it('G', () => {
    expect(formatMoney(5200)).toBe('+5,200G')
    expect(formatMoney(-2500)).toBe('-2,500G')
    expect(formatMoney(0)).toBe('0G')
  })
})

function sumOf(values: number[]) {
  return values.reduce((a, b) => a + b, 0)
}
