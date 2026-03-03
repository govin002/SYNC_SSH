import { contextBridge, ipcRenderer } from 'electron'

const api = {
  // Window controls
  minimize: () => ipcRenderer.invoke('window:minimize'),
  maximize: () => ipcRenderer.invoke('window:maximize'),
  close: () => ipcRenderer.invoke('window:close'),

  // Connections
  loadConnections: () => ipcRenderer.invoke('connections:load'),
  saveConnections: (connections: any[]) => ipcRenderer.invoke('connections:save', connections),

  // Settings
  loadSettings: () => ipcRenderer.invoke('settings:load'),
  saveSettings: (settings: any) => ipcRenderer.invoke('settings:save', settings),

  // PIN Lock
  verifyPin: (pin: string) => ipcRenderer.invoke('lock:verify-pin', pin),
  setPin: (pin: string) => ipcRenderer.invoke('lock:set-pin', pin),
  removePin: () => ipcRenderer.invoke('lock:remove-pin'),
  hasPin: () => ipcRenderer.invoke('lock:has-pin'),

  // SSH
  sshConnect: (connection: any) => ipcRenderer.invoke('ssh:connect', connection),
  sshExecute: (id: string, command: string) => ipcRenderer.invoke('ssh:execute', id, command),
  sshShell: (id: string) => ipcRenderer.invoke('ssh:shell', id),
  sshWrite: (id: string, data: string) => ipcRenderer.invoke('ssh:write', id, data),
  sshDisconnect: (id: string) => ipcRenderer.invoke('ssh:disconnect', id),
  sshResize: (id: string, cols: number, rows: number) => ipcRenderer.invoke('ssh:resize', id, cols, rows),
  onSshData: (callback: (connectionId: string, data: string) => void) => {
    const handler = (_event: any, connectionId: string, data: string) => callback(connectionId, data)
    ipcRenderer.on('ssh:data', handler)
    return () => ipcRenderer.removeListener('ssh:data', handler)
  },
  onSshClosed: (callback: (connectionId: string) => void) => {
    const handler = (_event: any, connectionId: string) => callback(connectionId)
    ipcRenderer.on('ssh:closed', handler)
    return () => ipcRenderer.removeListener('ssh:closed', handler)
  },

  // CSV
  exportCsv: (password?: string) => ipcRenderer.invoke('csv:export', password),
  importCsv: (password?: string) => ipcRenderer.invoke('csv:import', password),

  // Dialog
  openFile: () => ipcRenderer.invoke('dialog:open-file')
}

contextBridge.exposeInMainWorld('api', api)

export type API = typeof api
