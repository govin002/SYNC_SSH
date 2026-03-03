import { AppProvider, useApp } from './context/AppContext'
import TitleBar from './components/TitleBar'
import Sidebar from './components/Sidebar'
import ConnectionList from './components/ConnectionList'
import ConnectionForm from './components/ConnectionForm'
import Terminal from './components/Terminal'
import Settings from './components/Settings'
import LockScreen from './components/LockScreen'
import VPNManager from './components/VPNManager'

function AppContent() {
  const { isLocked, currentView, selectedConnection, sessions, showConnectionForm } = useApp()

  if (isLocked) return <LockScreen />

  const activeSession = selectedConnection
    ? sessions.get(selectedConnection.id)
    : null

  return (
    <div className="flex flex-col h-screen bg-surface-950">
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 flex overflow-hidden">
          {currentView === 'settings' ? (
            <Settings />
          ) : currentView === 'vpn' ? (
            <VPNManager />
          ) : (
            <>
              <ConnectionList />
              {showConnectionForm ? (
                <ConnectionForm />
              ) : activeSession?.status === 'connected' && selectedConnection ? (
                <Terminal connection={selectedConnection} />
              ) : selectedConnection ? (
                <ConnectionDetail />
              ) : (
                <EmptyState />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  )
}

function ConnectionDetail() {
  const { selectedConnection, connectSSH, sessions, disconnectSSH,
    setEditingConnection, setShowConnectionForm, deleteConnection, toggleFavorite } = useApp()
  if (!selectedConnection) return null

  const session = sessions.get(selectedConnection.id)
  const isConnected = session?.status === 'connected'
  const isConnecting = session?.status === 'connecting'

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 animate-fade-in">
      <div className="w-full max-w-lg bg-surface-900 rounded-2xl border border-surface-700/50 p-8">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-14 h-14 rounded-xl bg-brand-600/20 flex items-center justify-center">
            <svg className="w-7 h-7 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2" />
            </svg>
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-white">{selectedConnection.name}</h2>
            <p className="text-surface-400 text-sm">{selectedConnection.username}@{selectedConnection.host}:{selectedConnection.port}</p>
          </div>
          <button onClick={() => toggleFavorite(selectedConnection.id)}
            className={`p-2 rounded-lg transition-colors ${selectedConnection.isFavorite ? 'text-yellow-400 bg-yellow-400/10' : 'text-surface-500 hover:text-yellow-400 hover:bg-surface-800'}`}>
            <svg className="w-5 h-5" fill={selectedConnection.isFavorite ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
          </button>
        </div>

        <div className="space-y-3 mb-6">
          <InfoRow label="Auth Type" value={selectedConnection.authType === 'key' ? 'Private Key' : 'Password'} />
          <InfoRow label="Group" value={selectedConnection.group || 'Ungrouped'} />
          {selectedConnection.lastConnected && (
            <InfoRow label="Last Connected" value={new Date(selectedConnection.lastConnected).toLocaleString()} />
          )}
          {selectedConnection.notes && (
            <InfoRow label="Notes" value={selectedConnection.notes} />
          )}
          {session?.error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {session.error}
            </div>
          )}
        </div>

        <div className="flex gap-3">
          {isConnected ? (
            <button onClick={() => disconnectSSH(selectedConnection.id)}
              className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-medium transition-colors">
              Disconnect
            </button>
          ) : (
            <button onClick={() => connectSSH(selectedConnection)}
              disabled={isConnecting}
              className="flex-1 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white font-medium transition-colors">
              {isConnecting ? 'Connecting...' : 'Connect'}
            </button>
          )}
          <button onClick={() => { setEditingConnection(selectedConnection); setShowConnectionForm(true) }}
            className="px-4 py-2.5 rounded-xl bg-surface-800 hover:bg-surface-700 text-surface-300 transition-colors">
            Edit
          </button>
          <button onClick={() => { if (confirm('Delete this connection?')) deleteConnection(selectedConnection.id) }}
            className="px-4 py-2.5 rounded-xl bg-surface-800 hover:bg-red-600/20 text-surface-400 hover:text-red-400 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 text-sm">
      <span className="text-surface-500 w-32 shrink-0">{label}</span>
      <span className="text-surface-200">{value}</span>
    </div>
  )
}

function EmptyState() {
  const { setShowConnectionForm } = useApp()
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 animate-fade-in">
      <div className="w-20 h-20 rounded-2xl bg-surface-800 flex items-center justify-center mb-6">
        <svg className="w-10 h-10 text-surface-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
      <h3 className="text-lg font-medium text-surface-300 mb-2">No Connection Selected</h3>
      <p className="text-surface-500 text-sm mb-6 text-center max-w-sm">
        Select a connection from the list or create a new one to get started.
      </p>
      <button onClick={() => setShowConnectionForm(true)}
        className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-medium transition-colors flex items-center gap-2">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        New Connection
      </button>
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  )
}
