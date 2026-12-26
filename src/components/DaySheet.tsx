import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db, deleteDay, findOrAddMember } from '../db/db'
import type { Hanchan } from '../db/types'
import { needsTobiChoice } from '../logic/dayRule'
import { formatDate } from '../logic/date'
import { calcDayTotals, calcHanchan, formatMoney, formatPoint } from '../logic/points'
import { chipLabel, rateLabel, sum } from '../logic/rules'
import ChipEditor from './ChipEditor'
import DayRuleEditor from './DayRuleEditor'
import HanchanEditor from './HanchanEditor'

interface Props {
  dayId: number
  /** 対局日を削除したあとに呼ばれる */
  onDeleted: () => void
}

type Editing = { kind: 'hanchan'; hanchan?: Hanchan; number: number } | { kind: 'chips' } | { kind: 'rule' } | null

/** 1日分の成績表 */
export default function DaySheet({ dayId, onDeleted }: Props) {
  const day = useLiveQuery(() => db.days.get(dayId), [dayId])
  const hanchans = useLiveQuery(() => db.hanchans.where('dayId').equals(dayId).sortBy('createdAt'), [dayId])
  const members = useLiveQuery(() => db.members.toArray(), [])
  const [editing, setEditing] = useState<Editing>(null)
  const [newName, setNewName] = useState('')
  const [addError, setAddError] = useState('')

  if (!day || !hanchans || !members) return null

  const nameOf = (id: number) => members.find((m) => m.id === id)?.name ?? '?'
  const rule = day.rule
  const totals = calcDayTotals(day, hanchans)
  const rows = hanchans.map((h) => {
    const results = calcHanchan(h, rule)
    return { hanchan: h, pointOf: (id: number) => results.find((r) => r.memberId === id) }
  })
  const showChips = rule.chipValue > 0
  const showMoney = rule.rate > 0 || showChips
  const chipTotal = sum(totals.map((t) => t.chips))
  const tobiMissing = hanchans.flatMap((h, i) => (needsTobiChoice(h, rule) ? [i + 1] : []))
  const playedIds = new Set(hanchans.flatMap((h) => h.results.map((r) => r.memberId)))

  const addParticipant = async () => {
    const name = newName.trim()
    if (!name) return
    const memberId = await findOrAddMember(name)
    if (day.memberIds.includes(memberId)) {
      setAddError(`${name} さんはすでに参加者にいます`)
      return
    }
    await db.days.update(dayId, { memberIds: [...day.memberIds, memberId] })
    setNewName('')
    setAddError('')
  }

  const removeParticipant = async (memberId: number) => {
    if (playedIds.has(memberId)) {
      alert(`${nameOf(memberId)} さんは対局に出ているので外せません。先にその回戦を修正してください`)
      return
    }
    if (!confirm(`${nameOf(memberId)} さんを参加者から外しますか？`)) return
    const chips = { ...day.chips }
    delete chips[memberId]
    await db.days.update(dayId, { memberIds: day.memberIds.filter((id) => id !== memberId), chips })
  }

  const removeDay = async () => {
    if (!confirm(`${formatDate(day.date)} の成績表を削除しますか？\n（${hanchans.length}回戦分の結果も消えます）`)) return
    await deleteDay(dayId)
    onDeleted()
  }

  const lastPlayers = hanchans.at(-1)?.results.map((r) => r.memberId)

  return (
    <div>
      <section className="card day-head">
        <div className="day-date">{formatDate(day.date)}</div>
        <div className="muted-text">
          {day.ruleName}
          {day.ruleName.includes('人打ち') ? '' : `（${day.players}人打ち）`}／{rateLabel(rule.rate)}／
          {chipLabel(rule.chipValue)}
        </div>
        <button type="button" className="secondary wide day-rule-btn" onClick={() => setEditing({ kind: 'rule' })}>
          ルールを変更
        </button>
      </section>

      <section className="card sheet-card">
        <div className="sheet-scroll">
          <table className="sheet">
            <thead>
              <tr>
                <th className="sheet-label" />
                {day.memberIds.map((id) => (
                  <th key={id} onClick={() => removeParticipant(id)}>
                    {nameOf(id)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ hanchan, pointOf }, i) => (
                <tr
                  key={hanchan.id}
                  className="sheet-row"
                  onClick={() => setEditing({ kind: 'hanchan', hanchan, number: i + 1 })}
                >
                  <th className="sheet-label">{i + 1}回戦</th>
                  {day.memberIds.map((id) => {
                    const r = pointOf(id)
                    return (
                      <td key={id} className={r && r.point < 0 ? 'minus' : ''}>
                        {r ? formatPoint(r.point) : ''}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="sheet-total">
                <th className="sheet-label">トータル</th>
                {totals.map((t) => (
                  <td key={t.memberId} className={t.total < 0 ? 'minus' : ''}>
                    {formatPoint(t.total)}
                  </td>
                ))}
              </tr>
              {showChips && (
                <tr className="sheet-row" onClick={() => setEditing({ kind: 'chips' })}>
                  <th className="sheet-label">チップ</th>
                  {totals.map((t) => (
                    <td key={t.memberId} className={t.chips < 0 ? 'minus' : ''}>
                      {t.chips > 0 ? `+${t.chips}` : t.chips}
                    </td>
                  ))}
                </tr>
              )}
              {showMoney && (
                <tr className="sheet-money">
                  <th className="sheet-label">合計</th>
                  {totals.map((t) => (
                    <td key={t.memberId} className={t.money < 0 ? 'minus' : ''}>
                      {formatMoney(t.money)}
                    </td>
                  ))}
                </tr>
              )}
            </tfoot>
          </table>
        </div>
        <p className="hint sheet-hint">
          回戦{showChips ? '・チップ' : ''}の行をタップすると修正できます
        </p>
        {showChips && chipTotal !== 0 && <p className="warning">チップの合計が {chipTotal} 枚です（本来は0枚）</p>}
        {tobiMissing.length > 0 && (
          <p className="warning">
            {tobiMissing.join('・')}回戦は飛ばした人が未選択なので、トビ賞が入っていません。行をタップして選んでください
          </p>
        )}
      </section>

      <button
        type="button"
        className="primary wide big"
        onClick={() => setEditing({ kind: 'hanchan', number: hanchans.length + 1 })}
      >
        ＋ {hanchans.length + 1}回戦を入力
      </button>
      {showChips && (
        <button type="button" className="secondary wide" onClick={() => setEditing({ kind: 'chips' })}>
          チップを入力
        </button>
      )}

      <section className="card">
        <h2>参加者を追加</h2>
        <datalist id="day-member-names">
          {members
            .filter((m) => !day.memberIds.includes(m.id!))
            .map((m) => (
              <option key={m.id} value={m.name} />
            ))}
        </datalist>
        <div className="inline-form">
          <input
            type="text"
            list="day-member-names"
            value={newName}
            placeholder="氏名"
            onChange={(e) => setNewName(e.target.value)}
          />
          <button type="button" className="secondary" onClick={addParticipant}>
            追加
          </button>
        </div>
        {addError && <p className="errors">{addError}</p>}
        <p className="hint">表の名前をタップすると、まだ対局に出ていない人を参加者から外せます</p>
      </section>

      <button type="button" className="danger wide" onClick={removeDay}>
        この日の成績表を削除
      </button>

      {editing?.kind === 'hanchan' && (
        <HanchanEditor
          day={day}
          nameOf={nameOf}
          number={editing.number}
          hanchan={editing.hanchan}
          defaultPlayers={lastPlayers}
          onClose={() => setEditing(null)}
        />
      )}
      {editing?.kind === 'rule' && <DayRuleEditor day={day} hanchans={hanchans} onClose={() => setEditing(null)} />}
      {editing?.kind === 'chips' && <ChipEditor day={day} nameOf={nameOf} onClose={() => setEditing(null)} />}
    </div>
  )
}
