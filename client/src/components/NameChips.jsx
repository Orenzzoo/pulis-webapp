import { useId, useState } from 'react'
import { X } from 'lucide-react'

import './NameChips.css'

// Names as removable chips (patrollers, personnel involved). Enter or "Add" adds the typed name.
export default function NameChips({ value, onChange, suggestions = [], invalid, describedBy, label = 'Add name' }) {
  const [draft, setDraft] = useState('')
  const listId = useId() // one datalist per input, so several can sit on one page

  function add() {
    const name = draft.trim()
    if (name && !value.includes(name)) onChange([...value, name])
    setDraft('')
  }

  return (
    <div className={`chips ${invalid ? 'is-invalid' : ''}`}>
      {value.map((name) => (
        <span key={name} className="chip">
          {name}
          <button type="button" onClick={() => onChange(value.filter((n) => n !== name))} aria-label={`Remove ${name}`}>
            <X size={13} />
          </button>
        </span>
      ))}
      <input
        list={listId}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            add()
          }
        }}
        placeholder={value.length ? 'Add another' : 'Rank and name, then Enter'}
        aria-label={label}
        aria-invalid={Boolean(invalid)}
        aria-describedby={describedBy}
      />
      <button type="button" className="btn btn--ghost btn--sm" onClick={add} disabled={!draft.trim()}>Add</button>
      <datalist id={listId}>
        {suggestions.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </div>
  )
}
