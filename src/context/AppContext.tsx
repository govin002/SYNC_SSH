import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { SSHConnection, AppSettings, View, SSHSession } from '../types'

// Browser fallback when window.api is not available (outside Electron)
const noopAsync = async (..._args: any[]): Promise<any> => {}
const api = window.api || {
  loadConnections: async () => [] as any[],
  saveConnections: noopAsync,
  loadSettings: async () => ({ pin: null, autoLock: true, autoLockTimeout: 5, theme: 'dark' }),
  saveSettings: noopAsync,
  hasPin: async () => false,
  verifyPin: async () => true,
  setPin: noopAsync,
  removePin: noopAsync,
  sshConnect: noopAsync,
  sshShell: noopAsync,
  sshWrite: noopAsync,
  sshDisconnect: noopAsync,
  sshResize: noopAsync,
  sshExecute: noopAsync,
  onSshData: () => () => {},
  onSshClosed: () => () => {},
  exportCsv: async () => ({ success: false }),
  importCsv: async () => ({ success: false }),
  openFile: async () => null,
  minimize: noopAsync,
  maximize: noopAsync,
  close: noopAsync,
}

interface AppState {
  connections: SSHConnection[]
  settings: AppSettings
  currentView: View
  selectedConnection: SSHConnection | null
  sessions: Map<string, SSHSession>
  isLocked: boolean
  searchQuery: string
  editingConnection: SSHConnection | null
  showConnectionForm: boolean
}

interface AppContextType extends AppState {
  setCurrentView: (view: View) => void
  setSelectedConnection: (conn: SSHConnection | null) => void
  setSearchQuery: (query: string) => void
  setEditingConnection: (conn: SSHConnection | null) => void
  setShowConnectionForm: (show: boolean) => void
  addConnection: (conn: SSHConnection) => Promise<void>
  updateConnection: (conn: SSHConnection) => Promise<void>
  deleteConnection: (id: string) => Promise<void>
  toggleFavorite: (id: string) => Promise<void>
  connectSSH: (conn: SSHConnection) => Promise<void>
  disconnectSSH: (id: string) => Promise<void>
  setIsLocked: (locked: boolean) => void
  updateSettings: (settings: Partial<AppSettings>) => Promise<void>
  refreshConnections: () => Promise<void>
}

const AppContext = createContext<AppContextType | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [connections, setConnections] = useState<SSHConnection[]>([])
  const [settings, setSettings] = useState<AppSettings>({
    pin: null, autoLock: true, autoLockTimeout: 5, theme: 'dark'
  })
  const [currentView, setCurrentView] = useState<View>('connections')
  const [selectedConnection, setSelectedConnection] = useState<SSHConnection | null>(null)
  const [sessions, setSessions] = useState<Map<string, SSHSession>>(new Map())
  const [isLocked, setIsLocked] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [editingConnection, setEditingConnection] = useState<SSHConnection | null>(null)
  const [showConnectionForm, setShowConnectionForm] = useState(false)

  const refreshConnections = useCallback(async () => {
    const loaded = await api.loadConnections()
    setConnections(loaded)
  }, [])

  useEffect(() => {
    refreshConnections()
    api.loadSettings().then(setSettings)
    api.hasPin().then((hasPin: boolean) => {
      if (hasPin) setIsLocked(true)
    })
  }, [refreshConnections])

  // Auto-lock timer
  useEffect(() => {
    if (!settings.autoLock || !settings.pin) return
    let timeout: ReturnType<typeof setTimeout>

    const resetTimer = () => {
      clearTimeout(timeout)
      timeout = setTimeout(() => setIsLocked(true), settings.autoLockTimeout * 60 * 1000)
    }

    window.addEventListener('mousemove', resetTimer)
    window.addEventListener('keydown', resetTimer)
    resetTimer()

    return () => {
      clearTimeout(timeout)
      window.removeEventListener('mousemove', resetTimer)
      window.removeEventListener('keydown', resetTimer)
    }
  }, [settings.autoLock, settings.autoLockTimeout, settings.pin])

  const saveAndUpdate = async (updated: SSHConnection[]) => {
    await api.saveConnections(updated)
    setConnections(updated)
  }

  const addConnection = async (conn: SSHConnection) => {
    await saveAndUpdate([...connections, conn])
  }

  const updateConnection = async (conn: SSHConnection) => {
    await saveAndUpdate(connections.map(c => c.id === conn.id ? conn : c))
  }

  const deleteConnection = async (id: string) => {
    if (sessions.has(id)) {
      await api.sshDisconnect(id)
      const next = new Map(sessions)
      next.delete(id)
      setSessions(next)
    }
    await saveAndUpdate(connections.filter(c => c.id !== id))
    if (selectedConnection?.id === id) setSelectedConnection(null)
  }

  const toggleFavorite = async (id: string) => {
    await saveAndUpdate(connections.map(c =>
      c.id === id ? { ...c, isFavorite: !c.isFavorite } : c
    ))
  }

  const connectSSH = async (conn: SSHConnection) => {
    const next = new Map(sessions)
    next.set(conn.id, { connectionId: conn.id, status: 'connecting' })
    setSessions(next)

    try {
      await api.sshConnect(conn)
      await api.sshShell(conn.id)
      const updated = new Map(sessions)
      updated.set(conn.id, { connectionId: conn.id, status: 'connected' })
      setSessions(updated)

      // Update last connected
      await updateConnection({ ...conn, lastConnected: new Date().toISOString() })
    } catch (err: any) {
      const updated = new Map(sessions)
      updated.set(conn.id, { connectionId: conn.id, status: 'error', error: String(err) })
      setSessions(updated)
    }
  }

  const disconnectSSH = async (id: string) => {
    await api.sshDisconnect(id)
    const next = new Map(sessions)
    next.set(id, { connectionId: id, status: 'disconnected' })
    setSessions(next)
  }

  const updateSettings = async (partial: Partial<AppSettings>) => {
    const updated = { ...settings, ...partial }
    setSettings(updated)
    await api.saveSettings(updated)
  }

  return (
    <AppContext.Provider value={{
      connections, settings, currentView, selectedConnection, sessions,
      isLocked, searchQuery, editingConnection, showConnectionForm,
      setCurrentView, setSelectedConnection, setSearchQuery,
      setEditingConnection, setShowConnectionForm,
      addConnection, updateConnection, deleteConnection, toggleFavorite,
      connectSSH, disconnectSSH, setIsLocked, updateSettings, refreshConnections
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
