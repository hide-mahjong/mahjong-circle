import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { SEAT_WINDS } from '../logic/rules'

// 段階1では保存できたことの確認用。ポイント表示・修正・削除は段階2で追加する
export default function HistoryPage() {
  const games = useLiveQuery(() => db.games.orderBy('date').reverse().toArray(), [])
  const members = useLiveQuery(() => db.members.toArray(), [])
  const nameOf = (id: number) => members?.find((m) => m.id === id)?.name ?? '?'

  if (games && games.length === 0) {
    return <p className="card muted">まだ対局がありません。</p>
  }

  return (
    <div>
      {games?.map((g) => (
        <section key={g.id} className="card">
          <div className="game-head">
            <span>{g.date.replaceAll('-', '/')}</span>
            <span className="muted-text">
              {g.players}人打ち／{g.ruleName}
              {g.kyotaku > 0 && `／供託${g.kyotaku}本`}
            </span>
          </div>
          <table className="game-table">
            <tbody>
              {g.seats.map((s, i) => (
                <tr key={i}>
                  <td className="seat-wind-cell">{SEAT_WINDS[i]}</td>
                  <td>{nameOf(s.memberId)}</td>
                  <td className="num">{s.score.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  )
}
