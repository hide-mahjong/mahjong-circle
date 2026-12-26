import { useRef, useState } from 'react'
import { db, exportAll, restoreAll } from '../db/db'
import { backupSummary, parseBackup } from '../logic/backup'
import { historyCsv } from '../logic/csv'
import { formatDate, today } from '../logic/date'
import { saveFile } from '../logic/saveFile'

const LAST_BACKUP_KEY = 'lastBackupDate'

// 最後に書き出した日は、この端末の中だけで覚えておく（消えても困らない情報）
function readLastBackup(): string | null {
  try {
    return localStorage.getItem(LAST_BACKUP_KEY)
  } catch {
    return null
  }
}

function writeLastBackup(date: string) {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, date)
  } catch {
    // 保存できなくても動作に影響はない
  }
}

export default function BackupSection() {
  const fileInput = useRef<HTMLInputElement>(null)
  const [lastBackup, setLastBackup] = useState(readLastBackup)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const exportJson = async () => {
    const data = await exportAll()
    setMessage('')
    setError('')
    const saved = await saveFile(`mahjong-circle-backup-${today()}.json`, JSON.stringify(data), 'application/json')
    if (!saved) {
      setError('書き出しを中止しました。バックアップは保存されていません')
      return
    }
    writeLastBackup(today())
    setLastBackup(today())
  }

  const importJson = async (file: File) => {
    setMessage('')
    setError('')
    try {
      const data = parseBackup(await file.text())
      const when = formatDate(data.exportedAt.slice(0, 10))
      if (
        !confirm(
          `${when} に書き出したデータで復元しますか？\n（${backupSummary(data)}）\n\n今このアプリに入っているデータは、すべて置き換わります`,
        )
      ) {
        return
      }
      await restoreAll(data)
      setMessage(`復元しました（${backupSummary(data)}）`)
    } catch (e) {
      setError(e instanceof Error ? e.message : '復元できませんでした')
    }
  }

  const exportHistoryCsv = async () => {
    const [days, hanchans, members] = await Promise.all([db.days.toArray(), db.hanchans.toArray(), db.members.toArray()])
    await saveFile(`mahjong-circle-history-${today()}.csv`, historyCsv(days, hanchans, members), 'text/csv')
  }

  return (
    <section className="card">
      <h2>バックアップ</h2>
      <p className="hint">
        機種変更や故障に備えて、ときどき書き出して「ファイル」アプリやiCloud Drive、Googleドライブなどに保存しておいてください。
        <br />
        最後に書き出した日：{lastBackup ? formatDate(lastBackup) : 'まだありません'}
      </p>

      <button type="button" className="primary wide" onClick={exportJson}>
        全データを書き出す
      </button>
      <button type="button" className="secondary wide" onClick={() => fileInput.current?.click()}>
        書き出したファイルから復元する
      </button>
      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) importJson(file)
        }}
      />

      <h2 className="section-gap">表計算ソフト用（CSV）</h2>
      <p className="hint">Excelなどで開けます。成績一覧のCSVは、成績タブから書き出せます</p>
      <button type="button" className="secondary wide" onClick={exportHistoryCsv}>
        対局履歴をCSVで書き出す
      </button>

      {message && <p className="success section-gap">{message}</p>}
      {error && <p className="errors section-gap">{error}</p>}
    </section>
  )
}
