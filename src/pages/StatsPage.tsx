import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../db/db'
import type { PlayerCount } from '../db/types'
import { statsCsv } from '../logic/csv'
import { today } from '../logic/date'
import { formatPoint } from '../logic/points'
import { saveFile } from '../logic/saveFile'
import { calcStats, yearsOf, type MemberStats } from '../logic/stats'

interface Column {
  key: string
  label: string
  value: (s: MemberStats) => number | null
  format: (s: MemberStats) => string
  /** 小さいほど良い項目（平均順位・ラス率）は、最初に押したとき小さい順に並べる */
  ascending?: boolean
}

const percent = (rate: number | null) => (rate === null ? '—' : `${(rate * 100).toFixed(1)}%`)

function columnsFor(players: PlayerCount): Column[] {
  return [
    { key: 'points', label: 'ポイント', value: (s) => s.points, format: (s) => formatPoint(s.points) },
    { key: 'days', label: '日数', value: (s) => s.days, format: (s) => String(s.days) },
    { key: 'games', label: '半荘', value: (s) => s.games, format: (s) => String(s.games) },
    {
      key: 'avgRank',
      label: '平均順位',
      value: (s) => s.avgRank,
      format: (s) => (s.avgRank === null ? '—' : s.avgRank.toFixed(2)),
      ascending: true,
    },
    { key: 'topRate', label: 'トップ率', value: (s) => s.topRate, format: (s) => percent(s.topRate) },
    { key: 'lastRate', label: 'ラス率', value: (s) => s.lastRate, format: (s) => percent(s.lastRate), ascending: true },
    ...Array.from({ length: players }, (_, i) => ({
      key: `rank${i + 1}`,
      label: `${i + 1}位`,
      value: (s: MemberStats) => s.rankCounts[i],
      format: (s: MemberStats) => String(s.rankCounts[i]),
    })),
    {
      key: 'chips',
      label: 'チップ',
      value: (s) => s.chips,
      format: (s) => (s.chips > 0 ? `+${s.chips}` : String(s.chips)),
    },
  ]
}

export default function StatsPage() {
  const days = useLiveQuery(() => db.days.toArray(), [])
  const hanchans = useLiveQuery(() => db.hanchans.toArray(), [])
  const members = useLiveQuery(() => db.members.toArray(), [])
  const [players, setPlayers] = useState<PlayerCount>(4)
  const [year, setYear] = useState<number | null>(null)
  const [sort, setSort] = useState<{ key: string; ascending: boolean }>({ key: 'points', ascending: false })

  if (!days || !hanchans || !members) return null

  const nameOf = (id: number) => members.find((m) => m.id === id)?.name ?? '?'
  const columns = columnsFor(players)
  const sortColumn = columns.find((c) => c.key === sort.key) ?? columns[0]
  const stats = calcStats(days, hanchans, { players, year })
  // 値がない人（半荘0回）は、並び順に関係なく最後に置く
  const sorted = [...stats].sort((a, b) => {
    const va = sortColumn.value(a)
    const vb = sortColumn.value(b)
    if (va === null || vb === null) return va === null ? (vb === null ? 0 : 1) : -1
    return sort.ascending ? va - vb : vb - va
  })

  const exportCsv = () => {
    const period = year === null ? '通算' : `${year}年`
    saveFile(`成績一覧_${players}人打ち_${period}_${today()}.csv`, statsCsv(sorted, nameOf, players), 'text/csv')
  }

  const changeSort = (column: Column) => {
    if (column.key === sort.key) setSort({ key: column.key, ascending: !sort.ascending })
    else setSort({ key: column.key, ascending: column.ascending ?? false })
  }

  return (
    <div>
      <section className="card">
        <div className="row-2">
          <div className="field">
            <span>人数</span>
            <div className="toggle-group">
              {([4, 3] as const).map((p) => (
                <button key={p} type="button" className={players === p ? 'active' : ''} onClick={() => setPlayers(p)}>
                  {p}人
                </button>
              ))}
            </div>
          </div>
          <label className="field">
            <span>期間</span>
            <select value={year ?? ''} onChange={(e) => setYear(e.target.value === '' ? null : Number(e.target.value))}>
              <option value="">通算</option>
              {yearsOf(days).map((y) => (
                <option key={y} value={y}>
                  {y}年
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {sorted.length === 0 ? (
        <p className="card muted">この条件の成績はまだありません。</p>
      ) : (
        <section className="card sheet-card">
          <div className="sheet-scroll">
            <table className="sheet stats">
              <thead>
                <tr>
                  <th className="sheet-label">名前</th>
                  {columns.map((c) => (
                    <th key={c.key} className={c.key === sort.key ? 'sorted' : ''} onClick={() => changeSort(c)}>
                      {c.label}
                      {c.key === sort.key ? (sort.ascending ? '▲' : '▼') : ''}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((s) => (
                  <tr key={s.memberId}>
                    <th className="sheet-label stats-name">{nameOf(s.memberId)}</th>
                    {columns.map((c) => (
                      <td key={c.key} className={c.key === 'points' && s.points < 0 ? 'minus' : ''}>
                        {c.format(s)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint sheet-hint">項目名をタップすると並べ替えできます。表は横にスクロールできます</p>
        </section>
      )}

      {sorted.length > 0 && (
        <button type="button" className="secondary wide" onClick={exportCsv}>
          この成績一覧をCSVで書き出す
        </button>
      )}
    </div>
  )
}
