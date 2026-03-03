import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import { api } from '../services/api'
import type { SSHConnection, VPNConfig } from '../types'

export default function VPNManager() {
  const { connections, updateConnection } = useApp()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const selectedConn = connections.find(c => c.id === selectedId)

  return (
    <div className="flex-1 flex overflow-hidden animate-fade-in">
      {/* Connection list with VPN status */}
      <div className="w-80 border-r border-surface-800/50 flex flex-col">
        <div className="p-4 border-b border-surface-800/50">
          <h2 className="text-lg font-semibold text-white mb-1">VPN Configuration</h2>
          <p className="text-xs text-surface-400">Configure VPN for your SSH connections</p>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {connections.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-4">
              <p className="text-surface-500 text-sm">No connections to configure</p>
            </div>
          ) : (
            connections.map(conn => (
              <button key={conn.id} onClick={() => setSelectedId(conn.id)}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-all mb-1
                  ${selectedId === conn.id
                    ? 'bg-brand-600/15 border border-brand-500/30'
                    : 'border border-transparent hover:bg-surface-800/80'}`}>
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold
                  ${selectedId === conn.id ? 'bg-brand-600/30 text-brand-300' : 'bg-surface-800 text-surface-400'}`}>
                  {conn.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium text-surface-200 block truncate">{conn.name}</span>
                  <span className="text-xs text-surface-500">{conn.host}</span>
                </div>
                {conn.vpnConfig?.enabled && (
                  <span className="px-2 py-0.5 rounded-full bg-green-500/15 text-green-400 text-[10px] font-medium shrink-0">
                    VPN
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>

      {/* VPN config form */}
      <div className="flex-1 overflow-y-auto">
        {selectedConn ? (
          <VPNConfigForm connection={selectedConn} onSave={updateConnection} />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <div className="w-16 h-16 rounded-2xl bg-surface-800 flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-surface-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h3 className="text-surface-300 font-medium mb-1">Select a Connection</h3>
            <p className="text-surface-500 text-sm max-w-sm">
              Choose a server from the list to configure its VPN settings. Supports OpenVPN and OpenFortiVPN.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

function VPNConfigForm({ connection, onSave }: {
  connection: SSHConnection
  onSave: (conn: SSHConnection) => Promise<void>
}) {
  const defaultConfig: VPNConfig = {
    enabled: false,
    type: 'openvpn',
    configPath: '',
    server: '',
    port: 443,
    username: '',
    password: ''
  }

  const [config, setConfig] = useState<VPNConfig>(connection.vpnConfig || defaultConfig)
  const [saved, setSaved] = useState(false)

  const update = (key: string, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  const handleSave = async () => {
    await onSave({ ...connection, vpnConfig: config })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleBrowseConfig = async () => {
    const path = await api.openFile()
    if (path) update('configPath', path)
  }

  return (
    <div className="p-6 animate-fade-in">
      <div className="max-w-xl">
        <div className="flex items-center gap-3 mb-6">
          <h3 className="text-lg font-semibold text-white">{connection.name}</h3>
          <span className="text-sm text-surface-400">VPN Settings</span>
        </div>

        {/* Enable toggle */}
        <div className="flex items-center gap-3 p-4 bg-surface-900/50 rounded-xl border border-surface-800/50 mb-4">
          <div className="flex-1">
            <h4 className="text-sm font-medium text-surface-200">Enable VPN</h4>
            <p className="text-xs text-surface-500 mt-0.5">Connect to VPN before starting SSH session</p>
          </div>
          <button onClick={() => update('enabled', !config.enabled)}
            className={`w-10 h-6 rounded-full transition-colors relative shrink-0 ${config.enabled ? 'bg-brand-600' : 'bg-surface-700'}`}>
            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow ${config.enabled ? 'left-5' : 'left-1'}`} />
          </button>
        </div>

        {config.enabled && (
          <div className="space-y-4 animate-fade-in">
            {/* VPN Type */}
            <div>
              <label className="block text-xs font-medium text-surface-400 mb-2">VPN Type</label>
              <div className="flex gap-2">
                <button onClick={() => update('type', 'openvpn')}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all
                    ${config.type === 'openvpn'
                      ? 'bg-brand-600/20 text-brand-300 border border-brand-500/40'
                      : 'bg-surface-800 text-surface-400 border border-surface-700/50 hover:border-surface-600'}`}>
                  OpenVPN
                </button>
                <button onClick={() => update('type', 'openfortivpn')}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all
                    ${config.type === 'openfortivpn'
                      ? 'bg-brand-600/20 text-brand-300 border border-brand-500/40'
                      : 'bg-surface-800 text-surface-400 border border-surface-700/50 hover:border-surface-600'}`}>
                  OpenFortiVPN
                </button>
              </div>
            </div>

            {config.type === 'openvpn' ? (
              /* OpenVPN Config */
              <div className="space-y-3 bg-surface-900/50 rounded-xl border border-surface-800/50 p-4">
                <div>
                  <label className="block text-xs font-medium text-surface-400 mb-1.5">Config File (.ovpn)</label>
                  <div className="flex gap-2">
                    <input value={config.configPath || ''} onChange={e => update('configPath', e.target.value)}
                      placeholder="/path/to/config.ovpn"
                      className="flex-1 bg-surface-800 border border-surface-700/50 rounded-xl px-3.5 py-2.5 text-sm text-surface-200 placeholder-surface-500 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30" />
                    <button onClick={handleBrowseConfig}
                      className="px-3 rounded-xl bg-surface-700 hover:bg-surface-600 text-surface-300 text-sm transition-colors shrink-0">
                      Browse
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-surface-400 mb-1.5">Username (optional)</label>
                  <input value={config.username || ''} onChange={e => update('username', e.target.value)}
                    placeholder="VPN username"
                    className="w-full bg-surface-800 border border-surface-700/50 rounded-xl px-3.5 py-2.5 text-sm text-surface-200 placeholder-surface-500 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-surface-400 mb-1.5">Password (optional)</label>
                  <input type="password" value={config.password || ''} onChange={e => update('password', e.target.value)}
                    placeholder="VPN password"
                    className="w-full bg-surface-800 border border-surface-700/50 rounded-xl px-3.5 py-2.5 text-sm text-surface-200 placeholder-surface-500 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30" />
                </div>
              </div>
            ) : (
              /* OpenFortiVPN Config */
              <div className="space-y-3 bg-surface-900/50 rounded-xl border border-surface-800/50 p-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-surface-400 mb-1.5">Server</label>
                    <input value={config.server || ''} onChange={e => update('server', e.target.value)}
                      placeholder="vpn.example.com"
                      className="w-full bg-surface-800 border border-surface-700/50 rounded-xl px-3.5 py-2.5 text-sm text-surface-200 placeholder-surface-500 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-surface-400 mb-1.5">Port</label>
                    <input type="number" value={config.port || 443} onChange={e => update('port', parseInt(e.target.value) || 443)}
                      className="w-full bg-surface-800 border border-surface-700/50 rounded-xl px-3.5 py-2.5 text-sm text-surface-200 placeholder-surface-500 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-surface-400 mb-1.5">Username</label>
                  <input value={config.username || ''} onChange={e => update('username', e.target.value)}
                    placeholder="VPN username"
                    className="w-full bg-surface-800 border border-surface-700/50 rounded-xl px-3.5 py-2.5 text-sm text-surface-200 placeholder-surface-500 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-surface-400 mb-1.5">Password</label>
                  <input type="password" value={config.password || ''} onChange={e => update('password', e.target.value)}
                    placeholder="VPN password"
                    className="w-full bg-surface-800 border border-surface-700/50 rounded-xl px-3.5 py-2.5 text-sm text-surface-200 placeholder-surface-500 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30" />
                </div>
              </div>
            )}

            {/* Info */}
            <div className="p-3 rounded-xl bg-surface-800/50 border border-surface-700/30">
              <p className="text-xs text-surface-400 leading-relaxed">
                {config.type === 'openvpn'
                  ? 'OpenVPN requires the OpenVPN client to be installed on your system. The .ovpn config file will be used to establish the connection.'
                  : 'OpenFortiVPN requires the openfortivpn client installed. It connects to FortiGate SSL-VPN gateways.'}
              </p>
            </div>
          </div>
        )}

        {/* Save button */}
        <div className="mt-6">
          <button onClick={handleSave}
            className={`px-6 py-2.5 rounded-xl font-medium text-sm transition-all ${
              saved
                ? 'bg-green-600 text-white'
                : 'bg-brand-600 hover:bg-brand-500 text-white'}`}>
            {saved ? 'Saved!' : 'Save VPN Config'}
          </button>
        </div>
      </div>
    </div>
  )
}
