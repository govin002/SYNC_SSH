import { useState } from 'react'
import { useApp } from '../context/AppContext'

export default function Settings() {
  const { settings, updateSettings, setIsLocked } = useApp()
  const [showPinSetup, setShowPinSetup] = useState(false)
  const [newPin, setNewPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [pinError, setPinError] = useState('')

  const handleSetPin = async () => {
    if (newPin.length !== 4) { setPinError('PIN must be exactly 4 digits'); return }
    if (newPin !== confirmPin) { setPinError('PINs do not match'); return }
    await updateSettings({ pin: newPin })
    setShowPinSetup(false)
    setNewPin('')
    setConfirmPin('')
    setPinError('')
  }

  const handleRemovePin = async () => {
    await updateSettings({ pin: null })
  }

  return (
    <div className="flex-1 overflow-y-auto animate-fade-in">
      <div className="max-w-2xl mx-auto p-8">
        <h1 className="text-2xl font-bold text-white mb-1">Settings</h1>
        <p className="text-surface-400 text-sm mb-8">Manage your app preferences and security</p>

        {/* Security Section */}
        <SettingsSection title="Security" icon={
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        }>
          <SettingRow
            title="App Lock (PIN)"
            description={settings.pin ? 'PIN is set. Your app is protected.' : 'Protect your app with a 4-digit PIN code.'}
          >
            {settings.pin ? (
              <div className="flex gap-2">
                <button onClick={() => setIsLocked(true)}
                  className="px-3 py-1.5 rounded-lg bg-brand-600/20 text-brand-400 text-sm font-medium hover:bg-brand-600/30 transition-colors">
                  Lock Now
                </button>
                <button onClick={handleRemovePin}
                  className="px-3 py-1.5 rounded-lg bg-red-600/20 text-red-400 text-sm font-medium hover:bg-red-600/30 transition-colors">
                  Remove PIN
                </button>
              </div>
            ) : (
              <button onClick={() => setShowPinSetup(true)}
                className="px-3 py-1.5 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-500 transition-colors">
                Set PIN
              </button>
            )}
          </SettingRow>

          {showPinSetup && (
            <div className="mt-3 p-4 bg-surface-800/50 rounded-xl border border-surface-700/50 space-y-3">
              <input type="password" maxLength={4} value={newPin}
                onChange={e => { setNewPin(e.target.value.replace(/\D/g, '')); setPinError('') }}
                placeholder="Enter new PIN (4 digits)"
                className="w-full bg-surface-800 border border-surface-700/50 rounded-xl px-3.5 py-2.5 text-sm text-surface-200 placeholder-surface-500 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30" />
              <input type="password" maxLength={4} value={confirmPin}
                onChange={e => { setConfirmPin(e.target.value.replace(/\D/g, '')); setPinError('') }}
                placeholder="Confirm PIN"
                className="w-full bg-surface-800 border border-surface-700/50 rounded-xl px-3.5 py-2.5 text-sm text-surface-200 placeholder-surface-500 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30" />
              {pinError && <p className="text-red-400 text-xs">{pinError}</p>}
              <div className="flex gap-2">
                <button onClick={handleSetPin}
                  className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-500 transition-colors">
                  Confirm
                </button>
                <button onClick={() => { setShowPinSetup(false); setNewPin(''); setConfirmPin('') }}
                  className="px-4 py-2 rounded-lg bg-surface-700 text-surface-300 text-sm hover:bg-surface-600 transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          )}

          <SettingRow
            title="Auto Lock"
            description="Automatically lock when idle"
          >
            <Toggle checked={settings.autoLock} onChange={v => updateSettings({ autoLock: v })} />
          </SettingRow>

          {settings.autoLock && (
            <SettingRow
              title="Lock Timeout"
              description="Minutes of inactivity before locking"
            >
              <select value={settings.autoLockTimeout}
                onChange={e => updateSettings({ autoLockTimeout: parseInt(e.target.value) })}
                className="bg-surface-800 border border-surface-700/50 rounded-lg px-3 py-1.5 text-sm text-surface-200 focus:outline-none focus:border-brand-500/50">
                <option value={1}>1 min</option>
                <option value={3}>3 min</option>
                <option value={5}>5 min</option>
                <option value={10}>10 min</option>
                <option value={15}>15 min</option>
                <option value={30}>30 min</option>
              </select>
            </SettingRow>
          )}
        </SettingsSection>

        {/* Storage Section */}
        <SettingsSection title="Data & Privacy" icon={
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
          </svg>
        }>
          <SettingRow
            title="Local Storage Only"
            description="All data is stored locally on your device. No cloud sync."
          >
            <span className="px-2.5 py-1 rounded-full bg-green-500/15 text-green-400 text-xs font-medium">Active</span>
          </SettingRow>
        </SettingsSection>

        {/* About */}
        <SettingsSection title="About" icon={
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        }>
          <SettingRow title="Version" description="CopySSH Desktop Application">
            <span className="text-sm text-surface-400">1.0.0</span>
          </SettingRow>
        </SettingsSection>
      </div>
    </div>
  )
}

function SettingsSection({ title, icon, children }: {
  title: string; icon: React.ReactNode; children: React.ReactNode
}) {
  return (
    <div className="mb-8">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-surface-400">{icon}</span>
        <h2 className="text-sm font-semibold text-surface-300 uppercase tracking-wider">{title}</h2>
      </div>
      <div className="bg-surface-900/50 rounded-xl border border-surface-800/50 divide-y divide-surface-800/50">
        {children}
      </div>
    </div>
  )
}

function SettingRow({ title, description, children }: {
  title: string; description: string; children: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-4 px-4 py-3.5">
      <div className="flex-1">
        <h3 className="text-sm font-medium text-surface-200">{title}</h3>
        <p className="text-xs text-surface-500 mt-0.5">{description}</p>
      </div>
      {children}
    </div>
  )
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (val: boolean) => void }) {
  return (
    <button onClick={() => onChange(!checked)}
      className={`w-10 h-6 rounded-full transition-colors relative shrink-0 ${checked ? 'bg-brand-600' : 'bg-surface-700'}`}>
      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow ${checked ? 'left-5' : 'left-1'}`} />
    </button>
  )
}
