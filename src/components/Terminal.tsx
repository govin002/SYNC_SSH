import React, { useEffect, useRef } from 'react'
import { useApp } from '../context/AppContext'
import { api } from '../services/api'
import type { SSHConnection } from '../types'

export default function Terminal({ connection }: { connection: SSHConnection }) {
  const { disconnectSSH, sessions } = useApp()
  const termRef = useRef<HTMLDivElement>(null)
  const xtermRef = useRef<any>(null)
  const fitAddonRef = useRef<any>(null)
  const cleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    let mounted = true

    async function initTerminal() {
      const { Terminal: XTerminal } = await import('xterm')
      const { FitAddon } = await import('xterm-addon-fit')
      await import('xterm/css/xterm.css')

      if (!mounted || !termRef.current) return

      const fitAddon = new FitAddon()
      const terminal = new XTerminal({
        cursorBlink: true,
        fontSize: 14,
        fontFamily: "'Cascadia Code', 'Fira Code', 'JetBrains Mono', Consolas, monospace",
        theme: {
          background: '#0c1222',
          foreground: '#e2e8f0',
          cursor: '#338dff',
          cursorAccent: '#0c1222',
          black: '#1e293b',
          red: '#f87171',
          green: '#4ade80',
          yellow: '#fbbf24',
          blue: '#60a5fa',
          magenta: '#c084fc',
          cyan: '#22d3ee',
          white: '#f1f5f9',
          brightBlack: '#475569',
          brightRed: '#fca5a5',
          brightGreen: '#86efac',
          brightYellow: '#fde68a',
          brightBlue: '#93c5fd',
          brightMagenta: '#d8b4fe',
          brightCyan: '#67e8f9',
          brightWhite: '#ffffff',
          selectionBackground: '#338dff40'
        },
        allowProposedApi: true
      })

      terminal.loadAddon(fitAddon)
      terminal.open(termRef.current!)
      fitAddon.fit()

      xtermRef.current = terminal
      fitAddonRef.current = fitAddon

      // Handle terminal input
      terminal.onData((data: string) => {
        api.sshWrite(connection.id, data)
      })

      // Handle terminal resize
      terminal.onResize(({ cols, rows }: { cols: number; rows: number }) => {
        api.sshResize(connection.id, cols, rows)
      })

      // Listen for SSH data
      const removeDataListener = api.onSshData((connId: string, data: string) => {
        if (connId === connection.id && mounted) {
          terminal.write(data)
        }
      })

      const removeCloseListener = api.onSshClosed((connId: string) => {
        if (connId === connection.id && mounted) {
          terminal.write('\r\n\x1b[31m--- Connection closed ---\x1b[0m\r\n')
        }
      })

      // Window resize handler
      const handleResize = () => {
        if (fitAddonRef.current) {
          fitAddonRef.current.fit()
        }
      }
      window.addEventListener('resize', handleResize)

      // ResizeObserver for container size changes
      const resizeObserver = new ResizeObserver(() => {
        if (fitAddonRef.current) {
          fitAddonRef.current.fit()
        }
      })
      if (termRef.current) {
        resizeObserver.observe(termRef.current)
      }

      cleanupRef.current = () => {
        removeDataListener()
        removeCloseListener()
        window.removeEventListener('resize', handleResize)
        resizeObserver.disconnect()
        terminal.dispose()
      }

      // Initial resize
      setTimeout(() => {
        if (fitAddonRef.current) fitAddonRef.current.fit()
      }, 100)
    }

    initTerminal()

    return () => {
      mounted = false
      if (cleanupRef.current) cleanupRef.current()
    }
  }, [connection.id])

  const session = sessions.get(connection.id)

  return (
    <div className="flex-1 flex flex-col overflow-hidden animate-fade-in">
      {/* Terminal header */}
      <div className="flex items-center gap-3 px-4 py-2.5 bg-surface-900/80 border-b border-surface-800/50 shrink-0">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${session?.status === 'connected' ? 'bg-green-400 animate-pulse-glow' : 'bg-surface-600'}`} />
          <span className="text-sm font-medium text-surface-200">{connection.name}</span>
        </div>
        <span className="text-xs text-surface-500">{connection.username}@{connection.host}:{connection.port}</span>
        <div className="flex-1" />
        <button onClick={() => disconnectSSH(connection.id)}
          className="px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-400 text-xs font-medium transition-colors">
          Disconnect
        </button>
      </div>

      {/* Terminal area */}
      <div className="flex-1 bg-[#0c1222] overflow-hidden">
        <div ref={termRef} className="w-full h-full" />
      </div>
    </div>
  )
}
