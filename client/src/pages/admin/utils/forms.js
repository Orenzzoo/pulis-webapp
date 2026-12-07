// Value helpers for the fill-in form (FormFillModal).

// Empty values for every field: '' for inputs, `rows` blank rows for tables.
export function blankValues(template, today) {
  const entries = template.fields
    .filter((f) => f.key)
    .map((f) => {
      if (f.type === 'table') {
        const blank = Object.fromEntries(f.columns.map((c) => [c.key, '']))
        return [f.key, Array.from({ length: f.rows }, (_, i) => ({ ...blank, ...f.defaults?.[i] }))]
      }
      // scorecard: { [item]: rating }; checks: the ticked options
      if (f.type === 'scorecard') return [f.key, { ...f.default }]
      if (f.type === 'checks') return [f.key, [...(f.default ?? [])]]
      return [f.key, f.today ? today : (f.default ?? '')]
    })
  return Object.fromEntries(entries)
}

// Trim text, including every table cell. Ratings and ticked options are left as they are.
export function trimValues(values) {
  const trim = (v) => {
    if (typeof v === 'string') return v.trim()
    if (Array.isArray(v) && v.some((row) => row && typeof row === 'object')) {
      return v.map((row) => Object.fromEntries(Object.entries(row).map(([k, cell]) => [k, cell.trim()])))
    }
    return v
  }
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [k, trim(v)]))
}
