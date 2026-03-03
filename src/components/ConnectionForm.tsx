import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import { api } from '../services/api'
import type { SSHConnection } from '../types'
import { FaEye, FaEyeSlash } from 'react-icons/fa'

export default function ConnectionForm() {
  const { editingConnection, addConnection, updateConnection, setShowConnectionForm, setEditingConnection } = useApp()
  const isEdit = !!editingConnection

  const [form, setForm] = useState<Partial<SSHConnection>>(editingConnection || {
    name: '',
    host: '',
    port: 22,
    username: 'root',
    authType: 'password',
    password: '',
    privateKeyPath: '',
    passphrase: '',
    group: '',
    isFavorite: false,
    notes: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const update = (key: string, value: any) => {
    setForm(prev => ({ ...prev, [key]: value }))
    setErrors(prev => { const next = { ...prev }; delete next[key]; return next })
  }

  const validate = (): boolean => {
    const errs: Record<string, string> = {}
    if (!form.name?.trim()) errs.name = 'Name is required'
    if (!form.host?.trim()) errs.host = 'Host is required'
    if (!form.username?.trim()) errs.username = 'Username is required'
    if (!form.port || form.port < 1 || form.port > 65535) errs.port = 'Invalid port'
    if (form.authType === 'password' && !form.password?.trim() && !isEdit) errs.password = 'Password'
    if (form.authType === 'key' && !form.privateKeyPath?.trim()) errs.privateKeyPath = 'Key path is required'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    const conn: SSHConnection = {
      id: editingConnection?.id || crypto.randomUUID(),
      name: form.name!.trim(),
      host: form.host!.trim(),
      port: form.port || 22,
      username: form.username!.trim(),
      authType: form.authType || 'password',
      password: form.password || '',
      privateKeyPath: form.privateKeyPath || '',
      passphrase: form.passphrase || '',
      group: form.group?.trim() || 'Default',
      isFavorite: form.isFavorite || false,
      notes: form.notes || '',
      lastConnected: editingConnection?.lastConnected
    }

    if (isEdit) await updateConnection(conn)
    else await addConnection(conn)

    setShowConnectionForm(false)
    setEditingConnection(null)
  }

  const handleBrowseKey = async () => {
    const path = await api.openFile()
    if (path) update('privateKeyPath', path)
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden animate-fade-in">
      <div className="flex items-center gap-3 px-6 py-4 border-b border-surface-800/50">
        <button onClick={() => { setShowConnectionForm(false); setEditingConnection(null) }}
          className="w-8 h-8 rounded-lg hover:bg-surface-800 flex items-center justify-center text-surface-400 hover:text-surface-200 transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h2 className="text-lg font-semibold text-surface-200">
          {isEdit ? 'Edit Connection' : 'New Connection'}
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6">
        <div className="max-w-xl mx-auto space-y-6">
          {/* Basic Info */}
          <Section title="Connection Details">
            <Field label="Name" error={errors.name}>
              <input value={form.name || ''} onChange={e => update('name', e.target.value)}
                placeholder="My Server" className={inputClass(errors.name)} />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Host" error={errors.host} className="col-span-2">
                <input value={form.host || ''} onChange={e => update('host', e.target.value)}
                  placeholder="192.168.1.1" className={inputClass(errors.host)} />
              </Field>
              <Field label="Port" error={errors.port}>
                <input type="number" value={form.port || 22} onChange={e => update('port', parseInt(e.target.value) || 22)}
                  className={inputClass(errors.port)} />
              </Field>
            </div>
            <Field label="Username" error={errors.username}>
              <input value={form.username || ''} onChange={e => update('username', e.target.value)}
                placeholder="root" className={inputClass(errors.username)} />
            </Field>
          </Section>

          {/* Authentication */}
          <Section title="Authentication">
            <div className="flex gap-2 mb-4">
              <button type="button" onClick={() => update('authType', 'password')}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all
                  ${form.authType === 'password'
                    ? 'bg-brand-600/20 text-brand-300 border border-brand-500/40'
                    : 'bg-surface-800 text-surface-400 border border-surface-700/50 hover:border-surface-600'}`}>
                Password
              </button>
              <button type="button" onClick={() => update('authType', 'key')}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all
                  ${form.authType === 'key'
                    ? 'bg-brand-600/20 text-brand-300 border border-brand-500/40'
                    : 'bg-surface-800 text-surface-400 border border-surface-700/50 hover:border-surface-600'}`}>
                Private Key
              </button>
            </div>

            {form.authType === 'password' ? (
              <Field label="Password" error={errors.password}>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={form.password || ''}
                  onChange={e => update('password', e.target.value)}
                  placeholder="Enter password"
                  className={inputClass(errors.password) + " pr-10"}
                />
            
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-200 transition-colors"
                >
                  {showPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
                </button>
              </div>
            </Field>
            ) : (
              <>
                <Field label="Private Key Path" error={errors.privateKeyPath}>
                  <div className="flex gap-2">
                    <input value={form.privateKeyPath || ''} onChange={e => update('privateKeyPath', e.target.value)}
                      placeholder="/home/user/.ssh/id_rsa" className={`${inputClass(errors.privateKeyPath)} flex-1`} />
                    <button type="button" onClick={handleBrowseKey}
                      className="px-3 rounded-xl bg-surface-700 hover:bg-surface-600 text-surface-300 text-sm transition-colors shrink-0">
                      Browse
                    </button>
                  </div>
                </Field>
                <Field label="Passphrase (optional)">
                  <input type="password" value={form.passphrase || ''} onChange={e => update('passphrase', e.target.value)}
                    placeholder="Key passphrase" className={inputClass()} />
                </Field>
              </>
            )}
          </Section>

          {/* Organization */}
          <Section title="Organization">
            <Field label="Group">
              <input value={form.group || ''} onChange={e => update('group', e.target.value)}
                placeholder="Production, Staging, etc." className={inputClass()} />
            </Field>
            <Field label="Notes">
              <textarea value={form.notes || ''} onChange={e => update('notes', e.target.value)}
                placeholder="Additional notes..." rows={3}
                className={`${inputClass()} resize-none`} />
            </Field>
            <label className="flex items-center gap-3 cursor-pointer">
              <div className={`w-10 h-6 rounded-full transition-colors relative
                ${form.isFavorite ? 'bg-brand-600' : 'bg-surface-700'}`}
                onClick={() => update('isFavorite', !form.isFavorite)}>
                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow
                  ${form.isFavorite ? 'left-5' : 'left-1'}`} />
              </div>
              <span className="text-sm text-surface-300">Add to Quick Access</span>
            </label>
          </Section>

          {/* Actions */}
          <div className="flex gap-3 pt-2 pb-6">
            <button type="submit"
              className="flex-1 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-medium transition-colors">
              {isEdit ? 'Save Changes' : 'Create Connection'}
            </button>
            <button type="button"
              onClick={() => { setShowConnectionForm(false); setEditingConnection(null) }}
              className="px-6 py-3 rounded-xl bg-surface-800 hover:bg-surface-700 text-surface-300 transition-colors">
              Cancel
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-3">{title}</h3>
      <div className="space-y-3 bg-surface-900/50 rounded-xl border border-surface-800/50 p-4">
        {children}
      </div>
    </div>
  )
}

function Field({ label, error, className, children }: {
  label: string; error?: string; className?: string; children: React.ReactNode
}) {
  return (
    <div className={className}>
      <label className="block text-xs font-medium text-surface-400 mb-1.5">{label}</label>
      {children}
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  )
}

function inputClass(error?: string) {
  return `w-full bg-surface-800 border rounded-xl px-3.5 py-2.5 text-sm text-surface-200 placeholder-surface-500 focus:outline-none transition-all ${
    error
      ? 'border-red-500/50 focus:border-red-500 focus:ring-1 focus:ring-red-500/30'
      : 'border-surface-700/50 focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30'
  }`
}
