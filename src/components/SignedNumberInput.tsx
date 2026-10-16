import { toHalfWidth } from '../logic/rules'

interface Props {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  label?: string
}

/**
 * マイナスも入力できる数字欄。
 * iPhoneの数字キーボードにはマイナス記号がないので、± ボタンで切り替える。
 */
export default function SignedNumberInput({ value, onChange, placeholder, label }: Props) {
  const toggleSign = () => onChange(value.startsWith('-') ? value.slice(1) : '-' + value)

  return (
    <div className="signed-input">
      <button type="button" className="sign-btn" onClick={toggleSign} aria-label="プラスとマイナスを切り替え">
        ±
      </button>
      <input
        type="text"
        inputMode="numeric"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        onChange={(e) => onChange(normalize(e.target.value))}
      />
    </div>
  )
}

/** 数字とマイナス記号以外を取り除く */
function normalize(raw: string): string {
  const half = toHalfWidth(raw)
  const negative = half.trim().startsWith('-')
  return (negative ? '-' : '') + half.replace(/[^0-9]/g, '')
}
