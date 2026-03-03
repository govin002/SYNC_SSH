import React, { useMemo } from 'react'
import { useApp } from '../context/AppContext'
import type { SSHConnection } from '../types'

export default function ConnectionList() {
  const {
    connections, currentView, searchQuery, setSearchQuery,
    selectedConnection, setSelectedConnection, sessions,
    setShowConnectionForm, setEditingConnection, toggleFavorite
  } = useApp()

  const filteredConnections = useMemo(() => {
    let list = connections

    if (currentView === 'favorites') {
      list = list.filter(c => c.isFavorite)
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      list = list.filter(c =>
        c.name.toLowerCase().includes(q) ||
        c.host.toLowerCase().includes(q) ||
        c.username.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q)
      )
    }

    return list
  }, [connections, currentView, searchQuery])

  const groups = useMemo(() => {
    const map = new Map<string, SSHConnection[]>()
    for (const conn of filteredConnections) {
      const group = conn.group || 'Ungrouped'
      if (!map.has(group)) map.set(group, [])
      map.get(group)!.push(conn)
    }
    return map
  }, [filteredConnections])

  return (
    <div className="w-72 bg-surface-900/50 border-r border-surface-800/50 flex flex-col shrink-0">
      {/* Header */}
      <div className="p-3 border-b border-surface-800/50">
        <div className="flex items-center gap-2 mb-3">
          <h2 className="text-sm font-semibold text-surface-200 flex-1">
            {currentView === 'favorites' ? 'Quick Access' : 'Connections'}
          </h2>
          <span className="text-xs text-surface-500 bg-surface-800 px-2 py-0.5 rounded-full">
            {filteredConnections.length}
          </span>
          <button onClick={() => { setEditingConnection(null); setShowConnectionForm(true) }}
            className="w-7 h-7 rounded-lg bg-brand-600 hover:bg-brand-500 flex items-center justify-center transition-colors">
            <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>

        <div className="relative">
          <svg className="w-4 h-4 text-surface-500 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search servers..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-surface-800 border border-surface-700/50 rounded-lg pl-9 pr-3 py-2 text-sm text-surface-200 placeholder-surface-500 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30 transition-all"
          />
        </div>
      </div>

      {/* Connection List */}
      <div className="flex-1 overflow-y-auto p-2">
        {filteredConnections.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-4">
            <svg className="w-10 h-10 text-surface-700 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2" />
            </svg>
            <p className="text-surface-500 text-sm">No connections found</p>
          </div>
        ) : (
          Array.from(groups.entries()).map(([group, conns]) => (
            <div key={group} className="mb-3">
              <div className="flex items-center gap-2 px-2 py-1.5">
                <span className="text-[10px] font-semibold text-surface-500 uppercase tracking-wider">{group}</span>
                <div className="flex-1 h-px bg-surface-800" />
                <span className="text-[10px] text-surface-600">{conns.length}</span>
              </div>
              <div className="space-y-0.5">
                {conns.map(conn => (
                  <ConnectionItem
                    key={conn.id}
                    connection={conn}
                    isSelected={selectedConnection?.id === conn.id}
                    session={sessions.get(conn.id)}
                    onClick={() => { setSelectedConnection(conn); setShowConnectionForm(false) }}
                    onFavorite={() => toggleFavorite(conn.id)}
                  />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

function ConnectionItem({ connection, isSelected, session, onClick, onFavorite }: {
  connection: SSHConnection
  isSelected: boolean
  session?: any
  onClick: () => void
  onFavorite: () => void
}) {
  const statusColor = session?.status === 'connected' ? 'bg-green-400' :
    session?.status === 'connecting' ? 'bg-yellow-400 animate-pulse' :
    session?.status === 'error' ? 'bg-red-400' : 'bg-surface-600'

  return (
    <div
      onClick={onClick}
      className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all
        ${isSelected
          ? 'bg-brand-600/15 border border-brand-500/30'
          : 'border border-transparent hover:bg-surface-800/80'}`}
    >
      <div className="relative">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold
          ${isSelected ? 'bg-brand-600/30 text-brand-300' : 'bg-surface-800 text-surface-400'}`}>
          {connection.name.charAt(0).toUpperCase()}
        </div>
        <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-surface-900 ${statusColor}`} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className={`text-sm font-medium truncate ${isSelected ? 'text-brand-200' : 'text-surface-200'}`}>
            {connection.name}
          </span>
          {connection.isFavorite && (
            <svg className="w-3 h-3 text-yellow-400 shrink-0" fill="currentColor" viewBox="0 0 24 24">
              <path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
          )}
        </div>
        <p className="text-xs text-surface-500 truncate">{connection.host}:{connection.port}</p>
      </div>
    </div>
  )
}
