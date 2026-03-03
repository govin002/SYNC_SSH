import { app, BrowserWindow, ipcMain, dialog, Tray, Menu, nativeImage } from 'electron'
import { join } from 'path'
import * as crypto from 'crypto'
import * as fs from 'fs'
import { Client as SSHClient } from 'ssh2'

const DATA_DIR = join(app.getPath('userData'), 'copyssh-data')
const CONNECTIONS_FILE = join(DATA_DIR, 'connections.enc')
const SETTINGS_FILE = join(DATA_DIR, 'settings.json')
const ENCRYPTION_KEY_FILE = join(DATA_DIR, '.key')

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let isLocked = false
let activeSSHConnections: Map<string, SSHClient> = new Map()

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
}

function getOrCreateEncryptionKey(): Buffer {
  ensureDataDir()
  if (fs.existsSync(ENCRYPTION_KEY_FILE)) {
    return fs.readFileSync(ENCRYPTION_KEY_FILE)
  }
  const key = crypto.randomBytes(32)
  fs.writeFileSync(ENCRYPTION_KEY_FILE, key)
  return key
}

function encrypt(text: string): string {
  const key = getOrCreateEncryptionKey()
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  return iv.toString('hex') + ':' + encrypted
}

function decrypt(text: string): string {
  const key = getOrCreateEncryptionKey()
  const parts = text.split(':')
  const iv = Buffer.from(parts[0], 'hex')
  const encrypted = parts[1]
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv)
  let decrypted = decipher.update(encrypted, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  return decrypted
}

function encryptWithPassword(text: string, password: string): string {
  const salt = crypto.randomBytes(16)
  const key = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha512')
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  return salt.toString('hex') + ':' + iv.toString('hex') + ':' + encrypted
}

function decryptWithPassword(text: string, password: string): string {
  const parts = text.split(':')
  const salt = Buffer.from(parts[0], 'hex')
  const iv = Buffer.from(parts[1], 'hex')
  const encrypted = parts[2]
  const key = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha512')
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv)
  let decrypted = decipher.update(encrypted, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  return decrypted
}

function loadConnections(): any[] {
  ensureDataDir()
  if (!fs.existsSync(CONNECTIONS_FILE)) return []
  try {
    const data = fs.readFileSync(CONNECTIONS_FILE, 'utf8')
    return JSON.parse(decrypt(data))
  } catch {
    return []
  }
}

function saveConnections(connections: any[]) {
  ensureDataDir()
  const encrypted = encrypt(JSON.stringify(connections))
  fs.writeFileSync(CONNECTIONS_FILE, encrypted, 'utf8')
}

function loadSettings(): any {
  ensureDataDir()
  if (!fs.existsSync(SETTINGS_FILE)) return { pin: null, autoLock: true, autoLockTimeout: 5 }
  try {
    return JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'))
  } catch {
    return { pin: null, autoLock: true, autoLockTimeout: 5 }
  }
}

function saveSettings(settings: any) {
  ensureDataDir()
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf8')
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    backgroundColor: '#0f172a',
    show: false
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// ─── IPC Handlers ────────────────────────────────────────

// Window controls
ipcMain.handle('window:minimize', () => mainWindow?.minimize())
ipcMain.handle('window:maximize', () => {
  if (mainWindow?.isMaximized()) mainWindow.unmaximize()
  else mainWindow?.maximize()
})
ipcMain.handle('window:close', () => mainWindow?.close())

// Connections CRUD
ipcMain.handle('connections:load', () => loadConnections())

ipcMain.handle('connections:save', (_event, connections) => {
  saveConnections(connections)
  return true
})

// Settings
ipcMain.handle('settings:load', () => loadSettings())
ipcMain.handle('settings:save', (_event, settings) => {
  saveSettings(settings)
  return true
})

// PIN Lock
ipcMain.handle('lock:verify-pin', (_event, pin: string) => {
  const settings = loadSettings()
  if (!settings.pin) return true
  const hash = crypto.createHash('sha256').update(pin).digest('hex')
  return hash === settings.pin
})

ipcMain.handle('lock:set-pin', (_event, pin: string) => {
  const settings = loadSettings()
  settings.pin = crypto.createHash('sha256').update(pin).digest('hex')
  saveSettings(settings)
  return true
})

ipcMain.handle('lock:remove-pin', () => {
  const settings = loadSettings()
  settings.pin = null
  saveSettings(settings)
  return true
})

ipcMain.handle('lock:has-pin', () => {
  const settings = loadSettings()
  return !!settings.pin
})

// SSH Connection
ipcMain.handle('ssh:connect', async (_event, connection: any) => {
  return new Promise((resolve, reject) => {
    const client = new SSHClient()

    const config: any = {
      host: connection.host,
      port: connection.port || 22,
      username: connection.username,
      readyTimeout: 10000
    }

    if (connection.authType === 'password') {
      config.password = connection.password
    } else if (connection.authType === 'key') {
      try {
        config.privateKey = fs.readFileSync(connection.privateKeyPath, 'utf8')
        if (connection.passphrase) config.passphrase = connection.passphrase
      } catch (err: any) {
        reject(`Failed to read private key: ${err.message}`)
        return
      }
    }

    client.on('ready', () => {
      activeSSHConnections.set(connection.id, client)
      resolve({ success: true, id: connection.id })
    })

    client.on('error', (err) => {
      reject(err.message)
    })

    client.connect(config)
  })
})

ipcMain.handle('ssh:execute', async (_event, connectionId: string, command: string) => {
  const client = activeSSHConnections.get(connectionId)
  if (!client) throw new Error('Not connected')

  return new Promise((resolve, reject) => {
    client.exec(command, (err, stream) => {
      if (err) { reject(err.message); return }
      let output = ''
      let errorOutput = ''
      stream.on('data', (data: Buffer) => { output += data.toString() })
      stream.stderr.on('data', (data: Buffer) => { errorOutput += data.toString() })
      stream.on('close', () => {
        resolve({ stdout: output, stderr: errorOutput })
      })
    })
  })
})

ipcMain.handle('ssh:shell', async (_event, connectionId: string) => {
  const client = activeSSHConnections.get(connectionId)
  if (!client) throw new Error('Not connected')

  return new Promise((resolve, reject) => {
    client.shell((err, stream) => {
      if (err) { reject(err.message); return }

      stream.on('data', (data: Buffer) => {
        mainWindow?.webContents.send('ssh:data', connectionId, data.toString())
      })

      stream.on('close', () => {
        mainWindow?.webContents.send('ssh:closed', connectionId)
      })

      // Store stream reference for writing
      ;(client as any).__shell = stream
      resolve({ success: true })
    })
  })
})

ipcMain.handle('ssh:write', (_event, connectionId: string, data: string) => {
  const client = activeSSHConnections.get(connectionId)
  if (!client) throw new Error('Not connected')
  const stream = (client as any).__shell
  if (stream) stream.write(data)
})

ipcMain.handle('ssh:disconnect', (_event, connectionId: string) => {
  const client = activeSSHConnections.get(connectionId)
  if (client) {
    client.end()
    activeSSHConnections.delete(connectionId)
  }
  return true
})

ipcMain.handle('ssh:resize', (_event, connectionId: string, cols: number, rows: number) => {
  const client = activeSSHConnections.get(connectionId)
  if (!client) return
  const stream = (client as any).__shell
  if (stream) stream.setWindow(rows, cols, 0, 0)
})

// CSV Export/Import
ipcMain.handle('csv:export', async (_event, password?: string) => {
  const result = await dialog.showSaveDialog(mainWindow!, {
    title: 'Export Connections',
    defaultPath: 'copyssh-connections.csv',
    filters: password
      ? [{ name: 'Encrypted CSV', extensions: ['ecsv'] }]
      : [{ name: 'CSV Files', extensions: ['csv'] }]
  })

  if (result.canceled || !result.filePath) return { success: false }

  const connections = loadConnections()
  const headers = ['name', 'host', 'port', 'username', 'authType', 'group', 'isFavorite', 'notes']
  const lines = [headers.join(',')]

  for (const conn of connections) {
    const row = headers.map(h => {
      const val = String(conn[h] || '')
      return val.includes(',') || val.includes('"') ? `"${val.replace(/"/g, '""')}"` : val
    })
    lines.push(row.join(','))
  }

  let csvContent = lines.join('\n')

  if (password) {
    csvContent = encryptWithPassword(csvContent, password)
  }

  fs.writeFileSync(result.filePath, csvContent, 'utf8')
  return { success: true, path: result.filePath }
})

ipcMain.handle('csv:import', async (_event, password?: string) => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: 'Import Connections',
    filters: [
      { name: 'CSV/Encrypted CSV', extensions: ['csv', 'ecsv'] }
    ],
    properties: ['openFile']
  })

  if (result.canceled || !result.filePaths.length) return { success: false }

  let content = fs.readFileSync(result.filePaths[0], 'utf8')
  const isEncrypted = result.filePaths[0].endsWith('.ecsv')

  if (isEncrypted) {
    if (!password) return { success: false, error: 'Password required for encrypted file' }
    try {
      content = decryptWithPassword(content, password)
    } catch {
      return { success: false, error: 'Invalid password' }
    }
  }

  const lines = content.split('\n').filter(l => l.trim())
  if (lines.length < 2) return { success: false, error: 'No data found' }

  const headers = lines[0].split(',').map(h => h.trim())
  const imported: any[] = []

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].match(/(".*?"|[^,]*)/g) || []
    const conn: any = { id: crypto.randomUUID() }
    headers.forEach((header, idx) => {
      let val = values[idx]?.trim() || ''
      if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1).replace(/""/g, '"')
      conn[header] = val
    })
    conn.port = parseInt(conn.port) || 22
    conn.isFavorite = conn.isFavorite === 'true'
    conn.authType = conn.authType || 'password'
    imported.push(conn)
  }

  const existing = loadConnections()
  const merged = [...existing, ...imported]
  saveConnections(merged)
  return { success: true, count: imported.length }
})

// File picker for private key
ipcMain.handle('dialog:open-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: 'Select Private Key',
    properties: ['openFile'],
    filters: [{ name: 'All Files', extensions: ['*'] }]
  })
  if (result.canceled) return null
  return result.filePaths[0]
})

// ─── App Lifecycle ───────────────────────────────────────

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  // Close all SSH connections
  activeSSHConnections.forEach(client => client.end())
  activeSSHConnections.clear()

  if (process.platform !== 'darwin') app.quit()
})
