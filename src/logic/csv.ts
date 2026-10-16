import type { Day, Hanchan, Member } from '../db/types'
import { calcHanchan } from './points'
import type { MemberStats } from './stats'

type Cell = string | number | null

/** 1つのセルをCSV用にする（カンマ・改行・ダブルクォートを含むときは囲む） */
function escape(cell: Cell): string {
  const text = cell === null ? '' : String(cell)
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/**
 * CSVの文字列を作る。
 * 先頭にBOM（目印の文字）を付けて、Excelで開いても文字化けしないようにする
 */
export function toCsv(rows: Cell[][]): string {
  return '﻿' + rows.map((row) => row.map(escape).join(',')).join('\r\n') + '\r\n'
}

/** 成績一覧のCSV */
export function statsCsv(stats: MemberStats[], nameOf: (id: number) => string, players: number): string {
  const ranks = Array.from({ length: players }, (_, i) => `${i + 1}位`)
  const round = (n: number | null, digits: number) => (n === null ? null : Number(n.toFixed(digits)))
  return toCsv([
    ['氏名', 'ポイント', '参加日数', '半荘回数', '平均順位', 'トップ率(%)', 'ラス率(%)', ...ranks, 'チップ'],
    ...stats.map((s) => [
      nameOf(s.memberId),
      s.points,
      s.days,
      s.games,
      round(s.avgRank, 2),
      round(s.topRate === null ? null : s.topRate * 100, 1),
      round(s.lastRate === null ? null : s.lastRate * 100, 1),
      ...s.rankCounts,
      s.chips,
    ]),
  ])
}

/** 対局履歴のCSV（1行＝1回戦の1人分） */
export function historyCsv(days: Day[], hanchans: Hanchan[], members: Member[]): string {
  const nameOf = (id: number) => members.find((m) => m.id === id)?.name ?? '?'
  const rows: Cell[][] = [['日付', 'ルール', '人数', '回戦', '氏名', '素点', '着順', 'ポイント', '供託']]
  const sortedDays = [...days].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
  for (const day of sortedDays) {
    const dayHanchans = hanchans.filter((h) => h.dayId === day.id).sort((a, b) => a.createdAt - b.createdAt)
    dayHanchans.forEach((h, i) => {
      for (const r of calcHanchan(h, day.rule)) {
        rows.push([day.date, day.ruleName, day.players, i + 1, nameOf(r.memberId), r.score, r.rank, r.point, h.kyotaku])
      }
    })
  }
  return toCsv(rows)
}
