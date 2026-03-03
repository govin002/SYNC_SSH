import React, { useState } from 'react'
import { api } from '../services/api'

interface Props {
  onClose: () => void
}

export default function ExportImportModal({ onClose }: Props) {
  const [mode, setMode] = useState<'export' | 'import'>('export')
  const [password, setPassword] = useState('')
  const [usePassword, setUsePassword] = useState(false)
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [loading, setLoading] = useState(false)

  const handleExport = async () => {
    setLoading(true)
    setStatus(null)
    try {
      const result = await api.exportCsv(usePassword ? password : undefined)
      if (result.success) {
        setStatus({ type: 'success', message: `Exported to ${result.path}` })
      }
    } catch (err: any) {
      setStatus({ type: 'error', message: String(err) })
    }
    setLoading(false)
  }

  const handleImport = async () => {
    setLoading(true)
    setStatus(null)
    try {
      const result = await api.importCsv(usePassword ? password : undefined)
      if (result.success) {
        setStatus({ type: 'success', message: `Imported ${result.count} connections` })
      } else if (result.error) {
        setStatus({ type: 'error', message: result.error })
      }
    } catch (err: any) {
      setStatus({ type: 'error', message: String(err) })
    }
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in"
      onClick={onClose}>
      <div className="bg-surface-900 rounded-2xl border border-surface-700/50 w-[440px] shadow-2xl"
        onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center gap-3 px-6 py-4 border-b border-surface-800/50">
          <div className="w-10 h-10 rounded-xl bg-brand-600/20 flex items-center justify-center">
            <svg className="w-5 h-5 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-white">Export & Import</h2>
            <p className="text-xs text-surface-400">Backup or restore your connections</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-surface-800 flex items-center justify-center text-surface-400 hover:text-surface-200 transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6">
          {/* Mode Toggle */}
          <div className="flex gap-2 mb-5">
            <button onClick={() => { setMode('export'); setStatus(null) }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all
                ${mode === 'export' ? 'bg-brand-600/20 text-brand-300 border border-brand-500/40' : 'bg-surface-800 text-surface-400 border border-surface-700/50 hover:border-surface-600'}`}>
              Export
            </button>
            <button onClick={() => { setMode('import'); setStatus(null) }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all
                ${mode === 'import' ? 'bg-brand-600/20 text-brand-300 border border-brand-500/40' : 'bg-surface-800 text-surface-400 border border-surface-700/50 hover:border-surface-600'}`}>
              Import
            </button>
          </div>

          {/* Description */}
          <p className="text-sm text-surface-400 mb-4">
            {mode === 'export'
              ? 'Export your connections to a CSV file. Optionally protect it with a password.'
              : 'Import connections from a CSV file. Provide the password if the file is encrypted.'}
          </p>

          {/* Password protection */}
          <label className="flex items-center gap-3 mb-3 cursor-pointer">
            <button onClick={() => setUsePassword(!usePassword)}
              className={`w-10 h-6 rounded-full transition-colors relative shrink-0 ${usePassword ? 'bg-brand-600' : 'bg-surface-700'}`}>
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow ${usePassword ? 'left-5' : 'left-1'}`} />
            </button>
            <span className="text-sm text-surface-300">
              {mode === 'export' ? 'Password-protect export' : 'File is password-protected'}
            </span>
          </label>

          {usePassword && (
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full bg-surface-800 border border-surface-700/50 rounded-xl px-3.5 py-2.5 text-sm text-surface-200 placeholder-surface-500 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30 mb-4" />
          )}

          {/* Status */}
          {status && (
            <div className={`p-3 rounded-xl text-sm mb-4 ${
              status.type === 'success' ? 'bg-green-500/10 border border-green-500/30 text-green-400'
                : 'bg-red-500/10 border border-red-500/30 text-red-400'}`}>
              {status.message}
            </div>
          )}

          {/* Action */}
          <button onClick={mode === 'export' ? handleExport : handleImport}
            disabled={loading || (usePassword && !password)}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium transition-colors">
            {loading ? 'Processing...' : mode === 'export' ? 'Export Connections' : 'Import Connections'}
          </button>
        </div>
      </div>
    </div>
  )
}
