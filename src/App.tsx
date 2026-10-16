import { useState } from 'react'
import GameForm from './components/GameForm'
import HistoryPage from './pages/HistoryPage'
import SettingsPage from './pages/SettingsPage'

const TABS = [
  { id: 'input', label: '入力' },
  { id: 'history', label: '履歴' },
  { id: 'stats', label: '成績' },
  { id: 'settings', label: '設定' },
] as const

type TabId = (typeof TABS)[number]['id']

export default function App() {
  const [tab, setTab] = useState<TabId>('input')

  return (
    <div className="app">
      <header className="app-header">{TABS.find((t) => t.id === tab)!.label}</header>
      <main className="app-main">
        {tab === 'input' && <GameForm />}
        {tab === 'history' && <HistoryPage />}
        {tab === 'stats' && <p className="card muted">成績は段階3で追加します。</p>}
        {tab === 'settings' && <SettingsPage />}
      </main>
      <nav className="tab-bar">
        {TABS.map((t) => (
          <button key={t.id} type="button" className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
