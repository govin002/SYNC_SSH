export interface SSHConnection {
  id: string
  name: string
  host: string
  port: number
  username: string
  authType: 'password' | 'key'
  password?: string
  privateKeyPath?: string
  passphrase?: string
  group: string
  isFavorite: boolean
  notes: string
  lastConnected?: string
  vpnConfig?: VPNConfig
}

export interface VPNConfig {
  enabled: boolean
  type: 'openvpn' | 'openfortivpn'
  configPath?: string
  server?: string
  port?: number
  username?: string
  password?: string
}

export interface AppSettings {
  pin: string | null
  autoLock: boolean
  autoLockTimeout: number
  theme: 'dark' | 'light'
}

export interface SSHSession {
  connectionId: string
  status: 'connecting' | 'connected' | 'disconnected' | 'error'
  error?: string
}

export type View = 'connections' | 'favorites' | 'groups' | 'settings' | 'vpn'

declare global {
  interface Window {
    api: import('../../electron/preload').API
  }
}
