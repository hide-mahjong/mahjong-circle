import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../db/db'
import type { Game, PlayerCount, TobiRecord } from '../db/types'
import { expectedTotal, isTobi, parseInteger, SEAT_WINDS, sum, toSettings } from '../logic/rules'
import SignedNumberInput from './SignedNumberInput'

interface SeatInput {
  name: string
  score: string
}

const emptySeats = (): SeatInput[] => Array.from({ length: 4 }, () => ({ name: '', score: '' }))

function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function GameForm() {
  const rules = useLiveQuery(() => db.rules.toArray(), [])
  const members = useLiveQuery(() => db.members.orderBy('name').toArray(), [])

  const [date, setDate] = useState(today)
  const [players, setPlayers] = useState<PlayerCount>(4)
  const [ruleId, setRuleId] = useState<number | null>(null)
  // 内部では常に4席分を持ち、3人打ちのときは先頭の3席だけを使う
  const [seats, setSeats] = useState<SeatInput[]>(emptySeats)
  const [kyotaku, setKyotaku] = useState(0)
  // 飛んだ人の座順 → 飛ばした人の座順
  const [tobiBy, setTobiBy] = useState<Record<number, number | undefined>>({})
  const [errors, setErrors] = useState<string[]>([])
  const [message, setMessage] = useState('')

  const rulesForPlayers = rules?.filter((r) => r.players === players) ?? []
  const rule = rulesForPlayers.find((r) => r.id === ruleId) ?? rulesForPlayers[0]

  const active = seats.slice(0, players)
  const names = active.map((s) => s.name.trim())
  const scores = active.map((s) => parseInteger(s.score))
  const scoresValid = scores.every((s) => s !== null)
  const total = scoresValid ? sum(scores as number[]) : null
  const expected = rule ? expectedTotal(rule, kyotaku) : null
  const sumMismatch = total !== null && expected !== null && total !== expected

  const duplicateNames = new Set(names.filter((n, i) => n && names.indexOf(n) !== i))

  const tobiSeats =
    rule?.tobiEnabled && scoresValid ? scores.flatMap((s, i) => (isTobi(s as number, rule) ? [i] : [])) : []

  const updateSeat = (index: number, patch: Partial<SeatInput>) => {
    setSeats(seats.map((s, i) => (i === index ? { ...s, ...patch } : s)))
    setMessage('')
  }

  const save = async () => {
    const problems: string[] = []
    if (!rule) problems.push(`${players}人打ちのルールがありません。設定画面で作ってください`)
    if (names.some((n) => !n)) problems.push('全員の氏名を入力してください')
    if (duplicateNames.size > 0) problems.push(`同じ人が重複しています：${[...duplicateNames].join('、')}`)
    if (!scoresValid) problems.push('全員の素点を数字で入力してください')
    if (rule?.tobiReceiver === 'tobashita' && tobiSeats.some((seat) => tobiBy[seat] === undefined)) {
      problems.push('飛ばした人を選んでください')
    }
    setErrors(problems)
    if (problems.length > 0 || !rule) return

    if (sumMismatch && !confirm(`素点の合計が ${total} 点です（本来は ${expected} 点）。このまま保存しますか？`)) {
      return
    }

    await db.transaction('rw', db.members, db.games, async () => {
      // 新しい名前はメンバーとして登録する
      const memberIds: number[] = []
      for (const name of names) {
        const existing = await db.members.where('name').equals(name).first()
        memberIds.push(existing?.id ?? ((await db.members.add({ name })) as number))
      }
      const tobi: TobiRecord[] = tobiSeats.map((seat) => ({
        seat,
        bySeat: rule.tobiReceiver === 'tobashita' ? tobiBy[seat]! : null,
      }))
      const now = Date.now()
      const game: Game = {
        date,
        players,
        ruleId: rule.id!,
        ruleName: rule.name,
        rule: toSettings(rule),
        seats: memberIds.map((memberId, i) => ({ memberId, score: scores[i]! })),
        kyotaku,
        tobi,
        createdAt: now,
        updatedAt: now,
      }
      await db.games.add(game)
    })

    // 同じメンバーで続けて打つことが多いので、氏名は残して素点だけ消す
    setSeats(seats.map((s) => ({ ...s, score: '' })))
    setKyotaku(0)
    setTobiBy({})
    setMessage('保存しました')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="card">
      {message && <p className="success">{message}</p>}

      <div className="row-2">
        <label className="field">
          <span>日付</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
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
          ?.filter((m) => !names.includes(m.name))
          .map((m) => (
            <option key={m.id} value={m.name} />
          ))}
      </datalist>

      {active.map((seat, i) => (
        <div key={i} className="seat">
          <div className="seat-wind">{SEAT_WINDS[i]}</div>
          <input
            type="text"
            className={duplicateNames.has(names[i]) ? 'invalid' : ''}
            list="member-names"
            value={seat.name}
            placeholder="氏名"
            aria-label={`${SEAT_WINDS[i]}家の氏名`}
            onChange={(e) => updateSeat(i, { name: e.target.value })}
          />
          <SignedNumberInput
            value={seat.score}
            placeholder="素点"
            label={`${SEAT_WINDS[i]}家の素点`}
            onChange={(v) => updateSeat(i, { score: v })}
          />
        </div>
      ))}

      <div className="field">
        <span>供託（リーチ棒の本数）</span>
        <div className="stepper">
          <button type="button" onClick={() => setKyotaku(Math.max(0, kyotaku - 1))} aria-label="供託を減らす">
            −
          </button>
          <span className="stepper-value">{kyotaku}本</span>
          <button type="button" onClick={() => setKyotaku(kyotaku + 1)} aria-label="供託を増やす">
            ＋
          </button>
        </div>
      </div>

      {total !== null && expected !== null && (
        <p className={sumMismatch ? 'warning' : 'hint'}>
          素点の合計：{total.toLocaleString()}点
          {sumMismatch ? `（本来は ${expected.toLocaleString()}点）` : '（OK）'}
        </p>
      )}

      {tobiSeats.length > 0 && rule && (
        <fieldset className="field tobi">
          <legend>トビ</legend>
          {tobiSeats.map((seat) =>
            rule.tobiReceiver === 'tobashita' ? (
              <label key={seat} className="field">
                <span>{names[seat] || SEAT_WINDS[seat]} さんを飛ばした人</span>
                <select
                  value={tobiBy[seat] ?? ''}
                  onChange={(e) =>
                    setTobiBy({ ...tobiBy, [seat]: e.target.value === '' ? undefined : Number(e.target.value) })
                  }
                >
                  <option value="">選んでください</option>
                  {active.map((_, j) =>
                    j === seat ? null : (
                      <option key={j} value={j}>
                        {names[j] || SEAT_WINDS[j]}
                      </option>
                    ),
                  )}
                </select>
              </label>
            ) : (
              <p key={seat} className="hint">
                {names[seat] || SEAT_WINDS[seat]} さんのトビ賞はトップが受け取ります
              </p>
            ),
          )}
        </fieldset>
      )}

      {errors.length > 0 && (
        <ul className="errors">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <button type="button" className="primary wide" onClick={save}>
        保存
      </button>
    </div>
  )
}
