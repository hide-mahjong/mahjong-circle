import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import BackupSection from '../components/BackupSection'
import MemberEditor from '../components/MemberEditor'
import RuleForm from '../components/RuleForm'
import { db } from '../db/db'
import type { Member, PlayerCount, Rule } from '../db/types'
import { calcOka, chipLabel, rateLabel, ROUNDING_LABELS } from '../logic/rules'

type Editing = { rule: Rule } | { newPlayers: PlayerCount } | null

export default function SettingsPage() {
  const rules = useLiveQuery(() => db.rules.toArray(), [])
  const members = useLiveQuery(() => db.members.orderBy('name').toArray(), [])
  const days = useLiveQuery(() => db.days.toArray(), [])
  const [editing, setEditing] = useState<Editing>(null)
  const [editingMember, setEditingMember] = useState<Member | null>(null)

  const dayCountOf = (memberId: number) => days?.filter((d) => d.memberIds.includes(memberId)).length ?? 0

  if (editing) {
    return (
      <RuleForm
        initial={'rule' in editing ? editing.rule : undefined}
        newPlayers={'newPlayers' in editing ? editing.newPlayers : undefined}
        onDone={() => setEditing(null)}
      />
    )
  }

  const remove = async (rule: Rule) => {
    if (!confirm(`ルール「${rule.name}」を削除しますか？\n（保存済みの対局日には影響しません）`)) return
    await db.rules.delete(rule.id!)
  }

  return (
    <div>
      {([4, 3] as const).map((players) => (
        <section key={players} className="card">
          <h2>ルール（{players}人打ち）</h2>
          {rules
            ?.filter((r) => r.players === players)
            .map((r) => (
              <div key={r.id} className="rule-item">
                <div className="rule-name">{r.name}</div>
                <div className="rule-summary">
                  {r.startPoints}点持ち {r.returnPoints}点返し／オカ+{calcOka(r)}／ウマ {r.uma.join('・')}／
                  {ROUNDING_LABELS[r.rounding]}／トビ賞{r.tobiEnabled ? `${r.tobiPrize}` : '無し'}／{rateLabel(r.rate)}／
                  {chipLabel(r.chipValue)}
                </div>
                <div className="actions">
                  <button type="button" className="secondary" onClick={() => remove(r)}>
                    削除
                  </button>
                  <button type="button" className="secondary" onClick={() => setEditing({ rule: r })}>
                    修正
                  </button>
                </div>
              </div>
            ))}
          <button type="button" className="primary wide" onClick={() => setEditing({ newPlayers: players })}>
            ＋ {players}人打ちのルールを追加
          </button>
        </section>
      ))}

      <section className="card">
        <h2>メンバー</h2>
        {members && members.length === 0 && <p className="hint">まだメンバーがいません。成績表を作ると登録されます</p>}
        {members?.map((m) => (
          <div key={m.id} className="member-item">
            <div>
              <div className="member-name">{m.name}</div>
              <div className="muted-text">{dayCountOf(m.id!)}日参加</div>
            </div>
            <button type="button" className="secondary" onClick={() => setEditingMember(m)}>
              修正
            </button>
          </div>
        ))}
      </section>

      <BackupSection />

      <p className="app-version">サークル戦集計 バージョン {__APP_VERSION__}</p>

      {editingMember && members && (
        <MemberEditor
          member={editingMember}
          members={members}
          dayCount={dayCountOf(editingMember.id!)}
          onClose={() => setEditingMember(null)}
        />
      )}
    </div>
  )
}
