import { useState } from 'react'
import InstallGuide from './components/InstallGuide'
import HistoryPage from './pages/HistoryPage'
import InputPage from './pages/InputPage'
import SettingsPage from './pages/SettingsPage'
import StatsPage from './pages/StatsPage'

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
        <InstallGuide />
        {tab === 'input' && <InputPage />}
        {tab === 'history' && <HistoryPage />}
        {tab === 'stats' && <StatsPage />}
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
