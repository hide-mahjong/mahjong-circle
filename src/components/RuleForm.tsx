import { useState } from 'react'
import { db } from '../db/db'
import type { PlayerCount, Rounding, Rule, TobiReceiver } from '../db/types'
import {
  calcOka,
  CHIP_OPTIONS,
  defaultRuleSettings,
  parseInteger,
  parseUmaShorthand,
  RATE_OPTIONS,
  ROUNDING_LABELS,
  sum,
} from '../logic/rules'
import SignedNumberInput from './SignedNumberInput'

interface Props {
  /** 修正するルール。新しく作るときは undefined */
  initial?: Rule
  /** 新しく作るときの人数 */
  newPlayers?: PlayerCount
  /** 保存先を変えるときに渡す。省略すると設定画面のルールとして保存する */
  onSave?: (rule: Rule) => void | Promise<void>
  onDone: () => void
}

export default function RuleForm({ initial, newPlayers = 4, onSave, onDone }: Props) {
  const base = initial ?? { name: '', ...defaultRuleSettings(newPlayers) }
  const players = base.players

  const [name, setName] = useState(base.name)
  const [startPoints, setStartPoints] = useState(String(base.startPoints))
  const [returnPoints, setReturnPoints] = useState(String(base.returnPoints))
  const [uma, setUma] = useState(base.uma.map(String))
  const [shorthand, setShorthand] = useState('')
  const [rounding, setRounding] = useState<Rounding>(base.rounding)
  const [tobiEnabled, setTobiEnabled] = useState(base.tobiEnabled)
  const [tobiPrize, setTobiPrize] = useState(String(base.tobiPrize))
  const [tobiReceiver, setTobiReceiver] = useState<TobiReceiver>(base.tobiReceiver)
  const [zeroIsTobi, setZeroIsTobi] = useState(base.zeroIsTobi)
  const [rate, setRate] = useState(base.rate)
  const [chipValue, setChipValue] = useState(base.chipValue)
  const [errors, setErrors] = useState<string[]>([])

  const start = parseInteger(startPoints)
  const ret = parseInteger(returnPoints)
  const umaNums = uma.map(parseInteger)
  const umaValid = umaNums.every((n) => n !== null)
  const umaTotal = umaValid ? sum(umaNums as number[]) : null
  const oka = start !== null && ret !== null ? calcOka({ ...base, startPoints: start, returnPoints: ret }) : null

  const applyShorthand = (text: string) => {
    setShorthand(text)
    const parsed = parseUmaShorthand(text)
    if (parsed) setUma(parsed.map(String))
  }

  const setUmaAt = (index: number, value: string) => {
    setUma(uma.map((u, i) => (i === index ? value : u)))
    setShorthand('')
  }

  const save = async () => {
    const prize = parseInteger(tobiPrize)
    const problems: string[] = []
    if (!name.trim()) problems.push('ルール名を入力してください')
    if (start === null || start <= 0) problems.push('配給原点を正しく入力してください')
    if (ret === null || ret <= 0) problems.push('返し点を正しく入力してください')
    if (!umaValid) problems.push('ウマを正しく入力してください')
    if (tobiEnabled && (prize === null || prize <= 0)) problems.push('トビ賞の大きさを正しく入力してください')
    setErrors(problems)
    if (problems.length > 0) return

    if (umaTotal !== 0 && !confirm(`ウマの合計が ${umaTotal} になっています（本来は0）。このまま保存しますか？`)) {
      return
    }

    const rule: Rule = {
      name: name.trim(),
      players,
      startPoints: start!,
      returnPoints: ret!,
      uma: umaNums as number[],
      rounding,
      tobiEnabled,
      tobiPrize: prize ?? base.tobiPrize,
      tobiReceiver,
      zeroIsTobi,
      rate,
      chipValue,
    }
    if (onSave) {
      await onSave(rule)
      return
    }
    if (initial?.id !== undefined) {
      await db.rules.put({ ...rule, id: initial.id })
    } else {
      await db.rules.add(rule)
    }
    onDone()
  }

  return (
    <div className="card">
      <h2>{initial ? 'ルールを修正' : `ルールを追加（${players}人打ち）`}</h2>

      <label className="field">
        <span>ルール名</span>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="例：サークル標準" />
      </label>

      <div className="row-2">
        <label className="field">
          <span>配給原点</span>
          <input type="text" inputMode="numeric" value={startPoints} onChange={(e) => setStartPoints(e.target.value)} />
        </label>
        <label className="field">
          <span>返し点</span>
          <input type="text" inputMode="numeric" value={returnPoints} onChange={(e) => setReturnPoints(e.target.value)} />
        </label>
      </div>
      <p className="hint">オカ：{oka !== null ? `+${oka}` : '—'}（自動計算）</p>

      <fieldset className="field">
        <legend>ウマ</legend>
        {players === 4 && (
          <label className="field">
            <span>簡易入力（例：10-20）</span>
            <input type="text" value={shorthand} onChange={(e) => applyShorthand(e.target.value)} placeholder="10-20" />
          </label>
        )}
        <div className={players === 4 ? 'row-4' : 'row-3'}>
          {uma.map((u, i) => (
            <label key={i} className="field">
              <span>{i + 1}位</span>
              <SignedNumberInput value={u} onChange={(v) => setUmaAt(i, v)} label={`${i + 1}位のウマ`} />
            </label>
          ))}
        </div>
        {umaTotal !== null && umaTotal !== 0 && <p className="warning">ウマの合計が {umaTotal} です（本来は0）</p>}
      </fieldset>

      <label className="field">
        <span>丸め方式</span>
        <select value={rounding} onChange={(e) => setRounding(e.target.value as Rounding)}>
          {Object.entries(ROUNDING_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="field">
        <legend>トビ賞</legend>
        <div className="toggle-group">
          <button type="button" className={tobiEnabled ? 'active' : ''} onClick={() => setTobiEnabled(true)}>
            有り
          </button>
          <button type="button" className={!tobiEnabled ? 'active' : ''} onClick={() => setTobiEnabled(false)}>
            無し
          </button>
        </div>
        {tobiEnabled && (
          <>
            <label className="field">
              <span>トビ賞の大きさ（ポイント）</span>
              <input type="text" inputMode="numeric" value={tobiPrize} onChange={(e) => setTobiPrize(e.target.value)} />
            </label>
            <label className="field">
              <span>受取人</span>
              <select value={tobiReceiver} onChange={(e) => setTobiReceiver(e.target.value as TobiReceiver)}>
                <option value="tobashita">飛ばした人</option>
                <option value="top">トップ</option>
              </select>
            </label>
            <label className="field">
              <span>0点ちょうどの扱い</span>
              <select value={zeroIsTobi ? 'yes' : 'no'} onChange={(e) => setZeroIsTobi(e.target.value === 'yes')}>
                <option value="no">トビとしない</option>
                <option value="yes">トビとする</option>
              </select>
            </label>
          </>
        )}
      </fieldset>

      <div className="row-2">
        <label className="field">
          <span>レート</span>
          <select value={rate} onChange={(e) => setRate(Number(e.target.value))}>
            {RATE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>チップ</span>
          <select value={chipValue} onChange={(e) => setChipValue(Number(e.target.value))}>
            {CHIP_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {errors.length > 0 && (
        <ul className="errors">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <div className="actions">
        <button type="button" className="secondary" onClick={onDone}>
          キャンセル
        </button>
        <button type="button" className="primary" onClick={save}>
          保存
        </button>
      </div>
    </div>
  )
}
