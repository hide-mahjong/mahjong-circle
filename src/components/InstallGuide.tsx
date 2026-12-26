import { useState } from 'react'
import { currentInstallGuide } from '../logic/device'

/** スマホのブラウザで開いたときに、ホーム画面への追加を案内する */
export default function InstallGuide() {
  const [guide] = useState(currentInstallGuide)
  const [closed, setClosed] = useState(false)

  if (!guide || closed) return null

  return (
    <section className="card install-guide">
      <h2>{guide === 'line' ? 'ブラウザで開き直してください' : 'ホーム画面に追加してください'}</h2>
      {guide === 'line' && (
        <p>
          LINEの中の画面では、データを安全に保存できません。画面のメニューから「ブラウザで開く」（iPhoneでは「Safariで開く」など）を選んでください。
        </p>
      )}
      {guide === 'ios' && (
        <ol>
          <li>Safariの共有ボタン（□に↑の印）を押す。見当たらないときは「…」の中にあります</li>
          <li>「ホーム画面に追加」を選ぶ</li>
          <li>ホーム画面にできた「サークル戦」のアイコンから開く</li>
        </ol>
      )}
      {guide === 'android' && (
        <ol>
          <li>Chromeの右上のメニュー（︙）を押す</li>
          <li>「ホーム画面に追加」または「アプリをインストール」を選ぶ</li>
          <li>ホーム画面にできた「サークル戦」のアイコンから開く</li>
        </ol>
      )}
      <p className="hint">
        成績の入力は、必ずホーム画面のアイコンから行ってください。このままブラウザで入力すると、アイコンから開いたときに表示されないことがあります
      </p>
      <button type="button" className="secondary wide" onClick={() => setClosed(true)}>
        閉じる
      </button>
    </section>
  )
}
