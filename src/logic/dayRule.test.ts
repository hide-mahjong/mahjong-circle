import { describe, expect, it } from 'vitest'
import type { Day, Hanchan, RuleSettings, TobiRecord } from '../db/types'
import { adjustTobi, needsTobiChoice, newlyMismatched } from './dayRule'
import { calcDayTotals } from './points'
import { defaultRuleSettings } from './rules'

const withTobi: RuleSettings = defaultRuleSettings(4)
const noTobi: RuleSettings = { ...withTobi, tobiEnabled: false }
const [A, B, C, D] = [1, 2, 3, 4]

function hanchan(scores: number[], tobi: TobiRecord[] = []): Hanchan {
  return { dayId: 1, results: scores.map((score, i) => ({ memberId: i + 1, score })), kyotaku: 0, tobi, createdAt: 0 }
}

describe('adjustTobi（ルール変更後のトビの記録）', () => {
  it('トビ賞なし → 有り：飛んだ人が未選択として加わる', () => {
    const h = hanchan([60000, 30000, 15000, -5000])
    expect(adjustTobi(h, withTobi)).toEqual([{ memberId: D, byMemberId: null }])
    expect(needsTobiChoice(h, withTobi)).toBe(true)
    expect(needsTobiChoice(h, { ...withTobi, tobiReceiver: 'top' })).toBe(false)
  })

  it('記録済みの飛ばした人は引き継ぎ、トビ賞なしにしても残す', () => {
    const h = hanchan([60000, 30000, 15000, -5000], [{ memberId: D, byMemberId: B }])
    expect(adjustTobi(h, withTobi)).toEqual(h.tobi)
    expect(adjustTobi(h, noTobi)).toEqual(h.tobi)
    expect(needsTobiChoice(h, withTobi)).toBe(false)
    expect(needsTobiChoice(h, noTobi)).toBe(false)
  })

  it('0点ちょうどをトビとしないルールに変えると、0点の人の記録を外す', () => {
    const h = hanchan([60000, 30000, 10000, 0], [{ memberId: D, byMemberId: A }])
    expect(adjustTobi(h, { ...withTobi, zeroIsTobi: true })).toEqual(h.tobi)
    expect(adjustTobi(h, withTobi)).toEqual([])
  })
})

describe('newlyMismatched（素点の合計が合わなくなる回戦）', () => {
  it('持ち点を変えたときだけ、もともと合っていた回戦を返す', () => {
    const hs = [hanchan([42000, 28700, 20000, 9300]), hanchan([1, 2, 3, 4])]
    expect(newlyMismatched(hs, withTobi, { ...withTobi, startPoints: 30000 })).toEqual([1])
    expect(newlyMismatched(hs, withTobi, { ...withTobi, rate: 50 })).toEqual([])
  })
})

it('レートとチップを変えると、入力済みの回戦の収支も計算し直される', () => {
  const day: Day = {
    id: 1, date: '2026-12-26', players: 4, ruleId: 1, ruleName: '', rule: noTobi,
    memberIds: [A, B, C, D], chips: { [A]: 2, [B]: -2 }, createdAt: 0,
  }
  const hs = [hanchan([42000, 28700, 20000, 9300])]
  expect(calcDayTotals(day, hs)[0].money).toBe(0)
  const changed = { ...day, rule: { ...noTobi, rate: 50, chipValue: 100 } }
  expect(calcDayTotals(changed, hs)[0].money).toBe(52 * 50 + 200)
})
