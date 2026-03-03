import React from 'react'
import { api } from '../services/api'

export default function TitleBar() {
  return (
    <div className="h-[38px] bg-surface-900 border-b border-surface-800 flex items-center px-4 shrink-0"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}>
      <div className="flex items-center gap-2.5 mr-4">
        <div className="w-6 h-6 rounded-lg bg-brand-600 flex items-center justify-center">
          <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 9l3 3-3 3m5 0h3" />
          </svg>
        </div>
        <span className="text-sm font-semibold text-surface-200 tracking-wide">CopySSH</span>
      </div>

      <div className="flex-1" />

      <div className="flex items-center" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
        <button onClick={() => api.minimize()}
          className="w-11 h-[38px] flex items-center justify-center hover:bg-surface-700/60 transition-colors">
          <svg className="w-3 h-3 text-surface-400" fill="currentColor" viewBox="0 0 12 12">
            <rect y="5" width="12" height="1.5" rx="0.75" />
          </svg>
        </button>
        <button onClick={() => api.maximize()}
          className="w-11 h-[38px] flex items-center justify-center hover:bg-surface-700/60 transition-colors">
          <svg className="w-3 h-3 text-surface-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 12 12">
            <rect x="1.5" y="1.5" width="9" height="9" rx="1" />
          </svg>
        </button>
        <button onClick={() => api.close()}
          className="w-11 h-[38px] flex items-center justify-center hover:bg-red-600 transition-colors group">
          <svg className="w-3 h-3 text-surface-400 group-hover:text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 12 12">
            <path d="M2 2l8 8M10 2l-8 8" />
          </svg>
        </button>
      </div>
    </div>
  )
}
