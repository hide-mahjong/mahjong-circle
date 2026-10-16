import { useState } from 'react'
import { db } from '../db/db'
import type { Day, Hanchan, PlayerScore, TobiRecord } from '../db/types'
import { calcHanchan, formatPoint } from '../logic/points'
import { expectedTotal, isTobi, parseInteger, sum } from '../logic/rules'
import Modal from './Modal'
import SignedNumberInput from './SignedNumberInput'

interface Props {
  day: Day
  nameOf: (memberId: number) => string
  /** 何回戦目か（表示用） */
  number: number
  /** 修正する回戦。新しく入力するときは undefined */
  hanchan?: Hanchan
  /** 新しく入力するときに、最初から選んでおく人（前の回戦で打った人） */
  defaultPlayers?: number[]
  onClose: () => void
}

export default function HanchanEditor({ day, nameOf, number, hanchan, defaultPlayers, onClose }: Props) {
  const rule = day.rule
  const needsSelection = day.memberIds.length > day.players

  const [selected, setSelected] = useState<number[]>(() => {
    if (hanchan) return hanchan.results.map((r) => r.memberId)
    if (!needsSelection) return day.memberIds
    return (defaultPlayers ?? []).filter((id) => day.memberIds.includes(id))
  })
  const [scores, setScores] = useState<Record<number, string>>(() =>
    Object.fromEntries(hanchan?.results.map((r) => [r.memberId, String(r.score)]) ?? []),
  )
  const [kyotaku, setKyotaku] = useState(hanchan?.kyotaku ?? 0)
  // 飛んだ人 → 飛ばした人
  const [tobiBy, setTobiBy] = useState<Record<number, number | undefined>>(() =>
    Object.fromEntries(hanchan?.tobi.map((t) => [t.memberId, t.byMemberId ?? undefined]) ?? []),
  )
  // 同点のときの優先順（前にいる人ほど上位＝上家）
  const [tieOrder, setTieOrder] = useState<number[]>(() => {
    const first = hanchan?.results.map((r) => r.memberId) ?? []
    return [...first, ...day.memberIds.filter((id) => !first.includes(id))]
  })
  const [errors, setErrors] = useState<string[]>([])

  // 表の列と同じ順で並べる
  const players = day.memberIds.filter((id) => selected.includes(id))
  const parsed = players.map((id) => ({ memberId: id, score: parseInteger(scores[id] ?? '') }))
  const allValid = players.length === day.players && parsed.every((p) => p.score !== null)
  const valid = parsed.filter((p): p is PlayerScore => p.score !== null)

  const total = allValid ? sum(valid.map((p) => p.score)) : null
  const expected = expectedTotal(rule, kyotaku)
  const sumMismatch = total !== null && total !== expected

  const tobiMembers = rule.tobiEnabled && allValid ? valid.filter((p) => isTobi(p.score, rule)).map((p) => p.memberId) : []

  // 素点の高い順。同点は優先順で並べる
  const ordered = [...valid].sort((a, b) => b.score - a.score || tieOrder.indexOf(a.memberId) - tieOrder.indexOf(b.memberId))
  const tieGroups = allValid
    ? [...new Set(ordered.map((p) => p.score))]
        .map((score) => ordered.filter((p) => p.score === score).map((p) => p.memberId))
        .filter((group) => group.length > 1)
    : []

  const tobi: TobiRecord[] = tobiMembers.map((memberId) => ({
    memberId,
    byMemberId: rule.tobiReceiver === 'tobashita' ? (tobiBy[memberId] ?? null) : null,
  }))
  const preview = allValid ? calcHanchan({ results: ordered, tobi }, rule) : []
  const previewOf = (memberId: number) => preview.find((r) => r.memberId === memberId)

  const toggle = (memberId: number) => {
    if (selected.includes(memberId)) {
      setSelected(selected.filter((id) => id !== memberId))
    } else if (selected.length < day.players) {
      setSelected([...selected, memberId])
    }
  }

  /** 同点の中で1つ上に上げる */
  const moveUp = (group: number[], memberId: number) => {
    const above = group[group.indexOf(memberId) - 1]
    const next = [...tieOrder]
    const i = next.indexOf(memberId)
    const j = next.indexOf(above)
    ;[next[i], next[j]] = [next[j], next[i]]
    setTieOrder(next)
  }

  const save = async () => {
    const problems: string[] = []
    if (players.length !== day.players) problems.push(`打った人を${day.players}人選んでください`)
    else if (!allValid) problems.push('全員の素点を数字で入力してください')
    if (rule.tobiReceiver === 'tobashita' && tobi.some((t) => t.byMemberId === null)) {
      problems.push('飛ばした人を選んでください')
    }
    setErrors(problems)
    if (problems.length > 0) return

    if (sumMismatch && !confirm(`素点の合計が ${total} 点です（本来は ${expected} 点）。このまま保存しますか？`)) {
      return
    }

    const data: Hanchan = {
      dayId: day.id!,
      results: ordered,
      kyotaku,
      tobi,
      createdAt: hanchan?.createdAt ?? Date.now(),
    }
    if (hanchan?.id !== undefined) {
      await db.hanchans.put({ ...data, id: hanchan.id })
    } else {
      await db.hanchans.add(data)
    }
    onClose()
  }

  const remove = async () => {
    if (!confirm(`${number}回戦を削除しますか？`)) return
    await db.hanchans.delete(hanchan!.id!)
    onClose()
  }

  return (
    <Modal title={`${number}回戦${hanchan ? 'を修正' : ''}`} onClose={onClose}>
      {needsSelection && (
        <div className="field">
          <span>
            打った人（{selected.length}／{day.players}人）
          </span>
          <div className="chip-select">
            {day.memberIds.map((id) => (
              <button
                key={id}
                type="button"
                className={selected.includes(id) ? 'active' : ''}
                disabled={!selected.includes(id) && selected.length >= day.players}
                onClick={() => toggle(id)}
              >
                {nameOf(id)}
              </button>
            ))}
          </div>
        </div>
      )}

      {players.map((id) => {
        const p = previewOf(id)
        return (
          <div key={id} className="score-row">
            <div className="score-name">{nameOf(id)}</div>
            <SignedNumberInput
              value={scores[id] ?? ''}
              placeholder="素点"
              label={`${nameOf(id)}の素点`}
              onChange={(v) => setScores({ ...scores, [id]: v })}
            />
            <div className={`score-preview ${p && p.point < 0 ? 'minus' : ''}`}>
              {p ? (
                <>
                  <small>{p.rank}着</small> {formatPoint(p.point)}
                </>
              ) : (
                ''
              )}
            </div>
          </div>
        )
      })}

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

      {total !== null && (
        <p className={sumMismatch ? 'warning' : 'hint'}>
          素点の合計：{total.toLocaleString()}点
          {sumMismatch ? `（本来は ${expected.toLocaleString()}点）` : '（OK）'}
        </p>
      )}

      {tieGroups.length > 0 && (
        <fieldset className="field notice">
          <legend>同点の順位</legend>
          <p className="hint">上位（上家＝起家に近い人）が上になるように並べてください</p>
          {tieGroups.map((group) => (
            <ol key={group.join('-')} className="tie-list">
              {group.map((id, i) => (
                <li key={id}>
                  <span>{nameOf(id)}</span>
                  {i > 0 && (
                    <button type="button" className="secondary" onClick={() => moveUp(group, id)}>
                      ▲ 上へ
                    </button>
                  )}
                </li>
              ))}
            </ol>
          ))}
        </fieldset>
      )}

      {tobiMembers.length > 0 && (
        <fieldset className="field notice">
          <legend>トビ</legend>
          {tobiMembers.map((id) =>
            rule.tobiReceiver === 'tobashita' ? (
              <label key={id} className="field">
                <span>{nameOf(id)} さんを飛ばした人</span>
                <select
                  value={tobiBy[id] ?? ''}
                  onChange={(e) => setTobiBy({ ...tobiBy, [id]: e.target.value === '' ? undefined : Number(e.target.value) })}
                >
                  <option value="">選んでください</option>
                  {players
                    .filter((other) => other !== id)
                    .map((other) => (
                      <option key={other} value={other}>
                        {nameOf(other)}
                      </option>
                    ))}
                </select>
              </label>
            ) : (
              <p key={id} className="hint">
                {nameOf(id)} さんのトビ賞はトップが受け取ります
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
      {hanchan && (
        <button type="button" className="danger wide" onClick={remove}>
          この回戦を削除
        </button>
      )}
    </Modal>
  )
}
