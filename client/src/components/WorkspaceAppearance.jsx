import { useId } from 'react'
import { Monitor, Moon, Sun } from 'lucide-react'
import './WorkspaceAppearance.css'

const appearances = [
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
]

export default function WorkspaceAppearance({ appearance, onChange }) {
  const groupName = useId()

  return (
    <fieldset className="workspace-appearance">
      <legend>Appearance</legend>
      <div className="workspace-appearance-segments">
        {appearances.map(({ value, label, Icon }) => (
          <label key={value} title={label}>
            <input type="radio" name={groupName} value={value} checked={appearance === value} onChange={() => onChange(value)} />
            <Icon size={16} strokeWidth={1.65} aria-hidden="true" />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
