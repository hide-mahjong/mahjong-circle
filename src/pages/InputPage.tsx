import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import DaySheet from '../components/DaySheet'
import NewDayForm from '../components/NewDayForm'
import { db } from '../db/db'
import { today } from '../logic/date'

type View = { kind: 'auto' } | { kind: 'new' } | { kind: 'day'; dayId: number }

export default function InputPage() {
  // 最後に作った成績表（なければ null）
  const latest = useLiveQuery(async () => (await db.days.toCollection().last()) ?? null, [])
  const [view, setView] = useState<View>({ kind: 'auto' })

  if (latest === undefined) return null

  // 最初は、今日の成績表があればそれを、なければ新しい成績表の入力欄を出す
  const dayId =
    view.kind === 'day' ? view.dayId : view.kind === 'auto' && latest?.date === today() ? latest.id! : null

  if (dayId === null) {
    return (
      <div>
        {latest === null && (
          <section className="card">
            <h2>はじめに</h2>
            <p className="hint">
              入力を始める前に、設定タブでウマ・レート・チップなどのルールを確認してください（最初はノーレート・チップなしです）。
              データはこの端末の中だけに保存されます。ときどき設定タブからバックアップを書き出してください
            </p>
          </section>
        )}
        <NewDayForm onCreated={(id) => setView({ kind: 'day', dayId: id })} />
      </div>
    )
  }

  return (
    <div>
      <DaySheet key={dayId} dayId={dayId} onDeleted={() => setView({ kind: 'new' })} />
      <button type="button" className="secondary wide" onClick={() => setView({ kind: 'new' })}>
        別の成績表を新しく始める
      </button>
    </div>
  )
}
