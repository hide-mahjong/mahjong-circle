import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db, findOrAddMember } from '../db/db'
import type { Day, PlayerCount } from '../db/types'
import { today } from '../logic/date'
import { toSettings } from '../logic/rules'

interface Props {
  onCreated: (dayId: number) => void
}

/** その日の始めに、日付・ルール・参加者を入力する */
export default function NewDayForm({ onCreated }: Props) {
  const rules = useLiveQuery(() => db.rules.toArray(), [])
  const members = useLiveQuery(() => db.members.orderBy('name').toArray(), [])

  const [date, setDate] = useState(today)
  const [players, setPlayers] = useState<PlayerCount>(4)
  const [ruleId, setRuleId] = useState<number | null>(null)
  const [names, setNames] = useState<string[]>(['', '', '', ''])
  const [errors, setErrors] = useState<string[]>([])

  const rulesForPlayers = rules?.filter((r) => r.players === players) ?? []
  const rule = rulesForPlayers.find((r) => r.id === ruleId) ?? rulesForPlayers[0]

  const trimmed = names.map((n) => n.trim())
  const filled = trimmed.filter((n) => n)
  const duplicates = new Set(filled.filter((n, i) => filled.indexOf(n) !== i))

  const changePlayers = (p: PlayerCount) => {
    setPlayers(p)
    // 入力欄が人数より少なければ増やす
    if (names.length < p) setNames([...names, ...Array(p - names.length).fill('')])
  }

  const setNameAt = (index: number, value: string) => setNames(names.map((n, i) => (i === index ? value : n)))

  const start = async () => {
    const problems: string[] = []
    if (!rule) problems.push(`${players}人打ちのルールがありません。設定画面で作ってください`)
    if (filled.length < players) problems.push(`参加者を${players}人以上入力してください`)
    if (duplicates.size > 0) problems.push(`同じ人が重複しています：${[...duplicates].join('、')}`)
    setErrors(problems)
    if (problems.length > 0 || !rule) return

    const dayId = await db.transaction('rw', db.members, db.days, async () => {
      const memberIds: number[] = []
      for (const name of filled) memberIds.push(await findOrAddMember(name))
      const day: Day = {
        date,
        players,
        ruleId: rule.id!,
        ruleName: rule.name,
        rule: toSettings(rule),
        memberIds,
        chips: {},
        createdAt: Date.now(),
      }
      return (await db.days.add(day)) as number
    })
    onCreated(dayId)
  }

  return (
    <div className="card">
      <h2>新しい成績表</h2>

      <div className="row-2">
        <label className="field">
          <span>日付</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <div className="field">
          <span>人数</span>
          <div className="toggle-group">
            {([4, 3] as const).map((p) => (
              <button key={p} type="button" className={players === p ? 'active' : ''} onClick={() => changePlayers(p)}>
                {p}人
              </button>
            ))}
          </div>
        </div>
      </div>

      <label className="field">
        <span>ルール</span>
        {rulesForPlayers.length > 0 ? (
          <select value={rule?.id} onChange={(e) => setRuleId(Number(e.target.value))}>
            {rulesForPlayers.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        ) : (
          <p className="warning">{players}人打ちのルールがありません。設定画面で作ってください</p>
        )}
      </label>

      <datalist id="member-names">
        {members
          ?.filter((m) => !trimmed.includes(m.name))
          .map((m) => (
            <option key={m.id} value={m.name} />
          ))}
      </datalist>

      <div className="field">
        <span>参加者（{players}人以上。交代で打つ場合は全員）</span>
        {names.map((name, i) => (
          <input
            key={i}
            type="text"
            className={`participant-input ${duplicates.has(trimmed[i]) ? 'invalid' : ''}`}
            list="member-names"
            value={name}
            placeholder={`参加者${i + 1}`}
            onChange={(e) => setNameAt(i, e.target.value)}
          />
        ))}
        <button type="button" className="secondary wide" onClick={() => setNames([...names, ''])}>
          ＋ 入力欄を増やす
        </button>
      </div>

      {errors.length > 0 && (
        <ul className="errors">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <button type="button" className="primary wide" onClick={start}>
        この内容で始める
      </button>
    </div>
  )
}
