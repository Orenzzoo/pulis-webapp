import { useId, useRef, useState } from 'react'
import { Check, Plus, X } from 'lucide-react'

// "+ Add sector" button that turns into a small input. Names are short codes like "7".
export default function AddSector({ sectors, onAdd, className = '', label = 'Add sector' }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const errorId = useId()
  const trigger = useRef(null)
  const [saving, setSaving] = useState(false)

  function close() {
    if (saving) return
    setOpen(false)
    setName('')
    setError('')
    requestAnimationFrame(() => trigger.current?.focus())
  }

  async function submit() {
    if (saving) return
    const value = name.trim().replace(/^sector\s*/i, '').toUpperCase()
    if (!value) return setError('Enter a sector number')
    if (!/^[A-Z0-9-]{1,6}$/.test(value)) return setError('Use up to 6 letters or numbers')
    if (sectors.includes(value)) return setError(`Sector ${value} already exists`)
    setSaving(true)
    try {
      await onAdd(value)
      setOpen(false)
      requestAnimationFrame(() => trigger.current?.focus())
      setName('')
      setError('')
    } catch (err) {
      setError(err?.message || 'Could not add sector.')
    } finally {
      setSaving(false)
    }
  }

  if (!open) {
    return (
      <button ref={trigger} type="button" className={`addsector ${className}`} onClick={() => setOpen(true)}>
        <Plus size={16} /> {label}
      </button>
    )
  }

  return (
    <div className={`addsector is-open ${className}`}>
      <div className="addsector__row">
        <input
          autoFocus
          disabled={saving}
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setError('')
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              submit()
            }
            if (e.key === 'Escape') {
              e.stopPropagation()
              close()
            }
          }}
          placeholder={String(sectors.length + 1)}
          aria-label="New sector number"
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
        />
        <button type="button" onClick={submit} disabled={saving} aria-label="Add">
          <Check size={15} />
        </button>
        <button type="button" onClick={close} disabled={saving} aria-label="Cancel">
          <X size={15} />
        </button>
      </div>
      {error && <small id={errorId} className="addsector__error" role="alert">{error}</small>}
    </div>
  )
}
