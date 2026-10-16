import { useState } from 'react'
import { db } from '../db/db'
import type { Day } from '../db/types'
import { formatMoney } from '../logic/points'
import { parseInteger, sum } from '../logic/rules'
import Modal from './Modal'
import SignedNumberInput from './SignedNumberInput'

interface Props {
  day: Day
  nameOf: (memberId: number) => string
  onClose: () => void
}

export default function ChipEditor({ day, nameOf, onClose }: Props) {
  const [chips, setChips] = useState<Record<number, string>>(() =>
    Object.fromEntries(day.memberIds.map((id) => [id, day.chips[id] ? String(day.chips[id]) : ''])),
  )
  const [error, setError] = useState('')

  // 空欄は0枚として扱う
  const parsed = day.memberIds.map((id) => (chips[id] === '' || chips[id] === '-' ? 0 : parseInteger(chips[id])))
  const allValid = parsed.every((n) => n !== null)
  const total = allValid ? sum(parsed as number[]) : null

  const save = async () => {
    if (!allValid) {
      setError('枚数を数字で入力してください')
      return
    }
    if (total !== 0 && !confirm(`チップの合計が ${total} 枚です（本来は0枚）。このまま保存しますか？`)) return
    await db.days.update(day.id!, {
      chips: Object.fromEntries(day.memberIds.map((id, i) => [id, parsed[i] as number])),
    })
    onClose()
  }

  return (
    <Modal title={`チップ（1枚${day.rule.chipValue}G）`} onClose={onClose}>
      <p className="hint">その日のチップの増減を、プラス・マイナスの枚数で入力してください</p>
      {day.memberIds.map((id, i) => (
        <div key={id} className="score-row">
          <div className="score-name">{nameOf(id)}</div>
          <SignedNumberInput
            value={chips[id]}
            placeholder="0"
            label={`${nameOf(id)}のチップ枚数`}
            onChange={(v) => setChips({ ...chips, [id]: v })}
          />
          <div className="score-preview">{parsed[i] !== null ? formatMoney((parsed[i] as number) * day.rule.chipValue) : ''}</div>
        </div>
      ))}
      {total !== null && (
        <p className={total !== 0 ? 'warning' : 'hint'}>
          チップの合計：{total}枚{total !== 0 ? '（本来は0枚）' : '（OK）'}
        </p>
      )}
      {error && <p className="errors">{error}</p>}
      <button type="button" className="primary wide" onClick={save}>
        保存
      </button>
    </Modal>
  )
}
