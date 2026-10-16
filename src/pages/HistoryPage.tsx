import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import DaySheet from '../components/DaySheet'
import { db } from '../db/db'
import { formatDate } from '../logic/date'

export default function HistoryPage() {
  const days = useLiveQuery(() => db.days.orderBy('date').reverse().toArray(), [])
  const hanchans = useLiveQuery(() => db.hanchans.toArray(), [])
  const members = useLiveQuery(() => db.members.toArray(), [])
  const [openDayId, setOpenDayId] = useState<number | null>(null)

  if (openDayId !== null) {
    return (
      <div>
        <button type="button" className="secondary back-btn" onClick={() => setOpenDayId(null)}>
          ← 一覧に戻る
        </button>
        <DaySheet dayId={openDayId} onDeleted={() => setOpenDayId(null)} />
      </div>
    )
  }

  if (!days || !hanchans || !members) return null
  if (days.length === 0) return <p className="card muted">まだ成績表がありません。</p>

  const nameOf = (id: number) => members.find((m) => m.id === id)?.name ?? '?'

  return (
    <div>
      {days.map((d) => (
        <button key={d.id} type="button" className="card history-item" onClick={() => setOpenDayId(d.id!)}>
          <div className="game-head">
            <span>{formatDate(d.date)}</span>
            <span className="muted-text">
              {d.ruleName}／{hanchans.filter((h) => h.dayId === d.id).length}回戦
            </span>
          </div>
          <div className="muted-text">{d.memberIds.map(nameOf).join('、')}</div>
        </button>
      ))}
    </div>
  )
}
