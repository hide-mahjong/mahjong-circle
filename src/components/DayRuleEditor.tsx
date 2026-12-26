import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { changeDayRule, db } from '../db/db'
import type { Day, Hanchan, Rule } from '../db/types'
import { newlyMismatched } from '../logic/dayRule'
import { toSettings } from '../logic/rules'
import Modal from './Modal'
import RuleForm from './RuleForm'

interface Props {
  day: Day
  hanchans: Hanchan[]
  onClose: () => void
}

/** 成績表のルールを、入力の途中で変更する（設定画面のルールは変えない） */
export default function DayRuleEditor({ day, hanchans, onClose }: Props) {
  const rules = useLiveQuery(() => db.rules.where('players').equals(day.players).toArray(), [day.players])
  // 選び直したルール。null なら今の成績表のルール
  const [picked, setPicked] = useState<Rule | null>(null)

  const current: Rule = { id: day.ruleId, name: day.ruleName, ...day.rule }

  const save = async (rule: Rule) => {
    const settings = toSettings(rule)
    const mismatched = newlyMismatched(hanchans, day.rule, settings)
    const lines = [
      ...(hanchans.length > 0 ? [`入力済みの${hanchans.length}回戦分も、変更後のルールで計算し直します。`] : []),
      ...(mismatched.length > 0
        ? [`配給原点が変わるため、${mismatched.join('・')}回戦は素点の合計が合わなくなります。`]
        : []),
    ]
    if (lines.length > 0 && !confirm(`${lines.join('\n')}\nルールを変更しますか？`)) return
    await changeDayRule(day.id!, { ruleId: picked?.id ?? day.ruleId, ruleName: rule.name, rule: settings })
    onClose()
  }

  return (
    <Modal title="ルールを変更" onClose={onClose}>
      <p className="hint">この成績表だけに反映されます。設定タブのルールは変わりません</p>
      <label className="field">
        <span>登録済みのルールから選び直す</span>
        <select
          value={picked?.id ?? ''}
          onChange={(e) => setPicked(rules?.find((r) => r.id === Number(e.target.value)) ?? null)}
        >
          <option value="">今の成績表のルール</option>
          {rules?.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
      {/* 選び直したら、入力欄をそのルールの内容に入れ替える */}
      <RuleForm key={picked?.id ?? 'current'} initial={picked ?? current} onSave={save} onDone={onClose} />
    </Modal>
  )
}
