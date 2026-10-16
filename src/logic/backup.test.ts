import { describe, expect, it } from 'vitest'
import type { Day, Hanchan } from '../db/types'
import { makeBackup, parseBackup } from './backup'
import { historyCsv, toCsv } from './csv'
import { defaultRuleSettings } from './rules'

describe('toCsv', () => {
  it('先頭にBOMを付け、行はCRLFで区切る', () => {
    expect(toCsv([['a', 1], ['b', 2]])).toBe('﻿a,1\r\nb,2\r\n')
  })

  it('カンマやダブルクォートを含むセルは囲む', () => {
    expect(toCsv([['山田,太郎', 'ニック"ネーム"']])).toBe('﻿"山田,太郎","ニック""ネーム"""\r\n')
  })

  it('null は空欄', () => {
    expect(toCsv([['a', null, 'c']])).toBe('﻿a,,c\r\n')
  })
})

describe('historyCsv', () => {
  it('1回戦の1人分を1行にして、着順の順に並べる', () => {
    const day: Day = {
      id: 1,
      date: '2026-10-16',
      players: 4,
      ruleId: 1,
      ruleName: '標準',
      rule: { ...defaultRuleSettings(4), tobiEnabled: false },
      memberIds: [1, 2, 3, 4],
      chips: {},
      createdAt: 0,
    }
    const hanchan: Hanchan = {
      dayId: 1,
      results: [
        { memberId: 2, score: 28700 },
        { memberId: 1, score: 42000 },
        { memberId: 3, score: 20000 },
        { memberId: 4, score: 9300 },
      ],
      kyotaku: 0,
      tobi: [],
      createdAt: 0,
    }
    const members = [1, 2, 3, 4].map((id) => ({ id, name: `M${id}` }))
    const lines = historyCsv([day], [hanchan], members).replace('﻿', '').trim().split('\r\n')
    expect(lines[0]).toBe('日付,ルール,人数,回戦,氏名,素点,着順,ポイント,供託')
    expect(lines[1]).toBe('2026-10-16,標準,4,1,M1,42000,1,52,0')
    expect(lines[4]).toBe('2026-10-16,標準,4,1,M4,9300,4,-41,0')
  })
})

describe('parseBackup', () => {
  const backup = makeBackup({ rules: [], members: [{ id: 1, name: 'A' }], days: [], hanchans: [] })

  it('書き出したものはそのまま読み込める', () => {
    expect(parseBackup(JSON.stringify(backup))).toEqual(backup)
  })

  it('JSONでないファイルはエラー', () => {
    expect(() => parseBackup('こんにちは')).toThrow('読み取れませんでした')
  })

  it('ほかのアプリのファイルはエラー', () => {
    expect(() => parseBackup(JSON.stringify({ app: 'other' }))).toThrow('このアプリのバックアップファイルではありません')
  })

  it('新しいバージョンのファイルはエラー', () => {
    expect(() => parseBackup(JSON.stringify({ ...backup, version: 99 }))).toThrow('新しいバージョン')
  })

  it('中身が欠けているファイルはエラー', () => {
    expect(() => parseBackup(JSON.stringify({ ...backup, days: undefined }))).toThrow('壊れています')
  })
})
