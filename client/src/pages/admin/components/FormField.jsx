import { useId } from 'react'
import { Plus } from 'lucide-react'
import { ChecksField, ScorecardField, SummaryField } from './FormChoiceFields.jsx'

// Rows of inputs for a `table` field. The value is an array of { [column.key]: string }.
function TableField({ field, value, onChange }) {
  const setCell = (i, key, cell) => onChange(value.map((row, r) => (r === i ? { ...row, [key]: cell } : row)))
  const addRow = () => onChange([...value, Object.fromEntries(field.columns.map((c) => [c.key, '']))])

  return (
    <div className="formtable">
      <span>{field.label} <span className="form__opt">(optional)</span></span>
      <div className="formtable__scroll">
        <table>
          <thead>
            <tr>
              {field.columns.map((c) => (
                <th key={c.key} scope="col">{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {value.map((row, i) => (
              <tr key={i}>
                {field.columns.map((c) => (
                  <td key={c.key}>
                    <input
                      value={row[c.key] ?? ''}
                      onChange={(e) => setCell(i, c.key, e.target.value)}
                      aria-label={`${field.label}, row ${i + 1}, ${c.label}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="btn btn--ghost btn--sm formtable__add" onClick={addRow}>
        <Plus size={14} /> Add row
      </button>
    </div>
  )
}

// `values` is the whole form, for fields that show something computed from other fields.
export default function FormField({ field, value, values, error, onChange }) {
  const errorId = useId()
  if (field.type === 'section') return <h3 className="form__section">{field.label}</h3>
  if (field.type === 'table') return <TableField field={field} value={value} onChange={onChange} />
  if (field.type === 'scorecard') return <ScorecardField field={field} value={value} error={error} onChange={onChange} />
  if (field.type === 'checks') return <ChecksField field={field} value={value} error={error} onChange={onChange} />
  if (field.type === 'summary') return <SummaryField field={field} values={values} />

  const props = {
    name: field.key, // lets the form focus the first invalid field
    value,
    onChange: (e) => onChange(e.target.value),
    placeholder: field.placeholder,
    'aria-required': field.required || undefined,
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? errorId : undefined,
  }
  return (
    <label className={`${error ? 'is-invalid' : ''} ${field.type === 'textarea' ? 'form__wide' : ''}`}>
      {field.required ? field.label : (
        <span>{field.label} <span className="form__opt">(optional)</span></span>
      )}
      {field.type === 'textarea' && <textarea rows={field.rows ?? 3} {...props} />}
      {field.type === 'select' && (
        <select {...props}>
          <option value="">Select…</option>
          {field.options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      )}
      {['text', 'date', 'datetime-local'].includes(field.type) && <input type={field.type} {...props} />}
      {error && <em id={errorId}>{error}</em>}
    </label>
  )
}
