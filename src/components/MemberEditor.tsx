import { useState } from 'react'
import { db, mergeMembers } from '../db/db'
import type { Member } from '../db/types'
import { formatDate } from '../logic/date'
import Modal from './Modal'

interface Props {
  member: Member
  members: Member[]
  /** 参加した対局日の数（0なら削除できる） */
  dayCount: number
  onClose: () => void
}

export default function MemberEditor({ member, members, dayCount, onClose }: Props) {
  const [name, setName] = useState(member.name)
  const [targetId, setTargetId] = useState<number | ''>('')
  const [error, setError] = useState('')

  const others = members.filter((m) => m.id !== member.id)

  const rename = async () => {
    const trimmed = name.trim()
    if (!trimmed) return setError('名前を入力してください')
    if (others.some((m) => m.name === trimmed)) {
      return setError(`「${trimmed}」はすでにいます。同じ人なら下の「統合」を使ってください`)
    }
    await db.members.update(member.id!, { name: trimmed })
    onClose()
  }

  const merge = async () => {
    if (targetId === '') return setError('統合先のメンバーを選んでください')
    const target = others.find((m) => m.id === targetId)!
    if (!confirm(`「${member.name}」を「${target.name}」に統合しますか？\n「${member.name}」の対局・チップはすべて「${target.name}」のものになります`)) {
      return
    }
    const { conflictDate } = await mergeMembers(member.id!, target.id!)
    if (conflictDate) {
      return setError(`${formatDate(conflictDate)} の対局日に2人とも参加しているので、統合できません（別人の可能性があります）`)
    }
    onClose()
  }

  const remove = async () => {
    if (!confirm(`「${member.name}」を削除しますか？`)) return
    await db.members.delete(member.id!)
    onClose()
  }

  return (
    <Modal title={member.name} onClose={onClose}>
      <section className="card">
        <h2>名前を修正</h2>
        <p className="hint">過去の対局・成績も新しい名前で表示されます</p>
        <div className="inline-form">
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
          <button type="button" className="primary" onClick={rename}>
            保存
          </button>
        </div>
      </section>

      <section className="card">
        <h2>ほかのメンバーに統合</h2>
        <p className="hint">同じ人が2つの名前で登録されてしまったときに、1人にまとめます</p>
        <div className="inline-form">
          <select value={targetId} onChange={(e) => setTargetId(e.target.value === '' ? '' : Number(e.target.value))}>
            <option value="">統合先を選ぶ</option>
            {others.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <button type="button" className="secondary" onClick={merge}>
            統合
          </button>
        </div>
      </section>

      {error && <p className="errors">{error}</p>}

      {dayCount === 0 ? (
        <button type="button" className="danger wide" onClick={remove}>
          このメンバーを削除
        </button>
      ) : (
        <p className="hint">対局日に参加しているメンバーは削除できません（{dayCount}日参加）</p>
      )}
    </Modal>
  )
}
