import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'

export default function LockScreen() {
  const { setIsLocked, settings } = useApp()
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [shaking, setShaking] = useState(false)

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key)
      } else if (e.key === 'Backspace') {
        handleDelete()
      } else if (e.key === 'Enter' && pin.length === 4) {
        verifyPin(pin)
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [pin])

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return
    const next = pin + digit
    setPin(next)
    setError('')

    if (next.length === 4) {
      setTimeout(() => verifyPin(next), 150)
    }
  }

  const handleDelete = () => {
    setPin(prev => prev.slice(0, -1))
    setError('')
  }

  const verifyPin = (code: string) => {
    if (code === settings.pin) {
      setIsLocked(false)
    } else {
      setError('Incorrect PIN')
      setShaking(true)
      setTimeout(() => { setShaking(false); setPin('') }, 600)
    }
  }

  return (
    <div className="h-screen bg-surface-950 flex flex-col items-center justify-center"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}>
      <div style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        className="flex flex-col items-center">
        {/* Logo */}
        <div className="w-16 h-16 rounded-2xl bg-brand-600 flex items-center justify-center mb-6 shadow-lg shadow-brand-600/30">
          <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>

        <h1 className="text-xl font-semibold text-white mb-1">CopySSH is Locked</h1>
        <p className="text-surface-400 text-sm mb-8">Enter your PIN to unlock</p>

        {/* PIN dots */}
        <div className={`flex gap-3 mb-8 ${shaking ? 'animate-shake' : ''}`}
          style={shaking ? { animation: 'shake 0.5s ease-in-out' } : {}}>
          {[0, 1, 2, 3].map(i => (
            <div key={i} className={`w-3.5 h-3.5 rounded-full transition-all duration-200 ${
              i < pin.length
                ? error ? 'bg-red-400 scale-110' : 'bg-brand-400 scale-110'
                : 'bg-surface-700'
            }`} />
          ))}
        </div>

        {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

        {/* Number pad */}
        <div className="grid grid-cols-3 gap-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map(key => {
            if (key === '') return <div key="empty" />
            if (key === 'del') {
              return (
                <button key="del" onClick={handleDelete}
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-surface-400 hover:bg-surface-800 transition-colors">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414-6.414a2 2 0 011.414-.586H19a2 2 0 012 2v10a2 2 0 01-2 2h-8.172a2 2 0 01-1.414-.586L3 12z" />
                  </svg>
                </button>
              )
            }
            return (
              <button key={key} onClick={() => handleDigit(key)}
                className="w-16 h-16 rounded-2xl bg-surface-800/60 hover:bg-surface-700 text-white text-xl font-medium transition-colors active:scale-95">
                {key}
              </button>
            )
          })}
        </div>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-10px); }
          40% { transform: translateX(10px); }
          60% { transform: translateX(-10px); }
          80% { transform: translateX(10px); }
        }
      `}</style>
    </div>
  )
}
